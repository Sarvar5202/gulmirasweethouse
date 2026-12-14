import 'server-only';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, lt, ne, or } from 'drizzle-orm';
import { getDb, schema } from './db';
import { config } from './config';
import { audit } from './settings';
import { clientIp } from './security';

export const SESSION_COOKIE = 'gsh_session';
const ROUNDS = 12;
const MAX_FAILS = 5;
const LOCK_MS = 15 * 60 * 1000;
// Login mavjud bo'lmasa ham bcrypt ishlaydi — javob vaqti bo'yicha login borligini bilib bo'lmaydi
const DUMMY_HASH = bcrypt.hashSync(crypto.randomBytes(16).toString('hex'), ROUNDS);

const sha256 = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

export function validatePassword(p: unknown): string | null {
  if (typeof p !== 'string' || p.length < 10 || p.length > 128) return 'Parol 10–128 belgidan iborat bo\'lsin';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Parolda harf va raqam bo\'lsin';
  return null;
}

/** Admin hali yo'q bo'lsa — ADMIN_USERNAME / ADMIN_PASSWORD dan yaratadi (bir nechta server bir vaqtda ishlasa ham bitta). */
export async function ensureAdmin() {
  const db = await getDb();
  const exists = await db.select({ id: schema.admins.id }).from(schema.admins).limit(1).get();
  if (exists) return;
  const pass = config.adminPassword;
  if (pass.length < 6) {
    console.error('[gsh] ADMIN_PASSWORD berilmagan yoki 6 belgidan qisqa — admin yaratilmadi');
    return;
  }
  const r = await db.insert(schema.admins).values({
    username: config.adminUsername,
    passwordHash: bcrypt.hashSync(pass, ROUNDS),
    updatedAt: Date.now()
  }).onConflictDoNothing().run();
  if (r.rowsAffected) console.log(`[gsh] admin "${config.adminUsername}" yaratildi.`);
}

export type LoginResult = { ok: true; token: string } | { ok: false; lockedMinutes?: number };

export async function login(username: string, password: string, ip: string, ua: string): Promise<LoginResult> {
  const now = Date.now();
  await ensureAdmin();
  const db = await getDb();
  const admin = await db.select().from(schema.admins).where(eq(schema.admins.username, username.trim().slice(0, 64))).get();

  if (admin && admin.lockedUntil > now) {
    await bcrypt.compare(password, DUMMY_HASH);
    await audit('login_locked', admin.username, ip);
    return { ok: false, lockedMinutes: Math.ceil((admin.lockedUntil - now) / 60_000) };
  }

  const valid = await bcrypt.compare(password.slice(0, 128), admin?.passwordHash ?? DUMMY_HASH);
  if (!admin || !valid) {
    if (admin) {
      const fails = admin.failedCount + 1;
      const locked = fails >= MAX_FAILS;
      await db.update(schema.admins).set({ failedCount: locked ? 0 : fails, lockedUntil: locked ? now + LOCK_MS : 0 })
        .where(eq(schema.admins.id, admin.id)).run();
    }
    await audit('login_failed', username.slice(0, 64), ip);
    return { ok: false };
  }

  await db.update(schema.admins).set({ failedCount: 0, lockedUntil: 0 }).where(eq(schema.admins.id, admin.id)).run();
  const token = crypto.randomBytes(32).toString('base64url');
  await db.insert(schema.sessions).values({ idHash: sha256(token), adminId: admin.id, createdAt: now, lastSeen: now, ip, ua: ua.slice(0, 200) }).run();
  await audit('login_ok', admin.username, ip);
  return { ok: true, token };
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: config.cookieSecure,
    sameSite: 'strict',
    path: '/',
    maxAge: Math.floor(config.sessionMaxMs / 1000),
    priority: 'high'
  });
}

export type Session = { idHash: string; adminId: number; username: string; createdAt: number; lastSeen: number };

/** Joriy sessiyani tekshiradi (muddati o'tgan bo'lsa o'chiradi). */
export async function getSession(): Promise<Session | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const idHash = sha256(token);
  const db = await getDb();
  const row = await db.select({
    idHash: schema.sessions.idHash, adminId: schema.sessions.adminId, createdAt: schema.sessions.createdAt,
    lastSeen: schema.sessions.lastSeen, username: schema.admins.username
  }).from(schema.sessions).innerJoin(schema.admins, eq(schema.admins.id, schema.sessions.adminId))
    .where(eq(schema.sessions.idHash, idHash)).get();
  if (!row) return null;
  const now = Date.now();
  if (now - row.lastSeen > config.sessionIdleMs || now - row.createdAt > config.sessionMaxMs) {
    await db.delete(schema.sessions).where(eq(schema.sessions.idHash, idHash)).run();
    return null;
  }
  if (now - row.lastSeen > 60_000) await db.update(schema.sessions).set({ lastSeen: now }).where(eq(schema.sessions.idHash, idHash)).run();
  return row;
}

/** Server sahifalar uchun: sessiya bo'lmasa login sahifasiga yuboradi. */
export async function requirePageSession(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect('/admin/login');
  return s;
}

export async function logout() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await (await getDb()).delete(schema.sessions).where(eq(schema.sessions.idHash, sha256(token))).run();
  jar.delete(SESSION_COOKIE);
}

export async function changePassword(s: Session, current: string, next: string): Promise<string | null> {
  const db = await getDb();
  const admin = await db.select().from(schema.admins).where(eq(schema.admins.id, s.adminId)).get();
  if (!admin || !(await bcrypt.compare(current, admin.passwordHash))) return 'Joriy parol noto\'g\'ri';
  const err = validatePassword(next);
  if (err) return err;
  if (await bcrypt.compare(next, admin.passwordHash)) return 'Yangi parol eskisidan farq qilsin';
  await db.update(schema.admins).set({ passwordHash: await bcrypt.hash(next, ROUNDS), updatedAt: Date.now() }).where(eq(schema.admins.id, s.adminId)).run();
  await revokeOtherSessions(s);
  return null;
}

export async function revokeOtherSessions(s: Session) {
  const db = await getDb();
  return (await db.delete(schema.sessions).where(and(eq(schema.sessions.adminId, s.adminId), ne(schema.sessions.idHash, s.idHash))).run()).rowsAffected;
}

export async function cleanupSessions() {
  const now = Date.now();
  await (await getDb()).delete(schema.sessions).where(or(lt(schema.sessions.lastSeen, now - config.sessionIdleMs), lt(schema.sessions.createdAt, now - config.sessionMaxMs))).run();
}

export async function requestMeta() {
  const h = await headers();
  return { ip: clientIp(h), ua: h.get('user-agent') || '' };
}

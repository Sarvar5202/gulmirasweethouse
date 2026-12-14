import 'server-only';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, lt, ne, or, sql } from 'drizzle-orm';
import { getDb, schema } from './db';
import { IS_VERCEL, config } from './config';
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

/**
 * Admin hisobini ADMIN_USERNAME / ADMIN_PASSWORD (.env yoki Vercel → Environment Variables) bilan moslaydi:
 *  - admin yo'q bo'lsa — yaratadi;
 *  - bu qiymatlar o'zgargan bo'lsa (yoki Vercel'da birinchi marta) — login va parolni shularga yangilaydi,
 *    blokni olib tashlaydi va barcha sessiyalarni yopadi. Shu tariqa Vercel'da parolni unutsangiz ham tiklaysiz.
 *  - qiymatlar o'zgarmagan bo'lsa — admin paneldan qo'yilgan parolga tegilmaydi.
 * Har server nusxasida bir marta ishlaydi.
 */
export function ensureAdmin() {
  const g = globalThis as unknown as { __gshAdmin?: Promise<void> };
  return (g.__gshAdmin ??= syncAdmin().catch((e) => { g.__gshAdmin = undefined; throw e; }));
}

async function syncAdmin() {
  const db = await getDb();
  const user = config.adminUsername.slice(0, 64);
  const pass = config.adminPassword;
  if (pass.length < 6) {
    if (!(await db.select({ id: schema.admins.id }).from(schema.admins).limit(1).get())) {
      console.error('[gsh] ADMIN_PASSWORD berilmagan yoki 6 belgidan qisqa — admin yaratilmadi');
    }
    return;
  }
  const fp = `${user}\n${pass}`;
  const saved = await db.select().from(schema.settings).where(eq(schema.settings.key, 'admin_env')).get();
  if (saved && (await bcrypt.compare(fp, saved.value))) return; // o'zgarmagan

  const admin = await db.select().from(schema.admins).orderBy(schema.admins.id).limit(1).get();
  const now = Date.now();
  // Kompyuterda: eski o'rnatishlarda paneldan almashtirilgan parol saqlanib qolsin — faqat yodlab qo'yamiz
  const apply = !admin || !!saved || IS_VERCEL;
  if (apply) {
    const hash = await bcrypt.hash(pass, ROUNDS);
    if (admin) {
      await db.batch([
        db.update(schema.admins).set({ username: user, passwordHash: hash, failedCount: 0, lockedUntil: 0, updatedAt: now }).where(eq(schema.admins.id, admin.id)),
        db.delete(schema.admins).where(ne(schema.admins.id, admin.id)),
        db.delete(schema.sessions)
      ]);
      console.log(`[gsh] admin login/paroli sozlamalardan yangilandi ("${user}").`);
    } else {
      await db.insert(schema.admins).values({ username: user, passwordHash: hash, updatedAt: now }).onConflictDoNothing().run();
      console.log(`[gsh] admin "${user}" yaratildi.`);
    }
  }
  const value = await bcrypt.hash(fp, 10);
  await db.insert(schema.settings).values({ key: 'admin_env', value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } }).run();
}

async function newSession(adminId: number, ip: string, ua: string) {
  const now = Date.now();
  const token = crypto.randomBytes(32).toString('base64url');
  await (await getDb()).insert(schema.sessions).values({ idHash: sha256(token), adminId, createdAt: now, lastSeen: now, ip, ua: ua.slice(0, 200) }).run();
  return token;
}

/** Admin hisobi bormi (yo'q bo'lsa — kirish sahifasi "Admin yaratish" oynasini ko'rsatadi) */
export async function hasAdmin() {
  await ensureAdmin().catch(() => {});
  const db = await getDb();
  return !!(await db.select({ id: schema.admins.id }).from(schema.admins).limit(1).get());
}

/**
 * Birinchi admin: faqat bazada hech qanday admin bo'lmaganda ishlaydi (bitta SQL — ikki kishi bir vaqtda yarata olmaydi).
 * Admin yaratilgach bu yo'l butunlay yopiladi.
 */
export async function createFirstAdmin(username: string, password: string, ip: string, ua: string): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const user = username.trim().slice(0, 64);
  if (!/^[\p{L}\p{N}_.-]{3,64}$/u.test(user)) return { ok: false, error: 'Login kamida 3 belgi bo\'lsin (harf, raqam, _ . -)' };
  if (password.length < 6 || password.length > 128) return { ok: false, error: 'Parol kamida 6 belgi bo\'lsin' };
  const db = await getDb();
  const hash = await bcrypt.hash(password, ROUNDS);
  const r = await db.$client.execute({
    sql: 'INSERT INTO admins(username, password_hash, updated_at) SELECT ?, ?, ? WHERE NOT EXISTS (SELECT 1 FROM admins)',
    args: [user, hash, Date.now()]
  });
  if (!r.rowsAffected) return { ok: false, error: 'Admin allaqachon yaratilgan. Login va parol bilan kiring.' };
  const admin = await db.select({ id: schema.admins.id }).from(schema.admins).where(eq(schema.admins.username, user)).get();
  const token = await newSession(admin!.id, ip, ua);
  await audit('admin_created', user, ip);
  return { ok: true, token };
}

export type LoginResult = { ok: true; token: string } | { ok: false; lockedMinutes?: number };

export async function login(username: string, password: string, ip: string, ua: string): Promise<LoginResult> {
  const now = Date.now();
  await ensureAdmin();
  const db = await getDb();
  const admin = await db.select().from(schema.admins).where(sql`lower(${schema.admins.username}) = ${username.trim().slice(0, 64).toLowerCase()}`).get(); // login: katta-kichik harf farqi yo'q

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
  const token = await newSession(admin.id, ip, ua);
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

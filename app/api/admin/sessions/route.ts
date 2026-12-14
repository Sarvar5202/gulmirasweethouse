import { desc, eq } from 'drizzle-orm';
import { adminRoute } from '@/lib/api';
import { revokeOtherSessions } from '@/lib/auth';
import { getDb, schema } from '@/lib/db';
import { audit } from '@/lib/settings';
import { json } from '@/lib/security';

export const GET = adminRoute(async (_req, s) => {
  const db = await getDb();
  const sessions = (await db.select().from(schema.sessions).where(eq(schema.sessions.adminId, s.adminId)).orderBy(desc(schema.sessions.lastSeen)).all())
    .map((r) => ({ id: r.idHash.slice(0, 12), current: r.idHash === s.idHash, createdAt: r.createdAt, lastSeen: r.lastSeen, ip: r.ip, ua: r.ua }));
  const log = await db.select().from(schema.auditLog).orderBy(desc(schema.auditLog.id)).limit(40).all();
  return json({ sessions, log });
});

// Boshqa barcha qurilmalardan chiqarish
export const DELETE = adminRoute(async (_req, s) => {
  const n = await revokeOtherSessions(s);
  await audit('sessions_revoked', String(n), s.ip);
  return json({ ok: true, revoked: n });
});

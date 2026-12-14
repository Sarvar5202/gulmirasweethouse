import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { createFirstAdmin, setSessionCookie } from '@/lib/auth';
import { isConfigError } from '@/lib/db';
import { assertSameOrigin, clientIp, fail, json, rateLimit } from '@/lib/security';

const schema = z.object({ username: z.string().max(64), password: z.string().max(128) });

// Birinchi admin yaratish — faqat admin hali yo'q bo'lsa ishlaydi
export async function POST(req: NextRequest) {
  const bad = assertSameOrigin(req);
  if (bad) return bad;
  const ip = clientIp(req.headers);
  if (!rateLimit(`setup:${ip}`, 10, 15 * 60_000).ok) return fail('Juda ko\'p urinish. Keyinroq qayta urinib ko\'ring.', 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Login va parolni kiriting');
  try {
    const r = await createFirstAdmin(parsed.data.username, parsed.data.password, ip, req.headers.get('user-agent') || '');
    if (!r.ok) return fail(r.error, 400);
    await setSessionCookie(r.token);
    return json({ ok: true });
  } catch (e) {
    console.error('[setup]', e);
    return fail(isConfigError(e) ? `Server sozlanmagan: ${(e as Error).message}` : 'Serverda xatolik. Qayta urinib ko\'ring.', 503);
  }
}

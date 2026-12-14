import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { login, setSessionCookie } from '@/lib/auth';
import { isConfigError } from '@/lib/db';
import { assertSameOrigin, clientIp, fail, json, rateLimit } from '@/lib/security';

const schema = z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(128) });

export async function POST(req: NextRequest) {
  const bad = assertSameOrigin(req);
  if (bad) return bad;
  const ip = clientIp(req.headers);
  const rl = rateLimit(`login:${ip}`, 10, 15 * 60_000);
  if (!rl.ok) return fail(`Juda ko'p urinish. ${Math.ceil(rl.retryAfter / 60)} daqiqadan keyin qayta urinib ko'ring.`, 429);

  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Login va parolni kiriting');

  let r;
  try {
    r = await login(parsed.data.username, parsed.data.password, ip, req.headers.get('user-agent') || '');
  } catch (e) {
    console.error('[login]', e);
    return fail(isConfigError(e) ? `Server sozlanmagan: ${e.message}` : 'Serverda xatolik. Qayta urinib ko\'ring.', 503);
  }
  if (!r.ok) {
    await new Promise((ok) => setTimeout(ok, 300 + Math.random() * 500)); // vaqt bo'yicha taxminni qiyinlashtirish
    return fail(r.lockedMinutes ? `Hisob vaqtincha bloklangan (${r.lockedMinutes} daqiqa).` : 'Login yoki parol noto\'g\'ri. Parolda katta-kichik harf farq qiladi.', 401);
  }
  await setSessionCookie(r.token);
  return json({ ok: true });
}

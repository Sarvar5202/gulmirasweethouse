import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { login, setSessionCookie } from '@/lib/auth';
import { isConfigError } from '@/lib/db';
import { assertSameOrigin, clientIp, fail, isFormPost, isSameOriginForm, json, rateLimit } from '@/lib/security';

const schema = z.object({ username: z.string().min(1).max(64), password: z.string().min(1).max(128) });

/**
 * Kirish. Ikki yo'l:
 *  - JS bilan (fetch, JSON) — javob JSON;
 *  - JS'siz oddiy forma (eski telefon, Telegram ichidagi brauzer) — javob sahifaga yo'naltirish.
 */
export async function POST(req: NextRequest) {
  const form = isFormPost(req);
  const back = (code: string) => NextResponse.redirect(new URL(`/admin/login?e=${code}`, req.url), 303);
  if (form ? !isSameOriginForm(req) : assertSameOrigin(req)) return form ? back('origin') : assertSameOrigin(req)!;

  const ip = clientIp(req.headers);
  const rl = rateLimit(`login:${ip}`, 10, 15 * 60_000);
  if (!rl.ok) return form ? back('many') : fail(`Juda ko'p urinish. ${Math.ceil(rl.retryAfter / 60)} daqiqadan keyin qayta urinib ko'ring.`, 429);

  const body = form ? Object.fromEntries(await req.formData().catch(() => new FormData())) : await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return form ? back('empty') : fail('Login va parolni kiriting');

  let r;
  try {
    r = await login(parsed.data.username, parsed.data.password, ip, req.headers.get('user-agent') || '');
  } catch (e) {
    console.error('[login]', e);
    if (form) return back('server');
    return fail(isConfigError(e) ? `Server sozlanmagan: ${e.message}` : 'Serverda xatolik. Qayta urinib ko\'ring.', 503);
  }
  if (!r.ok) {
    await new Promise((ok) => setTimeout(ok, 300 + Math.random() * 500)); // vaqt bo'yicha taxminni qiyinlashtirish
    if (form) return back(r.lockedMinutes ? 'locked' : 'wrong');
    return fail(r.lockedMinutes ? `Hisob vaqtincha bloklangan (${r.lockedMinutes} daqiqa).` : 'Login yoki parol noto\'g\'ri. Parolda katta-kichik harf farq qiladi.', 401);
  }
  await setSessionCookie(r.token);
  return form ? NextResponse.redirect(new URL('/admin', req.url), 303) : json({ ok: true });
}

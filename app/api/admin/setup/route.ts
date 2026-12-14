import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { createFirstAdmin, setSessionCookie } from '@/lib/auth';
import { isConfigError } from '@/lib/db';
import { assertSameOrigin, clientIp, fail, isFormPost, isSameOriginForm, json, rateLimit } from '@/lib/security';

const schema = z.object({ username: z.string().max(64), password: z.string().max(128), password2: z.string().max(128).optional() });

// Birinchi admin yaratish — faqat admin hali yo'q bo'lsa ishlaydi. JS bilan ham, JS'siz oddiy forma bilan ham.
export async function POST(req: NextRequest) {
  const form = isFormPost(req);
  const back = (code: string) => NextResponse.redirect(new URL(`/admin/login?e=${code}`, req.url), 303);
  if (form ? !isSameOriginForm(req) : assertSameOrigin(req)) return form ? back('origin') : assertSameOrigin(req)!;

  const ip = clientIp(req.headers);
  if (!rateLimit(`setup:${ip}`, 10, 15 * 60_000).ok) return form ? back('many') : fail('Juda ko\'p urinish. Keyinroq qayta urinib ko\'ring.', 429);
  const body = form ? Object.fromEntries(await req.formData().catch(() => new FormData())) : await req.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success || !parsed.data.username || !parsed.data.password) return form ? back('empty') : fail('Login va parolni kiriting');
  if (parsed.data.password2 !== undefined && parsed.data.password2 !== parsed.data.password) return form ? back('mismatch') : fail('Parollar bir xil emas');
  try {
    const r = await createFirstAdmin(parsed.data.username, parsed.data.password, ip, req.headers.get('user-agent') || '');
    if (!r.ok) return form ? back(r.error.includes('allaqachon') ? 'exists' : 'weak') : fail(r.error, 400);
    await setSessionCookie(r.token);
    return form ? NextResponse.redirect(new URL('/admin', req.url), 303) : json({ ok: true });
  } catch (e) {
    console.error('[setup]', e);
    if (form) return back('server');
    return fail(isConfigError(e) ? `Server sozlanmagan: ${(e as Error).message}` : 'Serverda xatolik. Qayta urinib ko\'ring.', 503);
  }
}

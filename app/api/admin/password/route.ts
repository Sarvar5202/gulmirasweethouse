import { z } from 'zod';
import { adminRoute } from '@/lib/api';
import { changePassword } from '@/lib/auth';
import { audit } from '@/lib/settings';
import { fail, json, rateLimit } from '@/lib/security';

const body = z.object({ current: z.string().max(128), next: z.string().max(128) });

export const POST = adminRoute(async (req, s) => {
  if (!rateLimit(`pw:${s.adminId}`, 5, 15 * 60_000).ok) return fail('Juda ko\'p urinish, keyinroq qayta urinib ko\'ring', 429);
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Maydonlarni to\'ldiring');
  const err = await changePassword(s, parsed.data.current, parsed.data.next);
  if (err) return fail(err);
  await audit('password_changed', s.username, s.ip);
  return json({ ok: true });
});

import { adminRoute } from '@/lib/api';
import { logout } from '@/lib/auth';
import { json } from '@/lib/security';

export const POST = adminRoute(async () => {
  await logout();
  return json({ ok: true });
});

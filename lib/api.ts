import 'server-only';
import type { NextRequest } from 'next/server';
import { getSession, type Session } from './auth';
import { isConfigError } from './db';
import { assertSameOrigin, clientIp, fail, rateLimit } from './security';

type Ctx<P> = { params: Promise<P> };
type Handler<P> = (req: NextRequest, s: Session & { ip: string }, params: P) => Promise<Response> | Response;

/**
 * Admin API qo'riqchisi:
 *  - o'zgartiruvchi so'rovlarda CSRF/Origin tekshiruvi
 *  - sessiya tekshiruvi
 *  - IP bo'yicha so'rov chegarasi
 *  - kutilmagan xatoda ichki tafsilot oshkor qilinmaydi
 */
export function adminRoute<P = Record<string, never>>(handler: Handler<P>) {
  return async (req: NextRequest, ctx: Ctx<P>) => {
    try {
      const ip = clientIp(req.headers);
      if (!rateLimit(`admin:${ip}`, 240, 60_000).ok) return fail('Juda ko\'p so\'rov. Biroz kuting.', 429);
      if (req.method !== 'GET') {
        const bad = assertSameOrigin(req);
        if (bad) return bad;
      }
      const s = await getSession();
      if (!s) return fail('Avval tizimga kiring', 401);
      return await handler(req, { ...s, ip }, await ctx.params);
    } catch (e) {
      console.error('[admin-api]', e);
      if (isConfigError(e)) return fail(`Server sozlanmagan: ${e.message}`, 503);
      return fail('Serverda xatolik. Qayta urinib ko\'ring.', 500);
    }
  };
}

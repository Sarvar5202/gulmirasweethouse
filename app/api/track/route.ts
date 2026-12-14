import type { NextRequest } from 'next/server';
import { track } from '@/lib/analytics';
import { clientIp, rateLimit } from '@/lib/security';

// Anonim statistika: sahifa ko'rildi, narx bosildi, Telegram/Instagramga o'tildi, "hozir saytda" ping.
export async function POST(req: NextRequest) {
  const ip = clientIp(req.headers);
  if (!rateLimit(`track:${ip}`, 90, 60_000).ok) return new Response(null, { status: 204 });
  const raw = await req.text().catch(() => '');
  if (raw.length > 2048) return new Response(null, { status: 204 });
  try {
    const body = JSON.parse(raw);
    if (body && typeof body === 'object' && typeof body.t === 'string') {
      await track(body, ip, req.headers.get('user-agent') || '', req.headers.get('host'));
    }
  } catch (e) {
    if (!(e instanceof SyntaxError)) console.warn('[track]', e);
  }
  return new Response(null, { status: 204 });
}

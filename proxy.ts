import { NextResponse, type NextRequest } from 'next/server';

/**
 * Har bir sahifa so'rovida:
 *  - yangi nonce bilan qattiq Content-Security-Policy (XSS'dan himoya)
 *  - /admin sahifalariga cookie'siz kirilsa — login sahifasiga yo'naltirish
 *    (haqiqiy sessiya tekshiruvi serverda, bazada bajariladi)
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/admin') && pathname !== '/admin/login' && !req.cookies.has('gsh_session')) {
    return NextResponse.redirect(new URL('/admin/login', req.url));
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const dev = process.env.NODE_ENV === 'development';
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' blob: data: https://*.public.blob.vercel-storage.com",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(process.env.COOKIE_SECURE === 'true' ? ['upgrade-insecure-requests'] : [])
  ].join('; ');

  const headers = new Headers(req.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const res = NextResponse.next({ request: { headers } });
  res.headers.set('Content-Security-Policy', csp);
  return res;
}

export const config = {
  matcher: [
    {
      source: '/((?!api|uploads|_next/static|_next/image|img/|icon.png|apple-icon.png|robots.txt).*)',
      missing: [
        { type: 'header', key: 'next-router-prefetch' },
        { type: 'header', key: 'purpose', value: 'prefetch' }
      ]
    }
  ]
};

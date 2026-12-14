import 'server-only';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Mijoz IP manzili. Next o'zi socket IP'ni x-forwarded-for oxiriga qo'shadi;
 * nginx kabi proksi orqasida bo'lsa (TRUST_PROXY=1) — undan oldingisini olamiz.
 * Chap tomondagi qiymatlarga ishonilmaydi (ularni mijoz soxtalashtirishi mumkin).
 */
export function clientIp(headers: Headers): string {
  const hops = Number(process.env.TRUST_PROXY || 0);
  const list = (headers.get('x-forwarded-for') || '').split(',').map((s) => s.trim()).filter(Boolean);
  return list[Math.max(0, list.length - 1 - hops)] || '0.0.0.0';
}

/* ---------- Rate limit (xotirada, sliding window) ---------- */
type Bucket = { hits: number[] };
const g = globalThis as unknown as { __gshRl?: Map<string, Bucket> };
const buckets: Map<string, Bucket> = g.__gshRl ?? (g.__gshRl = new Map<string, Bucket>());

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const b = buckets.get(key) ?? { hits: [] };
  b.hits = b.hits.filter((t) => now - t < windowMs);
  if (b.hits.length >= limit) {
    buckets.set(key, b);
    return { ok: false, retryAfter: Math.ceil((windowMs - (now - b.hits[0])) / 1000) };
  }
  b.hits.push(now);
  buckets.set(key, b);
  if (buckets.size > 20_000) {
    for (const [k, v] of buckets) if (!v.hits.length || now - v.hits[v.hits.length - 1] > 3_600_000) buckets.delete(k);
  }
  return { ok: true, retryAfter: 0 };
}

/**
 * CSRF himoyasi: o'zgartiruvchi admin so'rovlari
 *  - faqat shu saytning o'zidan (Origin === Host) kelishi,
 *  - maxsus `X-Requested-With` sarlavhasi bilan bo'lishi shart (boshqa sayt buni CORS'siz yubora olmaydi).
 * Cookie ham SameSite=Strict.
 */
export function assertSameOrigin(req: NextRequest): NextResponse | null {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  let ok = req.headers.get('x-requested-with') === 'gsh-admin';
  if (ok && origin) {
    try { ok = new URL(origin).host === host; } catch { ok = false; }
  }
  if (!ok) return NextResponse.json({ error: 'Ruxsat etilmagan so\'rov' }, { status: 403 });
  return null;
}

/** JS'siz oddiy forma yuborilganda: Origin (bo'lmasa Referer) aynan shu sayt bo'lishi shart. SameSite=Strict cookie bilan birga. */
export function isSameOriginForm(req: NextRequest): boolean {
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  const src = req.headers.get('origin') || req.headers.get('referer');
  if (!src || !host) return false;
  try { return new URL(src).host === host; } catch { return false; }
}

/** So'rov oddiy HTML forma (JS'siz) orqali keldimi */
export const isFormPost = (req: NextRequest) => /application\/x-www-form-urlencoded|multipart\/form-data/.test(req.headers.get('content-type') || '');

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

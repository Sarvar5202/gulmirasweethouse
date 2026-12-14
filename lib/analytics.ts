import 'server-only';
import crypto from 'node:crypto';
import { db } from './db';
import { config } from './config';

const sql = () => db.$client;
const DAY = 86_400_000;
export const EVENT_TYPES = ['view', 'price', 'telegram', 'instagram'] as const;
export type EventType = (typeof EVENT_TYPES)[number];
const BOT_RE = /bot|crawl|spider|slurp|facebookexternalhit|preview|monitor|headless|lighthouse|curl|wget|python|axios|node-fetch|go-http/i;

/** Anonim tashrifchi IDsi: kunlik tuz + IP + brauzer xeshi. IP bazaga yozilmaydi. */
function visitorId(ip: string, ua: string) {
  const day = Math.floor((Date.now() + config.tzOffsetMs) / DAY);
  return crypto.createHash('sha256').update(`${config.analyticsSalt}|${day}|${ip}|${ua}`).digest('base64url').slice(0, 22);
}
const deviceOf = (ua: string) => (/ipad|tablet/i.test(ua) ? 'Planshet' : /mobi|android|iphone/i.test(ua) ? 'Telefon' : 'Kompyuter');

function sourceOf(ref: string, host: string | null): string {
  if (!ref) return 'To\'g\'ridan-to\'g\'ri';
  let h: string;
  try { h = new URL(ref).hostname.toLowerCase(); } catch { return 'Boshqa'; }
  if (host && h === host.split(':')[0]) return 'Ichki';
  if (/(^|\.)t\.me$|telegram/.test(h)) return 'Telegram';
  if (/instagram/.test(h)) return 'Instagram';
  if (/google\./.test(h)) return 'Google';
  if (/yandex\./.test(h)) return 'Yandex';
  if (/facebook|(^|\.)fb\./.test(h)) return 'Facebook';
  if (/tiktok/.test(h)) return 'TikTok';
  return 'Boshqa saytlar';
}

/* "Hozir saytda" — xotirada; sahifa har 30 soniyada ping yuboradi */
const g = globalThis as unknown as { __gshLive?: Map<string, number> };
const live = g.__gshLive ?? (g.__gshLive = new Map());
export function liveCount() {
  const cut = Date.now() - 75_000;
  let n = 0;
  for (const [k, t] of live) { if (t < cut) live.delete(k); else n++; }
  return n;
}

export function track(input: { t: string; c?: unknown; r?: unknown }, ip: string, ua: string, host: string | null) {
  if (!ua || BOT_RE.test(ua)) return;
  const v = visitorId(ip, ua);
  live.set(v, Date.now());
  if (!(EVENT_TYPES as readonly string[]).includes(input.t)) return;
  let cake: number | null = null;
  const n = Number(input.c);
  if (Number.isInteger(n) && n > 0 && sql().prepare('SELECT 1 FROM cakes WHERE id = ?').get(n)) cake = n;
  const source = input.t === 'view' ? sourceOf(typeof input.r === 'string' ? input.r.slice(0, 500) : '', host) : null;
  sql().prepare('INSERT INTO events(ts, type, visitor, cake_id, source, device) VALUES (?,?,?,?,?,?)')
    .run(Date.now(), input.t, v, cake, source, deviceOf(ua));
}

/* ---------- Hisobotlar ---------- */
export type Range = 'day' | 'week' | 'month' | 'year';
const local = (ts: number) => new Date(ts + config.tzOffsetMs);
const fromLocal = (y: number, m: number, d: number) => Date.UTC(y, m, d) - config.tzOffsetMs;
const MONTHS = ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'];
const WEEKDAYS = ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'];

function buckets(range: Range) {
  const t = local(Date.now());
  const y = t.getUTCFullYear(), m = t.getUTCMonth(), d = t.getUTCDate();
  const out: { from: number; to: number; label: string }[] = [];
  if (range === 'day') {
    const start = fromLocal(y, m, d);
    for (let h = 0; h < 24; h++) out.push({ from: start + h * 3_600_000, to: start + (h + 1) * 3_600_000, label: `${String(h).padStart(2, '0')}:00` });
  } else if (range === 'year') {
    for (let i = 11; i >= 0; i--) {
      const from = fromLocal(y, m - i, 1);
      out.push({ from, to: fromLocal(y, m - i + 1, 1), label: MONTHS[local(from).getUTCMonth()] });
    }
  } else {
    const n = range === 'week' ? 7 : 30;
    const today = fromLocal(y, m, d);
    for (let i = n - 1; i >= 0; i--) {
      const from = today - i * DAY, lt = local(from);
      out.push({ from, to: from + DAY, label: range === 'week' ? `${WEEKDAYS[lt.getUTCDay()]} ${lt.getUTCDate()}` : `${lt.getUTCDate()}.${String(lt.getUTCMonth() + 1).padStart(2, '0')}` });
    }
  }
  return out;
}

function totals(from: number, to: number) {
  const r = sql().prepare(`
    SELECT COUNT(DISTINCT CASE WHEN type='view' THEN visitor END) AS visitors,
           COALESCE(SUM(type='view'),0) AS views, COALESCE(SUM(type='price'),0) AS price,
           COALESCE(SUM(type='telegram'),0) AS telegram, COALESCE(SUM(type='instagram'),0) AS instagram,
           COUNT(DISTINCT CASE WHEN type='telegram' THEN visitor END) AS tgVisitors
    FROM events WHERE ts >= ? AND ts < ?`).get(from, to) as {
    visitors: number; views: number; price: number; telegram: number; instagram: number; tgVisitors: number;
  };
  return { ...r, conversion: r.visitors ? Math.round((r.tgVisitors / r.visitors) * 1000) / 10 : 0 };
}
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : a ? 100 : 0);

export function stats(range: Range) {
  const bs = buckets(range);
  const from = bs[0].from, to = bs[bs.length - 1].to, span = to - from;
  const rows = sql().prepare(`SELECT ts, type, visitor FROM events WHERE ts >= ? AND ts < ? AND type IN ('view','telegram','price') ORDER BY ts`)
    .all(from, to) as { ts: number; type: string; visitor: string }[];
  const pts = bs.map(() => ({ v: new Set<string>(), tg: 0, price: 0 }));
  let i = 0;
  for (const e of rows) {
    while (i < bs.length - 1 && e.ts >= bs[i].to) i++;
    if (e.type === 'view') pts[i].v.add(e.visitor); else if (e.type === 'telegram') pts[i].tg++; else pts[i].price++;
  }
  const cur = totals(from, to), prev = totals(from - span, from);
  const group = (col: 'source' | 'device') => sql().prepare(`
    SELECT ${col} AS name, COUNT(DISTINCT visitor) AS value FROM events
    WHERE type='view' AND ts >= ? AND ts < ? AND ${col} IS NOT NULL GROUP BY ${col} ORDER BY value DESC LIMIT 8`).all(from, to) as { name: string; value: number }[];
  const byCake = sql().prepare(`
    SELECT c.id, c.name, COALESCE(SUM(e.type='price'),0) AS price, COALESCE(SUM(e.type='telegram'),0) AS telegram
    FROM cakes c LEFT JOIN events e ON e.cake_id = c.id AND e.ts >= ? AND e.ts < ?
    GROUP BY c.id ORDER BY price DESC, c.sort ASC LIMIT 12`).all(from, to) as { id: number; name: string; price: number; telegram: number }[];

  return {
    range,
    generatedAt: Date.now(),
    live: liveCount(),
    series: bs.map((b, k) => ({ label: b.label, visitors: pts[k].v.size, telegram: pts[k].tg, price: pts[k].price })),
    totals: cur,
    delta: { visitors: pct(cur.visitors, prev.visitors), price: pct(cur.price, prev.price), telegram: pct(cur.telegram, prev.telegram), conversion: Math.round((cur.conversion - prev.conversion) * 10) / 10 },
    byCake,
    sources: group('source').filter((s) => s.name !== 'Ichki'),
    devices: group('device')
  };
}
export type Stats = ReturnType<typeof stats>;

export function pruneEvents() {
  sql().prepare('DELETE FROM events WHERE ts < ?').run(Date.now() - 730 * DAY);
}

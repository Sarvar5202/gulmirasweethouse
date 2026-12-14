import 'server-only';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

export const ROOT = process.cwd();
export const DATA_DIR = path.join(ROOT, 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

/** Vercel (yoki boshqa serverless) — fayl tizimi faqat o'qish uchun, hamma narsa bulutda saqlanadi */
export const IS_VERCEL = !!process.env.VERCEL;
/** Baza bulutda (Turso) — aks holda lokal data/site.db fayli */
export const CLOUD_DB = !!process.env.TURSO_DATABASE_URL;
/** Rasmlar bulutda (Vercel Blob) — aks holda lokal data/uploads papkasi */
export const CLOUD_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;

/**
 * Lokal kompyuterda: .env bo'lmasa — xavfsiz tasodifiy qiymatlar bilan yaratadi.
 * Vercel'da hech qanday fayl yozilmaydi: sozlamalar Vercel → Settings → Environment Variables dan olinadi.
 */
export function ensureEnv() {
  if (IS_VERCEL) return;
  const file = path.join(ROOT, '.env');
  if (fs.existsSync(file)) return;
  const values = {
    ADMIN_USERNAME: 'admin',
    ADMIN_PASSWORD: crypto.randomBytes(12).toString('base64url') + '7a',
    ANALYTICS_SALT: crypto.randomBytes(32).toString('hex'),
    COOKIE_SECURE: 'false'
  };
  const body = [
    '# Gulmira Sweet House — maxfiy sozlamalar (hech kimga bermang!)',
    '# Admin birinchi ishga tushishda shu login/parol bilan yaratiladi.',
    '# Kirgach, parolni admin paneldagi "Xavfsizlik" bo\'limida almashtiring.',
    ...Object.entries(values).map(([k, v]) => `${k}=${v}`),
    ''
  ].join('\n');
  try {
    fs.writeFileSync(file, body, { mode: 0o600 });
    console.log('[gsh] .env yaratildi — admin paroli shu faylda (ADMIN_PASSWORD).');
  } catch (e) {
    console.warn('[gsh] .env yozib bo\'lmadi (faqat o\'qish uchun fayl tizimi?)', (e as Error).message);
  }
  for (const [k, v] of Object.entries(values)) process.env[k] ??= v;
}

const clean = (v?: string) => (v ?? '').trim().replace(/^(["'])(.*)\1$/, '$2').trim();

export const config = {
  // Vercel panelida tasodifan qo'shilgan bo'sh joy yoki qo'shtirnoq login'ni buzmasin
  get adminUsername() { return clean(process.env.ADMIN_USERNAME) || 'admin'; },
  get adminPassword() { return clean(process.env.ADMIN_PASSWORD); },
  get analyticsSalt() { return process.env.ANALYTICS_SALT || process.env.TURSO_AUTH_TOKEN?.slice(-32) || 'gsh-default-salt'; },
  // Vercel doim HTTPS — cookie faqat HTTPS orqali yuboriladi
  get cookieSecure() { return process.env.COOKIE_SECURE ? process.env.COOKIE_SECURE === 'true' : IS_VERCEL; },
  tzOffsetMs: 5 * 60 * 60 * 1000, // Toshkent, UTC+5
  sessionIdleMs: 60 * 60 * 1000, // 1 soat harakatsizlik
  sessionMaxMs: 7 * 24 * 60 * 60 * 1000, // eng ko'pi 7 kun
  // Vercel bitta so'rovni 4.5 MB gacha qabul qiladi
  get maxUploadBytes() { return IS_VERCEL ? 4 * 1024 * 1024 : 15 * 1024 * 1024; }
};

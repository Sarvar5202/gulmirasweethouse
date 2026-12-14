import 'server-only';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';

export const ROOT = process.cwd();
export const DATA_DIR = path.join(ROOT, 'data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const SEED_DIR = path.join(ROOT, 'seed');

/**
 * .env bo'lmasa — xavfsiz tasodifiy qiymatlar bilan yaratadi va process.env ga yuklaydi.
 * Shunday qilib birinchi `npm run dev` / `npm start` hech qanday sozlashsiz ishlaydi.
 */
export function ensureEnv() {
  const file = path.join(ROOT, '.env');
  if (!fs.existsSync(file)) {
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
    fs.writeFileSync(file, body, { mode: 0o600 });
    for (const [k, v] of Object.entries(values)) process.env[k] ??= v;
    console.log('[gsh] .env yaratildi — admin paroli shu faylda (ADMIN_PASSWORD).');
  }
}

export const config = {
  get adminUsername() { return process.env.ADMIN_USERNAME || 'admin'; },
  get adminPassword() { return process.env.ADMIN_PASSWORD || ''; },
  get analyticsSalt() { return process.env.ANALYTICS_SALT || 'gsh-default-salt'; },
  get cookieSecure() { return process.env.COOKIE_SECURE === 'true'; },
  tzOffsetMs: 5 * 60 * 60 * 1000, // Toshkent, UTC+5
  sessionIdleMs: 60 * 60 * 1000, // 1 soat harakatsizlik
  sessionMaxMs: 7 * 24 * 60 * 60 * 1000, // eng ko'pi 7 kun
  maxUploadBytes: 15 * 1024 * 1024
};

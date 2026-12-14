import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { put, del } from '@vercel/blob';
import { CLOUD_BLOB, CLOUD_DB, IS_VERCEL, UPLOAD_DIR } from './config';
import { getDb } from './db';

/** Rasm bazada saqlanadimi: Vercel'da (yoki Turso'da) Blob ulanmagan bo'lsa — ha. Qo'shimcha sozlash shart emas. */
const IMAGES_IN_DB = !CLOUD_BLOB && (IS_VERCEL || CLOUD_DB);

sharp.cache(false);
sharp.concurrency(2);

const ALLOWED = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'heif', 'tiff']);
/** Lokal fayl nomi: faqat tasodifiy hex + .webp — papkadan tashqariga chiqib bo'lmaydi */
export const SAFE_FILE = /^[a-f0-9]{24}(_sm)?\.webp$/;
/** Vercel Blob manzili: faqat o'zimizning omborimiz */
const BLOB_URL = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/cakes\/[a-f0-9]{24}(_sm)?\.webp$/;

/** Bazadagi qiymatdan brauzer uchun manzil: lokal fayl, bulut URL yoki public/ dagi rasm */
export function imageUrl(stored: string | null): string | null {
  if (!stored) return null;
  if (SAFE_FILE.test(stored)) return `/uploads/${stored}`;
  if (BLOB_URL.test(stored) || stored.startsWith('/seed/')) return stored;
  return null;
}

async function save(name: string, data: Buffer): Promise<string> {
  if (CLOUD_BLOB) {
    const r = await put(`cakes/${name}`, data, {
      access: 'public', contentType: 'image/webp', addRandomSuffix: false, allowOverwrite: false, cacheControlMaxAge: 31536000
    });
    return r.url;
  }
  if (IMAGES_IN_DB) {
    await (await getDb()).$client.execute({ sql: 'INSERT INTO images(name, data, created_at) VALUES (?, ?, ?)', args: [name, data, Date.now()] });
    return name;
  }
  await fs.writeFile(path.join(UPLOAD_DIR, name), data);
  return name;
}

/**
 * Yuklangan rasmni xavfsiz qayta ishlaydi:
 *  1. Fayl haqiqatan rasm ekanini sharp orqali tekshiradi (soxta/zararli fayl rad etiladi).
 *  2. Telefon burilishini to'g'rilaydi, EXIF/GPS'ni olib tashlaydi (qayta kodlash orqali).
 *  3. WebP: 1600px (katta) va 720px (kartochka) nusxalar, tasodifiy nom bilan.
 *  4. Saqlaydi: Vercel'da — Vercel Blob (doimiy), kompyuterda — data/uploads.
 */
export async function processImage(input: Buffer) {
  const opts = { failOn: 'error' as const, limitInputPixels: 60_000_000 };
  const meta = await sharp(input, opts).metadata().catch(() => null);
  if (!meta?.width || !meta.height || !meta.format || !ALLOWED.has(meta.format)) throw new Error('UNSUPPORTED_IMAGE');

  const id = crypto.randomBytes(12).toString('hex');
  const base = sharp(input, opts).rotate();
  const [big, small] = await Promise.all([
    base.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true }).webp({ quality: 82, effort: 4 }).toBuffer(),
    base.clone().resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true }).webp({ quality: 78, effort: 4 }).toBuffer()
  ]);
  const [image, thumb] = await Promise.all([save(`${id}.webp`, big), save(`${id}_sm.webp`, small)]);
  return { image, thumb };
}

export async function removeImage(stored?: string | null) {
  if (!stored) return;
  if (SAFE_FILE.test(stored)) {
    if (IMAGES_IN_DB) await (await getDb()).$client.execute({ sql: 'DELETE FROM images WHERE name = ?', args: [stored] }).catch(() => {});
    else await fs.unlink(path.join(UPLOAD_DIR, stored)).catch(() => {});
  }
  else if (BLOB_URL.test(stored) && CLOUD_BLOB) await del(stored).catch((e) => console.warn('[blob] o\'chirib bo\'lmadi', e));
}

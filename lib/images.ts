import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { UPLOAD_DIR } from './config';

sharp.cache(false);
sharp.concurrency(2);

const ALLOWED = new Set(['jpeg', 'png', 'webp', 'gif', 'avif', 'heif', 'tiff']);
export const SAFE_FILE = /^[a-f0-9]{24}(_sm)?\.webp$/;

/**
 * Yuklangan rasmni xavfsiz qayta ishlaydi:
 *  1. Fayl haqiqatan rasm ekanini sharp orqali tekshiradi (soxta/zararli fayl rad etiladi).
 *  2. Telefon burilishini to'g'rilaydi, EXIF/GPS'ni olib tashlaydi (qayta kodlash orqali).
 *  3. WebP: 1600px (katta) va 640px (kartochka) nusxalar, tasodifiy nom bilan.
 */
export async function processImage(input: Buffer) {
  const opts = { failOn: 'error' as const, limitInputPixels: 60_000_000 };
  const meta = await sharp(input, opts).metadata();
  if (!meta.width || !meta.height || !meta.format || !ALLOWED.has(meta.format)) throw new Error('UNSUPPORTED_IMAGE');

  const id = crypto.randomBytes(12).toString('hex');
  const image = `${id}.webp`;
  const thumb = `${id}_sm.webp`;
  const base = sharp(input, opts).rotate();
  await Promise.all([
    base.clone().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82, effort: 4 }).toFile(path.join(UPLOAD_DIR, image)),
    base.clone().resize({ width: 720, height: 720, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 78, effort: 4 }).toFile(path.join(UPLOAD_DIR, thumb))
  ]);
  return { image, thumb };
}

export async function removeImage(name?: string | null) {
  if (!name || !SAFE_FILE.test(name)) return;
  await fs.unlink(path.join(UPLOAD_DIR, name)).catch(() => {});
}

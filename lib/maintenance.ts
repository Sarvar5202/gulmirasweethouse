import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getDb, query } from './db';
import { CLOUD_DB, CLOUD_BLOB, DATA_DIR, IS_VERCEL, UPLOAD_DIR } from './config';
import { SAFE_FILE } from './images';

const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const KEEP_BACKUPS = 30;

/**
 * Lokal bazaning zaxira nusxasi: data/backups/site-YYYY-MM-DD.db (oxirgi 30 kun).
 * Turso'da kerak emas — Turso o'zi avtomatik zaxira oladi.
 */
export async function backupDatabase() {
  if (CLOUD_DB) return;
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const day = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  const file = path.join(BACKUP_DIR, `site-${day}.db`);
  await fs.rm(file, { force: true });
  const db = await getDb();
  await db.$client.execute({ sql: 'VACUUM INTO ?', args: [file] });
  const all = (await fs.readdir(BACKUP_DIR)).filter((f) => /^site-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) await fs.unlink(path.join(BACKUP_DIR, old)).catch(() => {});
}

/** Lokal: hech bir tortga tegishli bo'lmagan "yetim" rasm fayllarini o'chiradi (1 soatdan eskilarini). */
export async function removeOrphanImages() {
  if (CLOUD_BLOB) return;
  // Bazadagi rasmlar (Vercel): hech bir tortga tegishli bo'lmagan, 1 soatdan eski yozuvlar
  await query(`DELETE FROM images WHERE created_at < ? AND name NOT IN
    (SELECT image FROM cakes WHERE image IS NOT NULL UNION SELECT thumb FROM cakes WHERE thumb IS NOT NULL)`, [Date.now() - 3_600_000]);
  // Disk faqat lokal baza bilan birga "bizniki": bulut bazasi diskdagi fayllarni bilmaydi — tegmaymiz
  if (IS_VERCEL || CLOUD_DB) return;
  const used = new Set<string>();
  for (const r of await query<{ image: string | null; thumb: string | null }>('SELECT image, thumb FROM cakes')) {
    if (r.image) used.add(r.image);
    if (r.thumb) used.add(r.thumb);
  }
  const cutoff = Date.now() - 3_600_000;
  for (const f of await fs.readdir(UPLOAD_DIR).catch(() => [] as string[])) {
    if (!SAFE_FILE.test(f) || used.has(f)) continue;
    const p = path.join(UPLOAD_DIR, f);
    const st = await fs.stat(p).catch(() => null);
    if (st && st.mtimeMs < cutoff) await fs.unlink(p).catch(() => {});
  }
}

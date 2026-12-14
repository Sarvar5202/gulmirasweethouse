import 'server-only';
import fs from 'node:fs/promises';
import path from 'node:path';
import { db } from './db';
import { DATA_DIR, UPLOAD_DIR } from './config';
import { SAFE_FILE } from './images';

const BACKUP_DIR = path.join(DATA_DIR, 'backups');
const KEEP_BACKUPS = 30;

/**
 * Bazaning zaxira nusxasi: data/backups/site-YYYY-MM-DD.db
 * Kuniga bittadan, oxirgi 30 kun saqlanadi. Biror narsa buzilsa — shu fayldan tiklanadi.
 */
export async function backupDatabase() {
  await fs.mkdir(BACKUP_DIR, { recursive: true });
  const day = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  const file = path.join(BACKUP_DIR, `site-${day}.db`);
  await db.$client.backup(file);
  const all = (await fs.readdir(BACKUP_DIR)).filter((f) => /^site-\d{4}-\d{2}-\d{2}\.db$/.test(f)).sort();
  for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) await fs.unlink(path.join(BACKUP_DIR, old)).catch(() => {});
}

/**
 * Hech bir tortga tegishli bo'lmagan "yetim" rasm fayllarini o'chiradi
 * (masalan, yuklash o'rtasida server o'chib qolgan bo'lsa).
 * Yangi yuklanayotgan faylga tegmaslik uchun faqat 1 soatdan eski fayllar.
 */
export async function removeOrphanImages() {
  const used = new Set<string>();
  for (const r of db.$client.prepare('SELECT image, thumb FROM cakes').all() as { image: string | null; thumb: string | null }[]) {
    if (r.image) used.add(r.image);
    if (r.thumb) used.add(r.thumb);
  }
  const cutoff = Date.now() - 3_600_000;
  for (const f of await fs.readdir(UPLOAD_DIR)) {
    if (!SAFE_FILE.test(f) || used.has(f)) continue;
    const p = path.join(UPLOAD_DIR, f);
    const st = await fs.stat(p).catch(() => null);
    if (st && st.mtimeMs < cutoff) await fs.unlink(p).catch(() => {});
  }
}

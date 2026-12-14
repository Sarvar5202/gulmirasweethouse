import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_DIR } from '@/lib/config';
import { query } from '@/lib/db';
import { SAFE_FILE } from '@/lib/images';

const headers = {
  'Content-Type': 'image/webp',
  // Nom tasodifiy va o'zgarmaydi — brauzer ham, Vercel CDN ham bir yilga keshlaydi (bazaga qayta murojaat yo'q)
  'Cache-Control': 'public, max-age=31536000, s-maxage=31536000, immutable',
  'X-Content-Type-Options': 'nosniff',
  'Content-Security-Policy': "default-src 'none'"
};

// Yuklangan rasmlarni beradi: avval diskdan (kompyuter), bo'lmasa bazadan (Vercel). Faqat tasodifiy nomli .webp.
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  if (!SAFE_FILE.test(file)) return new Response('Topilmadi', { status: 404 });
  const disk = await fs.readFile(path.join(UPLOAD_DIR, file)).catch(() => null);
  if (disk) return new Response(new Uint8Array(disk), { headers });
  try {
    const [row] = await query<{ data: ArrayBuffer | Uint8Array }>('SELECT data FROM images WHERE name = ?', [file]);
    if (row?.data) return new Response(new Uint8Array(row.data instanceof Uint8Array ? row.data : new Uint8Array(row.data)), { headers });
  } catch (e) {
    console.error('[uploads]', e);
  }
  return new Response('Topilmadi', { status: 404, headers: { 'Cache-Control': 'no-store' } });
}

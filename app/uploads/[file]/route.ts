import fs from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_DIR } from '@/lib/config';
import { SAFE_FILE } from '@/lib/images';

// Yuklangan rasmlarni beradi. Faqat tasodifiy nomli .webp fayllar — papkadan tashqariga chiqib bo'lmaydi.
export async function GET(_req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  if (!SAFE_FILE.test(file)) return new Response('Topilmadi', { status: 404 });
  try {
    const buf = await fs.readFile(path.join(UPLOAD_DIR, file));
    return new Response(new Uint8Array(buf), {
      headers: {
        'Content-Type': 'image/webp',
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'"
      }
    });
  } catch {
    return new Response('Topilmadi', { status: 404 });
  }
}

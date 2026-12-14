import 'server-only';
import { asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { getDb, schema } from './db';
import type { Cake } from './db/schema';
import { imageUrl, processImage } from './images';
import { config } from './config';

export type CakeDTO = {
  id: number; name: string; description: string; tag: string;
  price: number | null; priceUnit: string; image: string | null; thumb: string | null;
  visible: boolean; sort: number;
};

export const toDTO = (c: Cake): CakeDTO => ({
  id: c.id, name: c.name, description: c.description, tag: c.tag, price: c.price, priceUnit: c.priceUnit,
  image: imageUrl(c.image), thumb: imageUrl(c.thumb) ?? imageUrl(c.image),
  visible: c.visible, sort: c.sort
});

export async function listCakes(onlyVisible = false) {
  const db = await getDb();
  const q = onlyVisible ? db.select().from(schema.cakes).where(eq(schema.cakes.visible, true)) : db.select().from(schema.cakes);
  return (await q.orderBy(asc(schema.cakes.sort), asc(schema.cakes.id)).all()).map(toDTO);
}

export const getCake = async (id: number) => (await getDb()).select().from(schema.cakes).where(eq(schema.cakes.id, id)).get();

const text = (max: number) => z.string().trim().max(max).transform((s) => s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ''));

/** Forma maydonlarini tekshirish (Zod) */
export const cakeInput = z.object({
  name: text(80).pipe(z.string().min(1, 'Tort nomini yozing')),
  description: text(400).default(''),
  tag: text(30).default(''),
  priceUnit: text(30).default(''),
  price: z.string().default('').transform((s, ctx) => {
    const digits = s.replace(/[\s,.'’]/g, '');
    if (!digits) return null;
    const n = Number(digits);
    if (!Number.isInteger(n) || n < 0 || n > 1_000_000_000) {
      ctx.addIssue({ code: 'custom', message: 'Narx noto\'g\'ri (faqat raqam)' });
      return z.NEVER;
    }
    return n;
  }),
  visible: z.string().default('1').transform((v) => v !== '0' && v !== 'false')
});

export async function nextSort() {
  const r = await (await getDb()).select({ m: sql<number | null>`MAX(${schema.cakes.sort})` }).from(schema.cakes).get();
  return (r?.m ?? -1) + 1;
}

const SEED = [
  ['snickers', 'Snikers tort', 'Hit', 'Shokoladli biskvit, karamel va qovurilgan yeryong\'oq — sevimli Snikers ta\'mi.'],
  ['bento', 'Bento tort', 'Xohlagan dizayn', 'Kichkina, chiroyli tort — yozuv, rang va bezakni o\'zingiz tanlaysiz.'],
  ['mevali', 'Mevali tort', 'Yangi mevalar', 'Yengil krem va mavsumiy mevalar — hammasi yangi, hammasi tabiiy.'],
  ['chocoboom', 'Chocoboom', 'Shokolad', 'Uch xil shokolad va quyuq ganash — haqiqiy shokolad portlashi.'],
  ['cheesecake', 'Chizkeyk', 'Klassika', 'Mayin kremli chizkeyk, rezavor sous bilan.'],
  ['minitart', 'Minitart', 'Dasturxon uchun', 'Qarsildoq savatcha, krem va mevalar — mehmonlar uchun ideal.']
] as const;

/**
 * Birinchi ishga tushishda boshlang'ich 6 ta tort (keyin admin paneldan boshqariladi).
 * Rasmlar public/seed/ da — diskka yozish shart emas, Vercel'da ham ishlaydi.
 * "seeded" belgisi qo'yilgach hech qachon qayta qo'shilmaydi: o'chirilgan tort qaytib kelmaydi.
 */
export async function seedCakes() {
  const db = await getDb();
  const done = await db.select().from(schema.settings).where(eq(schema.settings.key, 'seeded')).get();
  if (done) return;
  const any = await db.select({ id: schema.cakes.id }).from(schema.cakes).limit(1).get();
  // Belgi qulf vazifasini ham bajaradi: bir vaqtda ishga tushgan serverlardan faqat bittasi qo'shadi
  const claimed = await db.insert(schema.settings).values({ key: 'seeded', value: '1' }).onConflictDoNothing().run();
  if (!claimed.rowsAffected || any) return;
  const now = Date.now();
  await db.insert(schema.cakes).values(SEED.map(([file, name, tag, description], sort) => ({
    name, tag, description, price: null, priceUnit: '', image: `/seed/${file}.jpg`, thumb: `/seed/${file}.jpg`,
    sort, visible: true, createdAt: now, updatedAt: now
  }))).run();
  console.log('[gsh] boshlang\'ich tortlar qo\'shildi');
}

/** Forma maydonlari + (ixtiyoriy) rasmni o'qiydi va tekshiradi */
export async function readCakeForm(req: Request) {
  const tooBig = `Rasm juda katta (${config.maxUploadBytes >> 20} MB dan oshmasin)`;
  const len = Number(req.headers.get('content-length') || 0);
  if (len > config.maxUploadBytes + 64 * 1024) return { error: tooBig } as const;
  let form: FormData;
  try { form = await req.formData(); } catch { return { error: 'Forma noto\'g\'ri yuborildi' } as const; }
  const str = (k: string) => (typeof form.get(k) === 'string' ? (form.get(k) as string) : undefined);
  const parsed = cakeInput.safeParse({
    name: str('name') ?? '', description: str('description'), tag: str('tag'),
    priceUnit: str('priceUnit'), price: str('price'), visible: str('visible')
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message || 'Ma\'lumot noto\'g\'ri' } as const;

  const file = form.get('image');
  let img: { image: string; thumb: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > config.maxUploadBytes) return { error: tooBig } as const;
    try {
      img = await processImage(Buffer.from(await file.arrayBuffer()));
    } catch (e) {
      if (e instanceof Error && e.message !== 'UNSUPPORTED_IMAGE') throw e; // ombor/sozlash xatosi — 500/503
      return { error: 'Bu fayl rasm emas yoki buzilgan. JPG, PNG yoki WEBP tanlang.' } as const;
    }
  }
  return { data: parsed.data, img } as const;
}

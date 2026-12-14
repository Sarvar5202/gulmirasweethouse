import { revalidatePath } from 'next/cache';
import { adminRoute } from '@/lib/api';
import { getDb, schema } from '@/lib/db';
import { getCake, listCakes, nextSort, readCakeForm, toDTO } from '@/lib/cakes';
import { removeImage } from '@/lib/images';
import { audit } from '@/lib/settings';
import { fail, json } from '@/lib/security';

export const GET = adminRoute(async () => json(await listCakes()));

export const POST = adminRoute(async (req, s) => {
  const r = await readCakeForm(req);
  if ('error' in r) return fail(r.error!);
  if (!r.img) return fail('Tort rasmini tanlang');
  const now = Date.now();
  let row;
  try {
    const db = await getDb();
    row = await db.insert(schema.cakes).values({ ...r.data, ...r.img, sort: await nextSort(), createdAt: now, updatedAt: now }).returning().get();
  } catch (e) {
    // Bazaga yozilmasa — yangi rasmlar ham qolmasin
    await removeImage(r.img.image); await removeImage(r.img.thumb);
    throw e;
  }
  await audit('cake_created', row.name, s.ip);
  revalidatePath('/');
  return json(toDTO(row), 201);
});

import { revalidatePath } from 'next/cache';
import { adminRoute } from '@/lib/api';
import { db, schema } from '@/lib/db';
import { getCake, listCakes, nextSort, readCakeForm, toDTO } from '@/lib/cakes';
import { removeImage } from '@/lib/images';
import { audit } from '@/lib/settings';
import { fail, json } from '@/lib/security';

export const GET = adminRoute(() => json(listCakes()));

export const POST = adminRoute(async (req, s) => {
  const r = await readCakeForm(req);
  if ('error' in r) return fail(r.error!);
  if (!r.img) return fail('Tort rasmini tanlang');
  const now = Date.now();
  let row;
  try {
    row = db.insert(schema.cakes).values({ ...r.data, ...r.img, sort: nextSort(), createdAt: now, updatedAt: now }).returning().get();
  } catch (e) {
    // Bazaga yozilmasa — diskdagi yangi rasmlar ham qolmasin
    await removeImage(r.img.image); await removeImage(r.img.thumb);
    throw e;
  }
  audit('cake_created', row.name, s.ip);
  revalidatePath('/');
  return json(toDTO(getCake(row.id)!), 201);
});

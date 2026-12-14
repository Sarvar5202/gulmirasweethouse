import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { adminRoute } from '@/lib/api';
import { getDb, schema } from '@/lib/db';
import { getCake, readCakeForm, toDTO } from '@/lib/cakes';
import { removeImage } from '@/lib/images';
import { audit } from '@/lib/settings';
import { fail, json } from '@/lib/security';

const idOf = (p: { id: string }) => {
  const n = Number(p.id);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export const PUT = adminRoute<{ id: string }>(async (req, s, params) => {
  const id = idOf(params);
  const old = id ? await getCake(id) : undefined;
  if (!id || !old) return fail('Tort topilmadi', 404);
  const r = await readCakeForm(req);
  const db = await getDb();
  if ('error' in r) return fail(r.error!);
  try {
    await db.update(schema.cakes).set({
      ...r.data,
      image: r.img?.image ?? old.image,
      thumb: r.img?.thumb ?? old.thumb,
      updatedAt: Date.now()
    }).where(eq(schema.cakes.id, id)).run();
  } catch (e) {
    if (r.img) { await removeImage(r.img.image); await removeImage(r.img.thumb); }
    throw e;
  }
  if (r.img) { await removeImage(old.image); await removeImage(old.thumb); }
  await audit('cake_updated', r.data.name, s.ip);
  revalidatePath('/');
  return json(toDTO((await getCake(id))!));
});

export const DELETE = adminRoute<{ id: string }>(async (_req, s, params) => {
  const id = idOf(params);
  const old = id ? await getCake(id) : undefined;
  if (!id || !old) return fail('Tort topilmadi', 404);
  const db = await getDb();
  await db.batch([
    db.update(schema.events).set({ cakeId: null }).where(eq(schema.events.cakeId, id)),
    db.delete(schema.cakes).where(eq(schema.cakes.id, id))
  ]);
  await removeImage(old.image);
  await removeImage(old.thumb);
  await audit('cake_deleted', old.name, s.ip);
  revalidatePath('/');
  return json({ ok: true });
});

import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { adminRoute } from '@/lib/api';
import { db, schema } from '@/lib/db';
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
  const old = id ? getCake(id) : undefined;
  if (!id || !old) return fail('Tort topilmadi', 404);
  const r = await readCakeForm(req);
  if ('error' in r) return fail(r.error!);
  try {
    db.update(schema.cakes).set({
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
  audit('cake_updated', r.data.name, s.ip);
  revalidatePath('/');
  return json(toDTO(getCake(id)!));
});

export const DELETE = adminRoute<{ id: string }>(async (_req, s, params) => {
  const id = idOf(params);
  const old = id ? getCake(id) : undefined;
  if (!id || !old) return fail('Tort topilmadi', 404);
  db.transaction((tx) => {
    tx.update(schema.events).set({ cakeId: null }).where(eq(schema.events.cakeId, id)).run();
    tx.delete(schema.cakes).where(eq(schema.cakes.id, id)).run();
  });
  await removeImage(old.image);
  await removeImage(old.thumb);
  audit('cake_deleted', old.name, s.ip);
  revalidatePath('/');
  return json({ ok: true });
});

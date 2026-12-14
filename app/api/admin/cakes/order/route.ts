import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { adminRoute } from '@/lib/api';
import { db, schema } from '@/lib/db';
import { fail, json } from '@/lib/security';

const body = z.object({ ids: z.array(z.number().int().positive()).max(500) });

export const POST = adminRoute(async (req) => {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail('Noto\'g\'ri tartib');
  db.transaction((tx) => {
    parsed.data.ids.forEach((id, i) => tx.update(schema.cakes).set({ sort: i }).where(eq(schema.cakes.id, id)).run());
  });
  revalidatePath('/');
  return json({ ok: true });
});

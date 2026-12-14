import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { adminRoute } from '@/lib/api';
import { audit, DEFAULT_SETTINGS, getSettings, saveSettings } from '@/lib/settings';
import { fail, json } from '@/lib/security';

const httpsUrl = (fallback: string, label: string) =>
  z.string().trim().max(300).transform((v, ctx) => {
    if (!v) return fallback;
    try {
      const u = new URL(v);
      if (u.protocol !== 'https:') throw new Error();
      return u.toString();
    } catch {
      ctx.addIssue({ code: 'custom', message: `${label} havolasi https:// bilan boshlanadigan to'g'ri manzil bo'lsin` });
      return z.NEVER;
    }
  });

const body = z.object({
  telegram: httpsUrl(DEFAULT_SETTINGS.telegram, 'Telegram'),
  instagram: httpsUrl(DEFAULT_SETTINGS.instagram, 'Instagram'),
  phone: z.string().trim().max(30).transform((v) => v.replace(/[^\d+\s()-]/g, '')),
  variety: z.string().trim().max(12).transform((v) => v || DEFAULT_SETTINGS.variety)
});

export const GET = adminRoute(async () => json(await getSettings()));

export const PUT = adminRoute(async (req, s) => {
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message || 'Ma\'lumot noto\'g\'ri');
  await saveSettings(parsed.data);
  await audit('settings_updated', null, s.ip);
  revalidatePath('/');
  return json(await getSettings());
});

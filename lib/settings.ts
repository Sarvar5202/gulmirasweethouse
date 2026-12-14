import 'server-only';
import { getDb, schema } from './db';

export const DEFAULT_SETTINGS = {
  telegram: 'https://t.me/GulmiraSweetHouse',
  instagram: 'https://www.instagram.com/gulmirasweethouse',
  phone: '',
  variety: '15+'
};
export type SiteSettings = typeof DEFAULT_SETTINGS;

export async function getSettings(): Promise<SiteSettings> {
  const db = await getDb();
  const rows = await db.select().from(schema.settings).all();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    telegram: map.telegram || DEFAULT_SETTINGS.telegram,
    instagram: map.instagram || DEFAULT_SETTINGS.instagram,
    phone: map.phone ?? DEFAULT_SETTINGS.phone,
    variety: map.variety || DEFAULT_SETTINGS.variety
  };
}

export async function saveSettings(values: SiteSettings) {
  const db = await getDb();
  await db.batch(
    Object.entries(values).map(([key, value]) =>
      db.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } })
    ) as [never, ...never[]]
  );
}

export async function audit(action: string, detail?: string | null, ip?: string | null) {
  try {
    const db = await getDb();
    await db.insert(schema.auditLog).values({ ts: Date.now(), action, detail: detail ?? null, ip: ip ?? null }).run();
  } catch (e) {
    console.warn('[audit]', e);
  }
}

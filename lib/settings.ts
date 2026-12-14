import 'server-only';
import { db, schema } from './db';

export const DEFAULT_SETTINGS = {
  telegram: 'https://t.me/GulmiraSweetHouse',
  instagram: 'https://www.instagram.com/gulmirasweethouse',
  phone: '',
  variety: '15+'
};
export type SiteSettings = typeof DEFAULT_SETTINGS;

export function getSettings(): SiteSettings {
  const rows = db.select().from(schema.settings).all();
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    telegram: map.telegram || DEFAULT_SETTINGS.telegram,
    instagram: map.instagram || DEFAULT_SETTINGS.instagram,
    phone: map.phone ?? DEFAULT_SETTINGS.phone,
    variety: map.variety || DEFAULT_SETTINGS.variety
  };
}

export function saveSettings(values: SiteSettings) {
  db.transaction((tx) => {
    for (const [key, value] of Object.entries(values)) {
      tx.insert(schema.settings).values({ key, value }).onConflictDoUpdate({ target: schema.settings.key, set: { value } }).run();
    }
  });
}

export function audit(action: string, detail?: string | null, ip?: string | null) {
  db.insert(schema.auditLog).values({ ts: Date.now(), action, detail: detail ?? null, ip: ip ?? null }).run();
}

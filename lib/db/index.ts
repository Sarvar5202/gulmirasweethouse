import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client, type InValue } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';
import { DATA_DIR, IS_VERCEL, ensureEnv } from '../config';

const BOOTSTRAP_SQL = `
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  failed_count INTEGER NOT NULL DEFAULT 0, locked_until INTEGER NOT NULL DEFAULT 0, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
  id_hash TEXT PRIMARY KEY, admin_id INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL, last_seen INTEGER NOT NULL, ip TEXT, ua TEXT);
CREATE TABLE IF NOT EXISTS cakes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, description TEXT NOT NULL DEFAULT '',
  tag TEXT NOT NULL DEFAULT '', price INTEGER, price_unit TEXT NOT NULL DEFAULT '', image TEXT, thumb TEXT,
  sort INTEGER NOT NULL DEFAULT 0, visible INTEGER NOT NULL DEFAULT 1, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, type TEXT NOT NULL, visitor TEXT NOT NULL,
  cake_id INTEGER, source TEXT, device TEXT);
CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);
CREATE INDEX IF NOT EXISTS idx_events_type_ts ON events(type, ts);
CREATE TABLE IF NOT EXISTS images (name TEXT PRIMARY KEY, data BLOB NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS live (visitor TEXT PRIMARY KEY, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT, ip TEXT);
`;

/** Bulut sozlanmagan (Vercel'da TURSO/BLOB yo'q) — foydalanuvchiga tushunarli xabar beriladi */
export class ConfigError extends Error {
  override name = 'ConfigError';
}
// Next.js bir nechta to'plam (bundle) yaratadi — instanceof ishonchsiz, nom bo'yicha tekshiramiz
export const isConfigError = (e: unknown): e is ConfigError => e instanceof Error && e.name === 'ConfigError';

type DB = LibSQLDatabase<typeof schema> & { $client: Client };
type State = { db: DB; ready: Promise<void> };

// Dev rejimida hot-reload bir nechta ulanish ochmasligi uchun globalda saqlaymiz
const g = globalThis as unknown as { __gshDb?: State };

/**
 * Baza:
 *  - TURSO_DATABASE_URL berilgan bo'lsa — bulutdagi Turso (Vercel uchun majburiy, ma'lumot hech qachon o'chmaydi)
 *  - aks holda — lokal data/site.db fayli (kompyuterda ishlatish uchun)
 */
function open(): State {
  ensureEnv();
  let url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    if (IS_VERCEL) {
      const err = new ConfigError('TURSO_DATABASE_URL sozlanmagan. Vercel → Storage → Turso ulang (README: "Vercel").');
      return { db: null as unknown as DB, ready: Promise.reject(err) };
    }
    fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });
    url = 'file:' + path.join(DATA_DIR, 'site.db').replace(/\\/g, '/');
  }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN, intMode: 'number' });
  const db = drizzle(client, { schema }) as DB;
  const ready = (async () => {
    if (url.startsWith('file:')) {
      // Lokal fayl: WAL + FULL sync — svet o'chsa ham saqlangan ma'lumot yo'qolmaydi
      await client.execute('PRAGMA journal_mode = WAL');
      await client.execute('PRAGMA synchronous = FULL');
      await client.execute('PRAGMA busy_timeout = 5000');
    }
    await client.execute('PRAGMA foreign_keys = ON');
    await client.executeMultiple(BOOTSTRAP_SQL);
  })();
  ready.catch(() => {}); // xato so'rov paytida ko'rsatiladi
  return { db, ready };
}

const state: State = g.__gshDb ?? (g.__gshDb = open());

/** Bazaga murojaat qilishdan oldin: jadvallar tayyor bo'lishini kutadi */
export async function getDb(): Promise<DB> {
  await state.ready;
  return state.db;
}

/** Xom SQL — natija oddiy obyektlar ro'yxati */
export async function query<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const db = await getDb();
  const r = await db.$client.execute({ sql, args });
  return r.rows.map((row) => Object.fromEntries(r.columns.map((c) => [c, row[c]]))) as T[];
}

export { schema };

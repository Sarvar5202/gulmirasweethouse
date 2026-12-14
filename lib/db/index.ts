import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import * as schema from './schema';
import { DATA_DIR, UPLOAD_DIR, ensureEnv } from '../config';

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
CREATE TABLE IF NOT EXISTS audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, action TEXT NOT NULL, detail TEXT, ip TEXT);
`;

type DB = BetterSQLite3Database<typeof schema> & { $client: Database.Database };

// Dev rejimida hot-reload bir nechta ulanish ochmasligi uchun globalda saqlaymiz
const g = globalThis as unknown as { __gshDb?: DB };

function open(): DB {
  ensureEnv();
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const sqlite = new Database(path.join(DATA_DIR, 'site.db'));
  sqlite.pragma('journal_mode = WAL');
  // FULL: har bir yozuv diskka to'liq tushadi — svet o'chsa ham saqlangan ma'lumot yo'qolmaydi
  sqlite.pragma('synchronous = FULL');
  sqlite.pragma('foreign_keys = ON');
  sqlite.pragma('busy_timeout = 5000');
  sqlite.exec(BOOTSTRAP_SQL);
  return drizzle(sqlite, { schema }) as DB;
}

export const db: DB = g.__gshDb ?? (g.__gshDb = open());
export { schema };

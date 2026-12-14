import { sqliteTable, integer, text, index } from 'drizzle-orm/sqlite-core';

export const admins = sqliteTable('admins', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  username: text('username').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  failedCount: integer('failed_count').notNull().default(0),
  lockedUntil: integer('locked_until').notNull().default(0),
  updatedAt: integer('updated_at').notNull()
});

export const sessions = sqliteTable('sessions', {
  idHash: text('id_hash').primaryKey(),
  adminId: integer('admin_id').notNull().references(() => admins.id, { onDelete: 'cascade' }),
  createdAt: integer('created_at').notNull(),
  lastSeen: integer('last_seen').notNull(),
  ip: text('ip'),
  ua: text('ua')
});

export const cakes = sqliteTable('cakes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  description: text('description').notNull().default(''),
  tag: text('tag').notNull().default(''),
  price: integer('price'),
  priceUnit: text('price_unit').notNull().default(''),
  image: text('image'),
  thumb: text('thumb'),
  sort: integer('sort').notNull().default(0),
  visible: integer('visible', { mode: 'boolean' }).notNull().default(true),
  createdAt: integer('created_at').notNull(),
  updatedAt: integer('updated_at').notNull()
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull()
});

export const events = sqliteTable('events', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  ts: integer('ts').notNull(),
  type: text('type').notNull(),
  visitor: text('visitor').notNull(),
  cakeId: integer('cake_id'),
  source: text('source'),
  device: text('device')
}, (t) => [index('idx_events_ts').on(t.ts), index('idx_events_type_ts').on(t.type, t.ts)]);

export const auditLog = sqliteTable('audit_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  ts: integer('ts').notNull(),
  action: text('action').notNull(),
  detail: text('detail'),
  ip: text('ip')
});

export type Cake = typeof cakes.$inferSelect;

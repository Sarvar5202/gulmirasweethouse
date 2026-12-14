// Parolni unutsangiz:  npm run set-password -- YangiParol2026 [login]
// Turso'dagi bazani o'zgartirish uchun avval TURSO_DATABASE_URL va TURSO_AUTH_TOKEN ni o'rnating.
import path from 'node:path';
import { createClient } from '@libsql/client';
import bcrypt from 'bcryptjs';

const pass = process.argv[2];
const user = process.argv[3] || 'admin';
if (!pass || pass.length < 6) {
  console.error('Parol kamida 6 belgi bo\'lsin (tavsiya: 10+ belgi, harf va raqam)');
  process.exit(1);
}
const url = process.env.TURSO_DATABASE_URL || 'file:' + path.join(process.cwd(), 'data', 'site.db').replace(/\\/g, '/');
const db = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
const hash = bcrypt.hashSync(pass, 12);
const now = Date.now();
const first = await db.execute('SELECT id FROM admins ORDER BY id LIMIT 1');
if (first.rows.length) {
  const id = Number(first.rows[0].id);
  await db.batch([
    { sql: 'UPDATE admins SET username = ?, password_hash = ?, failed_count = 0, locked_until = 0, updated_at = ? WHERE id = ?', args: [user, hash, now, id] },
    { sql: 'DELETE FROM admins WHERE id <> ?', args: [id] },
    'DELETE FROM sessions'
  ], 'write');
} else {
  await db.execute({ sql: 'INSERT INTO admins(username, password_hash, updated_at) VALUES (?,?,?)', args: [user, hash, now] });
}
console.log(`"${user}" paroli yangilandi, barcha sessiyalar yopildi.`);

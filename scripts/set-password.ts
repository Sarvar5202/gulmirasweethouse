// Parolni unutsangiz:  npm run set-password -- YangiParol2026
import path from 'node:path';
import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';

const pass = process.argv[2];
const user = process.argv[3] || 'admin';
if (!pass || pass.length < 10 || !/[A-Za-z]/.test(pass) || !/\d/.test(pass)) {
  console.error('Parol kamida 10 belgi, harf va raqamdan iborat bo\'lsin');
  process.exit(1);
}
const db = new Database(path.join(process.cwd(), 'data', 'site.db'));
const hash = bcrypt.hashSync(pass, 12);
const r = db.prepare('UPDATE admins SET password_hash = ?, failed_count = 0, locked_until = 0, updated_at = ? WHERE username = ?').run(hash, Date.now(), user);
if (!r.changes) db.prepare('INSERT INTO admins(username, password_hash, updated_at) VALUES (?,?,?)').run(user, hash, Date.now());
db.prepare('DELETE FROM sessions').run();
console.log(`"${user}" paroli yangilandi, barcha sessiyalar yopildi.`);

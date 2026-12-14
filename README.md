# Gulmira Sweet House

Tortlar sayti va admin panel. **Next.js 16 (React 19) + TypeScript + Tailwind CSS 4 + Framer Motion + Recharts + Drizzle ORM (libSQL / Turso) + Vercel Blob + Zod.**

## Ishga tushirish

```powershell
npm install
npm run build
npm start
```

- Sayt: http://localhost:3000
- Admin panel: http://localhost:3000/admin
- Ishlab chiqish rejimi: `npm run dev`

Birinchi ishga tushishda `.env` fayli avtomatik yaratiladi. **Admin login va parol shu faylda**
(`ADMIN_USERNAME`, `ADMIN_PASSWORD`). Kirgach, parolni **Xavfsizlik** bo'limida almashtiring.
Parolni unutsangiz: `npm run set-password -- YangiParol2026`

## Tuzilishi

```
app/
  page.tsx                 bosh sahifa (server: bazadan tortlar + sozlamalar)
  admin/login              kirish sahifasi
  admin/(panel)/           statistika, tortlar, sozlamalar, xavfsizlik
  api/admin/*              admin API (login, tortlar, rasm yuklash, statistika...)
  api/track                anonim statistika
  uploads/[file]           yuklangan rasmlarni berish
components/site            sayt komponentlari (Hero, Navbar, CakeGrid, ...)
components/admin           admin komponentlari (StatsDashboard, CakesManager, ...)
lib/                       baza, auth, xavfsizlik, statistika, rasm qayta ishlash
proxy.ts                   CSP nonce + admin yo'naltirish
data/                      site.db va uploads/ (zaxira nusxasini oling!)
```

## Xavfsizlik

- **Parol:** bcrypt (12 raund); 5 marta xato — hisob 15 daqiqa bloklanadi; IP bo'yicha rate-limit;
  login mavjud-mavjud emasligini javob vaqtidan bilib bo'lmaydi.
- **Sessiya:** tasodifiy 256-bit token, bazada faqat SHA-256 xeshi; HttpOnly + SameSite=Strict cookie;
  1 soat harakatsizlik / 7 kun maksimum; parol almashtirilsa boshqa qurilmalar chiqariladi.
- **CSRF:** har bir o'zgartiruvchi so'rovda Origin tekshiruvi + maxsus sarlavha.
- **XSS:** har so'rovda yangi nonce bilan qattiq Content-Security-Policy; React avtomatik ekranlaydi.
- **Clickjacking / sniffing:** `X-Frame-Options: DENY`, `frame-ancestors 'none'`, `nosniff`, Permissions-Policy.
- **Rasm yuklash:** sharp orqali haqiqiy rasm ekani tekshiriladi, qayta kodlanadi (WebP), EXIF/GPS o'chiriladi,
  nom tasodifiy, hajm cheklangan — zararli fayl yuklab bo'lmaydi.
- **Kiritilgan ma'lumotlar:** Zod bilan tekshiriladi; SQL so'rovlar parametrli (Drizzle).
- **Statistika:** IP saqlanmaydi (kunlik tuz bilan xeshlanadi), botlar hisobga olinmaydi.

## Vercel'ga qo'yish

Vercel'da fayl tizimi faqat o'qish uchun va har so'rov yangi vaqtinchalik serverda ishlaydi —
shuning uchun baza va rasmlar **bulutda** saqlanadi (ma'lumot hech qachon o'chmaydi):

| Nima | Qayerda | Qanday ulanadi |
|---|---|---|
| Baza (tortlar, statistika, admin) | **Turso** | Vercel → loyiha → **Storage** → **Create Database** → **Turso** → Connect |
| Tort rasmlari | **Vercel Blob** | Vercel → loyiha → **Storage** → **Create Database** → **Blob** → Connect |

Ulangach `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `BLOB_READ_WRITE_TOKEN` o'zi qo'shiladi.
Keyin **Settings → Environment Variables** ga qo'lda qo'shing:

| Kalit | Qiymat |
|---|---|
| `ADMIN_USERNAME` | admin login (masalan `admins`) |
| `ADMIN_PASSWORD` | admin parol (birinchi kirish uchun) |
| `ANALYTICS_SALT` | istalgan uzun tasodifiy satr |

Kalitlarni **Production, Preview va Development** — uchalasiga belgilang (qiymatni qo'shtirnoqsiz yozing).
So'ng **Deployments → ⋯ → Redeploy**.

**Login/parolni unutsangiz yoki «noto'g'ri» desa:** `ADMIN_USERNAME` / `ADMIN_PASSWORD` qiymatini o'zgartiring
va Redeploy qiling — admin avtomatik shu login/parolga yangilanadi, boshqa qurilmalar chiqariladi.
Qiymatlar o'zgarmasa, admin paneldan qo'ygan parolingizga tegilmaydi. Birinchi ochilishda jadvallar, admin va 6 ta boshlang'ich tort o'zi yaratiladi.
Bulut ulanmagan bo'lsa sayt yiqilmaydi — «tez orada ishga tushadi» chiqadi, admin esa nima yetishmasligini aytadi.

Kompyuterda bularsiz ishlayveradi: baza `data/site.db`, rasmlar `data/uploads/`.

## O'z serveringizga (VPS) qo'yish

1. VPS (Ubuntu) ga Node 20+ o'rnating, loyihani yuklang: `npm ci && npm run build`.
2. `.env` ga qo'shing: `COOKIE_SECURE=true`, `TRUST_PROXY=1`, `SITE_URL=https://sizning-domen.uz`.
3. Nginx + Let's Encrypt (bepul SSL) bilan 3000-portga proksi qiling.
4. `pm2 start npm --name gulmira -- start` — server o'chsa o'zi qayta yonadi.
5. `data/` papkasining zaxira nusxasini muntazam oling.

import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession, hasAdmin } from '@/lib/auth';
import { isConfigError } from '@/lib/db';
import { LoginForm } from '@/components/admin/LoginForm';

export const metadata: Metadata = { title: 'Admin — kirish', robots: { index: false, follow: false } };

// JS'siz forma xatolari — faqat tayyor matnlar (URL'dagi matn sahifaga chiqarilmaydi)
const ERRORS: Record<string, string> = {
  wrong: 'Login yoki parol noto\'g\'ri. Parolda katta-kichik harf farq qiladi.',
  locked: 'Hisob vaqtincha bloklangan (15 daqiqa). Keyinroq qayta urinib ko\'ring.',
  many: 'Juda ko\'p urinish. 15 daqiqadan keyin qayta urinib ko\'ring.',
  empty: 'Login va parolni kiriting.',
  mismatch: 'Parollar bir xil emas.',
  weak: 'Login kamida 3 belgi, parol kamida 6 belgi bo\'lsin.',
  exists: 'Admin allaqachon yaratilgan. Login va parol bilan kiring.',
  origin: 'So\'rov rad etildi. Sahifani yangilab, qayta urinib ko\'ring.',
  server: 'Serverda xatolik. Qayta urinib ko\'ring.'
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ e?: string }> }) {
  const { e: code } = await searchParams;
  let mode: 'login' | 'setup' = 'login';
  let problem = '';
  try {
    if (await getSession()) redirect('/admin');
    if (!(await hasAdmin())) mode = 'setup';
  } catch (e) {
    if (!isConfigError(e)) throw e; // redirect() ham shu yerdan o'tadi
    problem = (e as Error).message;
  }
  return (
    <main className="grid min-h-svh place-items-center bg-ink bg-[radial-gradient(circle_at_50%_0%,rgba(230,195,120,.16),transparent_55%)] p-4">
      <LoginForm mode={mode} problem={problem} initialError={(code && ERRORS[code]) || ''} />
    </main>
  );
}

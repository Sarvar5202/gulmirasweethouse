import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession, hasAdmin } from '@/lib/auth';
import { isConfigError } from '@/lib/db';
import { LoginForm } from '@/components/admin/LoginForm';

export const metadata: Metadata = { title: 'Admin — kirish', robots: { index: false, follow: false } };

export default async function LoginPage() {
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
      <LoginForm mode={mode} problem={problem} />
    </main>
  );
}

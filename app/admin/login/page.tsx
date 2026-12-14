import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { LoginForm } from '@/components/admin/LoginForm';

export const metadata: Metadata = { title: 'Admin — kirish', robots: { index: false, follow: false } };

export default async function LoginPage() {
  if (await getSession()) redirect('/admin');
  return (
    <main className="grid min-h-svh place-items-center bg-ink bg-[radial-gradient(circle_at_50%_0%,rgba(230,195,120,.16),transparent_55%)] p-4">
      <LoginForm />
    </main>
  );
}

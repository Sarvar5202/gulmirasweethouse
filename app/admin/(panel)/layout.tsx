import type { Metadata } from 'next';
import { requirePageSession } from '@/lib/auth';
import { AdminShell } from '@/components/admin/AdminShell';
import { ToastProvider } from '@/components/admin/Toast';

export const metadata: Metadata = { title: 'Admin panel', robots: { index: false, follow: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const s = await requirePageSession();
  return (
    <ToastProvider>
      <AdminShell username={s.username}>{children}</AdminShell>
    </ToastProvider>
  );
}

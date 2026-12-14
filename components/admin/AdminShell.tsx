'use client';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { BarChart3, CakeSlice, ExternalLink, LogOut, Settings, ShieldCheck } from 'lucide-react';
import { api } from '@/lib/admin-client';

const NAV = [
  { href: '/admin', label: 'Statistika', icon: BarChart3 },
  { href: '/admin/cakes', label: 'Tortlar', icon: CakeSlice },
  { href: '/admin/settings', label: 'Sozlamalar', icon: Settings },
  { href: '/admin/security', label: 'Xavfsizlik', icon: ShieldCheck }
];

export function AdminShell({ username, children }: { username: string; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const active = (href: string) => (href === '/admin' ? path === '/admin' : path.startsWith(href));

  async function logout() {
    try { await api('POST', '/api/admin/logout'); } catch { /* baribir chiqamiz */ }
    router.replace('/admin/login');
    router.refresh();
  }

  return (
    <div className="min-h-svh bg-ink lg:grid lg:grid-cols-[260px_1fr]">
      {/* Kompyuter: yon panel */}
      <aside className="sticky top-0 hidden h-svh flex-col gap-6 border-r border-gold-dark/20 bg-ink-2 px-4 py-6 lg:flex">
        <Link href="/" target="_blank" className="flex items-center gap-3 px-2" title="Saytni ochish">
          <Image src="/img/logo.png" alt="" width={46} height={46} />
          <span className="flex flex-col leading-tight">
            <b className="font-serif text-[22px] tracking-wide">GULMIRA</b>
            <small className="flex items-center gap-1 text-xs text-muted">Saytni ochish <ExternalLink className="size-3" /></small>
          </span>
        </Link>
        <nav className="flex flex-col gap-1" aria-label="Admin bo'limlari">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}
              className={`relative flex min-h-12 items-center gap-3 rounded-xl px-4 text-[15px] font-semibold transition-colors ${active(href) ? 'text-gold' : 'text-soft hover:bg-gold/5'}`}>
              {active(href) && <motion.span layoutId="side-active" className="absolute inset-0 rounded-xl bg-gold/12" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <Icon className="relative size-5" /> <span className="relative">{label}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3">
          <div className="rounded-2xl border border-gold-dark/20 p-4 text-[13px]">
            <span className="flex items-center gap-2 font-semibold text-mint"><span className="size-2 animate-pulse rounded-full bg-mint" /> Himoyalangan</span>
            <span className="mt-1 block text-muted">Kirgan: <b className="text-cream">{username}</b></span>
          </div>
          <button type="button" onClick={logout} className="btn-ghost min-h-11 w-full rounded-xl text-sm"><LogOut className="size-4" /> Chiqish</button>
        </div>
      </aside>

      <div className="min-w-0">
        {/* Telefon: yuqori panel */}
        <header className="glass sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gold-dark/20 px-4 py-2.5 lg:hidden">
          <Link href="/" target="_blank" className="flex min-w-0 items-center gap-2.5 font-serif text-xl font-bold">
            <Image src="/img/logo.png" alt="" width={38} height={38} className="shrink-0" /> <span className="truncate">GULMIRA</span>
          </Link>
          <button type="button" onClick={logout} className="btn-ghost min-h-10 shrink-0 rounded-xl px-3 text-sm" aria-label="Chiqish"><LogOut className="size-4" /> <span className="max-[359px]:sr-only">Chiqish</span></button>
        </header>

        <main className="mx-auto max-w-[1280px] min-w-0 px-4 pt-6 pb-[calc(110px+env(safe-area-inset-bottom))] sm:px-6 lg:px-10 lg:pt-9 lg:pb-14">
          <motion.div key={path} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.2, 0.7, 0.2, 1] }}>
            {children}
          </motion.div>
        </main>
      </div>

      {/* Telefon: pastki menyu */}
      <nav className="glass fixed inset-x-0 bottom-0 z-40 flex border-t border-gold-dark/20 px-2 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] lg:hidden" aria-label="Admin bo'limlari">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}
            className={`relative flex min-h-14 flex-1 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold ${active(href) ? 'text-gold' : 'text-soft'}`}>
            {active(href) && <motion.span layoutId="tab-active" className="absolute inset-x-2 inset-y-0.5 rounded-xl bg-gold/12" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
            <Icon className="relative size-[22px]" /> <span className="relative">{label}</span>
          </Link>
        ))}
      </nav>
    </div>
  );
}

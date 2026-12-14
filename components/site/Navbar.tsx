'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { TelegramIcon } from './icons';
import { track } from '@/lib/client';

const LINKS = [
  { href: '#menu', label: 'Tortlar' },
  { href: '#bento', label: 'Bento' },
  { href: '#order', label: 'Buyurtma' },
  { href: '#contact', label: 'Aloqa' }
];

export function Navbar({ telegram }: { telegram: string }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <motion.header
      initial={{ y: -80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.8, delay: 1.2, ease: [0.2, 0.7, 0.2, 1] }}
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color,height] duration-300 ${open ? 'border-b border-gold-dark/20 bg-ink' : scrolled ? 'glass border-b border-gold-dark/20' : 'border-b border-transparent'}`}
    >
      <div className={`mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-4 sm:px-7 transition-[height] duration-300 ${scrolled ? 'h-16' : 'h-[76px]'}`}>
        <a href="#top" className="group flex min-w-0 items-center gap-3" aria-label="Gulmira Sweet House — bosh sahifa">
          <Image src="/img/logo.png" alt="" width={46} height={46} className="size-10 transition-transform duration-700 ease-lux group-hover:-rotate-12 group-hover:scale-105 sm:size-[46px]" priority />
          <span className="truncate font-serif text-[19px] font-bold tracking-[.06em] sm:text-[23px]">
            GULMIRA <span className="font-medium text-gold max-[360px]:hidden">Sweet House</span>
          </span>
        </a>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Asosiy menyu">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="group relative py-2 text-[15px] font-medium text-soft transition-colors hover:text-cream">
              {l.label}
              <span className="absolute inset-x-0 bottom-1 h-px origin-left scale-x-0 bg-gold transition-transform duration-300 group-hover:scale-x-100" />
            </a>
          ))}
          <a href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram')} className="btn-gold min-h-11 px-5 text-sm">
            <TelegramIcon /> Telegram
          </a>
        </nav>

        <button
          type="button"
          className="relative z-10 grid size-11 place-items-center rounded-2xl border border-gold/45 bg-card/70 text-gold md:hidden"
          aria-label={open ? 'Menyuni yopish' : 'Menyuni ochish'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={open ? 'x' : 'm'} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div className="fixed inset-0 top-0 -z-10 bg-black/60 md:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <motion.nav
              className="absolute inset-x-3 top-[calc(100%+8px)] rounded-3xl border border-gold-dark/30 bg-[#0e0c09]/97 p-4 shadow-[0_30px_80px_rgba(0,0,0,.6)] md:hidden"
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
              aria-label="Mobil menyu"
            >
              {LINKS.map((l, i) => (
                <motion.a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.05 + i * 0.05 }}
                  className="flex min-h-14 items-center border-b border-cream/5 px-2 font-serif text-2xl font-semibold"
                >
                  {l.label}
                </motion.a>
              ))}
              <a href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram')} className="btn-gold mt-4 min-h-13 w-full text-base">
                <TelegramIcon /> Telegram orqali buyurtma
              </a>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </motion.header>
  );
}

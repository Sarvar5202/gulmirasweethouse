'use client';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Phone } from 'lucide-react';
import { Reveal } from './Reveal';
import { InstagramIcon, TelegramIcon } from './icons';
import { track } from '@/lib/client';

/* ---------- Yugurib turuvchi lenta ---------- */
export function Marquee({ names }: { names: string[] }) {
  const list = [...names, ...names];
  return (
    <div className="relative overflow-hidden border-y border-gold-dark/20 bg-ink-2 py-5" aria-hidden>
      <motion.div
        className="flex w-max gap-10 whitespace-nowrap"
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: Math.max(18, names.length * 4), ease: 'linear', repeat: Infinity }}
      >
        {list.map((n, i) => (
          <span key={i} className="flex items-center gap-10 font-serif text-3xl font-semibold text-cream/80 italic">
            {n} <span className="text-lg text-gold not-italic">✦</span>
          </span>
        ))}
      </motion.div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-linear-to-r from-ink-2 to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-24 bg-linear-to-l from-ink-2 to-transparent" />
    </div>
  );
}

/* ---------- Raqamlar ---------- */
export function Strip({ variety }: { variety: string }) {
  const items = [
    [`${variety} xil`, 'tortlar va shirinliklar'],
    ['Har kuni', 'yangi pishiriladi'],
    ['Tabiiy', 'sifatli mahsulotlar'],
    ['Telegram', 'orqali tez buyurtma']
  ];
  return (
    <section className="mx-auto grid max-w-[1240px] grid-cols-2 gap-y-8 px-4 py-10 text-center sm:px-7 md:grid-cols-4">
      {items.map(([a, b], i) => (
        <Reveal key={a} delay={i * 0.1} className="flex flex-col gap-1">
          <strong className="font-serif text-[clamp(28px,3vw,36px)] leading-tight text-gold">{a}</strong>
          <span className="text-sm text-muted">{b}</span>
        </Reveal>
      ))}
    </section>
  );
}

export function SectionHead({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
  return (
    <Reveal className="mx-auto mb-10 flex max-w-[680px] flex-col items-center gap-3.5 text-center sm:mb-14">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="font-serif text-[clamp(34px,5vw,58px)] leading-[1.05] font-semibold">{title}</h2>
      {text && <p className="text-muted">{text}</p>}
    </Reveal>
  );
}

/* ---------- Bento ---------- */
export function Bento({ telegram }: { telegram: string }) {
  return (
    <section id="bento" className="mx-auto max-w-[1240px] px-4 pt-20 sm:px-7 sm:pt-28">
      <Reveal className="grid overflow-hidden rounded-[34px] border border-gold-dark/30 bg-linear-to-br from-[#1b1610] to-[#0f0d09] lg:grid-cols-[1.05fr_.95fr]">
        <div className="order-2 flex flex-col items-start justify-center gap-5 p-7 sm:p-12 lg:order-1 lg:p-14">
          <p className="eyebrow">Bento tort</p>
          <h2 className="font-serif text-[clamp(34px,4.5vw,54px)] leading-[1.05] font-semibold">Siz o&apos;ylagan dizayn — biz tayyorlaymiz</h2>
          <p className="text-soft">Yozuv, rang, rasm yoki g&apos;oyangizni Telegram&apos;ga yuboring. Kichkina, chiroyli bento tortni aynan siz xohlagandek bezaymiz.</p>
          <ul className="flex flex-col gap-2.5 text-soft">
            {['Istalgan yozuv va rang', 'Tug\'ilgan kun, sevgi izhori, sovg\'a uchun', 'Rasmingiz asosida dizayn'].map((t, i) => (
              <motion.li key={t} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: 0.3 + i * 0.12 }} className="flex items-center gap-3">
                <span className="size-2 rounded-full bg-gold shadow-[0_0_10px_#e6c378]" /> {t}
              </motion.li>
            ))}
          </ul>
          <a href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram')} className="btn-gold mt-2 min-h-14 px-8 text-base max-sm:w-full">
            <TelegramIcon /> Dizaynimni yuborish
          </a>
        </div>
        <div className="group relative order-1 aspect-[16/10] overflow-hidden lg:order-2 lg:aspect-auto lg:min-h-[420px]">
          <Image src="/img/bento.webp" alt="Bento tort" fill sizes="(max-width: 1024px) 100vw, 600px" className="object-cover transition-transform duration-[1.2s] ease-lux group-hover:scale-105" />
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- Qadamlar ---------- */
export function Steps() {
  const steps = [
    ['01', 'Tortni tanlang', 'Ro\'yxatdan yoqqan tortni toping va «Narxini ko\'rish» tugmasini bosing.'],
    ['02', 'Telegram\'ga o\'ting', 'Bir bosishda guruhimizga kirasiz — sana, hajm va istaklaringizni yozing.'],
    ['03', 'Tortingizni oling', 'Kelishilgan vaqtda yangi, mazali tortingiz tayyor bo\'ladi.']
  ];
  return (
    <section id="order" className="mx-auto max-w-[1240px] px-4 pt-20 sm:px-7 sm:pt-28">
      <SectionHead eyebrow="Oson va tez" title="Buyurtma 3 qadamda" />
      <div className="grid gap-5 md:grid-cols-3">
        {steps.map(([n, t, d], i) => (
          <Reveal key={n} delay={i * 0.12} className="group flex flex-col gap-2.5 rounded-3xl border border-gold-dark/20 bg-card p-8 transition-colors duration-300 hover:border-gold-dark">
            <b className="font-serif text-[52px] leading-none text-gold transition-transform duration-500 group-hover:-translate-y-1">{n}</b>
            <h3 className="text-xl font-bold">{t}</h3>
            <p className="text-[15px] text-muted">{d}</p>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------- Chaqiruv ---------- */
export function Cta({ telegram, instagram }: { telegram: string; instagram: string }) {
  return (
    <section id="contact" className="mx-auto max-w-[1240px] px-4 py-20 sm:px-7 sm:py-28">
      <Reveal className="flex flex-col items-center gap-5 rounded-[34px] border border-gold-dark/40 bg-card bg-[radial-gradient(circle_at_50%_0%,rgba(230,195,120,.26),transparent_60%)] px-6 py-14 text-center sm:py-20">
        <Image src="/img/logo.png" alt="" width={96} height={96} className="animate-floaty" />
        <h2 className="font-serif text-[clamp(34px,4.5vw,58px)] leading-[1.05] font-semibold">Bayramingiz <em className="text-gold-shine">shirin</em> bo&apos;lsin</h2>
        <p className="max-w-[520px] text-soft">Telegram guruhimizga qo&apos;shiling — yangi tortlar, aksiyalar va buyurtma bir joyda.</p>
        <div className="mt-2 flex w-full flex-wrap justify-center gap-3.5">
          <a href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram')} className="btn-gold min-h-14 px-8 text-base max-sm:w-full"><TelegramIcon /> Telegram</a>
          <a href={instagram} target="_blank" rel="noopener noreferrer" onClick={() => track('instagram')} className="btn-ghost min-h-14 px-8 text-base max-sm:w-full"><InstagramIcon /> Instagram</a>
        </div>
      </Reveal>
    </section>
  );
}

/* ---------- Pastki qism ---------- */
export function Footer({ telegram, instagram, phone }: { telegram: string; instagram: string; phone: string }) {
  const handle = (url: string, fallback: string) => {
    try { const p = new URL(url).pathname.split('/').filter(Boolean)[0]; return p ? '@' + p : fallback; } catch { return fallback; }
  };
  const links = [
    { href: telegram, label: 'Telegram', value: handle(telegram, '@GulmiraSweetHouse'), icon: <TelegramIcon className="size-5" />, ev: 'telegram' as const },
    { href: instagram, label: 'Instagram', value: handle(instagram, '@gulmirasweethouse'), icon: <InstagramIcon className="size-5" />, ev: 'instagram' as const },
    ...(phone ? [{ href: 'tel:' + phone.replace(/[^\d+]/g, ''), label: 'Telefon', value: phone, icon: <Phone className="size-5" />, ev: null }] : [])
  ];
  return (
    <footer className="border-t border-gold-dark/20 bg-ink-2 pb-[calc(24px+env(safe-area-inset-bottom))]">
      <div className="mx-auto flex max-w-[1240px] flex-wrap items-center justify-between gap-7 px-4 pt-10 sm:px-7">
        <div className="flex items-center gap-3.5">
          <Image src="/img/logo.png" alt="" width={56} height={56} />
          <div className="flex flex-col">
            <strong className="font-serif text-2xl">Gulmira Sweet House</strong>
            <span className="text-[13px] text-muted">Uy tortlari va shirinliklar</span>
          </div>
        </div>
        <div className="flex w-full flex-wrap gap-3 sm:w-auto">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target={l.ev ? '_blank' : undefined}
              rel={l.ev ? 'noopener noreferrer' : undefined}
              onClick={() => l.ev && track(l.ev)}
              className="flex min-h-14 flex-1 items-center gap-3 rounded-2xl border border-gold-dark/20 py-2 pr-5 pl-2.5 transition duration-300 hover:-translate-y-0.5 hover:border-gold-dark hover:bg-gold/5 sm:flex-none"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-gold/12 text-gold">{l.icon}</span>
              <span className="flex flex-col leading-tight font-semibold">
                <small className="text-[11px] font-medium tracking-[.08em] text-muted uppercase">{l.label}</small>
                {l.value}
              </span>
            </a>
          ))}
        </div>
      </div>
      <p className="mx-auto mt-7 max-w-[1240px] border-t border-cream/5 px-4 pt-5 text-[13px] text-[#8f8573] sm:px-7">
        © {new Date().getFullYear()} Gulmira Sweet House. Barcha huquqlar himoyalangan.
      </p>
    </footer>
  );
}

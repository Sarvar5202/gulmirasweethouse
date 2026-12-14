'use client';
import { useRef } from 'react';
import Image from 'next/image';
import { motion, useScroll, useTransform, type Variants } from 'framer-motion';
import { TelegramIcon } from './icons';
import { track } from '@/lib/client';

const D = 1.0; // kirish animatsiyasidan keyin boshlanadi
const ease = [0.2, 0.7, 0.2, 1] as const;
const item: Variants = {
  hidden: { opacity: 0, y: 36 },
  show: (i: number) => ({ opacity: 1, y: 0, transition: { duration: 1, delay: D + i * 0.12, ease } })
};
const SPARKS = [
  'top-[18%] left-[8%]', 'top-[30%] left-[46%] [animation-delay:.8s]', 'top-[70%] left-[12%] [animation-delay:1.6s]',
  'top-[22%] right-[6%] [animation-delay:2.2s]', 'top-[82%] right-[30%] [animation-delay:.4s]', 'top-[55%] left-[40%] [animation-delay:3s]',
  'top-[12%] right-[38%] [animation-delay:1.2s]', 'top-[64%] right-[4%] [animation-delay:2.6s]'
];

export function Hero({ telegram }: { telegram: string }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '14%']);
  const textY = useTransform(scrollYProgress, [0, 1], ['0%', '30%']);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);

  return (
    <section ref={ref} id="top" className="relative flex min-h-svh items-center overflow-hidden pt-28 pb-20 lg:pb-24">
      <div aria-hidden className="pointer-events-none absolute -top-[20%] -right-[15%] aspect-square w-[min(900px,120vw)] rounded-full bg-[radial-gradient(circle,rgba(230,195,120,.17),transparent_62%)]" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -left-40 size-[520px] rounded-full bg-[radial-gradient(circle,rgba(201,154,69,.08),transparent_65%)]" />
      {SPARKS.map((c) => (
        <i key={c} aria-hidden className={`absolute size-1 rounded-full bg-gold-light opacity-0 shadow-[0_0_12px_#e6c378] animate-twinkle ${c}`} />
      ))}

      <div className="relative mx-auto grid w-full max-w-[1240px] items-center gap-10 px-4 sm:px-7 lg:grid-cols-[1.1fr_.9fr] lg:gap-16">
        <motion.div style={{ y: textY, opacity: fade }} initial="hidden" animate="show" className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <motion.div
            initial={{ opacity: 0, scale: 0.6, rotate: -25 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1.1, delay: D - 0.1, ease }}
          >
            <Image src="/img/logo.png" alt="Gulmira Sweet House logotipi" width={128} height={128} priority className="size-24 drop-shadow-[0_12px_40px_rgba(230,195,120,.25)] sm:size-32" />
          </motion.div>
          <motion.p variants={item} custom={0} className="eyebrow mt-6">Uy tortlari · har kuni yangi</motion.p>
          <h1 className="mt-4 font-serif text-[clamp(46px,7.2vw,92px)] leading-[1] font-semibold tracking-tight">
            <span className="block overflow-hidden pb-[.08em]"><motion.span variants={item} custom={1} className="inline-block">Har bir bayramga</motion.span></span>
            <span className="block overflow-hidden pb-[.08em]"><motion.span variants={item} custom={2} className="inline-block"><em className="text-gold-shine">shohona</em> tort</motion.span></span>
          </h1>
          <motion.p variants={item} custom={3} className="mt-6 max-w-[540px] text-[clamp(16px,1.6vw,18px)] leading-relaxed text-soft">
            Snikers, Chocoboom, chizkeyk, mevali tortlar, minitartlar va xohlagan dizayningizdagi bento — sevgi bilan, o&apos;z qo&apos;limizda tayyorlaymiz.
          </motion.p>
          <motion.div variants={item} custom={4} className="mt-9 flex w-full flex-wrap justify-center gap-3.5 lg:justify-start">
            <a href="#menu" className="btn-gold min-h-14 flex-1 px-8 text-base sm:flex-none">Tortlarni ko&apos;rish</a>
            <a href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram')} className="btn-ghost min-h-14 flex-1 px-8 text-base sm:flex-none">
              <TelegramIcon /> Buyurtma berish
            </a>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 60, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 1.2, delay: D + 0.15, ease }}
          className="relative mx-auto w-full max-w-[420px] lg:max-w-[470px]"
        >
          <div className="relative aspect-[4/5.3] overflow-hidden rounded-[240px_240px_30px_30px] border border-gold/45 shadow-[0_40px_100px_rgba(0,0,0,.65),0_0_0_10px_rgba(230,195,120,.04)] animate-floaty">
            <motion.div style={{ y: imgY }} className="absolute -inset-y-[8%] inset-x-0">
              <Image src="/img/hero.webp" alt="Shokoladli Chocoboom torti" fill priority sizes="(max-width: 1024px) 90vw, 470px" className="object-cover" />
            </motion.div>
            <div className="absolute inset-0 bg-linear-to-b from-transparent from-55% to-ink/55" />
          </div>
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.9, delay: D + 0.7, ease }}
            className="absolute bottom-10 -left-2 flex flex-col rounded-2xl border border-gold/40 bg-[#14110c]/95 px-5 py-3.5 shadow-[0_20px_50px_rgba(0,0,0,.5)] sm:-left-6"
          >
            <small className="text-[11px] tracking-[.14em] text-muted uppercase">Eng sevimli</small>
            <strong className="font-serif text-2xl text-gold">Chocoboom</strong>
          </motion.div>
        </motion.div>
      </div>

      <motion.a
        href="#menu"
        aria-label="Pastga"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: D + 1 }}
        className="absolute bottom-6 left-1/2 hidden h-11 w-7 -translate-x-1/2 rounded-full border-[1.5px] border-gold/45 lg:block"
      >
        <motion.span className="absolute top-2 left-1/2 h-2 w-1 -translate-x-1/2 rounded bg-gold" animate={{ y: [0, 12], opacity: [1, 0] }} transition={{ duration: 1.6, repeat: Infinity }} />
      </motion.a>
    </section>
  );
}

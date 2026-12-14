'use client';
import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Tag, X, ZoomIn } from 'lucide-react';
import { TelegramIcon } from './icons';
import { formatSum, track, type PublicCake } from '@/lib/client';

const ease = [0.2, 0.7, 0.2, 1] as const;

function CakeCard({ cake, index, telegram, onZoom }: { cake: PublicCake; index: number; telegram: string; onZoom: (c: PublicCake) => void }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const reveal = () => {
    setOpen(true);
    track('price', cake.id);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.9, delay: (index % 3) * 0.12, ease }}
      whileHover={{ y: -8 }}
      className="group relative flex flex-col overflow-hidden rounded-[26px] border border-gold-dark/20 bg-card transition-[border-color,box-shadow] duration-500 hover:border-gold-dark hover:shadow-[0_28px_70px_rgba(0,0,0,.6)]"
    >
      <button
        type="button"
        onClick={() => cake.image && onZoom(cake)}
        className="relative aspect-[4/3] w-full cursor-zoom-in overflow-hidden bg-card-2"
        aria-label={`${cake.name} — rasmni kattalashtirish`}
      >
        {cake.thumb && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cake.thumb}
            srcSet={cake.image ? `${cake.thumb} 720w, ${cake.image} 1600w` : undefined}
            sizes="(max-width: 700px) 92vw, 400px"
            alt={cake.name}
            loading="lazy"
            decoding="async"
            width={720}
            height={540}
            onLoad={() => setLoaded(true)}
            ref={(el) => { if (el?.complete) setLoaded(true); }}
            className={`size-full object-cover transition-[transform,opacity] duration-700 ease-lux group-hover:scale-[1.07] ${loaded ? 'opacity-100' : 'opacity-0'}`}
          />
        )}
        {!loaded && <span className="absolute inset-0 animate-pulse bg-linear-to-r from-card via-card-2 to-card" />}
        <span className="absolute inset-0 bg-linear-to-t from-black/40 via-transparent to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
        <ZoomIn className="absolute right-4 bottom-4 size-9 translate-y-2 rounded-full bg-ink/75 p-2 text-gold opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100" aria-hidden />
        {cake.tag && (
          <span className="glass absolute top-4 left-4 rounded-full border border-gold/45 px-3.5 py-1.5 text-xs font-bold tracking-wide text-gold">{cake.tag}</span>
        )}
      </button>

      <div className="flex flex-1 flex-col gap-2 p-5 sm:p-6">
        <h3 className="font-serif text-[28px] leading-tight font-bold">{cake.name}</h3>
        {cake.description && <p className="flex-1 text-[15px] leading-relaxed text-muted">{cake.description}</p>}

        <div className="mt-3 grid">
          <AnimatePresence initial={false} mode="popLayout">
            {!open ? (
              <motion.button
                key="btn"
                type="button"
                onClick={reveal}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                className="flex min-h-[52px] items-center justify-center gap-2.5 rounded-2xl border border-gold-dark text-[15px] font-bold transition-colors hover:bg-gold/10"
                aria-expanded={false}
              >
                <Tag className="size-[18px] text-gold" aria-hidden /> Narxini ko&apos;rish
              </motion.button>
            ) : (
              <motion.div
                key="price"
                initial={{ opacity: 0, y: 14, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.5, ease }}
                className="relative flex flex-col gap-3 overflow-hidden rounded-2xl border border-gold/45 bg-gold/[.08] p-4"
              >
                <motion.span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 bg-linear-to-r from-transparent via-gold/25 to-transparent"
                  initial={{ x: '0%' }}
                  animate={{ x: '400%' }}
                  transition={{ duration: 1.1, ease: 'easeOut' }}
                />
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[13px] text-muted">{cake.priceUnit ? `Narxi (${cake.priceUnit})` : 'Narxi'}</span>
                  {cake.price != null ? (
                    <strong className="font-serif text-[32px] leading-none text-gold">{formatSum(cake.price)} so&apos;m</strong>
                  ) : (
                    <strong className="text-[15px] text-gold">Telegramda aniqlang</strong>
                  )}
                </div>
                <a href={telegram} target="_blank" rel="noopener noreferrer" onClick={() => track('telegram', cake.id)} className="btn-gold min-h-12 w-full rounded-xl text-[15px]">
                  <TelegramIcon /> Telegramda buyurtma
                </a>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  );
}

export function CakeGrid({ cakes, telegram }: { cakes: PublicCake[]; telegram: string }) {
  const [zoom, setZoom] = useState<PublicCake | null>(null);
  const close = useCallback(() => setZoom(null), []);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [zoom, close]);

  if (!cakes.length) return <p className="py-10 text-center text-muted">Tez orada yangi tortlar qo&apos;shiladi.</p>;

  return (
    <>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-5 sm:gap-7">
        {cakes.map((c, i) => <CakeCard key={c.id} cake={c} index={i} telegram={telegram} onZoom={setZoom} />)}
      </div>

      <AnimatePresence>
        {zoom?.image && (
          <motion.div
            className="fixed inset-0 z-[90] grid place-items-center bg-black/90 p-4 backdrop-blur-md"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={close}
            role="dialog" aria-modal="true" aria-label={zoom.name}
          >
            <button type="button" onClick={close} autoFocus className="absolute top-4 right-4 grid size-12 place-items-center rounded-full border border-gold/45 bg-card/80" aria-label="Yopish">
              <X className="size-6" />
            </button>
            <motion.figure
              initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.45, ease }}
              className="flex max-w-[1100px] flex-col items-center gap-4"
              onClick={(e) => e.stopPropagation()}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={zoom.image} alt={zoom.name} className="max-h-[78vh] w-auto rounded-3xl object-contain" />
              <figcaption className="font-serif text-3xl text-gold">{zoom.name}</figcaption>
            </motion.figure>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

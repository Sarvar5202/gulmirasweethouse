'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';

/** Saytga kirgandagi chiroyli ochilish: logo + oltin halqa. Sessiyada bir marta. */
export function Intro() {
  const [show, setShow] = useState(true);

  useEffect(() => {
    const seen = sessionStorage.getItem('gsh-intro');
    const t = setTimeout(() => { setShow(false); sessionStorage.setItem('gsh-intro', '1'); }, seen ? 150 : 1300);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = show ? 'hidden' : '';
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          className="gsh-intro fixed inset-0 z-[100] grid place-items-center bg-ink"
          exit={{ opacity: 0, scale: 1.04, filter: 'blur(6px)' }}
          transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
          aria-hidden="true"
        >
          <div className="relative grid place-items-center">
            <span className="absolute size-48 rounded-full border border-transparent border-t-gold border-r-gold/30 animate-spin-slow" />
            <motion.span
              className="absolute size-56 rounded-full bg-[radial-gradient(circle,rgba(230,195,120,.22),transparent_65%)]"
              animate={{ scale: [0.9, 1.1, 0.9] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <motion.div initial={{ opacity: 0, scale: 0.6, rotate: -20 }} animate={{ opacity: 1, scale: 1, rotate: 0 }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }}>
              <Image src="/img/logo.png" alt="" width={140} height={140} priority />
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

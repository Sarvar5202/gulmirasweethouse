'use client';
import { useEffect } from 'react';
import { track } from '@/lib/client';

/** Sahifa ko'rilganini va "hozir saytda" ekanini anonim tarzda yuboradi. */
export function Tracker() {
  useEffect(() => {
    track('view');
    const ping = () => { if (!document.hidden) track('ping'); };
    const id = setInterval(ping, 30_000);
    document.addEventListener('visibilitychange', ping);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', ping); };
  }, []);
  return null;
}

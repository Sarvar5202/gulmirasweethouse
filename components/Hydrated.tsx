'use client';
import { useEffect } from 'react';

/** JavaScript ishga tushganini belgilaydi — shundan keyin animatsiyalarni framer-motion boshqaradi (globals.css ga qarang). */
export function Hydrated() {
  useEffect(() => { document.documentElement.classList.add('hydrated'); }, []);
  return null;
}

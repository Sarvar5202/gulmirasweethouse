'use client';
import { useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { motion, useAnimationControls } from 'framer-motion';
import { Eye, EyeOff, Loader2, LockKeyhole } from 'lucide-react';
import { api } from '@/lib/admin-client';

export function LoginForm({ mode = 'login', problem = '', initialError = '' }: { mode?: 'login' | 'setup'; problem?: string; initialError?: string }) {
  const setup = mode === 'setup';
  const router = useRouter();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(problem ? `Server sozlanmagan: ${problem}` : initialError);
  const shake = useAnimationControls();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const username = String(f.get('username') || '').trim();
    const password = String(f.get('password') || '');
    if (!username || !password) return setError('Login va parolni kiriting');
    if (setup && password !== String(f.get('password2') || '')) return setError('Parollar bir xil emas');
    setBusy(true); setError('');
    try {
      await api('POST', setup ? '/api/admin/setup' : '/api/admin/login', { username, password });
      router.replace('/admin');
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      shake.start({ x: [0, -10, 10, -8, 8, 0], transition: { duration: 0.4 } });
      setBusy(false);
    }
  }

  return (
    <motion.form
      onSubmit={onSubmit}
      method="post"
      action={setup ? '/api/admin/setup' : '/api/admin/login'}
      noValidate
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, ease: [0.2, 0.7, 0.2, 1] }}
      className="w-full max-w-[400px]"
    >
      <motion.div animate={shake} className="flex flex-col gap-4 rounded-[28px] border border-gold-dark/25 bg-card px-7 py-9 text-center shadow-[0_40px_100px_rgba(0,0,0,.5)]">
        <motion.div initial={{ rotate: -20, scale: 0.6, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 0.9, delay: 0.1 }} className="mx-auto">
          <Image src="/img/logo.png" alt="Gulmira Sweet House" width={96} height={96} priority />
        </motion.div>
        <h1 className="font-serif text-4xl font-bold">{setup ? 'Admin yaratish' : 'Admin panel'}</h1>
        <p className="text-muted">
          {setup
            ? 'Birinchi marta kiryapsiz. O\'zingizga login va parol o\'ylab toping — keyin shu bilan kirasiz.'
            : 'Davom etish uchun tizimga kiring'}
        </p>

        <label className="flex flex-col gap-1.5 text-left text-[13px] font-semibold text-muted">
          Login
          <input name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="next" maxLength={64} className="field-input" />
        </label>
        <label className="flex flex-col gap-1.5 text-left text-[13px] font-semibold text-muted">
          Parol
          <span className="relative">
            <input name="password" type={show ? 'text' : 'password'} autoComplete={setup ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go" maxLength={128} className="field-input pr-12" />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute top-1 right-1 grid size-10 place-items-center rounded-lg text-muted hover:text-cream" aria-label={show ? 'Parolni yashirish' : 'Parolni ko\'rsatish'}>
              {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
            </button>
          </span>
        </label>

        {setup && (
          <label className="flex flex-col gap-1.5 text-left text-[13px] font-semibold text-muted">
            Parolni takrorlang
            <input name="password2" type={show ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={128} className="field-input" />
          </label>
        )}

        {error && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="text-sm text-[#ffb3a8]" role="alert">{error}</motion.p>}

        <button type="submit" disabled={busy} className="btn-gold min-h-12 w-full rounded-xl text-base">
          {busy ? <><Loader2 className="size-5 animate-spin" /> {setup ? 'Yaratilmoqda…' : 'Tekshirilmoqda…'}</> : setup ? 'Yaratish va kirish' : 'Kirish'}
        </button>
        <p className="flex items-center justify-center gap-1.5 text-[13px] text-muted">
          <LockKeyhole className="size-3.5" /> Himoyalangan · 5 marta xato — 15 daqiqa blok
        </p>
      </motion.div>
    </motion.form>
  );
}

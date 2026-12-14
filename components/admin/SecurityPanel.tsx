'use client';
import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { KeyRound, Laptop, Loader2, LogOut, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react';
import { api, timeAgo } from '@/lib/admin-client';
import { useToast } from './Toast';

type Data = {
  sessions: { id: string; current: boolean; createdAt: number; lastSeen: number; ip: string | null; ua: string | null }[];
  log: { id: number; ts: number; action: string; detail: string | null; ip: string | null }[];
};

const ACTIONS: Record<string, string> = {
  login_ok: 'Muvaffaqiyatli kirish', login_failed: 'Noto\'g\'ri parol bilan urinish', login_locked: 'Bloklangan hisobga urinish',
  password_changed: 'Parol almashtirildi', sessions_revoked: 'Boshqa qurilmalar chiqarildi', cake_created: 'Tort qo\'shildi',
  cake_updated: 'Tort tahrirlandi', cake_deleted: 'Tort o\'chirildi', settings_updated: 'Sozlamalar o\'zgardi'
};
const device = (ua = '') =>
  (/iphone|ipad/i.test(ua) ? 'iPhone/iPad' : /android/i.test(ua) ? 'Android' : /windows/i.test(ua) ? 'Windows' : /mac/i.test(ua) ? 'Mac' : 'Qurilma') +
  (/edg\//i.test(ua) ? ' · Edge' : /chrome|crios/i.test(ua) ? ' · Chrome' : /safari/i.test(ua) ? ' · Safari' : /firefox/i.test(ua) ? ' · Firefox' : '');

export function SecurityPanel() {
  const [data, setData] = useState<Data | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  const load = useCallback(async () => {
    try { setData(await api<Data>('GET', '/api/admin/sessions')); } catch (e) { toast((e as Error).message, true); }
  }, [toast]);
  useEffect(() => { load(); }, [load]);

  async function changePass(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('next') !== f.get('again')) return setError('Yangi parollar bir xil emas');
    setBusy(true); setError('');
    try {
      await api('POST', '/api/admin/password', { current: f.get('current'), next: f.get('next') });
      form.reset(); toast('Parol almashtirildi'); load();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  async function revoke() {
    try { const r = await api<{ revoked: number }>('DELETE', '/api/admin/sessions'); toast(`${r.revoked} ta qurilma chiqarildi`); load(); }
    catch (e) { toast((e as Error).message, true); }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-serif text-[clamp(32px,4vw,44px)] leading-tight font-bold">Xavfsizlik</h1>
        <p className="mt-1 text-sm text-muted">Parol, kirgan qurilmalar va harakatlar tarixi</p>
      </div>

      <div className="grid grid-cols-1 gap-5 *:min-w-0 lg:grid-cols-2">
        <motion.form initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} onSubmit={changePass} noValidate className="flex flex-col gap-4 rounded-3xl border border-gold-dark/20 bg-card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-[17px] font-bold"><KeyRound className="size-5 text-gold" /> Parolni almashtirish</h2>
          <input type="text" name="username" autoComplete="username" className="hidden" readOnly />
          {[['current', 'Joriy parol', 'current-password'], ['next', 'Yangi parol', 'new-password'], ['again', 'Yangi parolni takrorlang', 'new-password']].map(([n, l, ac]) => (
            <label key={n} className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">{l}<input name={n} type="password" autoComplete={ac} autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={128} className="field-input" /></label>
          ))}
          <p className="text-[13px] text-muted">Kamida 10 belgi, harf va raqam bo&apos;lsin. Almashtirilgach boshqa qurilmalar avtomatik chiqariladi.</p>
          {error && <p className="text-sm text-[#ffb3a8]" role="alert">{error}</p>}
          <button type="submit" disabled={busy} className="btn-gold min-h-12 self-start rounded-xl px-6 max-sm:w-full">{busy && <Loader2 className="size-5 animate-spin" />} Parolni almashtirish</button>
        </motion.form>

        <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="flex flex-col gap-3 rounded-3xl border border-gold-dark/20 bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[17px] font-bold"><ShieldCheck className="size-5 text-mint" /> Kirgan qurilmalar</h2>
            <button type="button" onClick={revoke} className="btn-ghost min-h-10 rounded-xl px-3.5 text-sm"><LogOut className="size-4" /> Boshqalarini chiqarish</button>
          </div>
          <ul className="divide-y divide-cream/5">
            {data?.sessions.map((s) => (
              <li key={s.id} className="flex items-center gap-3 py-3">
                <span className="grid size-10 place-items-center rounded-xl bg-gold/10 text-gold">{/iphone|android|mobi/i.test(s.ua || '') ? <Smartphone className="size-5" /> : <Laptop className="size-5" />}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{device(s.ua || '')}</p>
                  <p className="truncate text-[13px] text-muted">{s.ip} · {timeAgo(s.lastSeen)}</p>
                </div>
                {s.current && <span className="rounded-full bg-mint/15 px-2.5 py-1 text-[11px] font-bold text-mint">Shu qurilma</span>}
              </li>
            ))}
          </ul>
        </motion.section>
      </div>

      <motion.section initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16 }} className="rounded-3xl border border-gold-dark/20 bg-card p-5 sm:p-6">
        <h2 className="mb-2 text-[17px] font-bold">Oxirgi harakatlar</h2>
        <ul className="divide-y divide-cream/5">
          {data?.log.length ? data.log.map((a) => {
            const warn = /failed|locked/.test(a.action);
            return (
              <li key={a.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="flex min-w-0 items-center gap-3">
                  {warn ? <ShieldAlert className="size-5 shrink-0 text-rose" /> : <span className="size-2 shrink-0 rounded-full bg-gold" />}
                  <div className="min-w-0">
                    <p className="font-semibold">{ACTIONS[a.action] || a.action}</p>
                    <p className="truncate text-[13px] text-muted">{[a.detail, a.ip].filter(Boolean).join(' · ')}</p>
                  </div>
                </div>
                <span className={`shrink-0 text-[12px] ${warn ? 'rounded-full bg-rose/15 px-2 py-0.5 font-bold text-[#ffb3a8]' : 'text-muted'}`}>{timeAgo(a.ts)}</span>
              </li>
            );
          }) : <li className="py-6 text-center text-sm text-muted">Hali yozuv yo&apos;q</li>}
        </ul>
      </motion.section>
    </div>
  );
}

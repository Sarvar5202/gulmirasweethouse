'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';
import { Hash, Loader2, Phone, Save } from 'lucide-react';
import { api } from '@/lib/admin-client';
import type { PublicSettings } from '@/lib/client';
import { InstagramIcon, TelegramIcon } from '@/components/site/icons';
import { useToast } from './Toast';

const FIELDS = [
  { name: 'telegram', label: 'Telegram havolasi', placeholder: 'https://t.me/...', type: 'url', icon: <TelegramIcon className="size-5" /> },
  { name: 'instagram', label: 'Instagram havolasi', placeholder: 'https://www.instagram.com/...', type: 'url', icon: <InstagramIcon className="size-5" /> },
  { name: 'phone', label: 'Telefon raqam (ixtiyoriy — saytning pastida chiqadi)', placeholder: '+998 90 123 45 67', type: 'tel', icon: <Phone className="size-5" /> },
  { name: 'variety', label: '«Necha xil tort» yozuvi', placeholder: '15+', type: 'text', icon: <Hash className="size-5" /> }
] as const;

export function SettingsForm({ initial }: { initial: PublicSettings }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    try {
      await api('PUT', '/api/admin/settings', Object.fromEntries(FIELDS.map((x) => [x.name, String(f.get(x.name) || '')])));
      toast('Sozlamalar saqlandi');
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-serif text-[clamp(32px,4vw,44px)] leading-tight font-bold">Sozlamalar</h1>
        <p className="mt-1 text-sm text-muted">Saytdagi havolalar va ma&apos;lumotlar</p>
      </div>
      <form onSubmit={submit} noValidate className="flex max-w-[680px] min-w-0 flex-col gap-4 rounded-3xl border border-gold-dark/20 bg-card p-5 sm:p-7">
        {FIELDS.map((x, i) => (
          <motion.label key={x.name} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">
            {x.label}
            <span className="relative">
              <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-gold">{x.icon}</span>
              <input name={x.name} type={x.type} defaultValue={initial[x.name]} placeholder={x.placeholder} maxLength={300} className="field-input pl-11" inputMode={x.type === 'tel' ? 'tel' : x.type === 'url' ? 'url' : undefined} />
            </span>
          </motion.label>
        ))}
        {error && <p className="text-sm text-[#ffb3a8]" role="alert">{error}</p>}
        <button type="submit" disabled={busy} className="btn-gold mt-2 min-h-12 self-start rounded-xl px-6 max-sm:w-full">
          {busy ? <Loader2 className="size-5 animate-spin" /> : <Save className="size-5" />} Saqlash
        </button>
      </form>
    </div>
  );
}

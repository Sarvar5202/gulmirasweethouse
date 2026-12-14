'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, EyeOff, ImagePlus, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
import { api, shrinkImage, upload } from '@/lib/admin-client';
import { formatSum } from '@/lib/client';
import type { CakeDTO } from '@/lib/cakes';
import { useToast } from './Toast';

const ease = [0.2, 0.7, 0.2, 1] as const;

export function CakesManager({ initial }: { initial: CakeDTO[] }) {
  const [cakes, setCakes] = useState(initial);
  const [editing, setEditing] = useState<CakeDTO | 'new' | null>(null);
  const toast = useToast();

  const reload = async () => setCakes(await api<CakeDTO[]>('GET', '/api/admin/cakes'));

  async function move(i: number, dir: -1 | 1) {
    const next = [...cakes];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setCakes(next);
    try { await api('POST', '/api/admin/cakes/order', { ids: next.map((c) => c.id) }); toast('Tartib saqlandi'); }
    catch (e) { toast((e as Error).message, true); reload(); }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[clamp(32px,4vw,44px)] leading-tight font-bold">Tortlar</h1>
          <p className="mt-1 text-sm text-muted">Rasm, nom, narx — hammasi shu yerdan. Saytda darhol yangilanadi.</p>
        </div>
        <button type="button" onClick={() => setEditing('new')} className="btn-gold min-h-12 rounded-xl px-5 max-sm:w-full">
          <Plus className="size-5" /> Yangi tort qo&apos;shish
        </button>
      </div>

      {!cakes.length && (
        <button type="button" onClick={() => setEditing('new')} className="grid place-items-center gap-2 rounded-3xl border-2 border-dashed border-gold/40 p-12 text-center text-muted hover:border-gold">
          <ImagePlus className="size-10 text-gold" /> Hali tort yo&apos;q — birinchisini qo&apos;shing
        </button>
      )}

      <motion.div layout className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-4">
        <AnimatePresence initial={false}>
          {cakes.map((c, i) => (
            <motion.article
              key={c.id}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.35, ease }}
              className="group flex flex-col overflow-hidden rounded-3xl border border-gold-dark/20 bg-card transition-colors hover:border-gold-dark"
            >
              <button type="button" onClick={() => setEditing(c)} className="relative aspect-[16/10] overflow-hidden bg-card-2" aria-label={`${c.name} — tahrirlash`}>
                {c.thumb && /* eslint-disable-next-line @next/next/no-img-element */ <img src={c.thumb} alt="" className="size-full object-cover transition-transform duration-500 group-hover:scale-105" loading="lazy" />}
                {!c.visible && <span className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-ink/85 px-3 py-1 text-xs font-bold text-muted"><EyeOff className="size-3.5" /> Yashirilgan</span>}
                <span className="absolute top-3 right-3 rounded-full bg-ink/80 px-2.5 py-1 text-xs font-bold text-gold">#{i + 1}</span>
              </button>
              <div className="flex flex-1 flex-col gap-0.5 px-4 pt-3.5">
                <h3 className="font-serif text-2xl font-bold">{c.name}</h3>
                <p className="text-sm font-bold text-gold">
                  {c.price != null ? `${formatSum(c.price)} so'm${c.priceUnit ? ' / ' + c.priceUnit : ''}` : <span className="text-muted">Narx kiritilmagan</span>}
                </p>
              </div>
              <div className="flex gap-2 p-4">
                <button type="button" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-11 place-items-center rounded-xl border border-gold-dark/25 disabled:opacity-30" aria-label="Yuqoriga"><ArrowUp className="size-5" /></button>
                <button type="button" disabled={i === cakes.length - 1} onClick={() => move(i, 1)} className="grid size-11 place-items-center rounded-xl border border-gold-dark/25 disabled:opacity-30" aria-label="Pastga"><ArrowDown className="size-5" /></button>
                <button type="button" onClick={() => setEditing(c)} className="btn-ghost min-h-11 flex-1 rounded-xl text-sm"><Pencil className="size-4" /> Tahrirlash</button>
              </div>
            </motion.article>
          ))}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {editing && (
          <CakeEditor
            key="editor"
            cake={editing === 'new' ? null : editing}
            onClose={() => setEditing(null)}
            onSaved={(msg) => { setEditing(null); toast(msg); reload(); }}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function CakeEditor({ cake, onClose, onSaved }: { cake: CakeDTO | null; onClose: () => void; onSaved: (msg: string) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(cake?.thumb ?? null);
  const [price, setPrice] = useState(cake?.price != null ? formatSum(cake.price) : '');
  const [drag, setDrag] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmDel, setConfirmDel] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !busy && onClose();
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [busy, onClose]);

  useEffect(() => () => { if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview); }, [preview]);

  async function pick(f?: File | null) {
    if (!f) return;
    if (!f.type.startsWith('image/') && !/\.(heic|heif|jpe?g|png|webp)$/i.test(f.name)) return setError('Faqat rasm tanlang');
    setError('');
    const small = await shrinkImage(f);
    setFile(small);
    setPreview(URL.createObjectURL(small));
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (!String(f.get('name') || '').trim()) return setError('Tort nomini yozing');
    if (!cake && !file) return setError('Tort rasmini tanlang');
    const fd = new FormData();
    for (const k of ['name', 'tag', 'priceUnit', 'description']) fd.append(k, String(f.get(k) || '').trim());
    fd.append('price', price.replace(/\D/g, ''));
    fd.append('visible', f.get('visible') ? '1' : '0');
    if (file) fd.append('image', file, file.name || 'cake.jpg');
    setBusy(true); setError(''); setProgress(file ? 0 : null);
    try {
      await upload(cake ? 'PUT' : 'POST', cake ? `/api/admin/cakes/${cake.id}` : '/api/admin/cakes', fd, setProgress);
      onSaved(cake ? 'Tort yangilandi' : 'Yangi tort qo\'shildi');
    } catch (err) {
      setError((err as Error).message); setBusy(false); setProgress(null);
    }
  }

  async function remove() {
    if (!cake) return;
    setBusy(true);
    try { await api('DELETE', `/api/admin/cakes/${cake.id}`); onSaved('Tort o\'chirildi'); }
    catch (err) { setError((err as Error).message); setBusy(false); setConfirmDel(false); }
  }

  return (
    <motion.div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => !busy && onClose()} />
      <motion.form
        onSubmit={submit}
        noValidate
        role="dialog" aria-modal="true" aria-labelledby="editor-title"
        initial={{ y: '100%', opacity: 0.6 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '100%', opacity: 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 34 }}
        className="relative flex max-h-[94dvh] w-full max-w-[620px] flex-col overflow-hidden rounded-t-[28px] border border-gold-dark/25 bg-card shadow-2xl sm:rounded-[28px]"
      >
        <span className="mx-auto mt-2.5 h-1.5 w-12 rounded-full bg-cream/20 sm:hidden" />
        <header className="flex items-center justify-between border-b border-gold-dark/20 px-5 py-4">
          <h2 id="editor-title" className="font-serif text-[28px] font-bold">{cake ? 'Tortni tahrirlash' : 'Yangi tort'}</h2>
          <button type="button" onClick={onClose} disabled={busy} className="grid size-11 place-items-center rounded-xl border border-gold-dark/25" aria-label="Yopish"><X className="size-5" /></button>
        </header>

        <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain p-5">
          <label
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
            className={`relative grid aspect-[16/10] min-h-44 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-2xl border-2 border-dashed bg-[#0f0d09] transition ${drag ? 'border-gold bg-gold/5' : 'border-gold/40 hover:border-gold'}`}
          >
            <input ref={inputRef} type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
            <AnimatePresence mode="wait">
              {preview ? (
                <motion.img key={preview} src={preview} alt="" initial={{ opacity: 0, scale: 1.05 }} animate={{ opacity: 1, scale: 1 }} className="absolute inset-0 size-full object-cover" />
              ) : (
                <motion.span key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-2 p-6 text-center">
                  <ImagePlus className="size-11 text-gold" strokeWidth={1.5} />
                  <b className="text-lg">Rasm tanlash</b>
                  <small className="max-w-[300px] text-muted">Telefonda — galereya yoki kamera. Kompyuterda — faylni tanlang yoki shu yerga tashlang.</small>
                </motion.span>
              )}
            </AnimatePresence>
            {preview && <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full border border-gold/45 bg-ink/85 px-4 py-2 text-sm font-bold whitespace-nowrap">Rasmni almashtirish</span>}
          </label>

          <Field label="Tort nomi *"><input name="name" defaultValue={cake?.name} maxLength={80} placeholder="Masalan: Snikers tort" className="field-input" /></Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Belgi (ixtiyoriy)"><input name="tag" defaultValue={cake?.tag} maxLength={30} placeholder="Hit, Yangi, Shokolad…" className="field-input" /></Field>
            <Field label="Narx birligi"><input name="priceUnit" defaultValue={cake?.priceUnit} maxLength={30} placeholder="1 kg, 1 dona, 8 kishilik…" className="field-input" /></Field>
          </div>
          <Field label="Narxi (so'm) — bo'sh qolsa «Telegramda aniqlang» chiqadi">
            <input inputMode="numeric" value={price} maxLength={14} placeholder="350 000" className="field-input"
              onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 10); setPrice(d ? formatSum(Number(d)) : ''); }} />
          </Field>
          <Field label="Tavsif"><textarea name="description" defaultValue={cake?.description} rows={3} maxLength={400} placeholder="Qisqacha: nimadan tayyorlangan, ta'mi…" className="field-input resize-y" /></Field>

          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
            <input type="checkbox" name="visible" defaultChecked={cake?.visible ?? true} className="peer sr-only" />
            <span className="relative h-[30px] w-[50px] rounded-full border border-gold-dark/30 bg-[#2a251c] transition peer-checked:border-gold-dark peer-checked:bg-gold/35 peer-focus-visible:ring-2 peer-focus-visible:ring-gold after:absolute after:top-[3px] after:left-[3px] after:size-[22px] after:rounded-full after:bg-soft after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-gold" />
            Saytda ko&apos;rinsin
          </label>

          {progress !== null && (
            <div className="h-2 overflow-hidden rounded-full bg-cream/10"><motion.div className="h-full rounded-full bg-linear-to-r from-gold-dark to-gold-light" animate={{ width: `${progress}%` }} /></div>
          )}
          {error && <p className="text-sm text-[#ffb3a8]" role="alert">{error}</p>}
        </div>

        <footer className="flex flex-wrap gap-2.5 border-t border-gold-dark/20 bg-ink-2 px-5 pt-3.5 pb-[calc(14px+env(safe-area-inset-bottom))]">
          {cake && (
            confirmDel ? (
              <div className="flex w-full items-center gap-2 sm:w-auto">
                <span className="text-sm text-[#ffb3a8]">O&apos;chirilsinmi?</span>
                <button type="button" onClick={remove} disabled={busy} className="btn min-h-11 rounded-xl border border-rose/50 bg-rose/15 px-4 text-sm text-[#ffb3a8]">Ha</button>
                <button type="button" onClick={() => setConfirmDel(false)} className="btn-ghost min-h-11 rounded-xl px-4 text-sm">Yo&apos;q</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmDel(true)} className="btn min-h-11 rounded-xl border border-rose/40 bg-rose/10 px-4 text-sm text-[#ffb3a8] max-sm:order-3 max-sm:w-full"><Trash2 className="size-4" /> O&apos;chirish</button>
            )
          )}
          <span className="hidden flex-1 sm:block" />
          <button type="button" onClick={onClose} disabled={busy} className="btn-ghost min-h-11 flex-1 rounded-xl text-sm sm:flex-none sm:px-5">Bekor qilish</button>
          <button type="submit" disabled={busy} className="btn-gold min-h-11 flex-1 rounded-xl text-sm sm:flex-none sm:px-6">
            {busy ? <><Loader2 className="size-4 animate-spin" /> {progress !== null && progress < 100 ? `${progress}%` : 'Saqlanmoqda…'}</> : 'Saqlash'}
          </button>
        </footer>
      </motion.form>
    </motion.div>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-muted">{label}{children}</label>
);

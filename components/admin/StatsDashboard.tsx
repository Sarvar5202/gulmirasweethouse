'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { animate, motion } from 'framer-motion';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Eye, MousePointerClick, Percent, RefreshCw, Send, TrendingDown, TrendingUp } from 'lucide-react';
import { api } from '@/lib/admin-client';
import { formatSum } from '@/lib/client';
import type { Stats } from '@/lib/analytics';
import { useToast } from './Toast';

type Range = 'day' | 'week' | 'month' | 'year';
const RANGES: { id: Range; label: string }[] = [
  { id: 'day', label: 'Kunlik' }, { id: 'week', label: 'Haftalik' }, { id: 'month', label: 'Oylik' }, { id: 'year', label: 'Yillik' }
];
const TITLES: Record<Range, string> = { day: 'Bugun, soatlar bo\'yicha', week: 'Oxirgi 7 kun', month: 'Oxirgi 30 kun', year: 'Oxirgi 12 oy' };
const PALETTE = ['#e6c378', '#6aa6e0', '#e0956a', '#7fd1a1', '#c59be0', '#e5786b', '#9fb0c0', '#d6c08f'];
const C = { gold: '#e6c378', sky: '#6aa6e0', peach: '#e0956a', grid: 'rgba(243,236,224,.07)', axis: '#8f8573' };

function CountUp({ value, suffix = '', decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  useEffect(() => {
    const ctl = animate(prev.current, value, {
      duration: 1.1, ease: [0.2, 0.7, 0.2, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = (decimals ? v.toFixed(decimals) : formatSum(Math.round(v))) + suffix; }
    });
    prev.current = value;
    return () => ctl.stop();
  }, [value, suffix, decimals]);
  return <span ref={ref}>0{suffix}</span>;
}

function Kpi({ label, value, delta, icon: Icon, suffix, decimals, deltaUnit = '%', i }: {
  label: string; value: number; delta: number; icon: typeof Eye; suffix?: string; decimals?: number; deltaUnit?: string; i: number;
}) {
  const up = delta > 0, down = delta < 0;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07, duration: 0.6 }}
      whileHover={{ y: -4 }}
      className="relative min-w-0 overflow-hidden rounded-3xl border border-gold-dark/20 bg-card p-4 transition-colors hover:border-gold-dark sm:p-5"
    >
      <div className="absolute -top-10 -right-10 size-32 rounded-full bg-[radial-gradient(circle,rgba(230,195,120,.12),transparent_70%)]" />
      <div className="flex items-start justify-between gap-2">
        <span className="min-w-0 text-[13px] leading-snug font-semibold text-muted">{label}</span>
        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-gold/10 text-gold sm:size-9"><Icon className="size-4 sm:size-[18px]" /></span>
      </div>
      <strong className="mt-3 block text-[clamp(28px,7vw,40px)] leading-none font-extrabold tracking-tight tabular-nums"><CountUp value={value} suffix={suffix} decimals={decimals} /></strong>
      <span className={`mt-2.5 flex items-center gap-1 text-[13px] font-bold ${up ? 'text-mint' : down ? 'text-rose' : 'text-muted'}`}>
        {up ? <TrendingUp className="size-4 shrink-0" /> : down ? <TrendingDown className="size-4 shrink-0" /> : null}
        {up ? '+' : ''}{delta}{deltaUnit}
      </span>
      <span className="block text-[11px] text-muted">oldingi davrga nisbatan</span>
    </motion.div>
  );
}

function ChartTip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-gold/45 bg-ink/95 px-3.5 py-2.5 text-[13px] shadow-2xl">
      <b className="mb-1 block text-gold">{label}</b>
      {payload.map((p) => (
        <span key={p.name} className="flex items-center gap-2"><i className="size-2 rounded-full" style={{ background: p.color }} />{p.name}: <b>{formatSum(p.value)}</b></span>
      ))}
    </div>
  );
}

function Donut({ data, unit }: { data: { name: string; value: number }[]; unit: string }) {
  const total = data.reduce((a, b) => a + b.value, 0);
  if (!total) return <p className="py-10 text-center text-sm text-muted">Hali ma&apos;lumot yo&apos;q</p>;
  return (
    <div className="flex flex-wrap items-center gap-5">
      <div className="relative size-40 shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={52} outerRadius={74} paddingAngle={3} stroke="none" animationDuration={1100}>
              {data.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <b className="text-2xl font-extrabold tabular-nums">{formatSum(total)}</b><small className="text-[11px] text-muted">{unit}</small>
        </div>
      </div>
      <ul className="flex min-w-[140px] flex-1 flex-col gap-2">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 text-sm">
            <i className="size-2.5 shrink-0 rounded-full" style={{ background: PALETTE[i % PALETTE.length] }} />
            <span className="flex-1 truncate">{d.name}</span>
            <b className="font-semibold text-muted tabular-nums">{Math.round((d.value / total) * 100)}%</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Panel = ({ title, sub, children, className = '', i = 0 }: { title: string; sub?: string; children: React.ReactNode; className?: string; i?: number }) => (
  <motion.section
    initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08, duration: 0.6 }}
    className={`flex min-w-0 flex-col gap-4 rounded-3xl border border-gold-dark/20 bg-card p-5 sm:p-6 ${className}`}
  >
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h2 className="text-[17px] font-bold">{title}</h2>
      {sub && <span className="text-[13px] text-muted">{sub}</span>}
    </div>
    {children}
  </motion.section>
);

export function StatsDashboard() {
  const [range, setRange] = useState<Range>('week');
  const [data, setData] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(false);
  const toast = useToast();

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try { setData(await api<Stats>('GET', `/api/admin/stats?range=${range}`)); }
    catch (e) { if (!silent) toast((e as Error).message, true); }
    finally { setLoading(false); }
  }, [range, toast]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const id = setInterval(() => !document.hidden && load(true), 20_000);
    return () => clearInterval(id);
  }, [load]);

  const t = data?.totals;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-[clamp(32px,4vw,44px)] leading-tight font-bold">Saytga tashriflar</h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted">
            <span className="inline-flex items-center gap-2 font-semibold text-mint">
              <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-mint opacity-60" /><span className="relative size-2.5 rounded-full bg-mint" /></span>
              Hozir saytda: {data?.live ?? 0} kishi
            </span>
            · {data ? `yangilandi ${new Date(data.generatedAt).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}` : 'yuklanmoqda…'}
            <button type="button" onClick={() => load()} className="ml-1 grid size-8 place-items-center rounded-lg hover:bg-gold/10" aria-label="Yangilash">
              <RefreshCw className={`size-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </p>
        </div>
        <div className="grid w-full grid-cols-4 rounded-full border border-gold-dark/25 bg-card p-1 sm:flex sm:w-auto" role="group" aria-label="Davr">
          {RANGES.map((r) => (
            <button key={r.id} type="button" onClick={() => setRange(r.id)} aria-pressed={range === r.id}
              className={`relative min-h-10 rounded-full px-1 text-[13px] font-semibold transition-colors sm:px-4 sm:text-sm ${range === r.id ? 'text-[#17130b]' : 'text-soft'}`}>
              {range === r.id && <motion.span layoutId="range-pill" className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
              <span className="relative">{r.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 min-[340px]:grid-cols-2 sm:gap-3.5 xl:grid-cols-4">
        <Kpi i={0} label="Tashrifchilar" value={t?.visitors ?? 0} delta={data?.delta.visitors ?? 0} icon={Eye} />
        <Kpi i={1} label="Narx ko'rildi" value={t?.price ?? 0} delta={data?.delta.price ?? 0} icon={MousePointerClick} />
        <Kpi i={2} label="Telegramga o'tdi" value={t?.telegram ?? 0} delta={data?.delta.telegram ?? 0} icon={Send} />
        <Kpi i={3} label="Konversiya" value={t?.conversion ?? 0} suffix="%" decimals={1} delta={data?.delta.conversion ?? 0} deltaUnit=" punkt" icon={Percent} />
      </div>

      <Panel title={TITLES[range]} sub="Tashrifchi · Telegram · Narx ko'rildi" i={0}>
        <div className="h-[280px] sm:h-[320px]">
          {data && (
            <ResponsiveContainer>
              <AreaChart key={range} data={data.series} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="gGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.gold} stopOpacity={0.4} /><stop offset="1" stopColor={C.gold} stopOpacity={0} /></linearGradient>
                  <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.sky} stopOpacity={0.25} /><stop offset="1" stopColor={C.sky} stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid stroke={C.grid} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: C.axis, fontSize: 11 }} tickLine={false} axisLine={false} minTickGap={18} />
                <YAxis allowDecimals={false} tick={{ fill: C.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip content={<ChartTip />} cursor={{ stroke: 'rgba(230,195,120,.4)', strokeDasharray: '3 4' }} />
                <Area name="Tashrifchi" type="monotone" dataKey="visitors" stroke={C.gold} strokeWidth={2.5} fill="url(#gGold)" animationDuration={1300} activeDot={{ r: 5, strokeWidth: 0 }} />
                <Area name="Telegram" type="monotone" dataKey="telegram" stroke={C.sky} strokeWidth={2.5} fill="url(#gSky)" animationDuration={1500} activeDot={{ r: 5, strokeWidth: 0 }} />
                <Area name="Narx ko'rildi" type="monotone" dataKey="price" stroke={C.peach} strokeWidth={2} strokeDasharray="5 5" fill="transparent" animationDuration={1700} activeDot={{ r: 5, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </div>
      </Panel>

      <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr_1fr] md:grid-cols-2">
        <Panel title="Qaysi tort qiziqtirdi" sub="«Narxini ko'rish» bosilishi" className="md:col-span-2 xl:col-span-1" i={1}>
          {data && data.byCake.some((c) => c.price || c.telegram) ? (
            <div style={{ height: Math.max(160, data.byCake.filter((c) => c.price || c.telegram).length * 42) }}>
              <ResponsiveContainer>
                <BarChart data={data.byCake.filter((c) => c.price || c.telegram)} layout="vertical" margin={{ left: 0, right: 16 }}>
                  <defs><linearGradient id="gBar" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#c99a45" /><stop offset="1" stopColor="#f1d48d" /></linearGradient></defs>
                  <XAxis type="number" hide allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={96} tick={{ fill: '#cfc4b2', fontSize: 13 }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTip />} cursor={{ fill: 'rgba(230,195,120,.06)' }} />
                  <Bar name="Narx ko'rildi" dataKey="price" fill="url(#gBar)" radius={[0, 8, 8, 0]} barSize={14} animationDuration={1200} />
                  <Bar name="Telegram" dataKey="telegram" fill={C.sky} radius={[0, 8, 8, 0]} barSize={6} animationDuration={1400} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="py-10 text-center text-sm text-muted">Bu davrda hali hech kim narx ko&apos;rmagan</p>}
        </Panel>
        <Panel title="Qayerdan kelishdi" i={2}><Donut data={data?.sources ?? []} unit="kishi" /></Panel>
        <Panel title="Qurilmalar" i={3}><Donut data={data?.devices ?? []} unit="kishi" /></Panel>
      </div>

      <p className="text-center text-xs text-muted">Statistika anonim: IP manzillar saqlanmaydi. Botlar hisobga olinmaydi.</p>
    </div>
  );
}

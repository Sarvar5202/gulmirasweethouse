// Brauzer va server uchun umumiy yordamchilar (maxfiy narsa yo'q)

export const formatSum = (n: number) => n.toLocaleString('ru-RU').replace(/ /g, ' ');

export type PublicCake = {
  id: number; name: string; description: string; tag: string;
  price: number | null; priceUnit: string; image: string | null; thumb: string | null;
};

export type PublicSettings = { telegram: string; instagram: string; phone: string; variety: string };

/** Anonim statistika hodisasi (sendBeacon — sahifadan chiqib ketsa ham yetib boradi) */
export function track(t: 'view' | 'price' | 'telegram' | 'instagram' | 'ping', c?: number) {
  if (typeof window === 'undefined') return;
  const body = JSON.stringify({ t, c, r: t === 'view' ? document.referrer : undefined });
  try {
    if (navigator.sendBeacon?.('/api/track', new Blob([body], { type: 'text/plain' }))) return;
  } catch { /* fetch bilan davom etamiz */ }
  fetch('/api/track', { method: 'POST', body, headers: { 'Content-Type': 'text/plain' }, keepalive: true }).catch(() => {});
}

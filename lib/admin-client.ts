'use client';

/** Admin API'ga so'rov. X-Requested-With — CSRF himoyasining bir qismi (server tekshiradi). */
export async function api<T = unknown>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      cache: 'no-store',
      headers: { Accept: 'application/json', 'X-Requested-With': 'gsh-admin', ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}) },
      body: body !== undefined ? JSON.stringify(body) : undefined
    });
  } catch {
    throw new Error('Internet aloqasi yo\'q');
  }
  const data = await res.json().catch(() => null);
  if (res.status === 401 && !url.endsWith('/login')) {
    window.location.href = '/admin/login';
    throw new Error('Sessiya tugadi, qayta kiring');
  }
  if (!res.ok) throw new Error(data?.error || 'Xatolik yuz berdi');
  return data as T;
}

/** Rasm bilan forma yuborish — yuklanish foizi ko'rsatiladi (telefonda sekin internet uchun). */
export function upload<T>(method: 'POST' | 'PUT', url: string, form: FormData, onProgress: (p: number) => void): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, url);
    xhr.setRequestHeader('X-Requested-With', 'gsh-admin');
    xhr.setRequestHeader('Accept', 'application/json');
    xhr.responseType = 'json';
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      if (xhr.status === 401) { window.location.href = '/admin/login'; return reject(new Error('Sessiya tugadi')); }
      if (xhr.status === 413) return reject(new Error('Rasm juda katta. Kichikroq rasm tanlang.'));
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as T);
      else reject(new Error(xhr.response?.error || 'Saqlab bo\'lmadi'));
    };
    xhr.onerror = () => reject(new Error('Internet aloqasi yo\'q'));
    xhr.send(form);
  });
}

/**
 * Telefondagi katta rasmni yuborishdan oldin kichraytiradi (2000px, JPEG 90%).
 * Natija: tezroq yuklanadi, trafik tejaladi. Brauzer o'qiy olmasa — asl fayl yuboriladi.
 */
export async function shrinkImage(file: File): Promise<File> {
  const MAX = 1800; // server baribir 1600px qiladi; fayl kichik bo'lsa telefonda tez yuklanadi
  try {
    if (!('createImageBitmap' in window)) return file;
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const k = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
    if (k === 1 && file.size < 2 * 1024 * 1024 && /jpe?g|webp/.test(file.type)) { bmp.close(); return file; }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bmp.width * k);
    canvas.height = Math.round(bmp.height * k);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close();
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.88));
    return blob ? new File([blob], 'cake.jpg', { type: 'image/jpeg' }) : file;
  } catch {
    return file;
  }
}

export const timeAgo = (ts: number) => {
  const d = Math.round((Date.now() - ts) / 1000);
  if (d < 60) return 'hozirgina';
  if (d < 3600) return `${Math.round(d / 60)} daqiqa oldin`;
  if (d < 86400) return `${Math.round(d / 3600)} soat oldin`;
  return new Date(ts).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' });
};

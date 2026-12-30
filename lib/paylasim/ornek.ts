import 'server-only';
import crypto from 'node:crypto';

// Hikâyenin köşesindeki 3B örnek baskılar Cloudinary'de durur (`karta-baski/ornek-3b/`). Hepsi önceden
// üretilmez: yalnız sıradaki hikâyelerin kullandığı kupa, renk ve tasarım, panel açılınca yüklenir.
const bulunanlar = new Set<string>();

export async function ornekVarMi(cloud: string, kimlik: string): Promise<boolean> {
  if (bulunanlar.has(kimlik)) return true;
  const res = await fetch(`https://res.cloudinary.com/${cloud}/image/upload/${kimlik}.jpg`, {
    method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(8_000),
  }).catch(() => null);
  if (res?.ok) bulunanlar.add(kimlik);
  return Boolean(res?.ok);
}

export async function ornekYukle(kimlik: string, veri: string): Promise<void> {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const key = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!cloud || !key || !secret) throw new Error('Cloudinary bilgileri eksik.');
  const timestamp = String(Math.round(Date.now() / 1000));
  const form = new FormData();
  form.append('file', veri);
  form.append('api_key', key);
  form.append('public_id', kimlik);
  form.append('timestamp', timestamp);
  form.append('signature', crypto.createHash('sha256').update(`public_id=${kimlik}&timestamp=${timestamp}${secret}`).digest('hex'));
  const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
    method: 'POST', body: form, signal: AbortSignal.timeout(30_000),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.public_id) throw new Error(`Cloudinary yükleme hatası: ${data?.error?.message || `HTTP ${res.status}`}`);
  bulunanlar.add(kimlik);
}

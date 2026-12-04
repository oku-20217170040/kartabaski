'use client';
// Tasarımı paylaşmak ve paylaşılanı açmak (tarayıcı tarafı).
import type { DesignSide } from '../cart-types';
import { saveFile } from '../cart-files';
import type { ShareData, ShareSide } from '../paylasim-turleri';
import { Side, removePhoto } from './belge';

type Saved = Pick<DesignSide, 'photos' | 'layers' | 'ready'> & { slots?: Side['slots'] };

/** Gösterilemeyen (boş) fotoğraflar çıkarılır; katmanların sırası kaymasın diye sondan. */
function usable(side: Side): Side {
  let kept = side;
  for (let i = side.photos.length - 1; i >= 0; i -= 1) if (!side.photos[i].blob.size) kept = removePhoto(kept, i);
  return kept;
}

const shareSide = (s: Side): ShareSide => ({
  layers: s.layers,
  photoCount: s.photos.length,
  ...(s.ready ? { ready: s.ready } : {}),
  ...(s.slots?.length ? { slots: s.slots } : {}),
});

export const shareUrl = (slug: string, token: string) =>
  `${window.location.origin}/tasarla/${encodeURIComponent(slug)}?paylasim=${token}`;

/** Tasarımı sunucuya kaydeder ve paylaşım bağlantısını döner. */
export async function shareDesign(input: { slug: string; color: string; twoSided: boolean; front: Side; back: Side }): Promise<string> {
  const front = usable(input.front);
  const back = input.twoSided ? usable(input.back) : { layers: [], photos: [] };
  const data: ShareData = { slug: input.slug, color: input.color, twoSided: input.twoSided, front: shareSide(front), back: shareSide(back) };
  const form = new FormData();
  form.append('tasarim', JSON.stringify(data));
  [...front.photos, ...back.photos].forEach((p, i) => form.append('foto', p.blob, `foto-${i + 1}.jpg`));
  const res = await fetch('/api/paylas', { method: 'POST', body: form });
  const body = await res.json().catch(() => null);
  if (!res.ok || typeof body?.token !== 'string') throw new Error(body?.error || 'Paylaşılamadı. Lütfen tekrar deneyin.');
  return shareUrl(input.slug, body.token);
}

/** Paylaşılan tasarımı indirir; fotoğraflar bu cihaza kaydedilir (kilidi açınca düzenlenebilsin). */
export async function openShare(token: string): Promise<{ color: string; twoSided: boolean; front: Saved; back: Saved }> {
  const res = await fetch(`/api/paylas/${token}`);
  const data = (await res.json().catch(() => null)) as ShareData | null;
  if (!res.ok || !data?.front) throw new Error('Paylaşılan tasarım bulunamadı.');
  const total = data.front.photoCount + data.back.photoCount;
  const ids = await Promise.all(Array.from({ length: total }, async (_, n) => {
    const r = await fetch(`/api/paylas/${token}/foto?n=${n}`);
    if (!r.ok) throw new Error('Fotoğraflar alınamadı.');
    return saveFile(await r.blob());
  }));
  const side = (s: ShareSide, from: number): Saved => ({
    layers: s.layers,
    photos: ids.slice(from, from + s.photoCount),
    ready: s.ready,
    ...(s.slots?.length ? { slots: s.slots } : {}),
  });
  return { color: data.color, twoSided: data.twoSided, front: side(data.front, 0), back: side(data.back, data.front.photoCount) };
}

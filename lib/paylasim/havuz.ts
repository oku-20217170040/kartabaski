// Video havuzu (saf, testli): hangi ürün için hangi tasarımla video üretilecek, açıklaması ve sıradaki boş saati.
import type { BroadcastVideo } from '../social-broadcast-types';
import { kisMevsimi } from '../kis-satiri';
import { mugModelFor } from '../mug3d';
import { kisaMetin, uzunMetin } from './metin';
import type { Paylasim, PaylasimUrun } from './types';
import { slotTimes } from './zaman';

export interface HavuzVideo {
  id: string;
  productId: string;
  sablonId: string;
  color: string;
  hook: string;
  video: BroadcastVideo;
  createdAt: number;
  yayinAt?: number; // yayınlandı: havuzdan düşer
}

export interface UretimIsi { productId: string; title: string; color: string; colors: string[]; sablonId: string }

export const HAVUZ_ADET = 4;

/** Videosu en eski (ya da hiç olmayan) ürünler; renk ve şablon her üretimde döner. */
export function uretimSec(
  urunler: PaylasimUrun[], havuz: HavuzVideo[], sablonlar: { id: string; grup: string }[], now: number, adet = HAVUZ_ADET,
): UretimIsi[] {
  const son = new Map<string, number>();
  const sayi = new Map<string, number>();
  const sablonSon = new Map<string, number>();
  for (const v of havuz) {
    son.set(v.productId, Math.max(son.get(v.productId) ?? 0, v.createdAt));
    sayi.set(v.productId, (sayi.get(v.productId) ?? 0) + 1);
    sablonSon.set(v.sablonId, Math.max(sablonSon.get(v.sablonId) ?? 0, v.createdAt));
  }
  const uygun = urunler.filter((u) => mugModelFor(u.title))
    .sort((a, b) => (son.get(a.id) ?? 0) - (son.get(b.id) ?? 0) || a.title.localeCompare(b.title, 'tr'));
  // Dini görünümlerin kendi kuralları var: otomatik havuza girmez.
  const kalan = sablonlar.filter((s) => s.grup !== 'Dini' && (s.grup !== 'Kış' || kisMevsimi(now)))
    .sort((a, b) => (sablonSon.get(a.id) ?? 0) - (sablonSon.get(b.id) ?? 0));
  if (!uygun.length || !kalan.length) return [];
  // Art arda iki video aynı başlıktan seçilmesin.
  const secilen: typeof kalan = [];
  while (secilen.length < Math.min(adet, kalan.length)) {
    const onceki = secilen[secilen.length - 1]?.grup;
    const aday = kalan.find((s) => !secilen.includes(s) && s.grup !== onceki) ?? kalan.find((s) => !secilen.includes(s))!;
    secilen.push(aday);
  }
  return secilen.map((s, i) => {
    const u = uygun[i % uygun.length];
    const colors = u.colors.map((c) => c.name);
    const color = colors.length ? colors[((sayi.get(u.id) ?? 0) + i) % colors.length] : '';
    return { productId: u.id, title: u.title, color, colors, sablonId: s.id };
  });
}

/** Videonun açıklaması: kanca ilk satırda. `kisa` Threads içindir. */
export function videoMetni(hook: string, u: PaylasimUrun, elle = ''): { uzun: string; kisa: string } {
  if (elle) return { uzun: elle, kisa: elle.slice(0, 500) };
  const bas = hook ? `${hook}\n\n` : '';
  return { uzun: `${bas}${uzunMetin(u, '')}`, kisa: `${bas}${kisaMetin(u, '', 500 - bas.length)}` };
}

/** Video saatlerinden, sırada başka video olmayan ilki. */
export function bosVideoSaati(times: string[], items: Paylasim[], now: number): number | null {
  const dolu = new Set(items.filter((i) => i.kind === 'video' && i.status !== 'iptal').map((i) => i.at));
  return slotTimes(times, now, 60).find((t) => !dolu.has(t)) ?? null;
}

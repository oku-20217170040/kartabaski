// Video havuzu (saf, testli): hangi ürün için hangi tasarımla video üretilecek, açıklaması ve sıradaki boş saati.
import type { BroadcastVideo } from '../social-broadcast-types';
import { kisMevsimi } from '../kis-satiri';
import { mugModelFor } from '../mug3d';
import { kisaMetin, uzunMetin } from './metin';
import type { Hava, HavuzMuzik } from './muzik';
import type { Plan } from '../video/model';
import type { Paylasim, PaylasimUrun } from './types';
import { slotTimes } from './zaman';

/** Videonun yeniden açılıp düzenlenmesi için gerekenler. `kurgu` taslağı yalnız üretildiği cihazda durur. */
export type Tarif =
  | { tur: 'sablon'; sablonId: string; isim: string; plan: Plan; tek?: boolean } // tek yoksa iki yüze baskı
  | { tur: 'kurgu'; projeId: string };

export interface HavuzVideo {
  id: string;
  productId: string;
  sablonId: string;
  color: string;
  hook: string;
  video: BroadcastVideo;
  createdAt: number;
  yayinAt?: number; // yayınlandı: havuzdan düşer
  muzik?: HavuzMuzik | null;
  tarif?: Tarif | null;
  /** Hazır açıklama (dini söz, hikâye): yoksa ürün bilgisinden yazılır. */
  caption?: string;
  /** Müşteri siparişinden yapıldıysa: sipariş silinince video da silinir. */
  order?: string;
  /** Dini içerik: açıklamasına ürün ve fiyat yazılmaz. */
  dini?: boolean;
}

export interface UretimIsi { productId: string; title: string; color: string; colors: string[]; sablonId: string }

/** "Havuzu doldur" isteği. Boş alan "fark etmez" demektir. */
export interface Istek {
  adet: number;
  urunler: string[];
  renk: string;
  grup: string;
  hava: Hava;
  saniye: number;
  yazi: string;
  isim: string;
  gorunum: string;
  /** 'oto' | 'sessiz' | 'cihaz' | parça kimliği */
  muzik: string;
  /** Yalnız ön yüze baskı; boşsa tasarım iki yüze de basılır. */
  tek: boolean;
}

export const HAVUZ_ADET = 4;
export const EN_COK_ADET = 8;
export const SURELER = [10, 15, 20, 30, 45, 60];
export const BOS_ISTEK: Istek = { adet: HAVUZ_ADET, urunler: [], renk: '', grup: '', hava: '', saniye: 0, yazi: '', isim: '', gorunum: '', muzik: 'oto', tek: false };

/** Videoya girebilecek şablon başlıkları (Dini yok; Kış yalnız mevsiminde). */
export const videoSablonlari = <T extends { grup: string }>(sablonlar: T[], now: number): T[] =>
  sablonlar.filter((s) => s.grup !== 'Dini' && (s.grup !== 'Kış' || kisMevsimi(now)));

/** Videosu en eski (ya da hiç olmayan) ürünler; renk ve şablon her üretimde döner. */
export function uretimSec(
  urunler: PaylasimUrun[], havuz: HavuzVideo[], sablonlar: { id: string; grup: string }[], now: number, istek: Partial<Istek> = {},
): UretimIsi[] {
  const adet = Math.min(EN_COK_ADET, Math.max(1, Math.round(istek.adet ?? HAVUZ_ADET) || HAVUZ_ADET));
  const son = new Map<string, number>();
  const sayi = new Map<string, number>();
  const sablonSon = new Map<string, number>();
  for (const v of havuz) {
    son.set(v.productId, Math.max(son.get(v.productId) ?? 0, v.createdAt));
    sayi.set(v.productId, (sayi.get(v.productId) ?? 0) + 1);
    sablonSon.set(v.sablonId, Math.max(sablonSon.get(v.sablonId) ?? 0, v.createdAt));
  }
  const secili = istek.urunler ?? [];
  const uygun = urunler
    .filter((u) => mugModelFor(u.title) && (!secili.length || secili.includes(u.id)))
    .filter((u) => !istek.renk || u.colors.some((c) => c.name === istek.renk))
    .sort((a, b) => (son.get(a.id) ?? 0) - (son.get(b.id) ?? 0) || a.title.localeCompare(b.title, 'tr'));
  const kalan = videoSablonlari(sablonlar, now)
    .filter((s) => !istek.grup || s.grup === istek.grup)
    .sort((a, b) => (sablonSon.get(a.id) ?? 0) - (sablonSon.get(b.id) ?? 0));
  if (!uygun.length || !kalan.length) return [];
  // Art arda iki video aynı başlıktan seçilmesin.
  const secilen: typeof kalan = [];
  while (secilen.length < adet) {
    const tur = secilen.slice(secilen.length - (secilen.length % kalan.length));
    const onceki = secilen[secilen.length - 1]?.grup;
    secilen.push(kalan.find((s) => !tur.includes(s) && s.grup !== onceki) ?? kalan.find((s) => !tur.includes(s))!);
  }
  return secilen.map((s, i) => {
    const u = uygun[i % uygun.length];
    const colors = u.colors.map((c) => c.name);
    const color = istek.renk || (colors.length ? colors[((sayi.get(u.id) ?? 0) + i) % colors.length] : '');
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

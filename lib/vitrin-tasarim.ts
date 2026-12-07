// Ana sayfa vitrininde fotoğraflı tasarım: iki yüzün katmanları ve fotoğrafları (saf kısımlar testli).
// Ana sayfa paketine girdiği için yazı tipi kataloğu ve kupa modelleri içe aktarılmaz.
import type { SideId } from './design-sides';
import { PRINT_FONTS, PrintContent, PrintFont } from './mug-print';
import type { Assets } from './tasarim/ciz';
import { Layer, printableLayers } from './tasarim/model';

export interface HeroPhoto {
  file: Blob;
  image: HTMLImageElement;
  /** Arka planı silinmiş hali (istenince hazırlanır). */
  cut?: HTMLImageElement;
}

export interface HeroSide { layers: Layer[]; photos: HeroPhoto[] }
export type HeroDesign = Record<SideId, HeroSide>;

/** İki yüzde toplam fotoğraf sınırı (sipariş satırıyla aynı). */
export const MAX_HERO_PHOTOS = 8;

export const emptyDesign = (): HeroDesign => ({ front: { layers: [], photos: [] }, back: { layers: [], photos: [] } });

/** Vitrindeki yazılar yalnız düz ve el yazısıdır; katmanlar tasarım ekranında aynen açılır. */
export const sideAssets = (side: HeroSide): Assets => ({
  font: (l) => {
    const { family, weight } = PRINT_FONTS[l.font as PrintFont] ?? PRINT_FONTS.duz;
    return { family, weight, style: 'normal' };
  },
  photo: (l) => {
    const p = side.photos[l.n];
    return p ? (l.cut && p.cut) || p.image : null;
  },
  shape: () => null,
});

/** Yüzün kupaya çizilecek hali. */
export const sideContent = (side: HeroSide): PrintContent => ({ text: '', font: 'duz', photo: null, layers: side.layers, assets: sideAssets(side) });

/** Silinen katmanların fotoğrafları ve boş yazılar atılır; fotoğraf sıraları yeniden numaralanır. */
export function compactSide(side: HeroSide): HeroSide {
  const layers = printableLayers(side.layers).filter((l) => l.kind !== 'photo' || Boolean(side.photos[l.n]));
  const used = Array.from(new Set(layers.flatMap((l) => (l.kind === 'photo' ? [l.n] : [])))).sort((a, b) => a - b);
  return {
    photos: used.map((n) => side.photos[n]),
    layers: layers.map((l) => (l.kind === 'photo' ? { ...l, n: used.indexOf(l.n) } : l)),
  };
}

/** Basılacak bir şey kalmadıysa null. */
export function compactDesign(design: HeroDesign): HeroDesign | null {
  const next = { front: compactSide(design.front), back: compactSide(design.back) };
  return next.front.layers.length || next.back.layers.length ? next : null;
}

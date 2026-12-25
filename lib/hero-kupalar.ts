// Açılış ekranlarının kupaları: üç boyutlu modeli olan her ürün, küçükten büyüğe.
import type { Product } from '@/types';
import type { HeroKupa } from './hero';
import { MUG_MODELS, mugModelFor } from './mug3d';
import { displayTitle, formatPriceRange } from './format';
import { getActive, getPriceMax, getPriceMin, getSlug, getTitle } from './product-utils';
import { tiersFor, type DiscountTier } from './indirim';
import { HERO_PRODUCT_SLUG } from './vitrin';
import { type SoldOut, soldOutLast } from './stok';

/** Açılışta seçili gelen renk renklilerden olsun; komşu kupalar sırayla farklı renk alır. */
const LIKED = ['mavi', 'kırmızı', 'turuncu', 'yeşil', 'lacivert', 'pembe', 'sarı', 'koyu yeşil'];
const PLAIN = ['beyaz', 'transparan'];

export function colouredFirst(colors: string[], turn: number): string[] {
  const names = colors.map((c) => c.toLocaleLowerCase('tr-TR'));
  const start = ((turn % LIKED.length) + LIKED.length) % LIKED.length;
  const liked = [...LIKED.slice(start), ...LIKED.slice(0, start)].find((c) => names.includes(c));
  const at = liked ? names.indexOf(liked) : names.findIndex((c) => !PLAIN.includes(c));
  return at > 0 ? [colors[at], ...colors.filter((_, i) => i !== at)] : colors;
}

/** Kaba hacim: gövde çapının karesi × yükseklik (cm). */
export function mugVolume(id: keyof typeof MUG_MODELS): number {
  const size = MUG_MODELS[id].size;
  return size ? size.diameter ** 2 * size.height : 8 ** 2 * 7.5;
}

/** Tasarım ekranındaki "Kupa çeşidi" listesi. */
export interface MugChoice { slug: string; title: string; model: keyof typeof MUG_MODELS; image: string; price: string; colors: string[] }

/** Modeli olan ürünler küçükten büyüğe, tükenenler en sonda. */
const bySize = (products: Product[], gone: SoldOut): Product[] => {
  const volume = (p: Product) => { const m = mugModelFor(getTitle(p)); return m ? mugVolume(m.id) : 0; };
  return soldOutLast(products.filter(getActive).sort((a, b) => volume(a) - volume(b)), gone);
};

/** Üç boyutlu modeli olan bütün satıştaki kupalar, küçükten büyüğe; tükenenler sonda. */
export function mugChoices(products: Product[], gone: SoldOut = {}): MugChoice[] {
  return bySize(products, gone).flatMap((p): MugChoice[] => {
    const model = mugModelFor(getTitle(p));
    return model ? [{
      slug: getSlug(p), title: displayTitle(getTitle(p)), model: model.id as MugChoice['model'], image: p.images?.[0] ?? '',
      price: formatPriceRange(getPriceMin(p), 0), colors: (p.colors ?? []).map((c) => c.name).filter(Boolean),
    }] : [];
  });
}

export function heroKupalar(products: Product[], standard: DiscountTier[], gone: SoldOut = {}): HeroKupa[] {
  const seen = new Set<string>();
  const list = bySize(products, gone).flatMap((p): HeroKupa[] => {
    const model = mugModelFor(getTitle(p));
    if (!model || seen.has(model.id)) return [];
    seen.add(model.id);
    const colors = (p.colors ?? []).map((c) => c.name).filter(Boolean);
    // Yalnız sepetin okuduğu alanlar gider: uzun açıklamalar sayfayı ağırlaştırmasın.
    const slim = {
      id: p.id, slug: getSlug(p), title: getTitle(p), category: p.category, priceMin: getPriceMin(p),
      images: (p.images ?? []).slice(0, 1),
      colors: (p.colors ?? []).map((c) => ({ ...c, images: (c.images ?? []).slice(0, 1) })),
      discountTiers: tiersFor(p, standard),
    };
    return [{
      slug: getSlug(p),
      title: displayTitle(getTitle(p)),
      price: formatPriceRange(getPriceMin(p), getPriceMax(p)),
      model: model.id,
      colors,
      product: JSON.parse(JSON.stringify(slim)) as Product,
    }];
  });
  // Açılışta ortada duran kupa mavi başlar.
  const middle = Math.max(0, list.findIndex((k) => k.slug === HERO_PRODUCT_SLUG));
  return list.map((k, i) => ({ ...k, colors: colouredFirst(k.colors, i - middle) }));
}

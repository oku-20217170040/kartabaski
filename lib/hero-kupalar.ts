// Açılış ekranlarının kupaları: üç boyutlu modeli olan her ürün, küçükten büyüğe.
import type { Product } from '@/types';
import type { HeroKupa } from './hero';
import { MUG_MODELS, mugModelFor } from './mug3d';
import { displayTitle, formatPriceRange } from './format';
import { getActive, getPriceMax, getPriceMin, getSlug, getTitle } from './product-utils';
import { tiersFor, type DiscountTier } from './indirim';

/** Kaba hacim: gövde çapının karesi × yükseklik (cm). */
export function mugVolume(id: keyof typeof MUG_MODELS): number {
  const size = MUG_MODELS[id].size;
  return size ? size.diameter ** 2 * size.height : 8 ** 2 * 7.5;
}

export function heroKupalar(products: Product[], standard: DiscountTier[]): HeroKupa[] {
  const seen = new Set<string>();
  return products.filter(getActive).flatMap((p): HeroKupa[] => {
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
  }).sort((a, b) => mugVolume(a.model) - mugVolume(b.model));
}

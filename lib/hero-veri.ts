import 'server-only';

import { getCachedProducts } from './products-cache';
import { getStandardTiers } from './indirim-ayar';
import { heroKupalar } from './hero-kupalar';
import { getSoldOut } from './stok-sunucu';
import { kisMevsimi } from './kis-satiri';
import { getActive, getPriceMax, getPriceMin } from './product-utils';

/** Önbellekteki ürünler (`products` etiketi). */
export const getProducts = getCachedProducts;

/** Açılış ekranının verisi (ana sayfa ve önizleme ortak). */
export async function loadHeroData() {
  const [products, standard, gone] = await Promise.all([getProducts(), getStandardTiers(), getSoldOut()]);
  const prices = products.filter(getActive).map((p) => getPriceMin(p) || getPriceMax(p)).filter((n) => n > 0);
  return {
    kupalar: heroKupalar(products, standard, gone),
    season: kisMevsimi(Date.now()),
    lowestPrice: prices.length ? Math.min(...prices) : null,
  };
}

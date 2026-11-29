// Vitrinde seçilebilen kupalar (yayındaki ürünler).
import 'server-only';

import { unstable_cache } from 'next/cache';
import { getProductsServer } from './products-server';
import { cloudinaryUrl, displayTitle } from './format';
import { getActive, getSlug, getTitle } from './product-utils';
import { DEFAULT_CUP } from './vitrin-sablon';

export interface ShowcaseCup { slug: string; title: string; image: string }

const read = unstable_cache(async (): Promise<ShowcaseCup[]> => {
  const all = await getProductsServer();
  return all.flatMap((p) => {
    const image = p.images?.[0] ?? p.colors?.find((c) => c.images?.[0])?.images[0];
    return getActive(p) && image
      ? [{ slug: getSlug(p), title: displayTitle(getTitle(p)), image: cloudinaryUrl(image, 'f_auto,q_auto,w_160,h_160,c_fill,g_auto') }]
      : [];
  });
}, ['vitrin-kupalar'], { tags: ['products'], revalidate: 3600 });

/** Okunamazsa boş döner; vitrin varsayılan kupayla çalışır. Varsayılan kupa listenin başındadır. */
export const showcaseCups = () => read()
  .then((list) => [...list].sort((a, b) => Number(b.slug === DEFAULT_CUP) - Number(a.slug === DEFAULT_CUP)))
  .catch((e): ShowcaseCup[] => {
    console.error('[vitrin-kupalar]', e);
    return [];
  });

'use client';

import { useEffect, useState } from 'react';
import { loadFile } from '@/lib/cart-files';
import { cartImageSrc } from '@/lib/cart-products';
import type { CartItem } from '@/lib/cart-types';

/** Satır görseli: cihazdaki kupa önizlemesi ya da ilk fotoğraf; yoksa ürün görseli. */
export default function Kucuk({ item }: { item: CartItem }) {
  const fileId = item.design?.preview ?? item.design?.photos[0] ?? item.design?.back?.photos[0];
  // İki yüzü yan yana gösteren önizleme kırpılmaz.
  const wide = Boolean(item.design?.back && item.design.preview);
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!fileId) { setUrl(null); return; }
    let alive = true;
    let made: string | null = null;
    loadFile(fileId).then((blob) => {
      if (!alive || !blob) return;
      made = URL.createObjectURL(blob);
      setUrl(made);
    }).catch(() => {});
    return () => { alive = false; if (made) URL.revokeObjectURL(made); };
  }, [fileId]);
  const src = url ?? cartImageSrc(item.design?.ready?.image ?? item.image);
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className={wide ? 'is-wide' : undefined} /> : null;
}

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/cart-context';
import { useTukenen } from '@/components/StokProvider';
import { productSoldOut } from '@/lib/stok';
import { lineKey } from '@/lib/cart';
import { GIFT_CATEGORY, GIFT_SLUG_PREFIX, giftProductId, type Gift } from '@/lib/hediyelik';

// Yalnız sepete gereken alanlar alınır: istemciye giden veriye tedarik notu girmez.
export default function SepeteEkle({ gift, kucuk = false }: { gift: Pick<Gift, 'id' | 'title' | 'price' | 'images' | 'active'>; kucuk?: boolean }) {
  const { save, items } = useCart();
  const [added, setAdded] = useState(false);
  const productId = giftProductId(gift.id);
  const soldOut = productSoldOut([], useTukenen(productId));

  const add = () => {
    const key = lineKey(productId);
    const inCart = items.find((i) => i.key === key)?.qty ?? 0;
    save({
      key, productId, slug: `${GIFT_SLUG_PREFIX}${gift.id}`, title: gift.title, unitPrice: gift.price,
      discountTiers: [], image: gift.images[0] ?? null, category: GIFT_CATEGORY, qty: inCart + 1,
    });
    setAdded(true);
  };

  if (kucuk) {
    const inCart = items.some((i) => i.productId === productId);
    return (
      <button type="button" className={`btn ${inCart ? 'btn-primary' : 'btn-outline'}`} onClick={add} disabled={soldOut || !gift.active || inCart} aria-label={inCart ? `${gift.title} sepete eklendi` : `${gift.title} sepete ekle`}>
        {added || inCart ? 'Eklendi' : 'Ekle'}
      </button>
    );
  }

  if (soldOut || !gift.active) {
    return <button type="button" className="btn btn-primary btn-block" disabled>{soldOut ? 'Tükendi' : 'Satışta değil'}</button>;
  }
  return (
    <>
      <button type="button" className="btn btn-primary btn-block" onClick={add}>Sepete ekle</button>
      <p role="status">{added && <>Sepete eklendi. <Link href="/sepet" className="pdp-ask">Sepete git</Link></>}</p>
    </>
  );
}

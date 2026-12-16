'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useTukenen } from '@/components/StokProvider';
import { productSoldOut } from '@/lib/stok';
import { giftHref, giftProductId, type GiftSuggestion } from '@/lib/hediyelik';
import { cloudinaryUrl, formatPriceRange } from '@/lib/format';

/** Kupa kartıyla aynı görünüm: hediyelik de ana listenin bir ürünü. */
export default function HediyeKarti({ gift }: { gift: GiftSuggestion }) {
  const soldOut = productSoldOut([], useTukenen(giftProductId(gift.id)));
  return (
    <Link href={giftHref(gift.id)} className="product-card">
      <div className="product-card-media">
        {gift.images[0]
          ? <Image src={cloudinaryUrl(gift.images[0], 'f_auto,q_auto,w_720,h_720,c_fill,g_auto')} alt={gift.title} fill sizes="(max-width: 960px) 50vw, (max-width: 1080px) 33vw, 320px" />
          : <span className="product-card-noimg">Görsel hazırlanıyor</span>}
        {soldOut && <span className="product-card-tukendi">Tükendi</span>}
      </div>
      <div className="product-card-body">
        <h3 className="product-card-title">{gift.title}</h3>
        <p className="product-card-price">{formatPriceRange(gift.price, 0)}</p>
      </div>
    </Link>
  );
}

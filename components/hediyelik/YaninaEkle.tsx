'use client';

import Link from 'next/link';
import Image from 'next/image';
import SepeteEkle from './SepeteEkle';
import { useHediyeler } from './useHediyeler';
import { useTumTukenen } from '@/components/StokProvider';
import { productSoldOut } from '@/lib/stok';
import { giftHref, giftProductId, type GiftSuggestion } from '@/lib/hediyelik';
import { cloudinaryUrl, formatPriceRange } from '@/lib/format';

function Satir({ gift }: { gift: GiftSuggestion }) {
  return (
    <li>
      <span className="yanina-gorsel">
        {gift.images[0] && <Image src={cloudinaryUrl(gift.images[0], 'f_auto,q_auto,w_160,h_160,c_fill,g_auto')} alt="" fill sizes="56px" />}
      </span>
      <span className="yanina-ad">
        <Link href={giftHref(gift.id)}>{gift.title}<b>{formatPriceRange(gift.price, 0)}</b></Link>
      </span>
      <SepeteEkle gift={gift} kucuk />
    </li>
  );
}

/** Kupa sayfasında ana düğmenin altında: hediyeliği sayfadan ayrılmadan sepete ekler. */
export default function YaninaEkle() {
  const tukenen = useTumTukenen();
  const gifts = useHediyeler().filter((g) => !productSoldOut([], tukenen[giftProductId(g.id)])).slice(0, 3);
  if (!gifts.length) return null;
  return (
    <div className="pdp-block yanina">
      <p className="pdp-label">Yanına ekleyin, aynı pakette gelsin</p>
      <ul>{gifts.map((g) => <Satir key={g.id} gift={g} />)}</ul>
      <Link href="/hediyelik" className="pdp-ask">Tüm hediyelikler</Link>
    </div>
  );
}

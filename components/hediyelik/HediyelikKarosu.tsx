'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useHediyeler } from './useHediyeler';
import { cloudinaryUrl } from '@/lib/format';

/** Kategoriler sayfasındaki Hediyelik karosu; gösterilecek ürün yoksa hiç çıkmaz. */
export default function HediyelikKarosu() {
  const gifts = useHediyeler();
  if (!gifts.length) return null;
  const image = gifts.find((g) => g.images[0])?.images[0];
  return (
    <Link className="tile" href="/hediyelik">
      <div className="tile-media">
        {image && <Image src={cloudinaryUrl(image, 'f_auto,q_auto,w_800,h_800,c_fill')} alt="" width={800} height={800} sizes="(max-width: 640px) 50vw, (max-width: 960px) 33vw, 25vw" />}
      </div>
      <b>Hediyelik</b>
      <span>{gifts.length} ürün</span>
    </Link>
  );
}

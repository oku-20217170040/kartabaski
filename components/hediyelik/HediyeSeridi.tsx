'use client';

import Link from 'next/link';
import Image from 'next/image';
import SepeteEkle from './SepeteEkle';
import { useHediyeler } from './useHediyeler';
import { giftHref, giftProductId } from '@/lib/hediyelik';
import { useCart } from '@/lib/cart-context';
import { cloudinaryUrl, formatPriceRange } from '@/lib/format';

/** Hediyelik önerisi: sayfa önbelleğini bozmamak için tarayıcıda yüklenir; ürün yoksa hiç görünmez. */
export default function HediyeSeridi({ title = 'Yanına bir hediyelik ekleyin', hideInCart = false, exclude }: { title?: string; hideInCart?: boolean; exclude?: string }) {
  const gifts = useHediyeler();
  const { items } = useCart();
  const shown = gifts.filter((g) => g.id !== exclude && (!hideInCart || !items.some((i) => i.productId === giftProductId(g.id)))).slice(0, 4);
  if (!shown.length) return null;
  return (
    <section className="hediye-serit" aria-label={title}>
      <div className="wrap">
        <div className="hediye-serit-bas">
          <h2 className="h3">{title}</h2>
          <Link href="/hediyelik">Tümünü gör</Link>
        </div>
        <ul>
          {shown.map((g) => (
            <li key={g.id}>
              <Link href={giftHref(g.id)}>
                <span className="product-card-media">
                  {g.images[0] && <Image src={cloudinaryUrl(g.images[0], 'f_auto,q_auto,w_400,h_400,c_fill,g_auto')} alt="" fill sizes="220px" />}
                </span>
                <span className="hediye-serit-ad">{g.title}</span>
                <b>{formatPriceRange(g.price, 0)}</b>
              </Link>
              <SepeteEkle gift={g} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

import Link from 'next/link';
import { ShowcaseItem } from '@/lib/vitrin-sablon';
import SablonKarti from './SablonKarti';

interface Props {
  id: string;
  title: string;
  items: ShowcaseItem[];
  cup: string;
  moreHref: string;
  moreLabel: string;
  /** Kupa görseli yerine tasarımın kendisi. */
  flat?: boolean;
}

/** Ana sayfa ve ürün sayfasındaki şablon seçkisi. */
export default function SablonSeridi({ id, title, items, cup, moreHref, moreLabel, flat }: Props) {
  if (!items.length) return null;
  return (
    <section className="section sablon-seridi" aria-labelledby={id}>
      <div className="wrap">
        <div className="section-head">
          <h2 id={id} className="h2">{title}</h2>
          <Link href={moreHref} className="text-link">{moreLabel}</Link>
        </div>
        <div className="sablon-izgara">
          {items.map((item) => <SablonKarti key={item.id} item={item} cup={cup} flat={flat} />)}
        </div>
      </div>
    </section>
  );
}

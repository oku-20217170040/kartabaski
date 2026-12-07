import Link from 'next/link';
import { ShowcaseGroup, groupIcon } from '@/lib/vitrin-sablon';

/** Şablon başlıkları: simge, ad ve sayı. Rengi, içinde durduğu `.raf-*` sınıfından alır. */
export default function BaslikKarolari({ groups }: { groups: ShowcaseGroup[] }) {
  return (
    <ul className="raf-karolar">
      {groups.map((g) => (
        <li key={g.slug}>
          <Link href={`/sablonlar/${g.slug}`} className="raf-karo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={groupIcon(g.ikon)} alt="" width={56} height={56} loading="lazy" />
            <b>{g.ad}</b>
            <small>{g.toplam} şablon</small>
          </Link>
        </li>
      ))}
    </ul>
  );
}

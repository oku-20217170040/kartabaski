import Link from 'next/link';
import { ShowcaseItem, showcaseImage, templateHref } from '@/lib/vitrin-sablon';

/** Şablon örneği (kupasız, yalnız tasarım); dokununca tasarım ekranı o şablonla açılır. */
export default function SablonKarti({ item, cup, priority = false }: { item: ShowcaseItem; cup: string; priority?: boolean }) {
  return (
    <Link href={templateHref(cup, item.id)} className="sablon-kart" prefetch={false}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={showcaseImage(item.id)} alt={`${item.ad} şablonu`} width={item.w} height={item.h} loading={priority ? 'eager' : 'lazy'} />
      <span>{item.ad}</span>
    </Link>
  );
}

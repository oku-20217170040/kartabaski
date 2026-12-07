import Link from 'next/link';
import { FLAT_SIZE, ShowcaseItem, flatImage, showcaseImage, templateHref } from '@/lib/vitrin-sablon';

interface Props { item: ShowcaseItem; cup: string; priority?: boolean; flat?: boolean }

/** Şablon örneği (kupa üzerinde ya da `flat` ile yalnız tasarım); dokununca tasarım ekranı o şablonla açılır. */
export default function SablonKarti({ item, cup, priority = false, flat = false }: Props) {
  const size = flat ? FLAT_SIZE : item;
  return (
    <Link href={templateHref(cup, item.id)} className="sablon-kart" prefetch={false}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={flat ? flatImage(item.id) : showcaseImage(item.id)} alt={flat ? `${item.ad} şablonu` : `${item.ad} baskılı kupa`} width={size.w} height={size.h} loading={priority ? 'eager' : 'lazy'} />
      <span>{item.ad}</span>
    </Link>
  );
}

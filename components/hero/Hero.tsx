import Link from 'next/link';
import HeroSection from '@/components/HeroSection';
import type { HeroId, HeroKupa } from '@/lib/hero';
import { HERO_PRODUCT_SLUG } from '@/lib/vitrin';
import BoyHero from './BoyHero';
import HepsiHero from './HepsiHero';
import RafHero from './RafHero';
import { ArrowRightIcon } from '@/components/icons';

interface Props {
  id: HeroId;
  kupalar: HeroKupa[];
  season: boolean;
  lowestPrice: number | null;
}

/** Açılış ekranı ve altında "devamı aşağıda" şeridi: ziyaretçi ürünlerin aşağıda olduğunu görsün. */
export default function Hero(props: Props) {
  const count = props.kupalar.length;
  return (
    <>
      <Secili {...props} />
      <Link className="vitrin-asagi" href="/#urunler">
        <span>{count > 1 ? `Aşağıda ${count} kupa, fiyatlarıyla` : 'Aşağıda bütün kupalar, fiyatlarıyla'}</span>
        <ArrowRightIcon size={20} />
      </Link>
    </>
  );
}

/** Seçilen açılış ekranı. Kupa listesi boşsa (okunamadıysa) klasik fincan gösterilir. */
function Secili({ id, kupalar, season, lowestPrice }: Props) {
  const start = Math.max(0, kupalar.findIndex((k) => k.slug === HERO_PRODUCT_SLUG));
  if (id !== 'latte' && kupalar.length > 1) {
    if (id === 'raf') return <RafHero kupalar={kupalar} start={start} />;
    if (id === 'boy') return <BoyHero kupalar={kupalar} />;
    return <HepsiHero kupalar={kupalar} start={start} />;
  }
  const latte = kupalar.find((k) => k.slug === HERO_PRODUCT_SLUG);
  return (
    <HeroSection
      season={season}
      lowestPrice={lowestPrice}
      mugProduct={latte ? { slug: latte.slug, title: latte.title, price: latte.price, product: latte.product } : null}
    />
  );
}

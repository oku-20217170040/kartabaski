import HeroSection from '@/components/HeroSection';
import type { HeroId, HeroKupa } from '@/lib/hero';
import { HERO_PRODUCT_SLUG } from '@/lib/vitrin';
import BoyHero from './BoyHero';
import HepsiHero from './HepsiHero';
import RafHero from './RafHero';

interface Props {
  id: HeroId;
  kupalar: HeroKupa[];
  season: boolean;
  lowestPrice: number | null;
}

/** Seçilen açılış ekranı. Kupa listesi boşsa (okunamadıysa) klasik fincan gösterilir. */
export default function Hero({ id, kupalar, season, lowestPrice }: Props) {
  const start = Math.max(0, kupalar.findIndex((k) => k.slug === HERO_PRODUCT_SLUG));
  if (id !== 'latte' && kupalar.length > 1) {
    if (id === 'raf') return <RafHero kupalar={kupalar} start={start} season={season} />;
    if (id === 'boy') return <BoyHero kupalar={kupalar} season={season} />;
    return <HepsiHero kupalar={kupalar} start={start} season={season} />;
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

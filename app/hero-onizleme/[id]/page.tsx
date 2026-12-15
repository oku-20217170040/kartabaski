// Panelin açılış ekranı önizlemesi: seçilen ekran tek başına, aramalara kapalı.
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Hero from '@/components/hero/Hero';
import { isHeroId } from '@/lib/hero';
import { loadHeroData } from '@/lib/hero-veri';

export const metadata: Metadata = { title: 'Açılış ekranı önizlemesi', robots: { index: false, follow: false } };
export const revalidate = 3600;

export default async function HeroOnizleme({ params }: { params: { id: string } }) {
  if (!isHeroId(params.id)) notFound();
  const data = await loadHeroData();
  return (
    <>
      <Navbar />
      <main id="icerik">
        <Hero id={params.id} {...data} preview />
      </main>
    </>
  );
}

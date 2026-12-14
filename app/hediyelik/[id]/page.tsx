import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SepeteEkle from '@/components/hediyelik/SepeteEkle';
import { giftHref } from '@/lib/hediyelik';
import { getGiftsOpen, giftsVisible, readGifts } from '@/lib/hediyelik-sunucu';
import { cloudinaryUrl, formatPriceRange } from '@/lib/format';

export const dynamic = 'force-dynamic';

interface Props { params: { id: string } }

async function load(id: string) {
  if (!(await giftsVisible())) return null;
  return (await readGifts([id]))[0] ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const gift = await load(params.id);
  if (!gift) return { title: 'Ürün bulunamadı', robots: { index: false } };
  return {
    title: gift.title,
    description: gift.description.slice(0, 155) || `${gift.title}: kupanızla aynı pakette, tek kargoyla.`,
    alternates: { canonical: giftHref(gift.id) },
    ...((await getGiftsOpen()) ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function HediyelikUrunPage({ params }: Props) {
  const gift = await load(params.id);
  if (!gift) notFound();
  return (
    <>
      <Navbar />
      <main id="icerik" className="pdp">
        <div className="wrap">
          <nav aria-label="Sayfa yolu">
            <ol className="breadcrumb">
              <li><Link href="/">Ana sayfa</Link></li>
              <li><Link href="/hediyelik">Hediyelik</Link></li>
              <li aria-current="page">{gift.title}</li>
            </ol>
          </nav>
          <div className="pdp-grid">
            <div className="pdp-gallery">
              {gift.images.map((id, i) => (
                <div key={id} className="product-card-media">
                  <Image src={cloudinaryUrl(id, 'f_auto,q_auto,w_1200,c_limit')} alt={i ? `${gift.title}, ${i + 1}. fotoğraf` : gift.title} fill sizes="(max-width: 900px) 100vw, 620px" priority={i === 0} />
                </div>
              ))}
            </div>
            <div className="pdp-info">
              <h1 className="pdp-title">{gift.title}</h1>
              <p className="pdp-price">{formatPriceRange(gift.price, 0)}</p>
              {gift.description && <p className="pdp-short gift-desc">{gift.description}</p>}
              <div className="pdp-actions">
                <SepeteEkle gift={{ id: gift.id, title: gift.title, price: gift.price, images: gift.images, active: gift.active }} />
              </div>
              <p className="pdp-short">Teslimden itibaren 14 gün içinde cayabilirsiniz. <Link href="/kullanim-sartlari">Koşullar</Link></p>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}

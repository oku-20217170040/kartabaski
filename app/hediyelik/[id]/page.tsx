import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SepeteEkle from '@/components/hediyelik/SepeteEkle';
import Galeri from '@/components/hediyelik/Galeri';
import KargoTarihi from '@/components/KargoTarihi';
import HediyeSeridi from '@/components/hediyelik/HediyeSeridi';
import ProductCard from '@/components/ProductCard';
import { unstable_cache } from 'next/cache';
import { getProductsServer } from '@/lib/products-server';
import { byFeaturedThenNewest, getActive } from '@/lib/product-utils';
import { soldOutLast } from '@/lib/stok';
import { getSoldOut } from '@/lib/stok-sunucu';
import { WhatsAppIcon } from '@/components/icons';
import { WHATSAPP_BASE } from '@/lib/constants';
import { SITE_URL } from '@/lib/site';
import { giftHref } from '@/lib/hediyelik';
import { getGiftsOpen, giftsVisible, readGifts } from '@/lib/hediyelik-sunucu';
import { formatPriceRange } from '@/lib/format';

export const dynamic = 'force-dynamic';

const getProducts = unstable_cache(() => getProductsServer(), ['products'], { tags: ['products'], revalidate: 3600 });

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
  const mugs = soldOutLast((await getProducts().catch(() => [])).filter(getActive).sort(byFeaturedThenNewest), await getSoldOut()).slice(0, 4);
  const ask = `${WHATSAPP_BASE}?text=${encodeURIComponent(`Merhaba, bu hediyelik hakkında bilgi almak istiyorum: ${gift.title}\n${SITE_URL}${giftHref(gift.id)}`)}`;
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
            <Galeri title={gift.title} images={gift.images} />
            <div className="pdp-info">
              <h1 className="pdp-title">{gift.title}</h1>
              <p className="pdp-price">{formatPriceRange(gift.price, 0)}</p>
              {gift.description && <p className="pdp-short gift-desc">{gift.description}</p>}
              <div className="pdp-actions">
                <SepeteEkle gift={{ id: gift.id, title: gift.title, price: gift.price, images: gift.images, active: gift.active }} />
              </div>
              <a className="btn btn-outline btn-block" href={ask} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={20} /> WhatsApp’tan sorun</a>
              <KargoTarihi />
              <p className="pdp-short">Teslimden itibaren 14 gün içinde cayabilirsiniz. <Link href="/kullanim-sartlari">Koşullar</Link></p>
            </div>
          </div>
          {mugs.length > 0 && (
            <section className="section-tight" aria-labelledby="yanina-kupa">
              <h2 id="yanina-kupa" className="h3">Yanına bir kupa, adınıza özel</h2>
              <div className="product-grid">{mugs.map((p) => <ProductCard key={p.id} product={p} />)}</div>
            </section>
          )}
        </div>
        <HediyeSeridi title="Diğer hediyelikler" exclude={gift.id} />
      </main>
      <Footer />
    </>
  );
}

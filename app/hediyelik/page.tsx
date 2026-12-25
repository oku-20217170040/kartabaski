import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { giftHref, giftProductId } from '@/lib/hediyelik';
import { getGiftsOpen, giftsVisible, listGifts } from '@/lib/hediyelik-sunucu';
import { getSoldOut } from '@/lib/stok-sunucu';
import { productSoldOut } from '@/lib/stok';
import { cloudinaryUrl, formatPriceRange } from '@/lib/format';

// Bölüm panelden açılıp kapanır; derlemede okunan değer sayfaya gömülmesin.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const open = await getGiftsOpen();
  return {
    title: 'Hediyelik',
    description: 'Kupanızın yanına hazır hediyelikler: aynı pakette, tek kargoyla.',
    alternates: { canonical: '/hediyelik' },
    ...(open ? {} : { robots: { index: false, follow: false } }),
  };
}

export default async function HediyelikPage() {
  if (!(await giftsVisible())) notFound();
  const [open, all, soldOut] = await Promise.all([getGiftsOpen(), listGifts(), getSoldOut()]);
  const out = (id: string) => productSoldOut([], soldOut[giftProductId(id)]);
  const active = all.filter((g) => g.active);
  const gifts = [...active.filter((g) => !out(g.id)), ...active.filter((g) => out(g.id))];
  return (
    <>
      <Navbar />
      <main id="icerik">
        <div className="wrap">
          <header className="page-head">
            <h1 className="display">Hediyelik</h1>
            <p className="lead">Kupanızın yanına ekleyin; aynı pakette gelsin.</p>
            {!open && <p><b>Bölüm kapalı.</b> Bu sayfayı yalnız siz görüyorsunuz.</p>}
          </header>
          <section className="section-tight" aria-label="Hediyelik ürünler">
            {gifts.length === 0 ? <p>Henüz ürün yok.</p> : (
              <div className="product-grid">
                {gifts.map((g) => (
                  <Link key={g.id} href={giftHref(g.id)} className="product-card">
                    <div className="product-card-media">
                      {g.images[0]
                        ? <Image src={cloudinaryUrl(g.images[0], 'f_auto,q_auto,w_720,h_720,c_fill,g_auto')} alt={g.title} fill sizes="(max-width: 960px) 50vw, 320px" />
                        : <span className="product-card-noimg">Görsel hazırlanıyor</span>}
                      {out(g.id) && <span className="product-card-tukendi">Tükendi</span>}
                    </div>
                    <div className="product-card-body">
                      <h2 className="product-card-title">{g.title}</h2>
                      <p className="product-card-price">{formatPriceRange(g.price, 0)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

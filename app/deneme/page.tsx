import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { isTrial } from '@/lib/hediyelik-sunucu';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Deneme alanı', robots: { index: false, follow: false } };

export default async function DenemePage() {
  if (!(await isTrial())) notFound();
  return (
    <>
      <Navbar />
      <main id="icerik">
        <div className="wrap">
          <header className="page-head">
            <h1 className="display">Deneme alanı</h1>
            <p className="lead">Hediyelik bölümünü yalnız gizli bağlantıyı açanlar görür. Müşteriler ve yönetim paneli değişmedi.</p>
          </header>
          <section className="section-tight deneme-yollar">
            <Link href="/hediyelik" className="btn btn-primary btn-block">Müşteri gibi gez</Link>
            <Link href="/deneme/panel" className="btn btn-outline btn-block">Ürünleri yönet (panelde, yönetici girişi ister)</Link>
            <a href="/deneme/cikis" className="btn btn-outline btn-block">Denemeden çık</a>
            <p>Deneme sırasında verdiğiniz sipariş gerçek sipariş listesine “DENEME SİPARİŞİ” notuyla düşer; denemeden sonra silin.</p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SablonVitrini from '@/components/sablon/SablonVitrini';
import { showcaseCups } from '@/lib/vitrin-kupalar';
import { DEFAULT_CUP, SEASON, groupDesignHref, seasonItems, showcaseImage } from '@/lib/vitrin-sablon';

export const revalidate = 3600;

const TITLE = 'Kış Kupaları ve Teşekkür Hediyesi';
const DESCRIPTION = 'Kış kupaları ve teşekkür hediyeleri: öğretmene, ekibe, aileye ve komşuya hazır şablonlar. İsminizi yazın, önizlemeyi onaylayın, kapınıza gelsin.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/kis' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/kis', images: [{ url: showcaseImage('kis-7') }] },
};

export default async function KisPage() {
  const cups = await showcaseCups();
  const sections = SEASON.map((s, n) => ({ id: `kis-bolum-${n}`, title: s.baslik, text: s.metin, items: seasonItems(s) })).filter((s) => s.items.length);

  return (
    <>
      <Navbar />
      <main id="icerik">
        <div className="wrap">
          <header className="page-head">
            <nav aria-label="Sayfa yolu">
              <ol className="breadcrumb">
                <li><Link href="/">Ana sayfa</Link></li>
                <li aria-current="page">Kış kupaları</li>
              </ol>
            </nav>
            <h1 className="display">Kış kupaları ve teşekkür</h1>
            <p className="lead">Kime alacağınızı seçin, şablona dokunun, ismi yazın. Basmadan önce nasıl duracağını gönderiyoruz; onayınızdan sonra 3 iş gününde kargoda. Teşekkür etmek istediğiniz biri varsa ismini yazmanız yeterli.</p>
          </header>
        </div>
        <section className="section sablon-sayfa">
          <div className="wrap">
            <SablonVitrini cups={cups} sections={sections} />
            <p className="sablon-devam">
              <Link href={groupDesignHref(DEFAULT_CUP, 'kis')} className="text-link" prefetch={false}>Bütün kış şablonlarını tasarım ekranında görün</Link>
            </p>
          </div>
        </section>
        <div className="ikili">
          <section className="ikili-blok" aria-labelledby="kis-kurumsal">
            <h2 id="kis-kurumsal" className="h2">Ekibe ve müşterilere<br />teşekkür kupası</h2>
            <p>5 adetten itibaren adet fiyatı düşer, adet arttıkça indirim artar. Logonuzu ve varsa isim listesini gönderin; önce kupanın üstünde gösterelim, onaylarsanız basalım.</p>
            <Link href="/kurumsal" className="btn btn-light">Toplu sipariş için teklif isteyin</Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/vitrin/b-simge.webp" alt="Küçük logo baskılı yeşil kulplu kupa" loading="lazy" />
          </section>
          <section className="ikili-blok is-red" aria-labelledby="kis-yok">
            <h2 id="kis-yok" className="h2">Aklınızda<br />başka bir şey mi var?</h2>
            <p>Fikrinizi birkaç cümleyle yazın; tasarımı ücretsiz hazırlayıp onayınıza sunalım.</p>
            <Link href="/sablonlar" className="btn btn-light">Bütün şablonlara bakın</Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/vitrin/b-sehir.webp" alt="Renkli şehir silueti baskılı kupa" loading="lazy" />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}

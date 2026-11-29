import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import SablonVitrini from '@/components/sablon/SablonVitrini';
import { showcaseCups } from '@/lib/vitrin-kupalar';
import { DEFAULT_CUP, NEW_YEAR, groupDesignHref, seasonItems, showcaseImage } from '@/lib/vitrin-sablon';

export const revalidate = 3600;

const TITLE = 'Yılbaşı Hediyesi Kişiye Özel Kupa';
const DESCRIPTION = 'Yılbaşı için kişiye özel kupalar: eşe, öğretmene, ofis çekilişine ve aileye hazır şablonlar. İsminizi yazın, önizlemeyi onaylayın, kapınıza gelsin.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/yilbasi' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/yilbasi', images: [{ url: showcaseImage('yb2-8') }] },
};

export default async function YilbasiPage() {
  const cups = await showcaseCups();
  const sections = NEW_YEAR.map((s, n) => ({ id: `yilbasi-${n}`, title: s.baslik, text: s.metin, items: seasonItems(s) })).filter((s) => s.items.length);

  return (
    <>
      <Navbar />
      <main id="icerik">
        <div className="wrap">
          <header className="page-head">
            <nav aria-label="Sayfa yolu">
              <ol className="breadcrumb">
                <li><Link href="/">Ana sayfa</Link></li>
                <li aria-current="page">Yılbaşı</li>
              </ol>
            </nav>
            <h1 className="display">Yılbaşı kupaları</h1>
            <p className="lead">Kime alacağınızı seçin, şablona dokunun, ismi yazın. Basmadan önce nasıl duracağını gönderiyoruz; onayınızdan sonra 3 iş gününde kargoda. Yetişmesi için siparişinizi son güne bırakmayın.</p>
          </header>
        </div>
        <section className="section sablon-sayfa">
          <div className="wrap">
            <SablonVitrini cups={cups} sections={sections} />
            <p className="sablon-devam">
              <Link href={groupDesignHref(DEFAULT_CUP, 'yilbasi')} className="text-link" prefetch={false}>Bütün yılbaşı şablonlarını tasarım ekranında görün</Link>
            </p>
          </div>
        </section>
        <div className="ikili">
          <section className="ikili-blok" aria-labelledby="yilbasi-kurumsal">
            <h2 id="yilbasi-kurumsal" className="h2">Ekibe ve müşterilere<br />toplu yılbaşı kupası</h2>
            <p>45 adet ve üzerinde adet fiyatı düşer. Logonuzu ve varsa isim listesini gönderin; önce kupanın üstünde gösterelim, onaylarsanız basalım.</p>
            <Link href="/kurumsal" className="btn btn-light">Toplu sipariş için teklif isteyin</Link>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/vitrin/b-simge.webp" alt="Küçük logo baskılı yeşil kulplu kupa" loading="lazy" />
          </section>
          <section className="ikili-blok is-red" aria-labelledby="yilbasi-yok">
            <h2 id="yilbasi-yok" className="h2">Aklınızda<br />başka bir şey mi var?</h2>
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

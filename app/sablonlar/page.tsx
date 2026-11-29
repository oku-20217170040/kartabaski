import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { SHOWCASE, TEMPLATE_TOTAL, showcaseImage } from '@/lib/vitrin-sablon';

const TITLE = 'Kupa Baskı Şablonları';
const DESCRIPTION = `${TEMPLATE_TOTAL} hazır kupa şablonu: doğum günü, sevgili, anne, öğretmen, yılbaşı, komik sözler ve daha fazlası. İsminizi yazın, kupanın üstünde görün.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/sablonlar' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/sablonlar', images: [{ url: showcaseImage('yb2-8') }] },
};

export default function SablonlarPage() {
  return (
    <>
      <Navbar />
      <main id="icerik">
        <div className="wrap">
          <header className="page-head">
            <nav aria-label="Sayfa yolu">
              <ol className="breadcrumb">
                <li><Link href="/">Ana sayfa</Link></li>
                <li aria-current="page">Şablonlar</li>
              </ol>
            </nav>
            <h1 className="display">Hazır şablonlar</h1>
            <p className="lead">{TEMPLATE_TOTAL} hazır tasarım. Bir başlık seçin, beğendiğinize dokunun; isminizi ve fotoğrafınızı ekleyip sepete koyun.</p>
            <p><Link href="/yilbasi" className="btn btn-primary">Yılbaşı kupalarına bakın</Link></p>
          </header>
        </div>
        <section className="section" aria-label="Şablon başlıkları">
          <div className="wrap sablon-gruplar">
            {SHOWCASE.map((g, n) => (
              <Link key={g.slug} href={`/sablonlar/${g.slug}`} className="sablon-grup">
                <span className="sablon-grup-resim">
                  {g.ornekler.slice(0, 2).map((o) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={o.id} src={showcaseImage(o.id)} alt="" width={o.w} height={o.h} loading={n < 3 ? 'eager' : 'lazy'} />
                  ))}
                </span>
                <b>{g.ad}</b>
                <span className="muted">{g.toplam} şablon</span>
              </Link>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

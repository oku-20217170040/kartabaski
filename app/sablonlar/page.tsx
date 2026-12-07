import type { Metadata } from 'next';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BaslikKarolari from '@/components/sablon/BaslikKarolari';
import { SHELVES, TEMPLATE_TOTAL, groupIcon, shelfGroups, showcaseImage } from '@/lib/vitrin-sablon';

const TITLE = 'Kupa Baskı Şablonları';
const DESCRIPTION = `${TEMPLATE_TOTAL} hazır kupa şablonu: doğum günü, sevgili, anne, öğretmen, teşekkür, kış, komik sözler ve daha fazlası. İsminizi yazın, kupanın üstünde görün.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/sablonlar' },
  openGraph: { title: TITLE, description: DESCRIPTION, url: '/sablonlar', images: [{ url: showcaseImage('kis-7') }] },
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
            <p className="lead">{TEMPLATE_TOTAL} hazır tasarım. Bir rengi seçin, başlığa girin; isminizi ve fotoğrafınızı ekleyip sepete koyun.</p>
          </header>
          <nav className="raf-kapilar" aria-label="Raflar">
            {SHELVES.map((s) => (
              <a key={s.id} href={`#${s.id}`} className={`raf-kapi raf-${s.renk}`}>
                <span className="raf-cikartma" aria-hidden="true">
                  {shelfGroups(s).slice(0, 3).map((g) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={g.slug} src={groupIcon(g.ikon)} alt="" width={52} height={52} />
                  ))}
                </span>
                <b>{s.ad}</b>
              </a>
            ))}
          </nav>
        </div>
        <div className="wrap raflar">
          {SHELVES.map((s) => {
            const groups = shelfGroups(s);
            return (
              <section key={s.id} id={s.id} className={`raf raf-${s.renk}`} aria-labelledby={`${s.id}-baslik`}>
                <div className="raf-tabela">
                  <h2 id={`${s.id}-baslik`}>{s.ad}</h2>
                  <p>{s.metin}</p>
                  <p className="raf-sayi">{groups.reduce((n, g) => n + g.toplam, 0)} şablon</p>
                  {s.id === 'kutlama' && <Link href="/kis" className="btn btn-primary">Kış kupalarına bakın</Link>}
                </div>
                <BaslikKarolari groups={groups} />
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </>
  );
}

import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BaslikKarolari from '@/components/sablon/BaslikKarolari';
import SablonVitrini from '@/components/sablon/SablonVitrini';
import { showcaseCups } from '@/lib/vitrin-kupalar';
import { DEFAULT_CUP, SHELVES, SHOWCASE, groupDesignHref, shelfGroups, shelfOf, showcaseGroup, showcaseImage } from '@/lib/vitrin-sablon';

export const revalidate = 3600;

export const generateStaticParams = () => SHOWCASE.map((g) => ({ grup: g.slug }));

interface Props { params: { grup: string } }

export function generateMetadata({ params }: Props): Metadata {
  const group = showcaseGroup(params.grup);
  if (!group) notFound();
  const title = `${group.ad} Kupa Şablonları`;
  const description = `${group.ad} için ${group.toplam} hazır kupa şablonu. Beğendiğinizi seçin, isminizi yazın, kupanın üstünde görün ve sipariş verin.`;
  return {
    title,
    description,
    alternates: { canonical: `/sablonlar/${group.slug}` },
    openGraph: { title, description, url: `/sablonlar/${group.slug}`, images: [{ url: showcaseImage(group.ornekler[0].id) }] },
  };
}

export default async function SablonGrupPage({ params }: Props) {
  const group = showcaseGroup(params.grup);
  if (!group) notFound();
  const cups = await showcaseCups();
  const rest = group.toplam - group.ornekler.length;
  const shelf = shelfOf(group.slug) ?? SHELVES[0];

  return (
    <>
      <Navbar />
      <main id="icerik">
        <div className="wrap">
          <header className="page-head">
            <nav aria-label="Sayfa yolu">
              <ol className="breadcrumb">
                <li><Link href="/">Ana sayfa</Link></li>
                <li><Link href="/sablonlar">Şablonlar</Link></li>
                <li aria-current="page">{group.ad}</li>
              </ol>
            </nav>
            <h1 className="display">{group.ad} şablonları</h1>
            <p className="lead">Kupanızı seçin, bir şablona dokunun. Yazıları, renkleri ve süsleri tasarım ekranında dilediğiniz gibi değiştirirsiniz.</p>
          </header>
        </div>
        <section className="section sablon-sayfa">
          <div className="wrap">
            <SablonVitrini cups={cups} sections={[{ id: group.slug, items: group.ornekler }]} />
            {rest > 0 && (
              <p className="sablon-devam">
                Bu başlıkta {rest} şablon daha var.{' '}
                <Link href={groupDesignHref(DEFAULT_CUP, group.slug)} className="text-link" prefetch={false}>Hepsini tasarım ekranında görün</Link>
              </p>
            )}
          </div>
        </section>
        <nav className={`section raf-${shelf.renk}`} aria-label="Diğer başlıklar">
          <div className="wrap">
            <h2 className="h3">{shelf.ad}</h2>
            <div className="raf-komsu">
              <BaslikKarolari groups={shelfGroups(shelf).filter((g) => g.slug !== group.slug)} />
            </div>
            <div className="sablon-basliklar">
              {SHELVES.filter((s) => s.id !== shelf.id).map((s) => <Link key={s.id} href={`/sablonlar#${s.id}`} className={`chip raf-cip raf-${s.renk}`}>{s.ad}</Link>)}
            </div>
          </div>
        </nav>
      </main>
      <Footer />
    </>
  );
}

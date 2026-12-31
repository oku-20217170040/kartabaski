import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { getCachedProductBySlug } from '@/lib/products-cache';
import { getActive } from '@/lib/product-utils';
import { adminDb } from '@/lib/firebase-admin';
import { CUP_SLUG_PREFIX, cupToProduct } from '@/lib/configurator-lines';
import type { ConfiguratorCup, Product } from '@/types';
import { readyTemplates } from '@/lib/hazir-tasarimlar';
import { popularTemplates } from '@/lib/sablon-populer';
import { SHARE_TOKEN_RE } from '@/lib/paylasim-turleri';
import { getAdminSession } from '@/lib/require-admin';
import DesignEditor from './DesignEditor';
import { getStandardTiers } from '@/lib/indirim-ayar';
import { tiersFor } from '@/lib/indirim';
import { getProducts } from '@/lib/hero-veri';
import { heroKupalar, mugChoices } from '@/lib/hero-kupalar';
import { getSoldOut } from '@/lib/stok-sunucu';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kupanızı tasarlayın',
  robots: { index: false, follow: true },
};

// Klavye açılınca stüdyo küçülür, baskı alanı görünür kalır.
export const viewport: Viewport = { width: 'device-width', initialScale: 1, interactiveWidget: 'resizes-content' };

interface Props {
  params: { slug: string };
  searchParams: { renk?: string; satir?: string; sablon?: string; grup?: string; paylasim?: string; video?: string; oto?: string };
}

/** Katalog ürünü ya da eski sepetlerdeki ayrı bardak (konfig-<kimlik>). */
async function findProduct(slug: string): Promise<Product | null> {
  if (!slug.startsWith(CUP_SLUG_PREFIX)) return getCachedProductBySlug(slug);
  const id = slug.slice(CUP_SLUG_PREFIX.length);
  if (!/^[A-Za-z0-9_-]{1,60}$/.test(id)) return null;
  const snap = await adminDb.collection('configurator_cups').doc(id).get();
  return snap.exists ? cupToProduct({ ...(snap.data() as ConfiguratorCup), id: snap.id }) : null;
}

/** Adresten gelen şablon ve başlık adları. */
const shortId = (v: unknown) => (typeof v === 'string' && /^[a-z0-9-]{1,40}$/.test(v) ? v : undefined);

export default async function TasarlaPage({ params, searchParams }: Props) {
  const [product, designs, popular, standard, all, admin, gone] = await Promise.all([
    findProduct(params.slug), readyTemplates(), popularTemplates(), getStandardTiers(),
    // Kupa listesi gelmezse yalnız kupa değiştirme bölümü görünmez.
    getProducts().catch(() => []),
    // Panelden video / otomatik kur için açıldı: yalnız yöneticide geçerlidir.
    (searchParams.video === '1' || searchParams.oto === '1') ? getAdminSession().catch(() => null) : null,
    getSoldOut(),
  ]);
  if (!product || !getActive(product)) notFound();

  return (
    <main id="icerik">
      <DesignEditor
        // Başka kupaya geçince ekran baştan kurulur, tasarım devirle gelir.
        key={params.slug}
        mugs={mugChoices(all, gone)}
        // Firestore tarih nesneleri istemciye düz veri olarak geçsin.
        product={JSON.parse(JSON.stringify({ ...product, discountTiers: tiersFor(product, standard) }))}
        initialColor={searchParams.renk}
        lineKey={searchParams.satir}
        forVideo={Boolean(admin)}
        forAuto={Boolean(admin && searchParams.oto === '1')}
        videoMugs={admin && searchParams.oto === '1' ? heroKupalar(all, []).map((k) => ({ id: k.product.id, slug: k.slug, title: k.title, model: k.model, colors: k.colors, image: k.product.images?.[0] ?? '', images: k.product.images ?? [] })) : undefined}
        designs={designs}
        popular={popular}
        startTemplate={shortId(searchParams.sablon)}
        startGroup={shortId(searchParams.grup)}
        shareToken={typeof searchParams.paylasim === 'string' && SHARE_TOKEN_RE.test(searchParams.paylasim) ? searchParams.paylasim : undefined}
      />
    </main>
  );
}

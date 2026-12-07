import { TEMPLATE_TOTAL } from '@/lib/vitrin-sablon';
import { getProductsServer } from '@/lib/products-server';
import { listPublishedPosts } from '@/lib/posts';
import { HOME_FAQ } from '@/lib/faq';
import { displayTitle, formatPriceRange } from '@/lib/format';
import { priceRows, rangeLabel, tiersFor } from '@/lib/indirim';
import { getStandardTiers } from '@/lib/indirim-ayar';
import { getActive, getDescription, getPriceMax, getPriceMin, getShortDesc, getSlug, getTitle } from '@/lib/product-utils';
import { plainText } from '@/lib/seo-text';
import { PHONE, PHONE_DISPLAY, SITE_NAME } from '@/lib/constants';
import { SITE_URL, SOCIAL_LINKS } from '@/lib/site';

// Yapay zekâ asistanları için sitenin özeti (llmstxt.org). Yalnız sitedeki gerçek bilgiler yazılır.
export const revalidate = 3600;

export async function GET() {
  const [products, posts] = await Promise.all([
    getProductsServer().catch(() => []),
    listPublishedPosts(60).catch(() => []),
  ]);
  const standard = await getStandardTiers();
  const productLines = products.filter(getActive).map((p) => {
    const rows = priceRows(getPriceMin(p), tiersFor(p, standard));
    const tiers = rows.length ? ` Adede göre adet fiyatı: ${rows.map((r) => `${rangeLabel(r)} ${r.unit}₺`).join(', ')}.` : '';
    const price = getPriceMin(p) ? ` Fiyat: ${formatPriceRange(getPriceMin(p), getPriceMax(p))}.${tiers}` : '';
    return `- [${displayTitle(getTitle(p))}](${SITE_URL}/urun/${getSlug(p) || p.id}): ${plainText(getDescription(p) || getShortDesc(p), 900)}${price}`;
  });
  const lines = [
    `# ${SITE_NAME}`,
    '',
    '> Kişiye özel kupa ve fincan baskısı yapan online mağaza. Tek adetten toplu siparişe, baskıdan önce önizleme onayı, Türkiye geneline kargo.',
    '',
    '## Sipariş',
    `- [Nasıl sipariş verilir](${SITE_URL}/nasil-siparis-verilir): kupayı tasarlayıp sepete ekleyin, siparişi WhatsApp’tan bildirin, önizlemeyi onaylayın.`,
    `- [Hazır kupa şablonları](${SITE_URL}/sablonlar): ${TEMPLATE_TOTAL} şablon; isim ve fotoğrafla kişiselleştirilir.`,
    `- [Kış kupaları ve teşekkür hediyeleri](${SITE_URL}/kis)`,
    `- [Kurumsal ve toplu sipariş](${SITE_URL}/kurumsal)`,
    `- [Sipariş takibi](${SITE_URL}/siparis-takip)`,
    `- Telefon ve WhatsApp: ${PHONE_DISPLAY} (+${PHONE})`,
    ...SOCIAL_LINKS.map((s) => `- ${s.name}: ${s.url}`),
    '',
    '## Sık sorulan sorular',
    ...HOME_FAQ.flatMap((f) => [`### ${f.q}`, f.a, '']),
    '## Ürünler',
    ...productLines,
    '',
    '## Blog yazıları',
    ...posts.map((p) => `- [${p.title}](${SITE_URL}/blog/${p.slug}): ${plainText(p.excerpt, 180)}`),
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

import 'server-only';
import { createHash } from 'crypto';
import { readProducts } from '../products-server';
import { readStandardTiers } from '../indirim-ayar';
import { priceRows, tiersFor, type DiscountTier } from '../indirim';
import { readSoldOut } from '../stok-sunucu';
import { getPriceMax } from '../product-utils';
import { toSocialRow } from '../social-content-utils';
import { notifyAdmin } from '../notify';
import { SITE_URL } from '../site';
import type { Product } from '@/types';
import type { SocialPlatform } from '../social-types';
import { isPlain, whiteProbeUrl } from './kapak';
import { planla } from './plan';
import { videoMetni } from './havuz';
import { createVideoSource, publishVideoToPlatform, type VideoSource } from '../social-video';
import type { BroadcastVideo, SocialBroadcast } from '../social-broadcast-types';
import { gonderilebilir, hataDurumu } from './hedef';
import { saglikUyarisi } from './saglik';
import { trDayKey } from '../tr-time';
import { groupKey, productImages, stoklu, type Beyaz } from './sira';
import { applyPlan, claimTarget, finishTarget, getAyar, getGorsel, getItem, listItems, markKarusel, markUsed, saveOlcum, saveSaglik, markHavuzYayin } from './depo';
import { sablonYayinla, yayinla, type YayinSonucu } from './yayin';
import { SOSYAL_SABLONLAR } from './sablon';
import { isDue } from './zaman';
import { MAX_DENEME, PLATFORMLAR, type Ayar, type Paylasim, type PaylasimUrun } from './types';

const PROBE_PER_RUN = 150;
const cloud = () => process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu';

/** Ürünü paylaşım satırına çevirir; `standard` indirim notu için. */
export function urunSatiri(p: Product, standard: DiscountTier[]): PaylasimUrun {
  const r = toSocialRow(p);
  const colors = (p.colors ?? []).map((c) => ({ name: c.name, images: (c.images ?? []).filter((i) => i && !i.startsWith('http')) }));
  const price = getPriceMax(p);
  return {
    id: r.id, title: r.title, slug: r.slug || r.id, category: r.category, shortDesc: r.shortDesc,
    deliveryDays: r.deliveryDays, createdAt: r.createdAt, images: r.imageIds, colors,
    price, indirim: priceRows(price, tiersFor(p, standard)).length > 0,
  };
}

/** Stokta ve görseli olan aktif ürünler. Ürün ya da stok okunamazsa hata fırlatır: tükenen kupa paylaşılmaz. */
export async function urunleriOku(): Promise<PaylasimUrun[]> {
  const [products, gone, standard] = await Promise.all([readProducts(), readSoldOut(), readStandardTiers()]);
  return products
    .filter((p) => p.active !== false)
    .flatMap((p) => stoklu(urunSatiri(p, standard), gone[p.id]) ?? [])
    .filter((u) => productImages(u).length);
}

/** Her fotoğraf bir kez küçük indirilip ölçülür: düz beyaz mı ve içeriği (aynı fotoğrafı ayıklamak için). */
async function olcGorseller(products: PaylasimUrun[], white: Beyaz, ozet: Record<string, string>) {
  const missing = products.flatMap(productImages).filter((id) => !(id in white && id in ozet)).slice(0, PROBE_PER_RUN);
  const found: Beyaz = {};
  const izler: Record<string, string> = {};
  for (const id of missing) {
    try {
      const res = await fetch(whiteProbeUrl(cloud(), id), { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
      if (!res.ok) continue;
      const bytes = new Uint8Array(await res.arrayBuffer());
      found[id] = isPlain(bytes);
      izler[id] = createHash('sha1').update(bytes).digest('hex').slice(0, 12);
    } catch (e) {
      console.warn('[paylasim] kapak ölçümü', id, e);
    }
  }
  if (Object.keys(found).length) await saveOlcum(found, izler);
  return { white: { ...white, ...found }, ozet: { ...ozet, ...izler } };
}

interface Is { title: string; send: (platform: SocialPlatform) => Promise<YayinSonucu> }

/** Hızlı Paylaşım'ın video gönderimi kullanılır; sonuç panelin biçimine çevrilir. */
async function videoYayinla(platform: SocialPlatform, item: Paylasim, u: PaylasimUrun, video: BroadcastVideo, source: VideoSource): Promise<YayinSonucu> {
  const metin = videoMetni(item.hook ?? '', u, item.caption);
  const yayin = { id: item.key, instagramStory: false, captions: { title: u.title, mainCaption: metin.uzun, shortCaption: metin.kisa } } as SocialBroadcast;
  const { target } = await publishVideoToPlatform(platform, yayin, video, source, Date.now());
  if (target.status === 'posted') return { remoteId: target.remoteId ?? 'gönderi' };
  if (target.status === 'skipped') return { atlandi: target.error ?? 'atlandı' };
  throw new Error(target.error ?? 'Video gönderilemedi');
}

/** Paylaşımın adı ve gönderme işi; konusu (ürün ya da şablon) kalmadıysa null. */
function gonderiIsi(item: Paylasim, products: PaylasimUrun[]): Is | null {
  if (item.kind === 'sablon') {
    const t = SOSYAL_SABLONLAR.find((x) => x.id === item.productId);
    return t ? { title: `Şablon: ${t.ad}`, send: (p) => sablonYayinla(p, item, t) } : null;
  }
  const u = products.find((x) => x.id === item.productId);
  if (!u) return null;
  if (item.kind === 'video') {
    const video = item.video;
    if (!video) return null;
    const source = createVideoSource(video);
    return { title: u.title, send: (p) => videoYayinla(p, item, u, video, source) };
  }
  const available = new Set(productImages(u));
  const imageIds = item.imageIds.filter((id) => available.has(id));
  return imageIds.length ? { title: u.title, send: (p) => yayinla(p, { ...item, imageIds }, u) } : null;
}

async function gonder(item: Paylasim, job: Is, ayar: Ayar, now: number, posted: string[], errors: string[]) {
  const platforms = PLATFORMLAR[item.kind].filter((p) => ayar.platforms[p]);
  for (const platform of platforms) {
    if (!(await claimTarget(item.key, platform, now, platforms))) continue;
    let out: YayinSonucu;
    try {
      out = await job.send(platform);
    } catch (e) {
      const error = e instanceof Error ? e.message : 'bilinmeyen hata';
      const status = hataDurumu(error);
      const t = await finishTarget(item.key, platform, { status, error }, platforms);
      errors.push(`${job.title.slice(0, 24)} ${platform}: ${error.slice(0, 120)}`);
      if (status === 'belirsiz') await notifyAdmin('Paylaşım belirsiz', `${job.title} (${platform}): yanıt alınamadı, gönderi çıkmış olabilir. Hesabı kontrol edin.\n${SITE_URL}/admin/paylasim`);
      else if (status === 'hata' && t && t.attempts >= MAX_DENEME) await notifyAdmin('Paylaşım başarısız', `${job.title} (${platform}): ${error}\n${SITE_URL}/admin/paylasim`);
      continue;
    }
    // Gönderme try bloğunun dışında: kayıt hatası gönderiyi yeniden denetmesin (hedef "gonderiliyor" kalır, sonra belirsiz olur).
    if ('atlandi' in out) {
      await finishTarget(item.key, platform, { status: 'atlandi', error: out.atlandi }, platforms);
    } else {
      posted.push(`${item.key}@${platform}`);
      await finishTarget(item.key, platform, { status: 'tamam', remoteId: out.remoteId }, platforms);
    }
  }
}

/** Paylaşılan görsel ve grup, sonraki seçimlerde en sona düşer. */
async function siraya(item: Paylasim, at: number) {
  if (item.kind === 'video') await markHavuzYayin(item.key.slice(2), at);
  else if (item.kind !== 'sablon') await markUsed(item.imageIds, at);
  if (item.kind === 'karusel') await markKarusel(groupKey(item.productId, item.color), item.imageIds[0], at);
}

export async function runPaylasimStep(now = Date.now()) {
  const posted: string[] = [];
  const errors: string[] = [];
  const ayar = await getAyar(true);
  if (ayar.paused) return { skipped: 'durduruldu', posted, errors, planned: 0 };

  const [products, gorsel] = await Promise.all([urunleriOku(), getGorsel()]);
  const { white, ozet } = await olcGorseller(products, gorsel.white, gorsel.ozet);
  const before = await listItems(now);
  const plan = planla({
    products, items: before, ayar, imageUsedAt: gorsel.usedAt, karuselUsedAt: gorsel.karuselAt, coverUsedAt: gorsel.coverAt,
    ozet, white, now, templates: SOSYAL_SABLONLAR,
  });
  await applyPlan(plan);
  // Sıra değişmediyse yeniden okunmaz: tur 30 dakikada bir çalışır (Firestore günlük kotası).
  const changed = Object.values(plan).some((list) => list.length > 0);
  const items = changed ? await listItems(now) : before;

  if (ayar.mode !== 'canli') return { skipped: 'önizleme modu', posted, errors, planned: plan.create.length };

  // İşi kalmayanlar (ürün tükendi) önce elenir: tur başına iki paylaşımlık yeri tutmasın.
  const due = items
    .filter((i) => i.status === 'bekliyor' && ayar.kinds[i.kind] && isDue(i.at, now)
      && gonderilebilir(i, PLATFORMLAR[i.kind].filter((p) => ayar.platforms[p])))
    .flatMap((item) => {
      const job = gonderiIsi(item, products);
      return job ? [{ item, job }] : [];
    })
    .slice(0, 2);
  for (const { item, job } of due) {
    await gonder(item, job, ayar, now, posted, errors);
    // Hiçbir yere çıkamayan video havuzda kalır.
    if (item.kind !== 'video' || posted.some((x) => x.startsWith(`${item.key}@`))) await siraya(item, now);
  }
  if (posted.length) await saveSaglik({ sonYayin: now });
  else {
    const uyari = saglikUyarisi({ ayar, now, sonYayin: gorsel.sonYayin, uyariGunu: gorsel.uyariGunu });
    if (uyari && (await notifyAdmin('Paylaşım durdu', `${uyari}\n${SITE_URL}/admin/paylasim`))) await saveSaglik({ uyariGunu: trDayKey(now) });
  }
  return { posted, errors, planned: plan.create.length };
}

/** Panelden "Hemen paylaş": mod ve saat beklemez. */
export async function hemenYayinla(key: string) {
  const posted: string[] = [];
  const errors: string[] = [];
  const [item, ayar, products] = await Promise.all([getItem(key), getAyar(true), urunleriOku()]);
  if (!item || item.status === 'iptal') throw new Error('Paylaşım bulunamadı');
  const job = gonderiIsi(item, products);
  if (!job) throw new Error(item.kind === 'sablon' ? 'Şablon görseli artık yok' : 'Ürün paylaşıma uygun değil (pasif ya da stokta yok)');
  await gonder(item, job, ayar, Date.now(), posted, errors);
  if (posted.length) {
    await siraya(item, Date.now());
    await saveSaglik({ sonYayin: Date.now() });
  }
  return { posted, errors };
}

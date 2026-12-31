'use server';

import { requireAdmin } from './require-admin';
import { getProductsServer } from './products-server';
import { readStandardTiers } from './indirim-ayar';
import type { SocialPlatform } from './social-types';
import { clearPending, clearTarget, deleteHavuz, deleteItem, getAyar, getHavuz, getKapaliMuzik, listHavuz, setMuzikKapali, putItem, saveHavuz, getGorsel, getItem, listItems, patchItem, saveAyar, saveSaglik } from './paylasim/depo';
import { productImages, groupKey } from './paylasim/sira';
import { hikayeOrnegi, hikayeUrl, type HikayeOrnegi } from './paylasim/hikaye';
import { ornekVarMi, ornekYukle } from './paylasim/ornek';
import { uzunMetin } from './paylasim/metin';
import { SOSYAL_SABLONLAR, sablonMetni } from './paylasim/sablon';
import { saatHatasi, slotTimes } from './paylasim/zaman';
import { kisMevsimi } from './kis-satiri';
import { mugModelFor } from './mug3d';
import { bosVideoSaati, uretimSec, videoMetni, videoSablonlari, type HavuzVideo, type Istek, type Tarif, type UretimIsi } from './paylasim/havuz';
import { telifliMi } from './paylasim/muzik';
import { destroyVideo, siparisDurmali } from './video-admin';
import { isDini } from './video/dini';
import { PlanSchema, type Plan } from './video/model';
import { sanitizeBroadcastVideo } from './social-video-utils';
import { hemenYayinla, runPaylasimStep, urunSatiri, urunleriOku } from './paylasim/tur';
import type { Ayar, PaylasimTur } from './paylasim/types';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Canlıda sunucu hatalarının metni gizlendiği için yöneticiye gösterilecek mesaj sonuçla döner. */
export type Sonuc = { error?: string };

async function dene(job: () => Promise<unknown>): Promise<Sonuc> {
  await requireAdmin();
  try {
    const out = (await job()) as { errors?: string[] } | undefined;
    return out?.errors?.length ? { error: out.errors.join(' · ').slice(0, 300) } : {};
  } catch (e) {
    console.error('[actions-paylasim]', e);
    return { error: e instanceof Error ? e.message : 'İşlem yapılamadı' };
  }
}

export async function getPaylasimPanelAction() {
  await requireAdmin();
  const now = Date.now();
  const [ayar, gorsel, items, products, standard, stoktakiler, havuz] = await Promise.all([
    getAyar(true), getGorsel(), listItems(now, 30), getProductsServer(), readStandardTiers(), urunleriOku(), listHavuz(),
  ]);
  // Stokta olmayanlar da listelenir (eski paylaşımların adı için); görseller stoktakilerden gelir.
  const stokta = new Map(stoktakiler.map((u) => [u.id, u]));
  const urunler = products.filter((p) => p.active !== false).map((p) => {
    const u = stokta.get(p.id) ?? urunSatiri(p, standard);
    return {
      id: u.id,
      title: u.title,
      inStock: stokta.has(p.id),
      colors: u.colors.map((c) => c.name),
      videoOlur: Boolean(mugModelFor(u.title)),
      images: productImages(u),
      groups: [{ key: groupKey(u.id, ''), name: 'Karışık', images: productImages(u) },
        ...u.colors.filter((c) => c.images.length).map((c) => ({ key: groupKey(u.id, c.name), name: c.name, images: c.images }))],
    };
  });
  const captions: Record<string, string> = {};
  const sablonAdlari: Record<string, string> = {};
  const hikayeler: Record<string, string> = {}; // anahtar → yayınlanacak hikâye görseli
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu';
  const eksikOrnekler = new Map<string, HikayeOrnegi>(); // sıradaki hikâyelerde henüz üretilmemiş 3B örnekler
  // Aynı örnek bir kez, hepsi birlikte sorulur: sırayla sorulunca geçmiş hikâyeler paneli bekletiyordu.
  const ornekSorulari = new Map<string, Promise<boolean>>();
  for (const i of items) {
    const u = stokta.get(i.productId);
    const ornek = u && i.kind === 'hikaye' && i.imageIds[0] ? hikayeOrnegi(i.imageIds[0], u) : null;
    if (ornek && !ornekSorulari.has(ornek.kimlik)) ornekSorulari.set(ornek.kimlik, ornekVarMi(cloud, ornek.kimlik));
  }
  for (const i of items) {
    if (i.kind === 'video') {
      const u = stokta.get(i.productId);
      if (u) captions[i.key] = videoMetni(i.hook ?? '', u, i.caption).uzun;
      continue;
    }
    if (i.kind === 'sablon') {
      const t = SOSYAL_SABLONLAR.find((x) => x.id === i.productId);
      if (t) { captions[i.key] = i.caption || sablonMetni(t); sablonAdlari[i.productId] = t.ad; }
      continue;
    }
    const u = stokta.get(i.productId);
    if (u && i.kind === 'karusel') captions[i.key] = i.caption || uzunMetin(u, i.color);
    if (u && i.kind === 'hikaye' && i.imageIds[0]) {
      const ornek = hikayeOrnegi(i.imageIds[0], u);
      const hazir = ornek ? await ornekSorulari.get(ornek.kimlik)! : false;
      if (ornek && !hazir && i.status === 'bekliyor') eksikOrnekler.set(ornek.kimlik, ornek);
      hikayeler[i.key] = hikayeUrl(cloud, i.imageIds[0], u, hazir);
    }
  }
  return { ayar, items, urunler, captions, sablonAdlari, hikayeler, eksikOrnekler: Array.from(eksikOrnekler.values()), havuz, gruplar: Array.from(new Set(videoSablonlari(SOSYAL_SABLONLAR, now).map((s) => s.grup))), now };
}

export type PanelData = Awaited<ReturnType<typeof getPaylasimPanelAction>>;

/** Panelin tarayıcıda çizdiği 3B örnek baskıyı saklar. */
export async function ornekYukleAction(kimlik: string, veri: string): Promise<Sonuc> {
  return dene(async () => {
    if (!/^karta-baski\/ornek-3b\/[a-z0-9-]+$/.test(kimlik)) throw new Error('Geçersiz örnek kimliği.');
    if (!veri.startsWith('data:image/jpeg;base64,') || veri.length > 600_000) throw new Error('Geçersiz görsel.');
    await ornekYukle(kimlik, veri);
  });
}

export async function saveAyarAction(patch: Partial<Ayar>): Promise<Sonuc> {
  return dene(async () => {
    const clean: Partial<Ayar> = {};
    if (patch.mode === 'onizleme' || patch.mode === 'canli') clean.mode = patch.mode;
    if (typeof patch.paused === 'boolean') clean.paused = patch.paused;
    if (patch.platforms) clean.platforms = patch.platforms;
    if (patch.kinds) clean.kinds = patch.kinds;
    const changed: PaylasimTur[] = [];
    const before = await getAyar(true);
    for (const [k, kind] of [['carouselTimes', 'karusel'], ['storyTimes', 'hikaye'], ['templateTimes', 'sablon'], ['videoTimes', 'video']] as const) {
      const v = patch[k];
      if (v) {
        const list = Array.from(new Set(v.filter((t) => TIME.test(t) && t >= '07:00' && t <= '23:30'))).sort();
        if (!list.length || list.length > 6) throw new Error('07:00 ile 23:30 arasında 1-6 saat girin (ör. 11:00).');
        clean[k] = list;
        if (list.join() !== before[k]?.join()) changed.push(kind);
      }
    }
    // Canlıya alınırken saati geçmiş bekleyenler silinir: hepsi birden yayınlanmasın.
    if (clean.mode === 'canli' && before.mode !== 'canli') {
      const now = Date.now();
      await clearPending((it) => it.at <= now);
      await saveSaglik({ sonYayin: now }); // sağlık alarmı sayacı canlıya alma anından başlar
    }
    // Devam ettirilince ya da bir tür yeniden açılınca geciken paylaşımlar topluca çıkmasın.
    const resumed = clean.paused === false && before.paused;
    const opened = clean.kinds ? (Object.keys(clean.kinds) as PaylasimTur[]).filter((k) => clean.kinds![k] && !before.kinds[k]) : [];
    if (resumed || opened.length) {
      const now = Date.now();
      await clearPending((it) => it.at <= now && (resumed || opened.includes(it.kind)));
      if (resumed) await saveSaglik({ sonYayin: now });
    }
    await saveAyar(clean);
    // Saati değişen türün bekleyen sırası yeni saatlerle kurulur.
    if (changed.length) await clearPending((it) => it.kind !== 'video' && changed.includes(it.kind) && !it.elle);
    // Videolar silinmez: seçildikleri sırayla yeni saatlere taşınır.
    if (changed.includes('video')) await videoSaatleriniTasi();
    await runPaylasimStepIfPreview();
  });
}

/** Ayar ya da onay sonrası sıranın hemen görünmesi için: yalnız önizlemede tur çalıştırılır (yayın yapmaz). */
async function runPaylasimStepIfPreview() {
  if ((await getAyar(true)).mode === 'onizleme') await runPaylasimStep();
}

/**
 * Önizlemede sırayı baştan kurar: yeni onaylanan ürünler dolu saatlerin arkasında beklemez.
 * Elle yapılan sıra değişiklikleri silinir; canlıda ve durdurulmuşken dokunulmaz.
 */
async function sirayiYenidenKur(): Promise<boolean> {
  const ayar = await getAyar(true);
  if (ayar.mode !== 'onizleme' || ayar.paused) return false;
  await clearPending();
  await runPaylasimStep();
  return true;
}

export async function yenileAction(): Promise<Sonuc> {
  return dene(async () => {
    if (!(await sirayiYenidenKur())) throw new Error('Sıra yalnız önizleme modunda yeniden kurulur.');
  });
}

export async function ertleAction(key: string): Promise<Sonuc> {
  return dene(async () => {
    const now = Date.now();
    const [ayar, items, item] = await Promise.all([getAyar(), listItems(now), getItem(key)]);
    if (!item || item.status !== 'bekliyor') throw new Error('Yalnız bekleyen paylaşım ertelenir.');
    if (item.kind === 'hikaye') throw new Error('Hikâye ertelenmez; iptal edebilirsiniz.');
    const taken = new Set(items.filter((i) => i.kind === item.kind && i.status === 'bekliyor').map((i) => i.at));
    const times = item.kind === 'sablon' ? ayar.templateTimes : item.kind === 'video' ? ayar.videoTimes : ayar.carouselTimes;
    const at = slotTimes(times, Math.max(now, item.at), 30).find((t) => t > item.at && !taken.has(t));
    if (!at) throw new Error('Boş saat bulunamadı.');
    await patchItem(key, { at });
  });
}

export async function iptalAction(key: string): Promise<Sonuc> {
  return dene(async () => {
    await patchItem(key, { status: 'iptal' });
    await runPaylasimStepIfPreview();
  });
}

export async function metinAction(key: string, caption: string): Promise<Sonuc> {
  return dene(() => patchItem(key, { caption: caption.trim().slice(0, 2200) }));
}

export async function gorsellerAction(key: string, imageIds: string[]): Promise<Sonuc> {
  return dene(async () => {
    const item = await getItem(key);
    if (!item || item.status !== 'bekliyor') throw new Error('Yalnız bekleyen paylaşım düzenlenir.');
    if (item.kind === 'sablon' || item.kind === 'video') throw new Error('Bu paylaşımın görseli değiştirilmez; iptal edebilirsiniz.');
    const u = (await urunleriOku()).find((x) => x.id === item.productId);
    const allowed = new Set(u ? productImages(u) : []);
    const ids = imageIds.filter((id) => allowed.has(id)).slice(0, item.kind === 'hikaye' ? 1 : 10);
    if (!ids.length) throw new Error('En az bir görsel seçin.');
    await patchItem(key, { imageIds: ids });
  });
}

export async function hemenAction(key: string): Promise<Sonuc> {
  return dene(() => hemenYayinla(key));
}

export async function tekrarAction(key: string, platform: SocialPlatform): Promise<Sonuc> {
  return dene(async () => {
    await clearTarget(key, platform);
    return hemenYayinla(key);
  });
}

export async function kapakAction(key: string, imageId: string): Promise<Sonuc> {
  return dene(async () => {
    const ayar = await getAyar(true);
    await saveAyar({ covers: { ...ayar.covers, [key]: imageId } });
  });
}

/** Tek paylaşımın günü ve saati. */
export async function saatAction(key: string, at: number): Promise<Sonuc> {
  return dene(async () => {
    const item = await getItem(key);
    if (!item || item.status !== 'bekliyor' || Object.keys(item.targets).length) throw new Error('Yalnız henüz gönderilmemiş paylaşımın saati değişir.');
    const problem = saatHatasi(at, Date.now());
    if (problem) throw new Error(problem);
    await patchItem(key, { at, elle: true });
  });
}

/** Atlanan paylaşımı saati geçmediyse sıraya geri alır. */
export async function geriAction(key: string): Promise<Sonuc> {
  return dene(async () => {
    const item = await getItem(key);
    if (!item || item.status !== 'iptal') throw new Error('Yalnız atlanan paylaşım geri alınır.');
    if (item.at <= Date.now()) throw new Error('Saati geçmiş paylaşım geri alınamaz.');
    await patchItem(key, { status: 'bekliyor' });
  });
}

async function videoSaatleriniTasi() {
  const now = Date.now();
  const [ayar, items] = await Promise.all([getAyar(true), listItems(now)]);
  const tasinacak = items.filter((i) => i.kind === 'video' && i.status === 'bekliyor' && !i.elle && !Object.keys(i.targets).length);
  const kalan = items.filter((i) => !tasinacak.includes(i));
  for (const item of tasinacak) {
    const at = bosVideoSaati(ayar.videoTimes, kalan, now);
    if (!at) return;
    await patchItem(item.key, { at });
    kalan.push({ ...item, at });
  }
}

/** "Havuzu doldur": hangi videoların üretileceği ve müzik ayarı. Üretim tarayıcıda yapılır. */
export async function havuzPlanAction(istek: Partial<Istek> = {}): Promise<{ isler: UretimIsi[]; kapali: string[] }> {
  await requireAdmin();
  const [urunler, havuz, kapali] = await Promise.all([urunleriOku(), listHavuz(), getKapaliMuzik()]);
  return { isler: uretimSec(urunler, havuz, SOSYAL_SABLONLAR, Date.now(), istek), kapali };
}

export async function kapaliMuzikAction(): Promise<string[]> {
  await requireAdmin();
  return getKapaliMuzik();
}

export async function muzikDurumAction(id: string, acik: boolean): Promise<Sonuc> {
  return dene(async () => { await setMuzikKapali(String(id).slice(0, 80), !acik); });
}

/** Stüdyodan havuza eklerken seçilecek ürünler. */
export async function havuzUrunleriAction(): Promise<{ id: string; slug: string; title: string; colors: string[] }[]> {
  await requireAdmin();
  return (await urunleriOku()).map((u) => ({ id: u.id, slug: u.slug, title: u.title, colors: u.colors.map((c) => c.name) }));
}

export interface HavuzGirdi {
  productId?: string; slug?: string; title?: string; sablonId: string; color: string; hook: string; video: unknown;
  muzik?: unknown; tarif?: unknown; caption?: string; order?: string; dini?: boolean;
  /** Var olan havuz videosunun yerine geçer. */
  degistir?: string;
}

function temizTarif(raw: unknown): Tarif | null {
  const t = raw as { tur?: string; sablonId?: string; isim?: string; plan?: unknown; projeId?: string; tek?: boolean } | null | undefined;
  if (t?.tur === 'kurgu' && typeof t.projeId === 'string') return { tur: 'kurgu', projeId: t.projeId.slice(0, 60) };
  if (t?.tur !== 'sablon') return null;
  const plan = PlanSchema.safeParse(t.plan);
  return plan.success ? { tur: 'sablon', sablonId: String(t.sablonId).slice(0, 80), isim: String(t.isim ?? '').slice(0, 40), plan: plan.data as Plan, ...(t.tek ? { tek: true } : {}) } : null;
}

export async function havuzKaydetAction(input: HavuzGirdi): Promise<Sonuc> {
  return dene(async () => {
    const video = sanitizeBroadcastVideo(input.video);
    if (!video) throw new Error('Video bilgisi geçersiz.');
    let productId = String(input.productId ?? '').trim();
    if (!productId && (input.slug || input.title)) {
      const products = await getProductsServer();
      const slug = String(input.slug ?? '').trim();
      const low = (s: string) => s.toLocaleLowerCase('tr-TR').trim();
      const title = low(String(input.title ?? ''));
      const hit = (slug ? products.find((p) => p.slug === slug || p.id === slug) : undefined)
        ?? (title ? products.find((p) => low(p.title).startsWith(title) || title.startsWith(low(p.title))) : undefined)
        ?? products.find((p) => p.active !== false);
      if (hit) productId = hit.id;
    }
    if (!productId) throw new Error('Ürün bulunamadı.');
    const now = Date.now();
    const eski = input.degistir ? await getHavuz(input.degistir) : undefined;
    if (input.degistir && (!eski || eski.yayinAt)) throw new Error('Video havuzda yok; yayınlanmış olabilir.');
    const m = input.muzik as { id?: unknown; ad?: unknown } | null | undefined;
    const muzik = m && typeof m.id === 'string' ? { id: m.id.slice(0, 80), ad: String(m.ad ?? '').slice(0, 80), telifli: telifliMi(m.id) } : null;
    const item = eski ? await getItem(`v|${eski.id}`) : undefined;
    if (item && Object.keys(item.targets).length) throw new Error('Bu video gönderilmeye başlamış; yenisi olarak ekleyin.');
    const order = String(input.order ?? eski?.order ?? '');
    // Fotoğrafları silinen siparişin videosunu sonradan kimse silmez.
    if (order) await siparisDurmali(order);
    const resolvedId = productId.slice(0, 80);
    const urun = (await getProductsServer()).find((p) => p.id === resolvedId);
    if (!urun) throw new Error('Videodaki ürün bulunamadı.');
    // Üründe olmayan renk adı tutulmaz; tükenen renk tutulur ki sıraya eklenirken yakalansın.
    const color = (urun.colors ?? []).some((c) => c.name === input.color) ? String(input.color) : '';
    const tarif = temizTarif(input.tarif);
    const hook = String(input.hook).slice(0, 120);
    const dini = Boolean(input.dini) || (tarif?.tur === 'sablon' && isDini(tarif.plan)) || Boolean(eski?.dini);
    const caption = String(input.caption || eski?.caption || (dini ? [hook, 'kartabaski.com'].filter(Boolean).join('\n\n') : '')).slice(0, 2200);
    const next: HavuzVideo = {
      id: eski?.id ?? `${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
      productId: resolvedId, sablonId: String(input.sablonId).slice(0, 80), color,
      hook, video, createdAt: eski?.createdAt ?? now, muzik, tarif,
      ...(caption ? { caption } : {}),
      ...(order ? { order } : {}),
      ...(dini ? { dini } : {}),
    };
    await saveHavuz(next);
    // Sırada bekliyorsa yeni hâli paylaşılır.
    if (item && item.status === 'bekliyor') await patchItem(item.key, { video, hook, color, productId: resolvedId, caption: next.caption ?? item.caption });
    // Yerine geçilen dosya ortada kalmasın.
    if (eski && eski.video.publicId !== video.publicId) await destroyVideo(eski.video.publicId);
  });
}

/** Havuzdaki videoyu ilk boş video saatine koyar. */
export async function siraAction(id: string): Promise<Sonuc> {
  return dene(async () => {
    const now = Date.now();
    const [ayar, items, v] = await Promise.all([getAyar(true), listItems(now), getHavuz(id)]);
    if (!v || v.yayinAt) throw new Error('Video havuzda yok.');
    const key = `v|${v.id}`;
    // Kayıt 30 günden eski olabilir: listeye değil anahtara bakılır.
    const eski = await getItem(key);
    if (eski && Object.values(eski.targets).some((t) => t?.status === 'tamam' || t?.status === 'belirsiz')) {
      throw new Error('Bu video bir kanala çıkmış olabilir; Geçmiş sekmesinden bakın.');
    }
    if (eski && eski.status === 'bekliyor') throw new Error('Video zaten sırada.');
    const urun = (await urunleriOku()).find((u) => u.id === v.productId);
    if (!urun || (v.color && !urun.colors.some((c) => c.name === v.color))) throw new Error('Videodaki ürün ya da renk stokta yok.');
    if (SOSYAL_SABLONLAR.find((s) => s.id === v.sablonId)?.grup === 'Kış' && !kisMevsimi(now)) throw new Error('Kış videosu yalnız Kasım ile Şubat arasında paylaşılır.');
    const at = bosVideoSaati(ayar.videoTimes, items, now);
    if (!at) throw new Error('Boş saat bulunamadı.');
    await putItem({ key, kind: 'video', productId: v.productId, color: v.color, imageIds: [], video: v.video, hook: v.hook, at, status: 'bekliyor', caption: v.caption ?? '', targets: {}, createdAt: now });
  });
}

export async function siradanCikarAction(key: string): Promise<Sonuc> {
  return dene(async () => {
    const item = await getItem(key);
    if (!item || item.kind !== 'video' || Object.values(item.targets).some((t) => t?.status === 'tamam' || t?.status === 'belirsiz')) {
      throw new Error('Kısmen gönderilmiş video sıradan çıkmaz; paylaşımı atlayın.');
    }
    await deleteItem(key);
  });
}

export async function havuzSilAction(id: string): Promise<Sonuc> {
  return dene(async () => {
    const [v, item] = await Promise.all([getHavuz(id), getItem(`v|${id}`)]);
    // Gönderime girmiş videonun dosyası geçmişte görünür kalır; müşteri videosununki her durumda silinir.
    const cikmis = Boolean(item && Object.keys(item.targets).length);
    if (v && (v.order || (!cikmis && !v.yayinAt)) && !await destroyVideo(v.video.publicId)) throw new Error('Video dosyası silinemedi. Biraz sonra yeniden deneyin.');
    if (item && item.status === 'bekliyor') await deleteItem(item.key);
    await deleteHavuz(id);
  });
}

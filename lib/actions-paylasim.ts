'use server';

import { requireAdmin } from './require-admin';
import { getProductsServer } from './products-server';
import { readStandardTiers } from './indirim-ayar';
import type { SocialPlatform } from './social-types';
import { clearPending, clearTarget, getAyar, getGorsel, getItem, listItems, patchItem, saveAyar, saveSaglik } from './paylasim/depo';
import { productImages, groupKey } from './paylasim/sira';
import { hikayeUrl } from './paylasim/hikaye';
import { uzunMetin } from './paylasim/metin';
import { SOSYAL_SABLONLAR, sablonMetni } from './paylasim/sablon';
import { saatHatasi, slotTimes } from './paylasim/zaman';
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
  const [ayar, gorsel, items, products, standard, stoktakiler] = await Promise.all([
    getAyar(true), getGorsel(), listItems(now, 30), getProductsServer(), readStandardTiers(), urunleriOku(),
  ]);
  // Stokta olmayanlar da listelenir (eski paylaşımların adı için); görseller stoktakilerden gelir.
  const stokta = new Map(stoktakiler.map((u) => [u.id, u]));
  const urunler = products.filter((p) => p.active !== false).map((p) => {
    const u = stokta.get(p.id) ?? urunSatiri(p, standard);
    return {
      id: u.id,
      title: u.title,
      inStock: stokta.has(p.id),
      images: productImages(u),
      groups: [{ key: groupKey(u.id, ''), name: 'Karışık', images: productImages(u) },
        ...u.colors.filter((c) => c.images.length).map((c) => ({ key: groupKey(u.id, c.name), name: c.name, images: c.images }))],
    };
  });
  const captions: Record<string, string> = {};
  const sablonAdlari: Record<string, string> = {};
  const hikayeler: Record<string, string> = {}; // anahtar → yayınlanacak hikâye görseli
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu';
  for (const i of items) {
    if (i.kind === 'sablon') {
      const t = SOSYAL_SABLONLAR.find((x) => x.id === i.productId);
      if (t) { captions[i.key] = i.caption || sablonMetni(t); sablonAdlari[i.productId] = t.ad; }
      continue;
    }
    const u = stokta.get(i.productId);
    if (u && i.kind === 'karusel') captions[i.key] = i.caption || uzunMetin(u, i.color);
    if (u && i.kind === 'hikaye' && i.imageIds[0]) hikayeler[i.key] = hikayeUrl(cloud, i.imageIds[0], u);
  }
  return { ayar, items, urunler, captions, sablonAdlari, hikayeler, now };
}

export type PanelData = Awaited<ReturnType<typeof getPaylasimPanelAction>>;

export async function saveAyarAction(patch: Partial<Ayar>): Promise<Sonuc> {
  return dene(async () => {
    const clean: Partial<Ayar> = {};
    if (patch.mode === 'onizleme' || patch.mode === 'canli') clean.mode = patch.mode;
    if (typeof patch.paused === 'boolean') clean.paused = patch.paused;
    if (patch.platforms) clean.platforms = patch.platforms;
    if (patch.kinds) clean.kinds = patch.kinds;
    const changed: PaylasimTur[] = [];
    const before = await getAyar(true);
    for (const [k, kind] of [['carouselTimes', 'karusel'], ['storyTimes', 'hikaye'], ['templateTimes', 'sablon']] as const) {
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
    if (changed.length) await clearPending((it) => changed.includes(it.kind) && !it.elle);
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
    const times = item.kind === 'sablon' ? ayar.templateTimes : ayar.carouselTimes;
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
    if (item.kind === 'sablon') throw new Error('Şablon paylaşımının görseli değiştirilmez; iptal edebilirsiniz.');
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

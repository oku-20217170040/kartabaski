'use client';

// Havuz videosunu tarayıcıda üretir: stüdyonun motoru, oto kurgusu ve müzikleriyle.
import { uploadVideoFile } from '@/app/admin/sosyal-medya/paylas/video-yukle';
import { createVideoUploadAction } from '@/lib/actions-social-broadcast';
import { createEngine, makeCut, type MugSource } from '@/components/video/motor';
import { recordVideo } from '@/components/video/kayit';
import { decodeSound, fullLength, rhythmFor, type Sound } from '@/components/video/ses';
import { mixFor, readyFont, videoFont } from '@/components/video/use-studyo';
import { mugModelFor } from '@/lib/mug3d';
import { AssetStore } from '@/lib/tasarim/varliklar';
import { TEMPLATES as BASKI_SABLONLARI, applyTemplate as baskiyaUygula } from '@/lib/tasarim/sablonlar';
import type { Track } from '@/lib/video/muzikler';
import type { Plan } from '@/lib/video/model';
import { autoPlan, nameIn, occasionOf, vividColor } from '@/lib/video/oto';
import { bestStart } from '@/lib/video/ritim';
import { rhythmPlan } from '@/lib/video/ritim-kurgu';
import { TEMPLATES, applyTemplate } from '@/lib/video/sablonlar';
import type { BroadcastVideo } from '@/lib/social-broadcast-types';
import type { Istek, Tarif, UretimIsi } from '@/lib/paylasim/havuz';
import { telifliMi, type HavuzMuzik } from '@/lib/paylasim/muzik';

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Üretimin sesi: otomatik seçilecek parçalar, seçili tek parça, cihazdan dosya ya da sessiz. */
export type UretimSesi =
  | { tur: 'oto'; parcalar: Track[] }
  | { tur: 'parca'; parca: Track }
  | { tur: 'cihaz'; dosya: File }
  | { tur: 'sessiz' };

/** Tasarımın baskın rengi: videonun zemini ona uyar. */
function baskinRenk(sheet: HTMLCanvasElement | null): string | null {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 72;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!sheet || !ctx) return null;
  try { ctx.drawImage(sheet, 0, 0, 96, 72); return vividColor(ctx.getImageData(0, 0, 96, 72).data); } catch { return null; }
}

/** Şablonu ürünün kupasına giydirir; yazı tipleri ve süsler hazır olana dek bekler. */
export async function sablonKupasi(is: Pick<UretimIsi, 'title' | 'color' | 'colors' | 'sablonId'>, isim = '', tek = false): Promise<{ source: MugSource; texts: string[] }> {
  const sablon = BASKI_SABLONLARI.find((t) => t.id === is.sablonId);
  const model = mugModelFor(is.title);
  if (!sablon || !model) throw new Error('Şablon ya da kupa modeli bulunamadı.');
  const { layers } = baskiyaUygula([], sablon, 0, isim);
  const store = new AssetStore(() => {});
  for (let i = 0; ; i += 1) {
    const durum = layers.map((l) => store.status(l, []));
    if (durum.some((d) => d.failed) || i > 300) throw new Error('Tasarımın yazı tipi ya da süsü yüklenemedi.');
    if (durum.every((d) => d.settled)) break;
    await bekle(100);
  }
  const texts = layers.flatMap((l) => (l.kind === 'text' ? [l.text] : []));
  const yuz = { text: '', font: 'duz' as const, photo: null, layers, assets: store.assets([]) };
  return {
    texts,
    source: { model, color: is.color || undefined, colors: is.colors, front: yuz, back: tek ? null : yuz },
  };
}

type Adim = (ne: string, yuzde: number) => void;

async function sesiAc(ses: UretimSesi, signal: AbortSignal): Promise<{ sound: Sound | null; parca: { id: string; ad: string } | null }> {
  if (ses.tur === 'sessiz' || (ses.tur === 'oto' && !ses.parcalar.length)) return { sound: null, parca: null };
  if (ses.tur === 'cihaz') return { sound: await decodeSound(await ses.dosya.arrayBuffer()), parca: { id: 'cihaz', ad: ses.dosya.name.slice(0, 60) } };
  const sira = ses.tur === 'parca' ? [ses.parca] : [...ses.parcalar].sort(() => Math.random() - 0.5).slice(0, 4);
  for (const t of sira) {
    try {
      const res = await fetch(t.url, { signal });
      if (res.ok) return { sound: await decodeSound(await res.arrayBuffer()), parca: { id: t.id, ad: t.ad } };
    } catch (e) { if (signal.aborted) throw e; }
  }
  throw new Error(ses.tur === 'parca' ? 'Seçtiğiniz parça indirilemedi.' : 'Müzik indirilemedi.');
}

/** Yalnız çizim: dosya, kapak anı ve videoyu yeniden açmaya yarayan tarif. */
export async function videoCiz(is: UretimIsi, istek: Istek, ses: UretimSesi, signal: AbortSignal, adim: Adim) {
  adim('Hazırlanıyor', 0);
  const { source, texts } = await sablonKupasi(is, istek.isim, istek.tek);
  const { sound, parca } = await sesiAc(ses, signal);
  const engine = createEngine();
  try {
    await engine.load(source);
    const isim = istek.isim || nameIn(texts);
    const temel = { ...applyTemplate(TEMPLATES[0], null), name: isim };
    const renk = baskinRenk(engine.sheet());
    const gorunum = TEMPLATES.find((t) => t.id === istek.gorunum);
    let plan: Plan;
    if (gorunum) plan = { ...applyTemplate(gorunum, temel), name: isim };
    else {
      // Otomatik havuza dini görünüm girmez: şaka yazısında "sabır" geçince ayetli kurgu seçilmesin.
      const konu = occasionOf({ texts, hasPhoto: false }) === 'dini' ? [] : texts;
      plan = autoPlan({ texts: konu, color: renk, hasPhoto: false }, temel, () => []);
    }
    const saniye = istek.saniye || plan.seconds;
    plan = { ...plan, ratio: '9:16', seconds: saniye, music: { ...plan.music, id: parca?.id ?? null, start: null } };
    // Kendi seçilen parçada kurgu müzikten çıkar.
    if (sound && (ses.tur === 'parca' || ses.tur === 'cihaz') && !gorunum) {
      plan = rhythmPlan(plan, sound.rhythm, { color: renk, colors: is.colors.length }, Math.random);
      if (istek.saniye) plan = { ...plan, seconds: istek.saniye };
    }
    if (istek.yazi && plan.scenes.length) plan = { ...plan, scenes: plan.scenes.map((s, i) => (i === 0 ? { ...s, text: istek.yazi } : s)) };
    const bas = sound ? Math.min(Math.max(0, fullLength(sound) - plan.seconds), bestStart(sound.rhythm, plan.seconds)) : 0;
    const cut = makeCut(plan, sound ? rhythmFor(sound, bas, plan.seconds) : null, videoFont(plan.font));
    await readyFont(plan);
    const kayit = await recordVideo({
      engine, cut, audio: sound ? await mixFor(cut, sound, bas) : null, quality: 'yuksek', signal, onProgress: (p) => adim('Çiziliyor', Math.round(p * 100)),
    });
    const ilk = cut.slots[0];
    const muzik: HavuzMuzik | null = parca ? { ...parca, telifli: telifliMi(parca.id) } : null;
    // Cihazdaki dosya sunucuda yoktur: tarif onu taşımaz.
    const tarif: Tarif = { tur: 'sablon', sablonId: is.sablonId, isim, plan: parca?.id === 'cihaz' ? { ...plan, music: { ...plan.music, id: null } } : plan, ...(istek.tek ? { tek: true } : {}) };
    return {
      kayit, muzik, tarif,
      coverAt: ilk.from + (ilk.to - ilk.from) * 0.7,
      hook: istek.yazi || (plan.scenes[0]?.hook ? plan.scenes[0].text : ''),
    };
  } finally { engine.dispose(); }
}

export async function videoUret(
  is: UretimIsi, istek: Istek, ses: UretimSesi, signal: AbortSignal, adim: Adim,
): Promise<{ video: BroadcastVideo; hook: string; muzik: HavuzMuzik | null; tarif: Tarif }> {
  const { kayit, coverAt, hook, muzik, tarif } = await videoCiz(is, istek, ses, signal, adim);
  const webm = kayit.type === 'video/webm';
  const file = new File([kayit.blob], `havuz.${webm ? 'webm' : 'mp4'}`, { type: kayit.type });
  if (signal.aborted) throw new Error('Durduruldu.');
  const video = await uploadVideoFile(await createVideoUploadAction(), file, (p) => adim('Yükleniyor', p));
  if (signal.aborted) throw new Error('Durduruldu.');
  return { video: { ...video, coverAt }, hook, muzik, tarif };
}

'use client';

// Havuz videosunu tarayıcıda üretir: stüdyonun motoru, oto kurgusu ve telifsiz müzikleriyle.
import { uploadVideoFile } from '@/app/admin/sosyal-medya/paylas/video-yukle';
import { createVideoUploadAction } from '@/lib/actions-social-broadcast';
import { createEngine, makeCut, type MugSource } from '@/components/video/motor';
import { recordVideo } from '@/components/video/kayit';
import { decodeSound, fullLength, rhythmFor } from '@/components/video/ses';
import { mixFor, readyFont, videoFont } from '@/components/video/use-studyo';
import { mugModelFor } from '@/lib/mug3d';
import { AssetStore } from '@/lib/tasarim/varliklar';
import { TEMPLATES as BASKI_SABLONLARI, applyTemplate as baskiyaUygula } from '@/lib/tasarim/sablonlar';
import { TRACKS } from '@/lib/video/muzikler';
import { autoPlan, nameIn, occasionOf, vividColor } from '@/lib/video/oto';
import { bestStart } from '@/lib/video/ritim';
import { TEMPLATES, applyTemplate } from '@/lib/video/sablonlar';
import type { BroadcastVideo } from '@/lib/social-broadcast-types';
import type { UretimIsi } from '@/lib/paylasim/havuz';

const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
const muzik = (id: string | null) => {
  const tur = TRACKS.find((t) => t.id === id)?.tur;
  return TRACKS.filter((t) => t.tur === tur).map((t) => t.id);
};

/** Tasarımın baskın rengi: videonun zemini ona uyar. */
function baskinRenk(sheet: HTMLCanvasElement | null): string | null {
  const c = document.createElement('canvas');
  c.width = 96; c.height = 72;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!sheet || !ctx) return null;
  try { ctx.drawImage(sheet, 0, 0, 96, 72); return vividColor(ctx.getImageData(0, 0, 96, 72).data); } catch { return null; }
}

/** Şablonu ürünün kupasına giydirir; yazı tipleri ve süsler hazır olana dek bekler. */
async function kupa(is: UretimIsi): Promise<{ source: MugSource; texts: string[] }> {
  const sablon = BASKI_SABLONLARI.find((t) => t.id === is.sablonId);
  const model = mugModelFor(is.title);
  if (!sablon || !model) throw new Error('Şablon ya da kupa modeli bulunamadı.');
  const { layers } = baskiyaUygula([], sablon, 0);
  const store = new AssetStore(() => {});
  for (let i = 0; ; i += 1) {
    const durum = layers.map((l) => store.status(l, []));
    if (durum.some((d) => d.failed) || i > 300) throw new Error('Tasarımın yazı tipi ya da süsü yüklenemedi.');
    if (durum.every((d) => d.settled)) break;
    await bekle(100);
  }
  const texts = layers.flatMap((l) => (l.kind === 'text' ? [l.text] : []));
  return {
    texts,
    source: { model, color: is.color || undefined, colors: is.colors, front: { text: '', font: 'duz', photo: null, layers, assets: store.assets([]) }, back: null },
  };
}

type Adim = (ne: string, yuzde: number) => void;

/** Yalnız çizim: dosya ve kapak anı. */
export async function videoCiz(is: UretimIsi, signal: AbortSignal, adim: Adim) {
  adim('Hazırlanıyor', 0);
  const { source, texts } = await kupa(is);
  const engine = createEngine();
  try {
    await engine.load(source);
    const temel = { ...applyTemplate(TEMPLATES[0], null), name: nameIn(texts) };
    // Otomatik havuza dini görünüm girmez: şaka yazısında "sabır" geçince ayetli kurgu seçilmesin.
    const konu = occasionOf({ texts, hasPhoto: false }) === 'dini' ? [] : texts;
    const oto = autoPlan({ texts: konu, color: baskinRenk(engine.sheet()), hasPhoto: false }, temel, muzik);
    // Yalnız sitedeki telifsiz parçalar kullanılır.
    const parca = TRACKS.find((t) => t.id === oto.music.id) ?? TRACKS[0];
    const plan = { ...oto, ratio: '9:16' as const, music: { ...oto.music, id: parca.id } };
    const res = await fetch(parca.url, { signal });
    if (!res.ok) throw new Error('Müzik indirilemedi.');
    const ses = await decodeSound(await res.arrayBuffer());
    const bas = Math.min(Math.max(0, fullLength(ses) - plan.seconds), plan.music.start ?? bestStart(ses.rhythm, plan.seconds));
    const cut = makeCut(plan, rhythmFor(ses, bas, plan.seconds), videoFont(plan.font));
    await readyFont(plan);
    const kayit = await recordVideo({
      engine, cut, audio: await mixFor(cut, ses, bas), quality: 'yuksek', signal, onProgress: (p) => adim('Çiziliyor', Math.round(p * 100)),
    });
    const ilk = cut.slots[0];
    return { kayit, coverAt: ilk.from + (ilk.to - ilk.from) * 0.7, hook: plan.scenes[0]?.hook ? plan.scenes[0].text : '' };
  } finally { engine.dispose(); }
}

export async function videoUret(is: UretimIsi, signal: AbortSignal, adim: Adim): Promise<{ video: BroadcastVideo; hook: string }> {
  const { kayit, coverAt, hook } = await videoCiz(is, signal, adim);
  const webm = kayit.type === 'video/webm';
  const file = new File([kayit.blob], `havuz.${webm ? 'webm' : 'mp4'}`, { type: kayit.type });
  if (signal.aborted) throw new Error('Durduruldu.');
  const video = await uploadVideoFile(await createVideoUploadAction(), file, (p) => adim('Yükleniyor', p));
  if (signal.aborted) throw new Error('Durduruldu.');
  return { video: { ...video, coverAt }, hook };
}

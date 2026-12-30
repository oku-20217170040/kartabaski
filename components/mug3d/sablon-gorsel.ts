// Hazır tasarımı üç boyutlu kupa modeline basıp beyaz zeminli görsel üretir (yalnız tarayıcıda).
// Hem sosyal medya görselleri (tools/vitrin-uret) hem hikâyenin köşesindeki örnek baskı bunu kullanır.
import { createStudio, type Studio } from './raf-render';
import { MUG_MODELS, type MugModelId } from '@/lib/mug3d';
import { sampleSources } from '@/lib/tasarim/sablon/ornek-foto';
import { TEMPLATES, previewLayers } from '@/lib/tasarim/sablonlar';
import { AssetStore } from '@/lib/tasarim/varliklar';
import { loadFont } from '@/lib/tasarim/yazi-tipleri';

const sources = sampleSources(0);
const bekle = (ms: number) => new Promise((r) => setTimeout(r, ms));
let studio: Studio | null = null;
let store: AssetStore | null = null;

/** Kulp solda, ön yüz tam karşıda. */
export async function sablonluKupaGorseli(
  istek: { sablon: string; model: MugModelId; renk: string }, boy: { w: number; h: number },
): Promise<string> {
  const t = TEMPLATES.find((x) => x.id === istek.sablon);
  if (!t || !MUG_MODELS[istek.model]) throw new Error('Şablon ya da kupa modeli bulunamadı.');
  store ??= new AssetStore(() => {});
  const layers = previewLayers([], t);
  await Promise.all(layers.map((l) => (
    l.kind === 'text' || (l.kind === 'pattern' && l.text) ? loadFont(l.font, l.bold, l.kind === 'text' ? l.italic : false).catch(() => {}) : null
  )));
  store.retry(); // önceki denemede alınamayan yazı tipi ya da süs yeniden istenir
  let durum = layers.map((l) => store!.status(l, sources));
  for (let n = 0; n < 800 && !durum.every((x) => x.settled); n += 1) {
    await bekle(25);
    durum = layers.map((l) => store!.status(l, sources));
  }
  // Eksik baskı kaydedilirse bir daha çizilmez ve hikâyelerde öyle yayınlanır.
  if (durum.some((x) => !x.settled || x.failed)) throw new Error('Yazı tipi ya da süs yüklenemedi; paneli yenileyip yeniden deneyin.');
  studio ??= createStudio();
  const mug = await studio.mug(istek.model);
  await mug.set(istek.renk || undefined, { text: '', font: 'duz', photo: null, layers, assets: store.assets(sources) });

  // Geniş tuvale çizilir (kulp kırpılmasın), sonra kupanın sınırlarına göre ortalanır.
  const big = document.createElement('canvas');
  big.width = 2160;
  big.height = 1080;
  studio.paint(`${istek.model}:thumb`, big, { turn: 0 });
  const pixels = big.getContext('2d')!.getImageData(0, 0, big.width, big.height).data;
  let left = big.width; let right = 0; let top = big.height; let bottom = 0;
  for (let y = 0; y < big.height; y += 1) {
    for (let x = 0; x < big.width; x += 1) {
      // Silik gölge sınırı büyütmesin.
      if (pixels[(y * big.width + x) * 4 + 3] < 40) continue;
      left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  }
  // Gölgenin silik kenarı da içeri girsin: sınırda kesilirse düz bir çizgi görünür.
  const pay = Math.round((right - left) * 0.08);
  left = Math.max(0, left - pay); top = Math.max(0, top - pay);
  right = Math.min(big.width - 1, right + pay); bottom = Math.min(big.height - 1, bottom + pay);
  const kes = { w: right - left + 1, h: bottom - top + 1 };
  const k = Math.min((boy.w * 0.94) / kes.w, (boy.h * 0.94) / kes.h);
  const canvas = document.createElement('canvas');
  canvas.width = boy.w;
  canvas.height = boy.h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, boy.w, boy.h);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(big, left, top, kes.w, kes.h, (boy.w - kes.w * k) / 2, (boy.h - kes.h * k) / 2, kes.w * k, kes.h * k);
  return canvas.toDataURL('image/jpeg', 0.88);
}

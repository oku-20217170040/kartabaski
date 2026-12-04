/**
 * Baskı fotoğrafının kalitesi (yalnız tarayıcı).
 * - Yeterince büyük fotoğraf olduğu gibi gider; sınırı aşan, en yüksek kaliteyle küçültülür.
 * - "Kaliteyi artır": küçük fotoğraf adım adım büyütülür ve keskinleştirilir.
 */

/** Bu kenardan kısa fotoğraf kupada yumuşak basılır (≈ 20 cm baskı alanı, 250 dpi). */
export const PRINT_GOOD_SIDE = 2000;
/** Büyütülen fotoğrafın uzun kenarı. */
export const ENHANCE_SIDE = 3000;
const MAX_FACTOR = 4;

export interface Size { width: number; height: number }

export const isLowRes = (s: Size) => Math.max(s.width, s.height) < PRINT_GOOD_SIDE;

/** Büyütme sonrası boyut; büyütme gerekmiyorsa null. */
export function enhanceTarget(s: Size): Size | null {
  const long = Math.max(s.width, s.height);
  if (!long || !isLowRes(s)) return null;
  const factor = Math.min(MAX_FACTOR, ENHANCE_SIDE / long);
  return { width: Math.round(s.width * factor), height: Math.round(s.height * factor) };
}

/** Fotoğrafın piksel boyutu; açılamıyorsa (ör. iPhone HEIC) null. */
export async function measurePhoto(blob: Blob): Promise<Size | null> {
  try {
    const bitmap = await createImageBitmap(blob);
    const size = { width: bitmap.width, height: bitmap.height };
    bitmap.close();
    return size;
  } catch {
    return null;
  }
}

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};

function drawHigh(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = canvasOf(w, h);
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  return c;
}

/** Ayrılabilir kutu bulanıklığı (yarıçap 1) ile keskin maske: kenarlar belirginleşir, renk bozulmaz. */
export function unsharp(data: Uint8ClampedArray, w: number, h: number, amount = 0.7): void {
  const tmp = new Float32Array(w * h * 3);
  const blur = new Float32Array(w * h * 3);
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      const l = Math.max(0, x - 1), r = Math.min(w - 1, x + 1);
      for (let c = 0; c < 3; c += 1) {
        tmp[(y * w + x) * 3 + c] = (data[(y * w + l) * 4 + c] + data[(y * w + x) * 4 + c] + data[(y * w + r) * 4 + c]) / 3;
      }
    }
  }
  for (let y = 0; y < h; y += 1) {
    const u = Math.max(0, y - 1), d = Math.min(h - 1, y + 1);
    for (let x = 0; x < w; x += 1) {
      for (let c = 0; c < 3; c += 1) {
        blur[(y * w + x) * 3 + c] = (tmp[(u * w + x) * 3 + c] + tmp[(y * w + x) * 3 + c] + tmp[(d * w + x) * 3 + c]) / 3;
      }
    }
  }
  for (let i = 0, p = 0; i < data.length; i += 4, p += 3) {
    for (let c = 0; c < 3; c += 1) data[i + c] = data[i + c] + amount * (data[i + c] - blur[p + c]);
  }
}

const encode = (c: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => c.toBlob(resolve, type, quality));

/**
 * Tuvali sınırın altına sığana kadar en yüksek kaliteyle kodlar.
 * PNG (saydamlık) önce PNG denenir, sığmazsa JPEG'e geçilir.
 */
export async function encodeUnder(c: HTMLCanvasElement, png: boolean, limit: number): Promise<Blob | null> {
  let canvas = c;
  for (let step = 0; step < 4; step += 1) {
    const tries: [string, number][] = png ? [['image/png', 1], ['image/jpeg', 0.95]] : [['image/jpeg', 0.95], ['image/jpeg', 0.9]];
    for (const [type, quality] of tries) {
      const blob = await encode(canvas, type, quality);
      if (blob && blob.size <= limit) return blob;
    }
    canvas = drawHigh(canvas, Math.round(canvas.width * 0.85), Math.round(canvas.height * 0.85));
  }
  return null;
}

/**
 * Düşük çözünürlüklü fotoğrafı büyütüp keskinleştirir.
 * Gerek yoksa ya da açılamazsa aynı dosya döner; `changed` büyütüldüğünü söyler.
 */
export async function enhancePhoto(blob: Blob, limit: number): Promise<{ blob: Blob; changed: boolean }> {
  try {
    const bitmap = await createImageBitmap(blob);
    const target = enhanceTarget(bitmap);
    if (!target) { bitmap.close(); return { blob, changed: false }; }
    // Tek seferde büyütmek bulanıklaştırır: her adımda en çok 2 kat.
    let step: CanvasImageSource = bitmap;
    let w = bitmap.width, h = bitmap.height;
    while (w * 2 < target.width) {
      w *= 2; h *= 2;
      step = drawHigh(step, w, h);
    }
    const out = drawHigh(step, target.width, target.height);
    bitmap.close();
    const ctx = out.getContext('2d')!;
    const img = ctx.getImageData(0, 0, out.width, out.height);
    unsharp(img.data, out.width, out.height);
    ctx.putImageData(img, 0, 0);
    const result = await encodeUnder(out, blob.type === 'image/png', limit);
    return result ? { blob: result, changed: true } : { blob, changed: false };
  } catch {
    return { blob, changed: false };
  }
}

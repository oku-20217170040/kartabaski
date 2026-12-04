/** Tarayıcı tarafı: fotoğraf hazırlığı ve siparişin gönderilmesi. */
import type { CartItem } from './cart-types';
import type { ContactInput, Proof } from './siparis-types';
import { loadFile } from './cart-files';
import { looksLikeImage } from './image-sniff';
import { MAX_PDF_BYTES, MAX_PHOTO_BYTES } from './cart-schemas';
import { encodeUnder, enhancePhoto } from './foto-kalite';

/** Sunucu sınırının biraz altı: çok parçalı gövde payı. */
const PHOTO_LIMIT = MAX_PHOTO_BYTES - 256 * 1024;
const MAX_SIDE = 4500;

/**
 * Baskı kalitesi bozulmasın: sınırın altındaki dosya hiç dokunulmadan (orijinal kalitede) gider.
 * Büyük olan 4500 px'e kadar, %95 kaliteyle sınıra sığdırılır. PNG saydamlığı korunur.
 */
export async function prepareUpload(file: Blob): Promise<Blob> {
  if (file.size <= PHOTO_LIMIT) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const ctx = canvas.getContext('2d');
    if (ctx) { ctx.imageSmoothingQuality = 'high'; ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height); }
    bitmap.close();
    return (await encodeUnder(canvas, file.type === 'image/png', PHOTO_LIMIT)) ?? file;
  } catch {
    return file;
  }
}

/** Seçilen dosya gerçekten bir PDF mi ve sınırın altında mı? Hata metni ya da null döner. */
export async function pdfProblem(file: Blob): Promise<string | null> {
  if (file.size > MAX_PDF_BYTES) return 'PDF dosyası 10 MB’dan büyük olamaz.';
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  return String.fromCharCode(...Array.from(head)) === '%PDF-' ? null : 'Yalnızca PDF dosyası ekleyebilirsiniz.';
}

/**
 * Seçilen dosya gerçekten açılabilen bir fotoğraf mı?
 * `allowHeic`: tarayıcının gösteremediği iPhone biçimi, önizleme gerekmiyorsa kabul edilir.
 */
export async function isUsableImage(file: Blob, allowHeic = false): Promise<boolean> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!looksLikeImage(head)) return false;
  try {
    (await createImageBitmap(file)).close();
    return true;
  } catch {
    const heic = String.fromCharCode(...Array.from(head.slice(4, 8))) === 'ftyp';
    return allowHeic && heic;
  }
}

async function request(url: string, init: RequestInit) {
  const res = await fetch(url, init).catch(() => null);
  const data = await res?.json().catch(() => null);
  if (!res?.ok) throw new Error(data?.error || 'Bağlantı kurulamadı. Lütfen tekrar deneyin.');
  return data;
}

export type Contact = ContactInput & { kvkk: boolean; website?: string };

/** Siparişi açar, cihazdaki fotoğrafları yükler ve tamamlar. Sipariş anahtarını döner. */
export async function submitOrder(
  items: CartItem[],
  contact: Contact,
  onProgress: (done: number, total: number) => void,
): Promise<string> {
  // Dosyaları baştan oku: biri kayıpsa sunucuda yarım sipariş açılmasın.
  const lines = await Promise.all(items.map(async (item) => {
    const load = (ids: string[]) => Promise.all(ids.map(async (id) => {
      const blob = await loadFile(id);
      if (!blob) throw new Error(`“${item.title}” için eklediğiniz fotoğraf bu cihazda bulunamadı. Satırı düzenleyip yeniden ekleyin.`);
      return blob;
    }));
    const pdfs = await Promise.all((item.pdfs ?? []).map(async (p) => {
      const blob = await loadFile(p.id);
      if (!blob) throw new Error(`“${item.title}” için eklediğiniz ${p.name} bu cihazda bulunamadı. Dosyayı kaldırıp yeniden ekleyin.`);
      return blob;
    }));
    // "Kaliteyi artır" (varsayılan açık): yalnız düşük çözünürlüklü fotoğraflar büyütülür.
    let enhanced = false;
    const better = async (list: Blob[]) => (item.enhance === false ? list : Promise.all(list.map(async (blob) => {
      const out = await enhancePhoto(blob, PHOTO_LIMIT);
      enhanced ||= out.changed;
      return out.blob;
    })));
    const photos = await better(await load(item.design?.photos ?? []));
    const backPhotos = await better(await load(item.design?.back?.photos ?? []));
    const preview = item.design?.preview ? await loadFile(item.design.preview) : null;
    return { item, photos, backPhotos, preview, pdfs, enhanced };
  }));

  const { token } = await request('/api/siparis', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...contact,
      items: lines.map(({ item, photos, backPhotos, preview, pdfs, enhanced }) => {
        const d = item.design;
        const b = d?.back;
        return {
          productId: item.productId, qty: item.qty, color: item.color, note: item.note,
          text: d?.text, font: d?.font, placement: d?.placement, removeBg: d?.removeBg, layers: d?.layers, needsDesign: d?.needsDesign,
          photoCount: photos.length, hasPreview: Boolean(preview), readyId: d?.ready?.id,
          pdfCount: pdfs.length, enhance: enhanced || undefined,
          back: b && {
            text: b.text, font: b.font, placement: b.placement, removeBg: b.removeBg, layers: b.layers,
            photoCount: backPhotos.length, readyId: b.ready?.id,
          },
        };
      }),
    }),
  }) as { token: string };

  // Sunucu satır sırasını korur.
  const uploads = lines.flatMap(({ item, photos, backPhotos, preview, pdfs }, line) => {
    return [
      ...pdfs.map((blob, n) => ({ line, kind: 'pdf', blob, where: `“${item.title}”, ${item.pdfs?.[n]?.name ?? 'PDF dosyası'}` })),
      ...photos.map((blob, n) => ({ line, kind: 'photo', blob, where: `“${item.title}”, ${n + 1}. fotoğraf` })),
      ...backPhotos.map((blob, n) => ({ line, kind: 'back', blob, where: `“${item.title}”, arka yüz ${n + 1}. fotoğraf` })),
      ...(preview ? [{ line, kind: 'preview', blob: preview, where: `“${item.title}” önizlemesi` }] : []),
    ];
  });

  onProgress(0, uploads.length);
  for (let i = 0; i < uploads.length; i += 1) {
    const { line, kind, blob, where } = uploads[i];
    const form = new FormData();
    form.append('line', String(line));
    form.append('kind', kind);
    form.append('file', blob, kind === 'pdf' ? `baski-${i}.pdf` : `foto-${i}`);
    try {
      await request(`/api/siparis/${token}/dosya`, { method: 'POST', body: form });
    } catch (error) {
      throw new Error(`${where}: ${error instanceof Error ? error.message : 'yüklenemedi.'}`);
    }
    onProgress(i + 1, uploads.length);
  }
  await request(`/api/siparis/${token}/tamamla`, { method: 'POST' });
  return token;
}

export const replyProofRequest = async (
  token: string,
  body: { round: number; decision: 'onaylandi' | 'duzeltme'; reply?: string },
): Promise<Proof> =>
  (await request(`/api/siparis/${token}/onay`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })).proof;

/** Yönetici: baskı önizlemesi gönderir. */
export async function sendProofRequest(token: string, files: File[], message: string): Promise<Proof> {
  const form = new FormData();
  for (const file of files) form.append('file', await prepareUpload(file), file.name);
  form.append('message', message);
  return (await request(`/api/siparis/${token}/onizleme`, { method: 'POST', body: form })).proof;
}

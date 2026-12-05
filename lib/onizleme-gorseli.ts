// Yönetici panelinde "Önizleme görseli oluştur": 3D kupa görüntüsüne küçük marka yazısı ekler.
// Elle (Gemini vb.) hazırlanan önizlemenin yerine geçmez; isteğe bağlı bir kısayoldur.

/** Önizleme zemini (açık, sade). */
export const PROOF_BACKGROUND = '#F6F6F4';
const MARK_INK = '#17171A';
/** Görüntü 960×720'nin bu katı çizilir (tek yüz 1920×1920, iki yüz 2880×1440). */
export const PROOF_SCALE = 2;

export const proofFileName = (code: string, index: number) => `${code}-onizleme-${index + 1}.jpg`;

function loadBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Görüntü okunamadı')); };
    img.src = url;
  });
}

/** Kupa görüntüsünün sağ alt köşesine "KAR-TA BASKI" yazar. */
export async function brandProof(shot: Blob, mark = 'KAR-TA BASKI'): Promise<Blob> {
  const img = await loadBlob(shot);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return shot;
  ctx.drawImage(img, 0, 0);
  const size = Math.round(canvas.height * 0.03);
  ctx.font = `800 ${size}px 'Archivo Variable', sans-serif`;
  ctx.fillStyle = MARK_INK;
  ctx.globalAlpha = 0.55;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText(mark, canvas.width - size, size);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b ?? shot), 'image/jpeg', 0.92));
}

/** Panelde PrintCard → TrackingPanel: oluşturulan görsel onaya gönderilecek dosyalara eklenir. */
export const PROOF_ADD_EVENT = 'sip-onizleme-ekle';
export const addToProof = (file: File) => window.dispatchEvent(new CustomEvent<File>(PROOF_ADD_EVENT, { detail: file }));

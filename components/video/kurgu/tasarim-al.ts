// Tasarım ekranındaki ya da siparişteki baskının cihazda saklanan kopyası: kurgu masasında kupaya olduğu gibi giyilir.
import { PrintContent, drawPrint } from '@/lib/mug-print';
import { MugModel, printSize } from '@/lib/mug3d';
import type { Design } from '@/lib/video/kurgu/proje';
import { newId } from '@/lib/cart-files';
import { putMedia } from './depo';

const WIDTH = 1800;
async function shoot(model: MugModel, content: PrintContent, name: string): Promise<string> {
  const { width, height } = printSize(model, WIDTH); const canvas = document.createElement('canvas'); canvas.width = Math.round(width); canvas.height = Math.round(height);
  drawPrint(canvas, { ...content, base: undefined });
  const blob = await new Promise<Blob>((ok, no) => { canvas.toBlob((b) => (b ? ok(b) : no(new Error('Tasarım kopyalanamadı.'))), 'image/png'); });
  return putMedia(new File([blob], `${name}.png`, { type: 'image/png' }));
}
export async function takeDesign(model: MugModel, front: PrintContent | null | undefined, back: PrintContent | null | undefined, ad: string): Promise<{ id: string; value: Design }> {
  return { id: newId(), value: { ad: ad.slice(0, 24), full: true, front: front ? await shoot(model, front, 'on') : undefined, back: back ? await shoot(model, back, 'arka') : undefined } };
}

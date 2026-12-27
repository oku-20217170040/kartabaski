// Fotoğraf zeminler: bir kez iner, sonraki çizimler hazır resmi kullanır.
import { PhotoId, isPhoto } from '@/lib/video/model';

const cache = new Map<string, { image: HTMLImageElement; ready: Promise<void> }>();

/** Hikâyede (`masa`) aynı mekânın bulanık ve önünde ahşap masa olan hali kullanılır (tools/hikaye/zemin.py). */
const fileOf = (kind: PhotoId, masa?: boolean) => `/video-zemin/${masa ? 'hikaye/' : ''}${kind.slice(2)}.webp`;

/** Fotoğraf inmezse zemin kendi rengiyle sürer; sonraki istekte yeniden denenir. */
export function readyPhoto(kind: string, masa = false): Promise<void> {
  if (!isPhoto(kind) || typeof Image === 'undefined') return Promise.resolve();
  const file = fileOf(kind, masa);
  const had = cache.get(file);
  if (had) return had.ready;
  const image = new Image();
  image.src = file;
  const ready = image.decode().catch(() => { cache.delete(file); });
  cache.set(file, { image, ready });
  return ready;
}

export const photoOf = (kind: PhotoId, masa = false): HTMLImageElement | null => {
  const image = cache.get(fileOf(kind, masa))?.image;
  return image?.complete && image.naturalWidth ? image : null;
};

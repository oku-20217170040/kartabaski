// Fotoğraf zeminler: bir kez iner, sonraki çizimler hazır resmi kullanır.
import { PhotoId, isPhoto } from '@/lib/video/model';

const cache = new Map<PhotoId, { image: HTMLImageElement; ready: Promise<void> }>();

/** Fotoğraf inmezse zemin kendi rengiyle sürer; sonraki istekte yeniden denenir. */
export function readyPhoto(kind: string): Promise<void> {
  if (!isPhoto(kind) || typeof Image === 'undefined') return Promise.resolve();
  const had = cache.get(kind);
  if (had) return had.ready;
  const image = new Image();
  image.src = `/video-zemin/${kind.slice(2)}.webp`;
  const ready = image.decode().catch(() => { cache.delete(kind); });
  cache.set(kind, { image, ready });
  return ready;
}

export const photoOf = (kind: PhotoId): HTMLImageElement | null => {
  const image = cache.get(kind)?.image;
  return image?.complete && image.naturalWidth ? image : null;
};

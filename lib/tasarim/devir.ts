// Ana sayfa vitrinindeki yazı ve fotoğrafın tasarım ekranına aktarılması (testli).
// Bilgi sekmede bir kez okunmak üzere durur; fotoğrafın kendisi IndexedDB'dedir.
import type { DesignSide } from '../cart-types';
import { Placement, clampPlacement } from '../photo-layout';
import { DecoratedStyle, isDecorated, styleLayers } from '../vitrin-stil';

const KEY = 'kartabaski-vitrin-devir';
export const HANDOFF_TTL_MS = 10 * 60_000;
const FILE_ID = /^[A-Za-z0-9-]{1,64}$/;

export interface Handoff {
  slug: string;
  text: string;
  font: 'duz' | 'el';
  /** Süslü vitrin stili (fotoğrafsız) ve yılbaşı stilinin yılı. */
  style?: DecoratedStyle;
  year?: number;
  photo?: string;
  placement?: Placement;
  removeBg?: boolean;
  /** Fotoğraf cihaza yazılamadı: ekran yeniden ister. */
  photoLost?: boolean;
  at: number;
}

/** Bu kupaya ait, yeni ve içi dolu bir aktarım varsa döner. */
export function parseHandoff(raw: string | null, slug: string, now = Date.now()): Handoff | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (d.slug !== slug || typeof d.at !== 'number' || now - d.at > HANDOFF_TTL_MS) return null;
    const text = typeof d.text === 'string' ? d.text.trim().slice(0, 40) : '';
    const photo = typeof d.photo === 'string' && FILE_ID.test(d.photo) ? d.photo : undefined;
    if (!text && !photo && d.photoLost !== true) return null;
    const p = d.placement as Placement | undefined;
    const placed = p && [p.x, p.y, p.scale, p.rotate].every((n) => Number.isFinite(n));
    return {
      slug,
      text,
      font: d.font === 'el' ? 'el' : 'duz',
      ...(!photo && text && isDecorated(d.style) ? { style: d.style, year: Number.isInteger(d.year) ? (d.year as number) : new Date(now).getFullYear() + 1 } : {}),
      ...(photo ? { photo, ...(placed ? { placement: clampPlacement(p) } : {}), ...(d.removeBg === true ? { removeBg: true } : {}) } : {}),
      ...(d.photoLost === true ? { photoLost: true } : {}),
      at: d.at,
    };
  } catch {
    return null;
  }
}

/** Tasarım ekranının beklediği yüz kaydı. */
export const handoffSide = (h: Handoff): Pick<DesignSide, 'photos' | 'layers' | 'text' | 'font' | 'placement' | 'removeBg'> => (h.style
  ? { photos: [], layers: styleLayers(h.style, h.text, h.year!) }
  : { photos: h.photo ? [h.photo] : [], text: h.text || undefined, font: h.font, placement: h.placement, removeBg: h.removeBg });

export function saveHandoff(h: Handoff) {
  try { window.sessionStorage.setItem(KEY, JSON.stringify(h)); } catch { /* depolama kapalı */ }
}

/** Aktarımı okur ve siler: sayfa yenilenince yapılan değişikliklerin üstüne basılmasın. */
export function takeHandoff(slug: string): Handoff | null {
  try {
    const found = parseHandoff(window.sessionStorage.getItem(KEY), slug);
    if (found) window.sessionStorage.removeItem(KEY);
    return found;
  } catch {
    return null;
  }
}

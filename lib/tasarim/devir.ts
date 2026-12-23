// Tasarımın ekranlar arasında taşınması: ana sayfa vitrininden ya da başka bir kupanın tasarım ekranından (testli).
// Bilgi sekmede bir kez okunmak üzere durur; fotoğrafın kendisi IndexedDB'dedir.
import type { DesignSide } from '../cart-types';
import { Placement, clampPlacement } from '../photo-layout';
import { DecoratedStyle, isDecorated, styleLayers } from '../vitrin-stil';
import { Layer, parseLayers } from './model';
import { type DraftSide, parseSide as parseDraftSide } from './taslak';

const KEY = 'kartabaski-vitrin-devir';
export const HANDOFF_TTL_MS = 10 * 60_000;
const FILE_ID = /^[A-Za-z0-9-]{1,64}$/;

/** Yerleştirilmiş bir yüz; kupa değiştirilince hazır desen ve boş fotoğraf yerleri de gelir. */
export interface HandSide extends Pick<DraftSide, 'ready' | 'slots'> { photos: string[]; layers: Layer[] }

export interface Handoff {
  slug: string;
  text: string;
  font: 'duz' | 'el';
  /** Süslü vitrin stili (yalnız fotoğrafsız). */
  style?: DecoratedStyle;
  sides?: { front: HandSide; back?: HandSide };
  photo?: string;
  placement?: Placement;
  removeBg?: boolean;
  /** Başka bir kupadan geçildiyse: adet ve not da taşınır. */
  moved?: { qty: number; note: string; needsDesign: boolean; inCart: boolean };
  /** Fotoğraf cihaza yazılamadı: ekran yeniden ister. */
  photoLost?: boolean;
  at: number;
}

function parseSide(input: unknown): HandSide | undefined {
  const d = input as { photos?: unknown; layers?: unknown } | undefined;
  const layers = parseLayers(d?.layers);
  if (!layers || !Array.isArray(d?.photos)) return undefined;
  if (!d.photos.every((p): p is string => typeof p === 'string' && FILE_ID.test(p))) return undefined;
  const { ready, slots } = parseDraftSide(input);
  return { photos: d.photos.slice(0, 8), layers, ...(ready ? { ready } : {}), ...(slots ? { slots } : {}) };
}

/** Bu kupaya ait, yeni ve içi dolu bir aktarım varsa döner. */
export function parseHandoff(raw: string | null, slug: string, now = Date.now()): Handoff | null {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (d.slug !== slug || typeof d.at !== 'number' || now - d.at > HANDOFF_TTL_MS) return null;
    const text = typeof d.text === 'string' ? d.text.trim().slice(0, 40) : '';
    const photo = typeof d.photo === 'string' && FILE_ID.test(d.photo) ? d.photo : undefined;
    const given = d.sides as { front?: unknown; back?: unknown } | undefined;
    const front = parseSide(given?.front);
    const back = parseSide(given?.back);
    const sides = front && (front.layers.length || front.slots || back?.layers.length) ? { front, ...(back ? { back } : {}) } : undefined;
    const p = d.placement as Placement | undefined;
    const m = d.moved && typeof d.moved === 'object' ? d.moved as NonNullable<Handoff['moved']> : undefined;
    if (!text && !photo && !sides && !m && d.photoLost !== true) return null;
    const placed = p && [p.x, p.y, p.scale, p.rotate].every((n) => Number.isFinite(n));
    return {
      slug,
      text,
      font: d.font === 'el' ? 'el' : 'duz',
      ...(!photo && !sides && text && isDecorated(d.style) ? { style: d.style } : {}),
      ...(sides ? { sides } : {}),
      ...(photo ? { photo, ...(placed ? { placement: clampPlacement(p) } : {}), ...(d.removeBg === true ? { removeBg: true } : {}) } : {}),
      ...(m ? { moved: { qty: Number(m.qty) || 1, note: String(m.note ?? ''), needsDesign: m.needsDesign === true, inCart: m.inCart === true } } : {}),
      ...(d.photoLost === true ? { photoLost: true } : {}),
      at: d.at,
    };
  } catch {
    return null;
  }
}

/** Tasarım ekranının beklediği yüz kaydı. */
export const handoffSide = (h: Handoff): Pick<DesignSide, 'photos' | 'layers' | 'text' | 'font' | 'placement' | 'removeBg' | 'ready'> => (h.sides
  ? h.sides.front
  : h.style
  ? { photos: [], layers: styleLayers(h.style, h.text) }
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

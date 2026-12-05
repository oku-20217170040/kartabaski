// Hazır şablonlar: liste, arama ve bir yüze uygulama. İçerik `./sablon/` altında kategori kategori durur.
import { Layer, PhotoLayer, addLayer, layersText, MAX_LAYERS } from './model';
import { Names, Template, fillNames } from './sablon/araclar';
import { KUTLAMA } from './sablon/kutlama';
import { SEVGI } from './sablon/sevgi';
import { AILE } from './sablon/aile';
import { KAHVE_MIZAH } from './sablon/kahve-mizah';
import { MESLEK } from './sablon/meslek';
import { HOBI } from './sablon/hobi';
import { OZEL } from './sablon/ozel';
import { SERILER } from './sablon/seriler';
import { trend, ekran } from './sablon/trend';
import { oyun, kelime } from './sablon/oyun';
import { fisEtiket, grafik } from './sablon/etiket';
import { retroPoster, gunAy } from './sablon/retro';
import { ekler } from './sablon/ekler';
import { kis } from './sablon/kis';
import { tesekkur } from './sablon/tesekkur';
import { din, dinYeni } from './sablon/din';
import { penguen } from './sablon/penguen';
import { cizgi } from './sablon/cizgi';
import { takvim } from './sablon/takvim';
import { emek } from './sablon/emek';
import { taraftar } from './sablon/taraftar';

export type { Names, Template };

export const TEMPLATES: Template[] = [
  ...trend, ...penguen, ...ekran, ...oyun, ...kelime, ...fisEtiket, ...retroPoster, ...grafik, ...gunAy, ...takvim,
  ...KUTLAMA, ...SEVGI, ...AILE, ...cizgi, ...emek, ...KAHVE_MIZAH, ...MESLEK, ...HOBI, ...OZEL, ...SERILER, ...ekler, ...kis, ...tesekkur, ...taraftar,
  ...dinYeni, ...din,
];

/** Gruplar listede bu sırayla görünür; her birinin simgesi bir renkli çizimdir. */
export const TEMPLATE_GROUPS: { ad: string; ikon: string }[] = [
  { ad: 'Trend ve meme', ikon: 'fire' },
  { ad: 'Penguen', ikon: 'penguin' },
  { ad: 'Telefon ekranı', ikon: 'mobile-phone' },
  { ad: 'Oyun dünyası', ikon: 'video-game' },
  { ad: 'Kelime oyunu', ikon: 'puzzle-piece' },
  { ad: 'Fiş ve etiket', ikon: 'receipt' },
  { ad: 'Retro ve poster', ikon: 'rainbow' },
  { ad: 'Grafik ve gösterge', ikon: 'bar-chart' },
  { ad: 'Günler ve aylar', ikon: 'tear-off-calendar' },
  { ad: 'Takvim', ikon: 'calendar' },
  { ad: 'Doğum günü', ikon: 'birthday-cake' },
  { ad: 'Fotoğraflı', ikon: 'camera-with-flash' },
  { ad: 'Sevgili ve çift', ikon: 'sparkling-heart' },
  { ad: 'Anneler', ikon: 'bouquet' },
  { ad: 'Babalar', ikon: 'necktie' },
  { ad: 'İsim', ikon: 'name-badge' },
  { ad: 'Kahve ve çay', ikon: 'hot-beverage' },
  { ad: 'Komik sözler', ikon: 'zany-face' },
  { ad: 'Arkadaşlık', ikon: 'people-hugging' },
  { ad: 'Aile', ikon: 'house-with-garden' },
  { ad: 'Bebek', ikon: 'baby-bottle' },
  { ad: 'Çocuk', ikon: 'unicorn' },
  { ad: 'Çizgi dostlar', ikon: 'mouse-face' },
  { ad: 'Öğretmen', ikon: 'red-apple' },
  { ad: 'Meslekler', ikon: 'stethoscope' },
  { ad: 'Şehirler', ikon: 'round-pushpin' },
  { ad: 'Burçlar', ikon: 'crystal-ball' },
  { ad: 'Yaş günü', ikon: 'party-popper' },
  { ad: 'Taraftar', ikon: 'stadium' },
  { ad: 'Dini', ikon: 'mosque' },
  { ad: 'Spor', ikon: 'soccer-ball' },
  { ad: 'Hobiler', ikon: 'artist-palette' },
  { ad: 'Evcil dost', ikon: 'cat-face' },
  { ad: 'Gezi ve doğa', ikon: 'world-map' },
  { ad: 'Nişan ve düğün', ikon: 'ring' },
  { ad: 'Motivasyon', ikon: 'flexed-biceps' },
  { ad: 'Ofis ve iş', ikon: 'briefcase' },
  { ad: 'Tebrik ve dilek', ikon: 'clapping-hands' },
  { ad: 'Mezuniyet ve okul', ikon: 'graduation-cap' },
  { ad: 'Özel günler', ikon: 'spiral-calendar' },
  { ad: 'Kış', ikon: 'snowflake' },
  { ad: 'Teşekkür', ikon: 'folded-hands' },
  { ad: 'Baş harf', ikon: 'input-latin-uppercase' },
  { ad: 'Kurumsal', ikon: 'office-building' },
];

const DEFAULT_NAMES: Names = { ad: 'Elif', es: 'Can' };

/** "Elif" ya da "Elif & Can" biçimindeki girişi şablonun isimlerine çevirir; boşsa örnek isimler. */
export function namesFor(template: Template, typed = ''): Names {
  const [first, second] = typed.split(/\s*(?:&|\+|,| ve )\s*/).map((p) => p.trim().slice(0, 24));
  return {
    ad: first || template.ornek?.[0] || DEFAULT_NAMES.ad,
    es: second || template.ornek?.[1] || DEFAULT_NAMES.es,
  };
}

/**
 * Uzun bir isim yandaki süsün ya da fotoğrafın üstüne taşmasın: genişlik sınırı olmayan isim yazısına,
 * durduğu yere göre bir sınır verilir. Kısa isimde sınır görünmez.
 */
function nameWidth(x: number, sideArt: boolean): number | undefined {
  if (Math.abs(x - 0.5) < 0.05) return sideArt ? 0.62 : undefined;
  return Math.min(0.9, Math.max(0.3, 2 * Math.min(x, 1 - x) - 0.05));
}

/** Şablonun isimleri yerine konmuş katmanları (fotoğraf yerleri `n` sırasıyla). */
export function templateLayers(template: Template, names: Names): Layer[] {
  const made = template.make(names);
  const sideArt = made.some((l) => l.kind === 'shape' && l.set !== 'kt' && Math.abs(l.x - 0.5) > 0.28);
  return made.map((l) => {
    if (!(l.kind === 'text' || l.kind === 'pattern') || !l.text) return l;
    const text = fillNames(l.text, names);
    const mw = l.kind === 'text' && !l.mw && /\{(ad|AD|es|ES)\}/.test(l.text) ? nameWidth(l.x, sideArt) : undefined;
    return { ...l, text, ...(mw ? { mw } : {}) };
  });
}

export const photoSlots = (template: Template) => template.make(DEFAULT_NAMES).filter((l) => l.kind === 'photo').length;

/** Şablonun henüz fotoğraf konmamış yeri. `before`: üstünde duran katman (yoksa en üste girer). */
export interface Slot { layer: PhotoLayer; before?: string }

/**
 * Şablonu bir yüze uygular: yazı, süs ve desen yenilenir, müşterinin fotoğrafları şablonun yerlerine
 * oturur. Şablonda yer yoksa fotoğraflar olduğu gibi altta kalır; fazla gelen fotoğraf baskıdan çıkar
 * ama listede durur. Boş kalan yerler `slots` olarak döner.
 */
export function applyTemplate(current: Layer[], template: Template, photoCount: number, typed = ''): { layers: Layer[]; slots: Slot[] } {
  const made = templateLayers(template, namesFor(template, typed));
  // Yalnız müşterinin fotoğrafları taşınır; önceki hazır tasarım görseli şablonla değişir.
  const mine = current.filter((l): l is PhotoLayer => l.kind === 'photo' && l.n >= 0);
  const hasSlots = made.some((l) => l.kind === 'photo');

  if (!hasSlots) {
    return { layers: made.reduce<Layer[]>((list, layer) => addLayer(list, layer), mine), slots: [] };
  }

  const placed: Layer[] = made.map((l) => (
    l.kind === 'photo' && l.n < photoCount ? { ...l, cut: mine.find((m) => m.n === l.n)?.cut } : l
  ));
  const empty = (l: Layer) => l.kind === 'photo' && l.n >= photoCount;
  const slots: Slot[] = placed.flatMap((l, at) => (
    empty(l) ? [{ layer: l as PhotoLayer, before: placed.slice(at + 1).find((x) => !empty(x))?.id }] : []
  ));
  const layers = placed.filter((l) => !empty(l)).slice(0, MAX_LAYERS);
  return { layers, slots };
}

/** Küçük resim: fotoğraf yerlerinin hepsi dolu gösterilir (eksikler örnek görselle). */
export function previewLayers(current: Layer[], template: Template, typed = ''): Layer[] {
  // Arka plan silme ağır iştir; küçük resimde fotoğraf olduğu gibi gösterilir.
  return applyTemplate(current, template, 8, typed).layers.map((l) => (l.kind === 'photo' ? { ...l, cut: undefined } : l));
}

/** Boş fotoğraf yerinin baskı alanındaki dikdörtgeni (alana oran): merkez ve boy. */
export function slotBox(layer: PhotoLayer, sheet: { width: number; height: number }) {
  const ratio = layer.crop ?? 1;
  const fit = Math.min((sheet.width * 0.66) / ratio, sheet.height * (layer.box ?? 1)) * layer.s;
  return { x: layer.x, y: layer.y, w: (ratio * fit) / sheet.width, h: fit / sheet.height, r: layer.r };
}

const PLAIN: Record<string, string> = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i' };
const plain = (s: string) => s.toLocaleLowerCase('tr-TR').replace(/[çğıöşüâî]/g, (c) => PLAIN[c]);

let index: [Template, string][] | null = null;

/** Ad, grup, etiket ve yazılarda arar; Türkçe harf ayrımı yapmaz. */
export function searchTemplates(query: string): Template[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return TEMPLATES;
  index ??= TEMPLATES.map((t) => [t, plain(`${t.ad} ${t.grup} ${t.etiket ?? ''} ${layersText(templateLayers(t, namesFor(t)))}`)]);
  return index.filter(([, text]) => words.every((w) => text.includes(w))).map(([t]) => t);
}

const FRESH = new Set([...ekler, ...kis, ...tesekkur, ...taraftar, ...dinYeni, ...din, ...emek, ...penguen, ...cizgi, ...takvim].map((t) => t.id));

export const templateById = (id: string) => TEMPLATES.find((t) => t.id === id);

/** Başlığın adres biçimi: "Sevgili ve çift" → "sevgili-ve-cift". */
export const groupSlug = (name: string) => plain(name).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Grubun şablonları; sonradan eklenen görünümler öne alınır. */
export const templatesIn = (group: string) => {
  const list = TEMPLATES.filter((t) => t.grup === group);
  return [...list.filter((t) => FRESH.has(t.id)), ...list.filter((t) => !FRESH.has(t.id))];
};

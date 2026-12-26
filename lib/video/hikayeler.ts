// Hikâye şablonları: müşterinin kupası hazır bir hikâyenin içinde görünür (saf, testli).
// Metinler docs/DINI_HIKAYELER.md, eşleşmeler tools/hikaye/; veri `node tools/hikaye/cevir.mjs` ile üretilir, elle değiştirilmez.
import SARKI from './hikaye-sarkilari.json';
import DATA from './hikayeler.json';
import type { MoveId, PhotoId, Plan, Scene } from './model';
import { hookSeconds } from './zaman';

export const KIMLER = { anne: 'Anneye', baba: 'Babaya', sevgili: 'Sevgiliye, eşe', arkadas: 'Arkadaşa, komşuya', hoca: 'Hocaya, ustaya', buyuk: 'Dedeye, nineye', evlat: 'Evlada, toruna', kardes: 'Kardeşe', kendim: 'Kendime' } as const;
export type Kime = keyof typeof KIMLER;
export const DUYGULAR = { huzun: 'Hüzün', umut: 'Umut', sevinc: 'Sevinç', tebessum: 'Tebessüm', huzur: 'Huzur' } as const;
export type Duygu = keyof typeof DUYGULAR;
/** "Kime?" kutularının resmi. */
export const KIME_FOTO: Record<Kime, PhotoId> = { anne: 'r-pencere', baba: 'r-sahur', sevgili: 'r-gul', arkadas: 'r-dukkan', hoca: 'r-avlu', buyuk: 'r-tesbih', evlat: 'r-gece', kardes: 'r-iftar', kendim: 'r-sabah' };

export interface Hikaye {
  id: string; ad: string; duygu: Duygu; kime: Kime[];
  /** Hikâyenin kupasında yazan söz: müşteriye fikir verir, videoya yazılmaz. */
  kupada: string;
  hook: string; satir: string[]; son: string;
  /** Açılış, sahneler ve son için birer fotoğraf. */
  zemin: PhotoId[];
  /** Telifsiz fon müziği (`muzikler.json`). */
  fon: string;
  /** Paylaşırken uygulamadan eklenebilecek bilinen şarkı; yalnız bağlantısı vardır. */
  sarki: string;
  /** Hüzün, hastalık, taziye ve Filistin: altına satış cümlesi yazılmaz. */
  agir?: boolean;
}
export const HIKAYELER = DATA as Hikaye[];
export interface Sarki { ad: string; kim: string; yt: string }
export const SARKILAR = SARKI as Record<string, Sarki>;
export const youtubeOf = (s: Sarki) => `https://youtu.be/${s.yt}`;
export const tiktokOf = (s: Sarki) => `https://www.tiktok.com/search?q=${encodeURIComponent(`${s.ad} ${s.kim}`)}`;

const byId = new Map(HIKAYELER.map((h) => [h.id, h]));
/** Kurgu bir hikâyeden kurulduysa o hikâye. */
export const hikayeOf = (plan: Pick<Plan, 'hikaye'>): Hikaye | null => byId.get(plan.hikaye ?? '') ?? null;

const lower = (s: string) => s.toLocaleLowerCase('tr-TR');
export function hikayeAra(q: string, kime: Kime | null = null, duygu: Duygu | null = null): Hikaye[] {
  const words = lower(q).split(/\s+/).filter(Boolean);
  return HIKAYELER.filter((h) => {
    if ((kime && !h.kime.includes(kime)) || (duygu && h.duygu !== duygu)) return false;
    if (!words.length) return true;
    const text = lower([h.ad, h.kupada, h.hook, ...h.satir, h.son].join(' '));
    return words.every((w) => text.includes(w));
  });
}

/** Akış sırası: duygular dönüşümlü gelir, iki hüzünlü hikâye art arda gösterilmez. */
export function karisik(list: Hikaye[]): Hikaye[] {
  const order: Duygu[] = ['tebessum', 'umut', 'sevinc', 'huzur', 'huzun'];
  const piles = order.map((d) => list.filter((h) => h.duygu === d));
  const out: Hikaye[] = [];
  for (let i = 0; out.length < list.length; i += 1) piles.forEach((p) => { if (p[i]) out.push(p[i]); });
  return out;
}

const LOOK: Record<Duygu, { a: string; b: string; accent: string; light: Plan['light'] }> = {
  huzun: { a: '#0E1420', b: '#33415C', accent: '#DCE6F2', light: 'studyo' },
  umut: { a: '#14120E', b: '#6B4A1E', accent: '#FFC96B', light: 'sicak' },
  sevinc: { a: '#17120C', b: '#8A5A1C', accent: '#FFC51B', light: 'sicak' },
  tebessum: { a: '#14140F', b: '#7A4A22', accent: '#FFD98A', light: 'sicak' },
  huzur: { a: '#0F1714', b: '#2E5A4A', accent: '#F0DFB4', light: 'studyo' },
};
/** Kupa masada durur: eğilmez, havalanmaz; her cümlede tek ve yavaş bir hareket. */
const MOVES: MoveId[] = ['kapak', 'salinim', 'dolly'];
/** Olay kupanın başına gelir: açılışta bir el kupayı masaya bırakır, sonda alıp kaldırır. */
const OPEN: MoveId = 'elbirak'; const CLOSE: MoveId = 'elal';
/** Rahat okunacak süre (saniye). */
const readTime = (text: string) => Math.max(2.2, 1 + text.length * 0.05);

export function hikayePlan(h: Hikaye): Plan {
  const look = LOOK[h.duygu]; const nth = Number(h.id.slice(2));
  const rows = [
    ...h.satir.map((text, i) => ({ text, len: readTime(text), move: MOVES[(nth + i) % MOVES.length] })),
    { text: h.son, len: readTime(h.son) + 1.4, move: CLOSE },
  ];
  const scenes: Scene[] = [
    { id: 'hook', move: OPEN, beats: 4, transition: 'kesme', text: h.hook, place: 'dev', anim: 'sabit', hook: true, zemin: h.zemin[0] },
    ...rows.map((r, i): Scene => ({
      id: `s${i + 1}`, move: r.move, beats: Math.round(r.len * 20) / 10, text: r.text, place: 'ust', anim: 'kelime', zemin: h.zemin[i + 1],
      // Mekân değişince ekran kararır; aynı yerdeki cümleler kesintisiz sürer.
      transition: h.zemin[i + 1] === h.zemin[i] ? 'kesme' : 'karart',
    })),
  ];
  return {
    v: 1, template: h.id, hikaye: h.id, ratio: '9:16', name: '', scenes,
    seconds: Math.round((hookSeconds(h.hook) + rows.reduce((n, r) => n + r.len, 0)) * 10) / 10,
    background: { kind: h.zemin[0], a: look.a, b: look.b, swap: false },
    ink: '#FFFFFF', accent: look.accent, font: 'archivo-black', textStyle: 'duz', textSize: 0.86, particles: 'yok', light: look.light,
    effects: { zoom: false, shake: false, flash: false, vignette: false }, power: 0.2,
    music: { id: h.fon, start: null, volume: 0.8, sfx: false },
    sign: false, watermark: { on: true, place: 'alt' },
  };
}

/** Kullanıcının kendi seçimleri (ad, boyut, filigran) hikâyeye taşınır. */
export const wearHikaye = (now: Plan, h: Hikaye): Plan => ({ ...hikayePlan(h), name: now.name, ratio: now.ratio, watermark: now.watermark });

const TAG: Record<Duygu, string> = { huzun: '#duygusal', umut: '#umut', sevinc: '#mutluluk', tebessum: '#tebessüm', huzur: '#huzur' };
/** Gönderi metni: açılış ve son. Ağır hikâyelerde satış çağrısı yoktur. */
export function hikayeCaption(h: Hikaye, site: string): string {
  return [`${h.hook}…`, h.son, ...(h.agir ? [] : [`Kendi kupanızı tasarlayın: ${site.replace(/^https?:\/\/(www\.)?/, '')}`]), ['#hikaye', TAG[h.duygu], ...(h.agir ? [] : ['#kişiyeözelkupa'])].join(' ')].join('\n\n');
}

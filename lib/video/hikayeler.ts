// Hikâye şablonları: müşterinin kupası hazır bir hikâyenin içinde görünür (saf, testli).
// Metinler docs/DINI_HIKAYELER.md, eşleşmeler tools/hikaye/; veri `node tools/hikaye/cevir.mjs` ile üretilir, elle değiştirilmez.
import SARKI from './hikaye-sarkilari.json';
import DATA from './hikayeler.json';
import { ILAHI_TRACKS, ilahiAudioUrl, ilahiTrackId } from './ilahiler';
import type { MoveId, PhotoId, Plan, Scene } from './model';
import type { Track } from './muzikler';
import { SIGN_SECONDS } from './imza';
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
  /** Videoda görünen iki cümlenin sırası (1–5); ötekiler hikâyenin bütünü ve arama içindir. */
  sec: [number, number];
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

/** İlahi dışındaki hikâye şarkılarının yönetici MP3 süreleri (saniye). */
const HIKAYE_SURELER: Record<string, number> = {
  'ask-cek-gonlum': 240, 'yalan-dunya': 327, sultanim: 195, 'bir-damla-aska-geldim': 171,
  'nazar-eyle': 222, 'ne-kaldi': 320, 'bu-yarali-gonul-resule-hasret': 403, 'taleal-bedru': 238,
  'aldanma-gonul-aldanma': 234, 'canim-kurban-olsun-senin-yoluna': 252, 'taweel-al-shawq': 339,
  'on-the-nature-of-daylight': 396, 'annem-candan': 273, gulpembe: 311, 'arkadasim-esek': 161,
  'kol-dugmeleri': 259, 'nane-limon': 268, 'sari-cizmeli': 241, domates: 265, 'hayat-bayram': 204,
  arkadas: 237, memleketim: 177, samanyolu: 287, 'mavi-boncuk': 162, elbet: 309, kucugum: 232,
  islak: 283, 'kara-tren': 299, gesi: 212, 'uzun-ince': 200, ogretmenim: 112, 'daha-dun': 162,
  kanatlar: 193, river: 210, 'kiss-rain': 232, nuvole: 362, experience: 316, comptine: 141,
  monkeys: 130, sneaky: 142, thousand: 288, palestine: 339, falastin: 317, 'aksa-genc': 232,
  'aksa-kuskaya': 160, forgotten: 325,
};

/** Yalnız yönetici video stüdyosunda çalan hikâye şarkıları (28 ilahi + 46 hikâye şarkısı). */
export const HIKAYE_TRACKS: Track[] = Object.entries(HIKAYE_SURELER).map(([id, sure]) => ({
  id: ilahiTrackId(id), ad: SARKILAR[id]?.ad ?? id, tur: 'ilahi', sure, url: ilahiAudioUrl(id),
}));
export const ALL_SARKI_TRACKS: Track[] = [...ILAHI_TRACKS, ...HIKAYE_TRACKS];
const trackBySarki = new Map(ALL_SARKI_TRACKS.map((t) => [t.id, t]));
export const sarkiTrackOf = (id: string): Track | undefined => trackBySarki.get(ilahiTrackId(id));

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

/** Lansman filmi ışığı: koyu zeminde tek spot; her duygunun kendi renkleri vardır, aynı duygudakiler dönüşümlü değişir. */
const LOOK: Record<Duygu, { colors: [a: string, b: string][]; accent: string; light: Plan['light'] }> = {
  huzun: { colors: [['#0B1018', '#2E3E58'], ['#0E0E16', '#3B3654']], accent: '#DCE6F2', light: 'studyo' },
  umut: { colors: [['#160A12', '#7A1F35'], ['#0C1022', '#27408F'], ['#160E08', '#80481A']], accent: '#FFC96B', light: 'sicak' },
  sevinc: { colors: [['#1A0B05', '#A3421A'], ['#0B1026', '#1D47C4'], ['#17081A', '#7A2470']], accent: '#FFC51B', light: 'sicak' },
  tebessum: { colors: [['#04151A', '#0F6B72'], ['#1A0D05', '#A65A14'], ['#120A1E', '#57349C']], accent: '#FFD23F', light: 'sicak' },
  huzur: { colors: [['#07140F', '#1F5C48'], ['#0A1220', '#2C5070'], ['#150F0A', '#6B4A2C']], accent: '#F0DFB4', light: 'sicak' },
};
/** Ürün tanıtımı: renk geçidinde ve kapanışta görünen iki kısa satır. */
const TANITIM: Record<Kime, [gecit: string, kapanis: string]> = {
  anne: ['Annenizinki nasıl olsun?', 'Annenize, sizden'], baba: ['Babanızınki nasıl olsun?', 'Babanıza, sizden'],
  sevgili: ['Sizinki nasıl olsun?', 'İkinize özel'], arkadas: ['Dostunuzunki nasıl olsun?', 'Dostunuza, sizden'],
  hoca: ['Onunki nasıl olsun?', 'Emeğine teşekkür, sizden'], buyuk: ['Onunki nasıl olsun?', 'Büyüğünüze, sizden'],
  evlat: ['Onunki nasıl olsun?', 'Üstünde onun adı'], kardes: ['Kardeşinizinki nasıl olsun?', 'Kardeşinize, sizden'],
  kendim: ['Sizinki nasıl olsun?', 'Üstünde sizin sözünüz'],
};
/** Kamera dönüşümlüdür: art arda izlenen iki hikâye aynı kurgu gibi durmaz. Kupanın boş arkasını gösteren hareket yoktur. */
const FIRST: MoveId[] = ['yorunge', 'tepeden', 'dolly']; const SECOND: MoveId[] = ['rampa', 'salinim', 'yorunge'];
/** Rahat okunacak süre (saniye). */
const readTime = (text: string) => Math.max(2.5, 1.1 + text.length * 0.052);
/** Videodaki cümlelerin sonunda nokta durmaz. */
const line = (text: string) => text.replace(/(?<!\.)\.$/, '');

/**
 * Lansman filmi: karanlıktan çıkan kupa, geniş plan, baskıya yakın çekim, ağır çekim dönüş, kupayı alan el,
 * ardından ürün tanıtımı ve KAR-TA imzası. Ağır hikâye aynı dille ama sakin anlatılır; tanıtım ve imza taşımaz.
 */
export function hikayePlan(h: Hikaye): Plan {
  const look = LOOK[h.duygu]; const nth = Number(h.id.slice(2)); const calm = Boolean(h.agir);
  const [a, b] = look.colors[nth % look.colors.length]; const [one, two] = h.sec.map((n) => line(h.satir[n - 1]));
  const [gecit, kapanis] = TANITIM[h.kime[0]];
  const cut: Scene['transition'] = calm ? 'karart' : 'flas';
  const rows: Omit<Scene, 'id' | 'place'>[] = [
    { move: calm ? 'yorunge' : FIRST[nth % 3], beats: readTime(one), text: one, anim: 'kay', transition: 'karart' },
    { move: 'detay', beats: calm ? 2.6 : 2, text: '', anim: 'kay', transition: 'kesme' },
    { move: calm ? 'kapak' : SECOND[nth % 3], beats: readTime(two), text: two, anim: calm ? 'kay' : 'buyu', transition: cut },
    { move: 'elal', beats: Math.max(3.4, readTime(h.son) + 0.6), text: line(h.son), anim: 'kay', transition: 'karart' },
    ...(calm ? [] : [
      { move: 'gecit' as const, beats: 3.4, text: gecit, anim: 'kay' as const, transition: 'silme' as const },
      { move: 'kapak' as const, beats: 2.4, text: kapanis, anim: 'buyu' as const, transition: 'zoom' as const },
    ]),
  ];
  const scenes: Scene[] = [
    { id: 'hook', move: 'siluet', beats: 4, transition: 'kesme', text: h.hook, place: 'dev', anim: 'sabit', hook: true },
    ...rows.map((r, i): Scene => ({ ...r, id: `s${i + 1}`, place: 'ust', beats: Math.round(r.beats * 20) / 20 })),
  ];
  return {
    v: 1, template: h.id, hikaye: h.id, ratio: '9:16', name: '', scenes,
    seconds: Math.round((hookSeconds(h.hook) + rows.reduce((n, r) => n + r.beats, 0) + (calm ? 0 : SIGN_SECONDS)) * 10) / 10,
    background: { kind: 'isik', a, b, swap: false },
    ink: '#FFFFFF', accent: look.accent, font: 'anton', textStyle: 'duz', textSize: 1, particles: calm ? 'yok' : 'sim', light: look.light,
    effects: { zoom: !calm, shake: false, flash: false, vignette: true }, power: calm ? 0.15 : 0.45,
    music: { id: h.fon, start: null, volume: calm ? 0.8 : 0.9, sfx: !calm },
    sign: !calm, watermark: { on: true, place: 'alt' },
  };
}

/** Kullanıcının kendi seçimleri (ad, boyut, filigran) hikâyeye taşınır. */
export const wearHikaye = (now: Plan, h: Hikaye): Plan => ({ ...hikayePlan(h), name: now.name, ratio: now.ratio, watermark: now.watermark });

const TAG: Record<Duygu, string> = { huzun: '#duygusal', umut: '#umut', sevinc: '#mutluluk', tebessum: '#tebessüm', huzur: '#huzur' };
/** Gönderi metni: açılış ve son. Ağır hikâyelerde satış çağrısı yoktur. */
export function hikayeCaption(h: Hikaye, site: string): string {
  return [`${h.hook}…`, h.son, ...(h.agir ? [] : [`Kendi kupanızı tasarlayın: ${site.replace(/^https?:\/\/(www\.)?/, '')}`]), ['#hikaye', TAG[h.duygu], ...(h.agir ? [] : ['#kişiyeözelkupa'])].join(' ')].join('\n\n');
}

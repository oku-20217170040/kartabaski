// Dini içerik: ayet, hadis, dua, esmâ ve mübarek gün sözleri (`dini-icerik.json`) ile bunların görünümleri.
// Görünüm (zemin, renk, yazı, ses) ile söz ayrıdır: her söz her görünümle kurulur (saf, testli).
// Türkçe karşılıklar kendi kısa anlatımımızdır, kaynağı yanında yazar. Ayetlerin Arapçası sûre metninden kesilmiştir,
// elle değiştirilmez: `__tests__/lib/video-dini.test.ts` eklenen her sözün kaynağını ve uzunluğunu denetler.
import raw from './dini-icerik.json';
import { hookScene } from './hook';
import { hookSeconds } from './zaman';
import {
  BackgroundId, LightId, MAX_SECONDS, MAX_VIDEO_TEXT, MoveId, ParticleId, PhotoId, Plan, Scene, TextAnimId, TextStyleId, TransitionId, isArabic, newSceneId,
} from './model';
import type { DiniGun } from './dini-gunler';

export const KONULAR = {
  hayat: 'Hayattan', huzur: 'Umut ve huzur', cuma: 'Cuma', dua: 'Dua', ramazan: 'Ramazan', kandil: 'Kandil', bayram: 'Bayram', sabir: 'Sabır', sukur: 'Şükür', tevbe: 'Tövbe', tevekkul: 'Tevekkül',
  namaz: 'Namaz', kuran: 'Kur’an ve ilim', peygamber: 'Peygamberimiz', aile: 'Anne baba', yuva: 'Yuva', kardeslik: 'Kardeşlik', iyilik: 'İyilik', ahlak: 'Güzel ahlak',
  zikir: 'Zikir', esma: 'Esmâ-i hüsnâ', sifa: 'Şifa ve taziye', gun: 'Sabah akşam', muharrem: 'Muharrem', hac: 'Hac ve umre', hediye: 'Hediye',
} as const;
export type Konu = keyof typeof KONULAR;
export const TURLER = { ayet: 'Ayet', hadis: 'Hadis', dua: 'Dua', zikir: 'Zikir', esma: 'Esmâ', mesaj: 'Mesaj', gunluk: 'Hayattan' } as const;
export type Tur = keyof typeof TURLER;

/** Mübarek günler dışında sözün uyduğu durumlar. */
export const DURUMLAR = {
  anneler: 'Anneye', babalar: 'Babaya', dugun: 'Düğün ve nikâh', bebek: 'Yeni doğan bebek', sinav: 'Sınava girene', ogretmen: 'Öğretmene', is: 'İş yerine', asker: 'Askere gidene', hac: 'Umreden dönene',
  'gecmis-olsun': 'Hastaya geçmiş olsun', taziye: 'Taziye',
} as const;
export type Durum = keyof typeof DURUMLAR;

export interface Soz {
  id: string; konu: Konu; tur: Tur;
  /** İlk iki saniyede okunan yazı. */
  hook: string;
  /** Sırayla ekrana gelen parçalar. */
  satir: string[];
  kaynak?: string;
  /** Sûre:ayet ya da derlemedeki hadis numarası. */
  no?: string;
  ar?: string;
  gun?: (DiniGun | Durum)[];
}
export const SOZLER = raw as Soz[];
const byId = new Map(SOZLER.map((s) => [s.id, s]));
export const sozOf = (id: string | undefined): Soz | null => (id ? byId.get(id) ?? null : null);
/** Kurguda gerçekten duran söz; yazıları elle değiştirilmişse yoktur (paylaşım metni videoyla çelişmesin). */
export const sozIn = (plan: Pick<Plan, 'soz' | 'scenes'>): Soz | null => {
  const soz = sozOf(plan.soz);
  return soz && soz.satir.every((text) => plan.scenes.some((s) => s.text === text)) ? soz : null;
};

/** Genel kandil ve bayram sözleri her kandilde, her bayramda uyar. */
const ALSO: Record<string, string> = { regaib: 'kandil', mirac: 'kandil', berat: 'kandil', kadir: 'kandil', mevlid: 'kandil', 'ramazan-bayrami': 'bayram', 'kurban-bayrami': 'bayram', 'uc-aylar': 'uc-aylar' };
export const fitsDay = (s: Soz, gun: string) => Boolean(s.gun?.some((g: string) => g === gun || g === ALSO[gun]));

const plain = (s: string) => s.toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[’']/g, '');
/** Konu, söz, kaynak ve durum adında arar; yazılan her kelime geçmelidir. */
export function sozSearch(query: string): Soz[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return SOZLER.filter((s) => {
    const text = plain([KONULAR[s.konu], TURLER[s.tur], s.hook, ...s.satir, s.kaynak ?? '', s.no ?? '', ...(s.gun ?? []).map((g) => (DURUMLAR as Record<string, string>)[g] ?? g)].join(' '));
    return words.every((w) => text.includes(w));
  });
}

// ── Görünümler ─────────────────────────────────────────────────────────────

export interface Gorunum {
  id: string; label: string;
  /** Şablon olarak seçilince gelen söz. */
  soz: string;
  konular: Konu[];
  music: string; font: string;
  bg: [BackgroundId, string, string]; ink: string; accent: string;
  particles?: ParticleId; light?: LightId; textStyle?: TextStyleId; textSize?: number;
  /** Hayattan sahneler (tebessüm ve duygu) için; ayet, hadis ve duada önerilmez. */
  gunluk?: boolean;
  open?: MoveId; moves?: MoveId[]; pass?: TransitionId; anim?: TextAnimId;
}

/** Hepsi ağırbaşlıdır: sarsıntı, flaş ve zıplayan hareket yoktur. Önce fotoğraflı olanlar, sonra çizim zeminler gelir. */
const DARK = '#0C0D12';
// Beyaz kutuda koyu yazı: kutunun içinde renk kendiliğinden koyuya döner, kutusuz seçilirse fotoğrafın üstünde beyaz kalır.
const note = { font: 'archivo-black', ink: '#FFFFFF', accent: '#FFFFFF', textStyle: 'kutu', textSize: 0.82, gunluk: true, anim: 'kay' } as const;
export const GORUNUMLER: Gorunum[] = [
  { id: 'hal-iftar', label: 'İftara 3 dakika', soz: 'hal-iftara-uc', konular: ['ramazan'], music: 'drifting-piano', bg: ['r-iftar', DARK, '#5E1B35'], light: 'sicak', ...note },
  { id: 'din-yagmur', label: 'Çok yorulduysan', soz: 'insirah', konular: ['huzur', 'dua', 'tevbe', 'sabir', 'sifa', 'tevekkul'], music: 'duduk-yagmur', font: 'el-messiri', bg: ['r-yagmur', '#0A0F16', '#4B6E78'], ink: '#FFFFFF', accent: '#FFC96B', light: 'gece' },
  { id: 'hal-pencere', label: 'Annemin duası', soz: 'hal-anne-kapi', konular: ['aile'], music: 'spring-at-last', bg: ['r-pencere', '#1C120A', '#8E5A2A'], light: 'sicak', open: 'salinim', ...note },
  { id: 'din-gece', label: 'Gece duası', soz: 'rabbin-birakmadi', konular: ['tevbe', 'huzur', 'dua', 'tevekkul', 'kandil', 'zikir'], music: 'duduk', font: 'el-messiri', bg: ['r-gece', '#070B18', '#2A3F7A'], ink: '#FFFFFF', accent: '#F0C75E', light: 'gece', open: 'siluet' },
  { id: 'hal-sahur', label: 'Sahur hâli', soz: 'hal-sahur-goz', konular: ['ramazan'], music: 'drifting-piano', bg: ['r-sahur', '#080B14', '#3A3A86'], light: 'sicak', open: 'tepeden', ...note },
  { id: 'din-mihrap', label: 'Bir dakika durun', soz: 'beni-anmak-icin', konular: ['namaz', 'huzur', 'kuran', 'dua', 'ahlak'], music: 'duduk', font: 'kufam', bg: ['r-cami', '#1B1020', '#B8482B'], ink: '#FFFFFF', accent: '#F0C75E', light: 'sicak' },
  { id: 'hal-yagmur', label: 'Saat gece 3', soz: 'hal-gece-uc', konular: ['huzur'], music: 'yagmur', bg: ['r-yagmur', '#0A0F16', '#4B6E78'], light: 'gece', open: 'dolly', ...note },
  { id: 'din-cami', label: 'Hayırlı cumalar', soz: 'hayirli-cumalar', konular: ['cuma', 'ahlak', 'kardeslik', 'hac', 'kandil', 'peygamber'], music: 'duduk', font: 'el-messiri', bg: ['r-cami', '#1B1020', '#B8482B'], ink: '#FFFFFF', accent: '#F2B84B', light: 'sicak' },
  { id: 'hal-cuma', label: 'Aile grubu', soz: 'hal-cuma-grup', konular: ['cuma'], music: 'spring-at-last', bg: ['r-avlu', '#14161C', '#8C8A80'], open: 'salinim', ...note },
  { id: 'din-sabah', label: 'Güne başlarken', soz: 'hayirli-sabahlar', konular: ['gun', 'sukur', 'iyilik', 'yuva', 'sifa'], music: 'kus-sesleri', font: 'el-messiri', bg: ['r-sabah', '#1A1410', '#F6C79A'], ink: '#FFFFFF', accent: '#FFD98A', light: 'sicak' },
  { id: 'hal-dede', label: 'Ninemin tesbihi', soz: 'hal-nine-tesbih', konular: ['aile'], music: 'drifting-piano', bg: ['r-tesbih', '#120B07', '#6B4E37'], light: 'sicak', ...note },
  { id: 'din-gul', label: 'Bir salavat', soz: 'on-salat', konular: ['peygamber', 'aile', 'yuva'], music: 'duduk', font: 'amiri', bg: ['r-gul', '#14060A', '#9C2340'], ink: '#FFFFFF', accent: '#F5B7C4', light: 'sicak' },
  { id: 'hal-sokak', label: 'Davulcu geçerken', soz: 'hal-davulcu', konular: ['ramazan'], music: 'spring-at-last', bg: ['r-sokak', '#0B0A12', '#7A4A1E'], light: 'gece', open: 'dolly', ...note },
  { id: 'din-zikir', label: 'Üç söz', soz: 'subhanallah', konular: ['zikir', 'esma', 'tevekkul'], music: 'duduk-su', font: 'reem-kufi', bg: ['r-tesbih', '#120B07', '#6B4E37'], ink: '#FFFFFF', accent: '#E3B23C', light: 'sicak' },
  { id: 'hal-avlu', label: 'Caminin avlusu', soz: 'hal-cami-cocuk', konular: ['namaz', 'huzur'], music: 'kus-sesleri', bg: ['r-avlu', '#14161C', '#8C8A80'], ...note },
  { id: 'din-ramazan', label: 'Hoş geldin Ramazan', soz: 'hos-geldin-ramazan', konular: ['ramazan'], music: 'duduk-su', font: 'lalezar', bg: ['r-sokak', '#0B0A12', '#7A4A1E'], ink: '#FFFFFF', accent: '#FFC51B', light: 'sicak' },
  { id: 'hal-sabah', label: 'Eski dualarım', soz: 'hal-eski-ben', konular: ['huzur'], music: 'drifting-piano', bg: ['r-sabah', '#1A1410', '#F6C79A'], light: 'sicak', open: 'dolly', ...note },
  { id: 'din-iftar', label: 'İftar duası', soz: 'iftar-duasi', konular: ['ramazan', 'sukur', 'iyilik'], music: 'duduk', font: 'el-messiri', bg: ['r-iftar', DARK, '#5E1B35'], ink: '#FFFFFF', accent: '#FFC96B', light: 'sicak' },
  { id: 'din-sahur', label: 'Sahur bereketi', soz: 'sahur-bereket', konular: ['ramazan'], music: 'duduk', font: 'kufam', bg: ['r-sahur', '#080B14', '#3A3A86'], ink: '#FFFFFF', accent: '#FFB454', light: 'sicak' },
  { id: 'din-anne-baba', label: 'Anne ve babana', soz: 'kucukken-buyuttuler', konular: ['aile', 'yuva', 'hediye', 'kardeslik'], music: 'duduk', font: 'amiri', bg: ['r-pencere', '#1C120A', '#8E5A2A'], ink: '#FFFFFF', accent: '#FFD98A', light: 'sicak' },
  { id: 'din-hutbe', label: 'Cuma saati', soz: 'cumada-bir-an', konular: ['cuma', 'ahlak', 'iyilik', 'bayram'], music: 'duduk', font: 'reem-kufi', bg: ['r-avlu', '#10141C', '#8C8A80'], ink: '#FFFFFF', accent: '#F0C75E' },
  { id: 'din-altin-hat', label: 'Altın hat', soz: 'esma-vedud', konular: ['esma', 'zikir'], music: 'duduk-su', font: 'amiri', bg: ['isik', '#141210', '#4A3714'], ink: '#F3D27A', accent: '#B8892B', particles: 'sim', light: 'sicak', open: 'siluet', textSize: 1.1 },
  { id: 'din-kandil', label: 'Kandil gecesi', soz: 'kandil-mesaj', konular: ['kandil'], music: 'duduk', font: 'reem-kufi', bg: ['kandil', '#2A1440', '#6B3A8A'], ink: '#FFFFFF', accent: '#FFC96B', particles: 'sim', light: 'gece' },
  { id: 'din-kadir', label: 'Kadir gecesi', soz: 'kadir-bin-ay', konular: ['kandil'], music: 'duduk', font: 'amiri', bg: ['nur', '#101C4A', '#3E59B8'], ink: '#FFFFFF', accent: '#F0C75E', particles: 'yildiz8', light: 'gece', open: 'siluet' },
  { id: 'din-bayram', label: 'Bayram sabahı', soz: 'ramazan-bayrami', konular: ['bayram'], music: 'spring-at-last', font: 'lalezar', bg: ['cini', '#FFD45A', '#E8921F'], ink: '#1F2A1C', accent: '#0E6B4F', particles: 'yildiz8' },
  { id: 'din-kurban', label: 'Kurban Bayramı', soz: 'kurban-bayrami', konular: ['bayram'], music: 'duduk-su', font: 'mirza', bg: ['girih', '#6B3F1A', '#8E5A2A'], ink: '#FFFFFF', accent: '#FFD98A', light: 'sicak' },
  { id: 'din-cini', label: 'Çini mavisi', soz: 'muminler-kardestir', konular: ['kardeslik', 'ahlak', 'hediye'], music: 'su-sesi', font: 'mirza', bg: ['cini', '#F2F6FA', '#1C6FB0'], ink: '#123A6B', accent: '#C2342B' },
  { id: 'din-umre', label: 'Umre hatırası', soz: 'lebbeyk', konular: ['hac'], music: 'duduk-su', font: 'amiri', bg: ['kemer', '#EBDCBD', '#D3B984'], ink: '#2A1D0B', accent: '#0E6B4F' },
  { id: 'din-ogrenci', label: 'Sınavdan önce', soz: 'ilmimi-artir', konular: ['kuran', 'dua'], music: 'drifting-piano', font: 'kufam', bg: ['girih', '#173B7A', '#2A5CB0'], ink: '#FFFFFF', accent: '#FFC51B' },
  { id: 'din-muharrem', label: 'Muharrem', soz: 'asure-mesaj', konular: ['muharrem'], music: 'duduk', font: 'mirza', bg: ['girih', '#4A1726', '#7A2D44'], ink: '#FFFFFF', accent: '#E8B45A' },
  { id: 'din-nikah', label: 'Nikâh', soz: 'sevgi-ve-merhamet', konular: ['yuva'], music: 'duduk', font: 'amiri', bg: ['cini', '#FBF3EE', '#D98FA0'], ink: '#5A1E33', accent: '#A63C5B', particles: 'gul' },
  { id: 'din-hediye', label: 'Dua dolu hediye', soz: 'hediye-anneye', konular: ['hediye'], music: 'spring-at-last', font: 'el-messiri', bg: ['isik', '#17493C', '#2E8B6B'], ink: '#FFFFFF', accent: '#FFC96B', particles: 'gul' },
  { id: 'din-sade', label: 'Sade ayet', soz: 'tevekkul-yeter', konular: ['tevekkul', 'sabir'], music: 'su-sesi', font: 'noto-naskh-arabic', bg: ['duz', '#F5F5F2', '#E6E6E0'], ink: '#141414', accent: '#0E6B4F', textSize: 0.9 },
];
const looks = new Map(GORUNUMLER.map((g) => [g.id, g]));
export const DINI_IDS = GORUNUMLER.map((g) => g.id);
/** Görünümlerden biri, içinde söz duran kurgu (kaydedilmiş dini şablonun kendi kimliği vardır) ya da ilahi temposuyla kurulmuş taslak. */
export const isDini = (plan: Pick<Plan, 'template' | 'soz' | 'tempo' | 'hikaye' | 'trend'>) => !plan.trend && (looks.has(plan.template) || Boolean(plan.soz || plan.tempo || plan.hikaye));

const CALM: MoveId[] = ['salinim', 'yorunge', 'dolly', 'havada'];
const pick = <T,>(list: T[], random: () => number): T => list[Math.floor(random() * list.length) % list.length];

/** Rahat okunacak süre: kelime başına değil harf başına, her sahneye bir nefes payı. */
const readTime = (text: string) => (isArabic(text) ? Math.min(6, 2.4 + text.length * 0.035) : Math.max(2.2, 1.1 + text.length * 0.052));
const CLOSE = 2.8;

/** Sözün sahneleri: açılış, Arapça aslı, parçalar ve en sonda kaynağıyla kupa. */
function scenesOf(g: Pick<Gorunum, 'open' | 'moves' | 'pass' | 'anim'>, soz: Soz): { scenes: Scene[]; seconds: number } {
  const moves = g.moves ?? CALM;
  const transition = g.pass ?? 'karart';
  const rows: { text: string; len: number; move: MoveId; place: Scene['place']; anim: TextAnimId }[] = [
    ...(soz.ar ? [{ text: soz.ar, len: readTime(soz.ar), move: 'kapak' as const, place: 'dev' as const, anim: 'sabit' as const }] : []),
    ...soz.satir.map((text, i) => ({ text, len: readTime(text), move: moves[i % moves.length], place: 'ust' as const, anim: g.anim ?? 'kelime' })),
    { text: soz.kaynak ?? '', len: CLOSE, move: 'kapak', place: 'alt', anim: 'sabit' },
  ];
  const seconds = Math.min(MAX_SECONDS, Math.round(hookSeconds(soz.hook) + rows.reduce((n, r) => n + r.len, 0)));
  return {
    seconds,
    scenes: [
      { ...hookScene(g.open ?? 'kapak', soz.hook, 'sabit') },
      ...rows.map((r): Scene => ({ id: newSceneId(), move: r.move, beats: Math.round(r.len * 20) / 10, transition, text: r.text, place: r.place, anim: r.anim })),
    ],
  };
}

/** Sözün seçilen görünümle bütün kurgusu. */
export function dressSoz(g: Gorunum, soz: Soz): Plan {
  return {
    v: 1, template: g.id, ratio: '9:16', name: '', soz: soz.id, ...scenesOf(g, soz),
    background: { kind: g.bg[0], a: g.bg[1], b: g.bg[2], swap: false },
    ink: g.ink, accent: g.accent, font: g.font, textStyle: g.textStyle ?? 'duz', textSize: g.textSize ?? 1,
    particles: g.particles ?? 'yok', light: g.light ?? 'studyo',
    effects: { zoom: false, shake: false, flash: false, vignette: g.light === 'gece' }, power: 0.25,
    music: { id: g.music, start: null, volume: 0.8, sfx: false },
    // Tokuşan kupalar ve melodili imza ayetin ardına yakışmaz; isteyen Efekt panelinden açar.
    sign: false, watermark: { on: true, place: 'alt' },
  };
}

export const diniTemplates = (): { id: string; label: string; plan: Plan }[] => GORUNUMLER.map((g) => {
  const plan = dressSoz(g, sozOf(g.soz)!);
  return { id: g.id, label: g.label, plan: { ...plan, scenes: plan.scenes.map((s, i) => ({ ...s, id: i ? `s${i}` : 'hook' })) } };
});

/** Sözün konusuna uyan görünümler. */
export const looksFor = (soz: Soz) => {
  if (soz.tur !== 'gunluk') return GORUNUMLER.filter((g) => !g.gunluk && (g.soz === soz.id || g.konular.includes(soz.konu)));
  // Hayattan sahneler: önce gününe uyan zemin (iftar sofrası Ramazan'da), yoksa zamansız olanlar.
  const day = soz.gun?.includes('cuma') ? 'cuma' : soz.gun?.includes('ramazan') ? 'ramazan' : soz.gun?.some((g) => g === 'anneler' || g === 'babalar') ? 'aile' : null;
  return GORUNUMLER.filter((g) => g.gunluk && (g.soz === soz.id || (day ? g.konular.includes(day) : !g.konular.some((k) => k === 'ramazan' || k === 'cuma'))));
};

/** Sözü kurguya yerleştirir. Kurgu zaten dini bir görünümdeyse yalnız söz ve süre değişir; değilse uygun görünüm gelir. */
export function applySoz(now: Plan, soz: Soz, random: () => number = Math.random): Plan {
  const g = looks.get(now.template);
  if (g ? suits(g, soz) : isDini(now) && !now.tempo && !now.hikaye) return { ...now, soz: soz.id, ...scenesOf(g ?? {}, soz) };
  return keepOwn(dressSoz(pick(looksFor(soz), random), soz), now);
}

/** Hayattan sahnelerin görünümü ayete, ayetinki onlara geçmez. */
const suits = (g: Gorunum, soz: Soz) => Boolean(g.gunluk) === (soz.tur === 'gunluk');

/** Listede görünen kare neyse seçilince gelen kurgu da odur: her sözün hep aynı görünümü vardır. */
export function lookOf(soz: Soz): Gorunum {
  const list = looksFor(soz);
  return list.find((g) => g.soz === soz.id) ?? list[Array.from(soz.id).reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7) % list.length];
}
export const wearSoz = (now: Plan, soz: Soz, g: Gorunum = lookOf(soz)): Plan => keepOwn(dressSoz(g, soz), now);

/** Panelin resimli başlıkları; sıra akışta görünen sıradır. */
const on = (konu: Konu, ...gun: string[]) => (s: Soz) => s.konu === konu || Boolean(s.gun?.some((g) => gun.includes(g)));
export const BASLIKLAR: { id: string; ad: string; foto: PhotoId; uyar: (s: Soz) => boolean }[] = [
  { id: 'hayat', ad: 'Hayattan', foto: 'r-pencere', uyar: (s) => s.tur === 'gunluk' },
  { id: 'ayet', ad: 'Ayet', foto: 'r-gece', uyar: (s) => s.tur === 'ayet' },
  { id: 'dua', ad: 'Dua', foto: 'r-yagmur', uyar: (s) => s.tur === 'dua' || s.konu === 'dua' },
  { id: 'hadis', ad: 'Hadis', foto: 'r-gul', uyar: (s) => s.tur === 'hadis' },
  { id: 'cuma', ad: 'Cuma', foto: 'r-avlu', uyar: on('cuma', 'cuma') },
  { id: 'ramazan', ad: 'Ramazan', foto: 'r-iftar', uyar: on('ramazan', 'ramazan') },
  { id: 'aile', ad: 'Anne baba', foto: 'r-sahur', uyar: on('aile', 'anneler', 'babalar') },
  { id: 'zikir', ad: 'Zikir ve esmâ', foto: 'r-tesbih', uyar: (s) => s.konu === 'zikir' || s.konu === 'esma' },
];

/** Akış, görünümlerin kendi sözleriyle açılır; ardından öbürleri gelir. */
export const AKIS: Soz[] = Array.from(new Set([...GORUNUMLER.map((g) => sozOf(g.soz)!), ...SOZLER]));

/** Kullanıcının kendi seçimleri (ad, boyut, filigran) yeni kurguya taşınır. */
const keepOwn = (plan: Plan, now: Plan): Plan => ({ ...plan, name: now.name, ratio: now.ratio, watermark: now.watermark });

/** Dini görünümler arasında gezerken seçilmiş söz yerinde kalır; ilahi taslağının kendi yazıları vardır. */
export const carrySoz = (next: Plan, now: Plan): Plan => {
  const soz = isDini(now) ? sozOf(now.soz) : null;
  const g = looks.get(next.template);
  return soz && isDini(next) && !next.tempo && !next.hikaye && (!g || suits(g, soz)) ? { ...next, soz: soz.id, ...scenesOf(g ?? {}, soz) } : next;
};

// ── Oto mod ────────────────────────────────────────────────────────────────

/** Tasarımdaki yazıdan konu; ilk uyan geçerlidir. */
const SAID: [RegExp, (s: Soz) => boolean][] = [
  [/inşir|neşrah/, (s) => Boolean(s.no?.startsWith('94:'))],
  [/ramazan|iftar|sahur|oruç/, (s) => s.konu === 'ramazan'],
  [/kadir gece/, (s) => Boolean(s.gun?.includes('kadir'))],
  [/kandil|regaib|miraç|berat |mevlid/, (s) => s.konu === 'kandil' && !s.gun?.includes('kadir')],
  [/kurban/, (s) => Boolean(s.gun?.includes('kurban-bayrami'))],
  [/bayram/, (s) => s.konu === 'bayram' && Boolean(s.gun?.includes('ramazan-bayrami'))],
  [/cuma/, (s) => s.konu === 'cuma'],
  [/umre|hacı|haccı|lebbeyk|kabe|kâbe/, (s) => s.konu === 'hac'],
  [/aşure|muharrem/, (s) => s.konu === 'muharrem'],
  [/anne|baba/, (s) => s.konu === 'aile'],
  [/sınav|ilim|ilmimi|oku/, (s) => Boolean(s.gun?.includes('sinav'))],
  [/nikah|nikâh|evlilik/, (s) => s.konu === 'yuva' && !s.gun?.every((x) => x === 'bebek')],
  [/şifa|geçmiş olsun/, (s) => s.konu === 'sifa' && !s.gun?.includes('taziye')],
  [/şükür|elhamd/, (s) => s.konu === 'sukur'],
  [/muhammed|peygamber|salavat|salat/, (s) => s.konu === 'peygamber'],
  [/besmele|bismill|sübhan|zikir/, (s) => s.konu === 'zikir'],
  [/namaz/, (s) => s.konu === 'namaz'],
];
const ANY: Konu[] = ['huzur', 'dua', 'tevekkul', 'sukur', 'sabir'];

/** Dini bir tasarım için bütün kurgu: konuya uyan söz ve o söze uyan görünüm. */
export function autoDini(said: string, now: Plan, random: () => number = Math.random): Plan {
  const rule = SAID.find(([re]) => re.test(said))?.[1] ?? ((s: Soz) => ANY.includes(s.konu));
  const list = SOZLER.filter((s) => rule(s) && s.id !== now.soz);
  const soz = pick(list.length ? list : SOZLER, random);
  return keepOwn(dressSoz(pick(looksFor(soz), random), soz), now);
}

// ── Paylaşım metni ─────────────────────────────────────────────────────────

const TAGS: Partial<Record<Konu, string>> = {
  cuma: '#hayırlıcumalar', ramazan: '#ramazan', kandil: '#kandil', bayram: '#bayram', dua: '#dua', esma: '#esmaülhüsna', kuran: '#kuranıkerim', peygamber: '#peygamberimiz', namaz: '#namaz',
  zikir: '#zikir', hac: '#umre', aile: '#annebaba', yuva: '#nikah', sabir: '#sabır', sukur: '#şükür', tevbe: '#tövbe', muharrem: '#muharrem', sifa: '#şifa', hediye: '#hediye',
};
const KIND: Record<Tur, string> = { ayet: '#ayet', hadis: '#hadis', dua: '#dua', zikir: '#zikir', esma: '#esmaülhüsna', mesaj: '#dinisözler', gunluk: '#hayattan' };

/** Sözün parçaları tek metin olarak: esmâda isim ve anlamı, zikirde satır satır. */
export const sozText = (soz: Soz) => (soz.tur === 'zikir' ? soz.satir.join('\n') : /^e[a-zş]-/.test(soz.satir[0]) ? `${soz.satir[0]}: ${soz.satir.slice(1).join(' ')}` : soz.satir.join(' '));

/** Satış çağrısı yalnız kendi mesajlarımızın altına yazılır; ayet, hadis ve dua ile hastalık ve taziye sözleri satışa bağlanmaz. */
const sells = (soz: Soz) => soz.konu !== 'sifa' && !soz.gun?.includes('taziye') && (soz.konu === 'hediye' || soz.tur === 'mesaj');

/** Gönderinin altına yazılacak metin: söz, kaynağı ve etiketler; uygunsa çağrı. */
export function sozCaption(soz: Soz, site: string): string {
  const text = sozText(soz);
  const source = soz.kaynak ? `${soz.kaynak}${soz.no && soz.tur !== 'ayet' && !soz.no.includes(':') ? ` (no: ${soz.no})` : ''}` : '';
  const tags = Array.from(new Set([KIND[soz.tur], TAGS[soz.konu] ?? (soz.gun?.includes('ramazan') ? '#ramazan' : soz.gun?.includes('cuma') ? '#cuma' : '#huzur'), '#islam', ...(sells(soz) ? ['#kişiyeözelkupa'] : [])])).join(' ');
  return [
    soz.hook, soz.ar, soz.tur === 'ayet' ? `${text} (mealen)` : text, source,
    sells(soz) && `Sevdiğiniz bir sözü kupanıza yazdırmak için: ${site}`, tags,
  ].filter(Boolean).join('\n\n');
}

/** Hiçbir parça ekrana sığmayacak kadar uzun olamaz (test kullanır). */
export const SOZ_LIMITS = { satir: MAX_VIDEO_TEXT, hook: 70, kaynak: 60 };

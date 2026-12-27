// Kurgu masasının seçenekleri: geçişler, filtreler, efektler, hareketler, yazı stilleri (saf veri).

/** Sıra, `components/video/kurgu/gl.ts` içindeki geçiş numarasıdır: yenisi sona eklenir. */
export const JOINS = {
  kesme: 'Kesme', eritme: 'Erime', karart: 'Karararak', beyaz: 'Beyazdan', silme: 'Silme', yukari: 'Yukarı silme', kaydir: 'Sola itme', dikey: 'Yukarı itme',
  zoom: 'İçine dalma', uzak: 'Uzaklaşma', don: 'Dönerek', daire: 'Daire', elmas: 'Elmas', saat: 'Saat', perde: 'Perde', jaluzi: 'Jaluzi',
  kareler: 'Kareler', piksel: 'Piksel', dalga: 'Dalga', glitch: 'Bozulma', yanik: 'Yanık film', bulanik: 'Bulanık', kalp: 'Kalp', yildiz: 'Yıldız', savur: 'Hızlı savurma', renk: 'Renk perdesi',
} as const;
export type JoinId = keyof typeof JOINS;
export const JOIN_IDS = Object.keys(JOINS) as JoinId[];

/** `split` gölgelere ve ışıklara verilen renktir. Değerler -1…1. */
export interface Tone { ad: string; isik?: number; kontrast?: number; doygun?: number; sicak?: number; soluk?: number; split?: [golge: string, isik: string, guc: number] }
export const FILTERS: Record<string, Tone> = {
  yok: { ad: 'Filtresiz' },
  canli: { ad: 'Canlı', doygun: 0.35, kontrast: 0.12 },
  kahve: { ad: 'Kahve', sicak: 0.35, doygun: -0.12, kontrast: 0.08, split: ['#3A2214', '#FFE2B8', 0.28] },
  altin: { ad: 'Altın saat', sicak: 0.45, isik: 0.06, split: ['#4A2A10', '#FFD58A', 0.22] },
  sinema: { ad: 'Sinema', kontrast: 0.16, split: ['#0C3A4A', '#FFC58A', 0.32] },
  gece: { ad: 'Gece', isik: -0.12, sicak: -0.35, kontrast: 0.14, split: ['#0A1440', '#A9C4FF', 0.25] },
  soguk: { ad: 'Serin', sicak: -0.4, isik: 0.04 },
  temiz: { ad: 'Temiz ürün', isik: 0.1, kontrast: 0.1, doygun: 0.08 },
  pastel: { ad: 'Pastel', soluk: 0.35, doygun: -0.15, isik: 0.08, split: ['#8D7AB8', '#FFE3EC', 0.18] },
  soluk: { ad: 'Soluk film', soluk: 0.5, kontrast: -0.1, doygun: -0.18, sicak: 0.12 },
  seksen: { ad: 'Seksenler', doygun: 0.25, split: ['#4B1475', '#FF9AC8', 0.34] },
  neon: { ad: 'Neon', doygun: 0.5, kontrast: 0.22, split: ['#1B0A5C', '#7CFFF0', 0.24] },
  bal: { ad: 'Bal', sicak: 0.6, doygun: 0.1, soluk: 0.1 },
  orman: { ad: 'Orman', doygun: -0.05, split: ['#0E3322', '#EFF7C8', 0.3] },
  gul: { ad: 'Gül', split: ['#5A1230', '#FFD9DF', 0.26], sicak: 0.12 },
  deniz: { ad: 'Deniz', split: ['#0A3557', '#D8FFF6', 0.28], doygun: 0.12 },
  bakir: { ad: 'Bakır', split: ['#2B1208', '#FFB27A', 0.42], kontrast: 0.12 },
  siyahbeyaz: { ad: 'Siyah beyaz', doygun: -1, kontrast: 0.12 },
  dramatik: { ad: 'Dramatik', doygun: -1, kontrast: 0.45 },
  sepya: { ad: 'Sepya', doygun: -1, split: ['#3B2411', '#FFEBCB', 0.6] },
};

/** Sıra, `gl.ts` içindeki efekt numarasıdır: yenisi sona eklenir. `beat`: müziğin vuruşuyla oynar. */
export const EFFECTS = {
  yok: { ad: 'Efektsiz' }, nabiz: { ad: 'Kalp atışı', beat: true }, sarsinti: { ad: 'Sarsıntı', beat: true }, renkkayma: { ad: 'Renk kayması', beat: true }, glitch: { ad: 'Bozulma', beat: true },
  vhs: { ad: 'Kaset' }, film: { ad: 'Eski film' }, piksel: { ad: 'Piksel' }, ayna: { ad: 'Ayna' }, kaleydoskop: { ad: 'Kaleydoskop' }, dalga: { ad: 'Dalgalanma' },
  bulanik: { ad: 'Yumuşak odak' }, isilti: { ad: 'Işıltı' }, sizma: { ad: 'Işık sızması' }, vinyet: { ad: 'Kenar karartma' }, sinema: { ad: 'Sinema bandı' },
  dortlu: { ad: 'Dört ekran' }, uclu: { ad: 'Üç şerit' }, parla: { ad: 'Vuruşta parlama', beat: true }, tarama: { ad: 'Ekran çizgileri' }, balik: { ad: 'Balık gözü' }, halka: { ad: 'Vuruş halkası', beat: true },
} as const;
export type EffectId = keyof typeof EFFECTS;
export const EFFECT_IDS = Object.keys(EFFECTS) as EffectId[];

/** Fotoğraf ve videoda yavaş kamera. */
export const MOTIONS = { sabit: 'Sabit', yaklas: 'Yaklaşma', uzaklas: 'Uzaklaşma', sola: 'Sola kayma', saga: 'Sağa kayma', yukari: 'Yukarı kayma', asagi: 'Aşağı kayma', egik: 'Eğilerek yaklaşma', vurus: 'Vuruşla yaklaşma' } as const;
export type MotionId = keyof typeof MOTIONS;

export const ENTERS = {
  yok: 'Yok', belir: 'Belirme', buyu: 'Büyüme', kay: 'Alttan', ust: 'Üstten', sol: 'Soldan', sag: 'Sağdan', don: 'Dönerek', zipla: 'Zıplama', carp: 'Çarpma',
  daktilo: 'Daktilo', kelime: 'Kelime kelime', harf: 'Harf harf', dalga: 'Dalga', bulanik: 'Buğudan', silme: 'Silerek',
} as const;
export type EnterId = keyof typeof ENTERS;
/** Harfe bölünen girişler yalnız yazıda anlamlıdır. */
export const TEXT_ONLY = new Set<string>(['daktilo', 'kelime', 'harf', 'dalga']);
export const LEAVES = { yok: 'Yok', belir: 'Solma', buyu: 'Küçülme', kay: 'Aşağı', ust: 'Yukarı', sol: 'Sola', sag: 'Sağa', don: 'Dönerek', carp: 'Yaklaşarak', silme: 'Silinerek' } as const;
export type LeaveId = keyof typeof LEAVES;
export const LOOPS = { yok: 'Yok', nabiz: 'Nabız', salla: 'Sallanma', suzul: 'Süzülme', titre: 'Titreme', don: 'Dönme', yanson: 'Yanıp sönme', vurus: 'Vuruşla zıplama' } as const;
export type LoopId = keyof typeof LOOPS;

/** `ana` yazının, `vurgu` ikinci rengin yerini tutar; düz renk kodu olduğu gibi kullanılır. */
export interface TextStyle { ad: string; fill?: string; stroke?: string; strokeWidth?: number; shadow?: string; offset?: [number, number]; blur?: number; box?: string; radius?: number; pad?: number; skew?: number; upper?: boolean; depth?: number; hollow?: boolean; line?: boolean }
export const TEXT_STYLES: Record<string, TextStyle> = {
  duz: { ad: 'Düz', shadow: '#000000', blur: 0.18 },
  sade: { ad: 'Sade' },
  kontur: { ad: 'Kenarlı', stroke: '#121214', strokeWidth: 0.16 },
  vurgulu: { ad: 'Renkli kenar', stroke: 'vurgu', strokeWidth: 0.18 },
  kutu: { ad: 'Kutu', box: 'vurgu', pad: 0.24 },
  karakutu: { ad: 'Koyu kutu', box: '#121214', pad: 0.24 },
  beyazkutu: { ad: 'Beyaz kutu', fill: '#121214', box: '#FFFFFF', pad: 0.24, radius: 0.14 },
  yuvarlak: { ad: 'Yuvarlak', box: 'vurgu', pad: 0.34, radius: 0.6 },
  golge: { ad: 'Kayan gölge', shadow: 'vurgu', offset: [0.07, 0.07] },
  derin: { ad: 'Üç boyutlu', shadow: 'vurgu', depth: 9 },
  cizgiroman: { ad: 'Çizgi roman', stroke: '#121214', strokeWidth: 0.14, shadow: 'vurgu', offset: [0.09, 0.09], skew: -0.12, upper: true },
  neon: { ad: 'Neon', shadow: 'vurgu', blur: 0.45, stroke: 'vurgu', strokeWidth: 0.03 },
  bos: { ad: 'İçi boş', hollow: true, strokeWidth: 0.05 },
  egik: { ad: 'Hızlı', skew: -0.22, upper: true, shadow: '#121214', offset: [0.05, 0.05] },
  serit: { ad: 'Şerit', box: 'vurgu', fill: '#FFFFFF', pad: 0.3, skew: -0.2, upper: true },
  altcizgi: { ad: 'Altı çizili', line: true, shadow: '#000000', blur: 0.16 },
  etiket: { ad: 'Etiket', fill: '#FFFFFF', box: '#CF3128', pad: 0.26, radius: 0.08 },
  altin: { ad: 'Altın', fill: '#FFD56B', stroke: '#5A3408', strokeWidth: 0.08, shadow: '#2A1604', offset: [0.03, 0.05] },
  afis: { ad: 'Afiş', fill: 'vurgu', stroke: '#FFFFFF', strokeWidth: 0.12, shadow: '#121214', offset: [0.06, 0.08], upper: true },
  tebesir: { ad: 'Tebeşir', shadow: '#FFFFFF', blur: 0.05 },
};

/** Hazır yazılar: tek dokunuşla stil, yazı tipi, renk ve hareket birlikte gelir. */
export interface TextPreset { id: string; text: string; font: string; style: string; color: string; accent: string; enter: EnterId; loop?: LoopId; size?: number }
export const TEXT_PRESETS: TextPreset[] = [
  { id: 'baslik', text: 'Başlık', font: 'duz', style: 'duz', color: '#FFFFFF', accent: '#FFC51B', enter: 'buyu', size: 1.25 },
  { id: 'kutu', text: 'Yeni geldi', font: 'duz', style: 'kutu', color: '#121214', accent: '#FFC51B', enter: 'silme' },
  { id: 'elyazisi', text: 'Sana özel', font: 'pacifico', style: 'duz', color: '#FFFFFF', accent: '#E5384F', enter: 'belir', size: 1.2 },
  { id: 'cizgi', text: 'Bayıldım!', font: 'bangers', style: 'cizgiroman', color: '#FFFFFF', accent: '#CF3128', enter: 'carp', size: 1.4 },
  { id: 'neon', text: 'Bu gece', font: 'righteous', style: 'neon', color: '#FFFFFF', accent: '#E83E8C', enter: 'bulanik', loop: 'nabiz', size: 1.2 },
  { id: 'daktilo', text: 'Bir varmış, bir yokmuş', font: 'special-elite', style: 'sade', color: '#FFFFFF', accent: '#FFC51B', enter: 'daktilo' },
  { id: 'afis', text: 'Kaçırmayın', font: 'anton', style: 'afis', color: '#CF3128', accent: '#CF3128', enter: 'zipla', size: 1.4 },
  { id: 'altin', text: 'İyi ki varsın', font: 'playfair-display', style: 'altin', color: '#FFD56B', accent: '#5A3408', enter: 'belir', size: 1.15 },
  { id: 'balon', text: 'Kahve hazır', font: 'baloo-2', style: 'yuvarlak', color: '#121214', accent: '#F5A9B8', enter: 'zipla', loop: 'suzul' },
  { id: 'hizli', text: 'Hazır mısınız', font: 'bebas-neue', style: 'serit', color: '#FFFFFF', accent: '#1D47C4', enter: 'sol', size: 1.3 },
  { id: 'dalga', text: 'Günaydın', font: 'luckiest-guy', style: 'derin', color: '#FFFFFF', accent: '#F26A1B', enter: 'dalga', size: 1.3 },
  { id: 'etiket', text: 'Sipariş için profile', font: 'duz', style: 'etiket', color: '#FFFFFF', accent: '#CF3128', enter: 'kay', size: 0.8 },
];

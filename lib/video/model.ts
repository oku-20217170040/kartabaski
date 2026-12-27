// Video stüdyosu: bir videonun tarifi (kurgu). Saf veri; müşteri ekranı, panel ve sunucu ortak kullanır.
import { z } from 'zod';

export const RATIOS = {
  '9:16': { label: 'Dikey', use: 'Reels, Hikâye, TikTok', w: 1080, h: 1920 },
  '4:5': { label: 'Gönderi', use: 'Instagram akışı', w: 1080, h: 1350 },
  '1:1': { label: 'Kare', use: 'WhatsApp, Telegram', w: 1080, h: 1080 },
  '16:9': { label: 'Yatay', use: 'YouTube, ekran', w: 1920, h: 1080 },
} as const;
export type Ratio = keyof typeof RATIOS;
export const RATIO_IDS = Object.keys(RATIOS) as Ratio[];

export const MOVES = {
  kapak: 'Yavaş yakınlaşma', donus: 'Tam dönüş', firil: 'Fırıldak', yarim: 'Ön ve arka', salinim: 'Salınım',
  dusus: 'Yukarıdan düşüş', yukselis: 'Alttan yükseliş', ucus: 'Uçarak geliş', yuvarlan: 'Takla', savrul: 'Savrulma',
  dans: 'Dans', zipla: 'Zıplama', adim: 'Adım adım dönüş', kesit: 'Hızlı açılar', nabiz: 'Nabız',
  detay: 'Baskıya yakın', tepeden: 'Tepeden bakış', dolly: 'Derinlik', havada: 'Havada süzülme', belir: 'Baskı beliriyor',
  ikili: 'Ön ve arka yan yana', gecit: 'Renk geçidi', halka: 'Dönen halka', kalabalik: 'Kupa duvarı', kule: 'Üst üste kule',
  rampa: 'Ağır çekim', sarkac: 'Sarkaç', yorunge: 'Kamera turu', basamak: 'Vuruşla yaklaşma',
  ayna: 'İkiz dans', dalgalan: 'Meksika dalgası', sarmal: 'Sarmal', yagmur: 'Kupa yağmuru',
  davul: 'Her vuruşta iniş', orkestra: 'Kupa orkestrası', sutun: 'Kupa ekolayzeri', plak: 'DJ plağı', konusan: 'Konuşan kupa', yanki: 'Yankı',
  carpma: 'Ekrana çarpma', siluet: 'Karanlıktan çıkış', patlama: 'Kupa patlaması',
  elbirak: 'El masaya bırakıyor', elal: 'El alıp kaldırıyor', imza: 'KAR-TA imzası',
} as const;
export type MoveId = keyof typeof MOVES;
/** Seçilebilen hareketler; kapanış imzası sahne olarak eklenmez, `Plan.sign` ile açılır. */
export const MOVE_IDS = (Object.keys(MOVES) as MoveId[]).filter((id) => id !== 'imza');
/** Birden çok kupa kullanan hareketler. `renk`: ürünün renkleri, `ayni`: aynı kupanın kopyaları. */
export const CAST: Partial<Record<MoveId, { count: number; from: 'renk' | 'ayni' }>> = {
  ikili: { count: 2, from: 'ayni' }, gecit: { count: 5, from: 'renk' }, halka: { count: 5, from: 'renk' },
  kalabalik: { count: 6, from: 'renk' }, kule: { count: 3, from: 'renk' },
  ayna: { count: 2, from: 'ayni' }, dalgalan: { count: 5, from: 'renk' }, sarmal: { count: 6, from: 'renk' }, yagmur: { count: 6, from: 'renk' },
  orkestra: { count: 5, from: 'renk' }, sutun: { count: 5, from: 'renk' }, yanki: { count: 4, from: 'ayni' },
  patlama: { count: 6, from: 'renk' }, imza: { count: 2, from: 'ayni' },
};

/** Fotoğraf zeminler: `public/video-zemin/<ad>.webp` (kendi ürettiğimiz görseller; insan, yazı ve logo yoktur). */
export const PHOTOS = {
  'r-iftar': 'İftar sofrası', 'r-sahur': 'Sahur mutfağı', 'r-sokak': 'Ramazan sokağı', 'r-cami': 'Gün batımında cami', 'r-avlu': 'Cami avlusu',
  'r-yagmur': 'Yağmurlu cam', 'r-gece': 'Yıldızlı gece', 'r-pencere': 'Nine evi', 'r-tesbih': 'Tesbih', 'r-gul': 'Güller', 'r-sabah': 'Sabah sisi', 'r-col': 'Çöl yolu',
  'r-dukkan': 'Mahalle bakkalı', 'r-hastane': 'Hastane koridoru',
  'r-sinif': 'Sınıf', 'r-kitaplik': 'Kitaplık', 'r-ofis': 'Ofis', 'r-masa': 'Çalışma masası', 'r-sofra': 'Pencere önü sofra', 'r-firin': 'Fırın', 'r-kapi': 'Eski kapı',
  'r-koy': 'Buğday tarlası', 'r-zeytin': 'Zeytinlik', 'r-gar': 'Tren garı', 'r-durak': 'Karlı sokak', 'r-sahil': 'Balıkçı sahili', 'r-park': 'Parkta bank', 'r-kudus': 'Kubbetü’s-Sahra',
} as const;
export type PhotoId = keyof typeof PHOTOS;
export const isPhoto = (kind: string): kind is PhotoId => kind in PHOTOS;

export const BACKGROUNDS = {
  ...PHOTOS,
  duz: 'Düz renk', isik: 'Sahne ışığı', gunes: 'Güneş ışınları', serit: 'Şeritler', nokta: 'Noktalar', halka: 'Halkalar',
  dalga: 'Dalgalar', ekolayzer: 'Ses çubukları', izgara: 'Retro ufuk', kare: 'Dama', bokeh: 'Işık topları',
  spot: 'Sahne spotları', uzay: 'Yıldız yolculuğu', haber: 'Haber bandı', film: 'Film şeridi', patlak: 'Çizgi roman',
  ses: 'Ses dalgası', iz: 'Sesin izi', sok: 'Vuruş halkaları', pist: 'Dans pisti', tablo: 'Sesin tablosu', foto: 'Tasarımın kendisi',
  girih: 'Geometrik bezeme', hilal: 'Hilal', cami: 'Cami silüeti', kandil: 'Kandiller', kemer: 'Mihrap kemeri', cini: 'Çini', nur: 'Nur',
  kabe: 'Kâbe', kubbe: 'Yeşil Kubbe', kuslar: 'Güvercinler', isiklar: 'Bahçe ışıkları',
} as const;
export type BackgroundId = keyof typeof BACKGROUNDS;

export const PARTICLES = {
  yok: 'Yok', konfeti: 'Konfeti', kalp: 'Kalpler', yildiz: 'Yıldızlar', kar: 'Kar', balon: 'Balonlar', cekirdek: 'Kahve çekirdeği', sim: 'Işıltı', yaprak: 'Yapraklar', nota: 'Notalar', kivilcim: 'Kıvılcım',
  hilal: 'Hilaller', kandil: 'Kandiller', yildiz8: 'Sekiz köşeli yıldız', gul: 'Gül yaprakları',
} as const;
export type ParticleId = keyof typeof PARTICLES;

export const TRANSITIONS = {
  kesme: 'Kesme', flas: 'Flaş', silme: 'Renk perdesi', daire: 'Daire', kaydir: 'Kaydırma', zoom: 'Yakınlaşma', karart: 'Kararma',
} as const;
export type TransitionId = keyof typeof TRANSITIONS;

export const TEXT_ANIMS = {
  kelime: 'Kelime kelime', daktilo: 'Daktilo', kay: 'Alttan kayma', zipla: 'Zıplayan harfler', buyu: 'Büyüyerek', ses: 'Sesle oynayan', sabit: 'Yumuşak',
} as const;
export type TextAnimId = keyof typeof TEXT_ANIMS;

export const TEXT_STYLES = { duz: 'Düz', kutu: 'Kutulu', golge: 'Gölgeli', kontur: 'Çizgi' } as const;
export type TextStyleId = keyof typeof TEXT_STYLES;

export const TEXT_PLACES = { ust: 'Üstte', alt: 'Altta', orta: 'Ortada', arka: 'Kupanın arkasında', dev: 'Kocaman' } as const;
export type TextPlace = keyof typeof TEXT_PLACES;

export const LIGHTS = { studyo: 'Stüdyo', sicak: 'Sıcak', gece: 'Gece' } as const;
export type LightId = keyof typeof LIGHTS;

export const CORNERS = { alt: 'Alt orta', ust: 'Üst orta', sol: 'Sol alt', sag: 'Sağ alt' } as const;
export type Corner = keyof typeof CORNERS;

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 60;
export const MAX_SCENES = 16;
export const MAX_VIDEO_TEXT = 80;
/** Harekeler de harf sayıldığı için Arapça yazının sınırı daha geniştir. */
const MAX_ARABIC_TEXT = 160;
export const isArabic = (text: string) => /[\u0621-\u064A]/.test(text);
export const maxText = (text: string) => (isArabic(text) ? MAX_ARABIC_TEXT : MAX_VIDEO_TEXT);
export const WATERMARK = 'kartabaski.com';

const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as [T, ...T[]];
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/);
const unit = z.number().min(0).max(1);

export const SceneSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]{1,24}$/),
  move: z.enum(keys(MOVES)),
  /** Sahnenin videodaki payı (vuruş sayısı gibi düşünülür; toplam süreye oranlanır). */
  beats: z.number().min(1).max(16),
  transition: z.enum(keys(TRANSITIONS)),
  /** `{ad}` yerine videonun adı gelir. */
  text: z.string().max(MAX_ARABIC_TEXT).default(''),
  place: z.enum(keys(TEXT_PLACES)).default('ust'),
  anim: z.enum(keys(TEXT_ANIMS)).default('kelime'),
  /** Açılış sahnesi (hook): başta durduğu sürece uzunluğu sabittir. */
  hook: z.boolean().optional(),
  /** Hikâyede olay yer değiştirir: bu sahnenin kendi fotoğrafı. Yoksa kurgunun zemini. */
  zemin: z.enum(keys(PHOTOS)).optional(),
});
export type Scene = z.infer<typeof SceneSchema>;

export const PlanSchema = z.object({
  v: z.literal(1),
  template: z.string().regex(/^[a-z0-9-]{1,40}$/),
  ratio: z.enum(keys(RATIOS)),
  seconds: z.number().min(MIN_SECONDS).max(MAX_SECONDS),
  /** Dini içerik kitaplığından seçilen sözün kimliği (paylaşım metni buradan bulunur). */
  soz: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  /** Taslağın kurulduğu şarkının temposu: ses eklenmemişken kupa ve kesimler bu vuruşa uyar. */
  tempo: z.number().min(40).max(200).optional(),
  /** İlahi taslağının kimliği: başka adla kaydedilince de şarkısı bilinir. */
  ilahi: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  /** Trend müzik taslağının kimliği: başka adla kaydedilince de şarkısı ve stili bilinir. */
  trend: z.string().regex(/^[a-z0-9-]{1,40}$/).optional(),
  /** Hikâye şablonunun kimliği. */
  hikaye: z.string().regex(/^h-[0-9]{1,4}$/).optional(),
  /** Yazılardaki `{ad}`. */
  name: z.string().max(40).default(''),
  scenes: z.array(SceneSchema).min(1).max(MAX_SCENES),
  background: z.object({ kind: z.enum(keys(BACKGROUNDS)), a: hex, b: hex, swap: z.boolean() }),
  ink: hex,
  accent: hex,
  font: z.string().regex(/^[a-z0-9-]{1,60}$/),
  textStyle: z.enum(keys(TEXT_STYLES)),
  textSize: z.number().min(0.6).max(1.6),
  particles: z.enum(keys(PARTICLES)),
  light: z.enum(keys(LIGHTS)),
  effects: z.object({ zoom: z.boolean(), shake: z.boolean(), flash: z.boolean(), vignette: z.boolean() }),
  /** Müziğe tepki gücü. */
  power: unit,
  music: z.object({
    id: z.string().regex(/^[A-Za-z0-9_-]{1,60}$/).nullable(),
    /** Parçanın kaçıncı saniyesinden başlanır; null: en iyi yer kendiliğinden seçilir. */
    start: z.number().min(0).max(3600).nullable(),
    volume: unit,
    /** Geçişlerde kısa "vınn" sesi. */
    sfx: z.boolean(),
  }),
  /** Sondaki KAR-TA imzası. */
  sign: z.boolean().default(true),
  watermark: z.object({ on: z.boolean(), place: z.enum(keys(CORNERS)) }),
});
export type Plan = z.infer<typeof PlanSchema>;

/** Sahnenin zemini. */
export const groundOf = (plan: Pick<Plan, 'background'>, scene: Pick<Scene, 'zemin'>): BackgroundId => scene.zemin ?? plan.background.kind;
/** Kurguda geçen bütün fotoğraflar. */
export const photosOf = (plan: Pick<Plan, 'background' | 'scenes'>): PhotoId[] => Array.from(new Set(plan.scenes.map((s) => groundOf(plan, s)))).filter(isPhoto);

let counter = 0;
export const newSceneId = () => `s${Date.now().toString(36)}-${(counter += 1).toString(36)}`;

/** Sahne yazısı: ad boşsa `{ad}` ve kalan fazla boşluk / virgül atılır. */
export function sceneText(scene: Pick<Scene, 'text'>, name: string): string {
  const n = name.trim();
  if (n) return scene.text.replace(/\{ad\}/g, n).trim();
  const left = scene.text.replace(/[ ,]*\{ad\}[ ,]*/g, ' ').replace(/\s+([!?.])/g, '$1').replace(/ {2,}/g, ' ').trim();
  return left === scene.text.trim() ? left : left.charAt(0).toLocaleUpperCase('tr-TR') + left.slice(1);
}

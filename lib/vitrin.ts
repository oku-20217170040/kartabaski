/**
 * Vitrin kupaları (public/vitrin). Kulp rengi seçilince zemin rengi de değişir.
 * `VITRIN_MUGS`: arka planı temizlenmiş Lüks Kupa fotoğrafları (şablon vitrini bunlarla üretilir).
 * `HERO_MUGS`: ana sayfadaki Latte Fincanı, Blender'da modellenip çizildi (tools/latte-render).
 */

export interface VitrinMug {
  /** public/vitrin altındaki dosya adı (uzantısız). */
  file: string;
  color: string;
  handle: string;
  field: string;
  onField: string;
  width: number;
  height: number;
  /** Gövdenin ve baskı alanının fotoğraf içindeki konumu (0–1). */
  bodyLeft: number;
  bodyRight: number;
  printTop: number;
  printBottom: number;
  /** Baskı satırlarının ortada ne kadar aşağı sarktığı (yüksekliğe oran). */
  sag: number;
  /** Verilirse kupa çevrilebilir: `<turn>-<kare>.webp` kareleri ve `maske-<kare>.webp` kulp maskeleri. */
  turn?: { frames: string; masks: string };
}

/** Tüm kulp fotoğrafları aynı tuvale yerleştirildiği için ölçüler ortaktır. */
const FRAME = {
  width: 504,
  height: 420,
  bodyLeft: 0.016,
  bodyRight: 0.73,
  printTop: 0.27,
  printBottom: 0.86,
  sag: 0.036,
};

const LIGHT = '#FFFFFF';
const DARK = '#121214';

export const VITRIN_MUGS: readonly VitrinMug[] = [
  { ...FRAME, file: 'k-mavi', color: 'Mavi', handle: '#1D88B7', field: '#1D47C4', onField: LIGHT },
  { ...FRAME, file: 'k-kirmizi', color: 'Kırmızı', handle: '#C52117', field: '#CF3128', onField: LIGHT },
  { ...FRAME, file: 'k-turuncu', color: 'Turuncu', handle: '#F57F0B', field: '#F26A1B', onField: DARK },
  { ...FRAME, file: 'k-yesil', color: 'Yeşil', handle: '#86C266', field: '#55AE58', onField: DARK },
  { ...FRAME, file: 'k-pembe', color: 'Pembe', handle: '#E85F4D', field: '#F5A9B8', onField: DARK },
  { ...FRAME, file: 'k-koyuyesil', color: 'Koyu yeşil', handle: '#325656', field: '#17493C', onField: LIGHT },
  { ...FRAME, file: 'k-lacivert', color: 'Lacivert', handle: '#333569', field: '#1B2257', onField: LIGHT },
  { ...FRAME, file: 'k-siyah', color: 'Siyah', handle: '#2A292B', field: '#18181B', onField: LIGHT },
];

/** Şablon vitrinindeki kupanın katalog kaydı. */
export const VITRIN_PRODUCT_SLUG = 'luks-kupa';

/** Çevirme kareleri: -48°…+48°, 8° arayla (tools/latte-render/model.py ile aynı). */
export const TURN_FRAMES = 13;
export const TURN_CENTER = 6;
export const TURN_STEP = 8;

export const turnSrc = (mug: VitrinMug, frame: number) => (mug.turn ? `${mug.turn.frames}-${frame}.webp` : `/vitrin/${mug.file}.webp`);
export const turnMaskSrc = (mug: VitrinMug, frame: number) => (mug.turn ? `${mug.turn.masks}-${frame}.webp` : null);

/** Ölçüler tools/latte-render/model.py çıktısındaki olcu.json. */
const LATTE = { width: 504, height: 420, bodyLeft: 0.0214, bodyRight: 0.7357, printTop: 0.1953, printBottom: 0.7323, sag: 0.0448 };

const latte = (key: string, color: string, handle: string, field: string, onField: string): VitrinMug => ({
  ...LATTE,
  file: `latte/${key}-${TURN_CENTER}`,
  turn: { frames: `/vitrin/latte/${key}`, masks: '/vitrin/latte/maske' },
  color, handle, field, onField,
});

// Zemin, kulp kaybolmasın diye kulptan belirgin açık ya da koyu bir tondur.
export const HERO_MUGS: readonly VitrinMug[] = [
  latte('mavi', 'Mavi', '#0F7BB4', '#1D47C4', LIGHT),
  latte('kirmizi', 'Kırmızı', '#CA251F', '#8E1B16', LIGHT),
  latte('turuncu', 'Turuncu', '#F2690F', '#FFC48F', DARK),
  latte('yesil', 'Yeşil', '#77B86B', '#256B37', LIGHT),
  latte('pembe', 'Pembe', '#E3695E', '#F5A9B8', DARK),
  latte('koyuyesil', 'Koyu Yeşil', '#23463F', '#3D7A69', LIGHT),
  latte('lacivert', 'Lacivert', '#23244A', '#515CA8', LIGHT),
  latte('siyah', 'Siyah', '#201F22', '#5A5A62', LIGHT),
];

export const HERO_PRODUCT_SLUG = 'beyaz-latte-fincani';

export interface PrintSample {
  file: string;
  label: string;
  tone: 'sun' | 'ink' | 'brand' | 'pink' | 'navy' | 'green' | 'orange' | 'red';
  size?: 'big' | 'wide';
  /** Örneğin kesildiği fotoğrafın ürünü, rengi ve Cloudinary adı. */
  product: string;
  color: string;
  photo: string;
}

/** Örneğe tıklayınca ürün sayfası o renk ve o fotoğrafla açılır. */
export const sampleHref = (s: PrintSample) =>
  `/urun/${s.product}?renk=${encodeURIComponent(s.color)}&gorsel=${encodeURIComponent(s.photo)}`;

/** Sıra, 4 sütunlu mozaikte boşluk kalmayacak şekilde seçildi. */
export const PRINT_SAMPLES: readonly PrintSample[] = [
  { file: 'b-kuslar', label: 'Detaylı çizim', tone: 'sun', size: 'big', product: 'beyaz-kahve-fincani', color: 'Siyah', photo: 'sgti42nzezunmutuix3q' },
  { file: 'b-fincan', label: 'Küçük çizim', tone: 'ink', product: 'beyaz-kahve-fincani', color: 'Lacivert', photo: 'pmfmsjlakoa74fu9ptzq' },
  { file: 'b-geometrik', label: 'Geometrik desen', tone: 'red', product: 'afilli-porselen-kupa', color: 'Beyaz', photo: 'ausyk2m3ogm5jfyqn7o8' },
  { file: 'b-dalga', label: 'Arma', tone: 'pink', product: 'afilli-porselen-kupa', color: 'Mor', photo: 'hksclsbjqr22gcu7mjp6' },
  { file: 'b-kus', label: 'Çizgi çalışması', tone: 'brand', product: 'beyaz-kahve-fincani', color: 'Siyah', photo: 'hxfunxtgwertmnj7pcif' },
  { file: 'b-gunbatimi', label: 'Boydan boya görsel', tone: 'navy', size: 'wide', product: 'porselen-motto-fincan', color: 'Siyah', photo: 'dzkoexp4rscfndvnxeys' },
  { file: 'b-sekil', label: 'Desen', tone: 'green', product: 'beyaz-latte-fincani', color: 'Transparan', photo: 'xs6ltls1gnuyqc5mo7fm' },
  { file: 'b-cekirdek', label: 'Tek renk simge', tone: 'orange', product: 'porselen-motto-fincan', color: 'Mavi', photo: 'jokwzatxuj2rwglg8otl' },
];

export function vitrinOrderText({ text, color, handwriting, hasPhoto }: {
  text: string;
  color: string;
  handwriting: boolean;
  hasPhoto: boolean;
}): string {
  const written = text.trim();
  if (!written && !hasPhoto) {
    return `Merhaba, ${color.toLocaleLowerCase('tr-TR')} kulplu kupaya baskı yaptırmak istiyorum.`;
  }
  const parts = [`Merhaba, ${color.toLocaleLowerCase('tr-TR')} kulplu kupaya baskı istiyorum.`];
  if (written) parts.push(`Yazı: "${written}" (${handwriting ? 'el yazısı' : 'düz yazı'}).`);
  if (hasPhoto) parts.push('Fotoğrafı bu mesajın ardından gönderiyorum.');
  return parts.join(' ');
}

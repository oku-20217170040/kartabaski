// Hikâye görseli (testli, saf): sabit bir fotoğraf kartı; fotoğrafa göre değişen çağrı, ona uyan baskılı örnek ve renk.
// Cloudinary'de kurulur.
import { overlayText } from '../instagram-utils';
import { mugModelFor, type MugModelId } from '../mug3d';
import { clip } from '../social-content-utils';
import type { PaylasimUrun } from './types';

/** Dikey yerleşim (1080×1920). Üstte ve altta Instagram'ın kendi düğmeleri için pay bırakılır. */
export const HIKAYE = { etiketUst: 190, baslikUst: 300, kartUst: 530, kartBoy: 1040, fotoEn: 892, fotoBoy: 870, dugmeUst: 1610 } as const;

/**
 * Çağrı cümlesi ve köşedeki örnek baskıda ona uyan hazır şablonun kimliği.
 * Ziyaretçiye "siz" denir; yıl başı, sahte aciliyet ve adet basamağı yazılmaz.
 */
export const CAGRILAR = [
  ['Bu kupada kimin adı yazsın?', 'anne-1'],
  ['Annenize onu anlatan bir kupa.', 'anne-2'],
  ['Babanız bunu her gün görsün.', 'baba-1'],
  ['Sabah kahveniz sizin yazınızla.', 'khv-1'],
  ['Hediyeniz adıyla gelsin.', 'dg-2'],
  ['Kimi gülümsetmek istersiniz?', 'ekr-1'],
  ['Bir fotoğraf yeter, gerisi bizde.', 'grf-1'],
] as const;

/** Kupa sapı renkleri: zemin, yazı, etiket zemini, etiket yazısı, karttaki fiyat. */
const RENKLER = [
  ['1D47C4', 'ffffff', 'FFC51B', '121214', '1D47C4'],
  ['C8321E', 'ffffff', 'FFC51B', '121214', 'C8321E'],
  ['FFC51B', '121214', '121214', 'ffffff', '121214'],
  ['13235B', 'ffffff', 'FFC51B', '121214', '13235B'],
] as const;

/** Aynı fotoğraf hep aynı görünür (adres sunucuda da aynı kurulur), fotoğraf değiştikçe cümle ve renk döner. */
function sira(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}

export interface HikayeOrnegi { kimlik: string; sablon: string; model: MugModelId; renk: string }

const sade = (s: string) => s.toLocaleLowerCase('tr-TR')
  .replace(/[çğıöşü]/g, (c) => ({ 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' })[c] ?? c)
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/**
 * Köşedeki örnek, fotoğraftaki ürünün kendi 3B modelidir: aynı kupa, fotoğrafın rengi, çağrıya uyan tasarım.
 * Modeli olmayan üründe örnek gösterilmez.
 */
export function hikayeOrnegi(imageId: string, u: PaylasimUrun): HikayeOrnegi | null {
  const model = mugModelFor(u.title);
  if (!model) return null;
  const sablon = CAGRILAR[sira(imageId) % CAGRILAR.length][1];
  const renk = u.colors.find((c) => c.images.includes(imageId))?.name ?? '';
  return { kimlik: `karta-baski/ornek-3b/${model.id}-${sade(renk) || 'duz'}-${sablon}`, sablon, model: model.id, renk };
}

/** `ornekHazir`: köşedeki örnek görsel Cloudinary'de var; yoksa hikâye örneksiz kurulur. */
export function hikayeUrl(cloud: string, imageId: string, u: PaylasimUrun, ornekHazir = false): string {
  if (!cloud) throw new Error('Cloudinary cloud adı tanımlı değil');
  const [zemin, yazi, etiket, etiketYazi, fiyatRengi] = RENKLER[(sira(imageId) >>> 8) % RENKLER.length];
  const [cagri] = CAGRILAR[sira(imageId) % CAGRILAR.length];
  const ornek = ornekHazir ? hikayeOrnegi(imageId, u) : null;
  const kaynak = imageId.replace(/\//g, ':');
  const metin = (value: string, boy: number, kalinlik: 'bold' | 'normal', renk: string, konum: string, en = 960) =>
    `l_text:Archivo_${boy}_${kalinlik}_center:${overlayText(value)},co_rgb:${renk},c_fit,w_${en}/fl_layer_apply,${konum}`;
  // Düz renk kutu: ürün görselinden üretilir, ek dosya gerekmez.
  const kutu = (renk: string, en: number, boy: number, kose: number, y: number) =>
    `l_${kaynak}/c_fill,w_${en},h_${boy}/e_colorize:100,co_rgb:${renk}/r_${kose}/fl_layer_apply,g_north,y_${y}`;
  const kartAlti = HIKAYE.kartUst + 24 + HIKAYE.fotoBoy;
  const layers = [
    'c_fill,w_1080,h_1920', `e_colorize:100,co_rgb:${zemin}`,
    kutu(etiket, 640, 74, 12, HIKAYE.etiketUst),
    metin('KİŞİYE ÖZEL KUPA BASKI', 36, 'bold', etiketYazi, `g_north,y_${HIKAYE.etiketUst + 20}`),
    metin(cagri, 82, 'bold', yazi, `g_north,y_${HIKAYE.baslikUst}`),
    kutu('ffffff', 940, HIKAYE.kartBoy, 26, HIKAYE.kartUst),
    `l_${kaynak}/c_fill,g_auto,w_${HIKAYE.fotoEn},h_${HIKAYE.fotoBoy}/r_14/fl_layer_apply,g_north,y_${HIKAYE.kartUst + 24}`,
    // Aynı kupanın baskılı hâli, fotoğrafın köşesine iğnelenmiş kart gibi.
    ...(ornek ? [
      `l_${ornek.kimlik.replace(/\//g, ':')}/c_fill,w_330,h_300/bo_8px_solid_rgb:FFC51B/r_22/a_6/fl_layer_apply,g_north_east,x_46,y_${kartAlti - 330}`,
      `l_text:Archivo_30_bold:${overlayText(' Örnek baskı ')},co_rgb:121214,b_rgb:FFC51B/a_6/fl_layer_apply,g_north_east,x_100,y_${kartAlti - 46}`,
    ] : []),
    metin(clip(u.title, 28), 40, 'bold', '121214', `g_north_west,x_96,y_${kartAlti + 28}`, 660),
    metin(u.indirim ? 'Adet fiyatı · çoklu alımda indirim' : 'Adet fiyatı', 28, 'normal', '45454A', `g_north_west,x_96,y_${kartAlti + 90}`, 640),
    ...(u.price > 0 ? [metin(`${u.price.toLocaleString('tr-TR')} ₺`, 68, 'bold', fiyatRengi, `g_north_east,x_96,y_${kartAlti + 34}`, 300)] : []),
    kutu('ffffff', 940, 108, 18, HIKAYE.dugmeUst),
    metin('Kendi kupanız: kartabaski.com', 46, 'bold', '121214', `g_north,y_${HIKAYE.dugmeUst + 32}`),
    'f_jpg,q_85',
  ];
  return `https://res.cloudinary.com/${cloud}/image/upload/${layers.join('/')}/${imageId}`;
}

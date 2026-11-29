// İkinci kalıp seti: ekran, oyun, fiş, bulmaca, grafik ve retro görünümleri. Hepsi kendi çizimimizdir;
// hiçbir uygulamanın, markanın ya da filmin görseli kullanılmaz.
import type { Layer } from '../model';
import { C, desen, e, foto, i, k, t } from './araclar';

/** Genişliği ve yüksekliği alana oranla verilen şekil. */
export const kutu = (name: string, x: number, y: number, w: number, h: number, color: string, r = 0): Layer =>
  k(name, x, y, h, color, Math.min(40, Math.max(0.02, (w * 1.5) / h)), r);

const upper = (v: string) => v.toLocaleUpperCase('tr-TR');
/** Alttaki yarı genişlik: eşit aralıklı yazı tipinde yazının alana oranla genişliği. */
const monoWidth = (chars: number, s: number) => (chars * 0.6 * s) / 1.5;

export interface Bildirim { ikon: string; renk: string; baslik: string; metin: string }

/** Telefonun kilit ekranındaki bildirim kartları. */
export function bildirim(saat: string, list: Bildirim[]): Layer[] {
  const rows = list.slice(0, 3);
  const step = rows.length > 2 ? 0.25 : 0.32;
  const top = rows.length > 2 ? 0.4 : rows.length > 1 ? 0.48 : 0.62;
  return [
    t(saat, 'unbounded', 0.5, rows.length > 1 ? 0.14 : 0.24, rows.length > 1 ? 0.16 : 0.24, C.siyah, { bold: true, mw: 0.8 }),
    ...rows.flatMap((n, j) => {
      const y = top + step * j;
      return [
        kutu('rounded', 0.5, y, 0.94, step - 0.03, C.sis),
        kutu('rounded', 0.12, y, 0.12, 0.18, n.renk),
        e(n.ikon, 0.12, y, 0.13),
        t(n.baslik, 'inter', 0.56, y - 0.045, 0.078, C.siyah, { bold: true, mw: 0.68 }),
        t(n.metin, 'inter', 0.56, y + 0.05, 0.068, C.koyuGri, { mw: 0.68 }),
      ];
    }),
  ];
}

/** Karşılıklı mesaj balonları: [yazı, benden mi]. */
export function sohbet(mesajlar: [string, boolean][], renk: string = C.yesil, sus?: string): Layer[] {
  const rows = mesajlar.slice(0, 4);
  const step = 0.92 / Math.max(3, rows.length);
  const top = 0.5 - (step * (rows.length - 1)) / 2;
  return [
    ...rows.flatMap(([text, mine], j) => {
      const y = top + step * j;
      const w = Math.min(0.84, Math.max(0.24, text.length * 0.032 + 0.1));
      const x = mine ? 0.97 - w / 2 : 0.03 + w / 2;
      return [
        kutu(mine ? 'chat-right' : 'chat-left', x, y, w, step - 0.05, mine ? renk : C.sis),
        t(text, 'nunito', x, y, 0.1, mine ? C.beyaz : C.siyah, { bold: true, mw: Math.max(0.1, w - 0.07) }),
      ];
    }),
    ...(sus ? [e(sus, rows[0]?.[1] ? 0.1 : 0.9, top, 0.2)] : []),
  ];
}

/** Eski usul hata penceresi. */
export function pencere(baslik: string, metin: string, dugmeler: [string, string], ikon: string, renk: string = C.mavi): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.92, 0.9, C.sis),
    kutu('band', 0.5, 0.17, 0.88, 0.14, renk),
    t(baslik, 'pixelify-sans', 0.43, 0.17, 0.11, C.beyaz, { bold: true, mw: 0.62 }),
    i('x', 0.88, 0.17, 0.09, C.beyaz),
    e(ikon, 0.18, 0.47, 0.28),
    t(metin, 'vt323', 0.62, 0.47, 0.13, C.siyah, { mw: 0.58 }),
    kutu('rounded', 0.32, 0.78, 0.3, 0.14, C.acikGri),
    t(dugmeler[0], 'pixelify-sans', 0.32, 0.78, 0.09, C.siyah, { mw: 0.26 }),
    kutu('rounded', 0.68, 0.78, 0.3, 0.14, renk),
    t(dugmeler[1], 'pixelify-sans', 0.68, 0.78, 0.09, C.beyaz, { bold: true, mw: 0.26 }),
  ];
}

/** "Kimse: … Ben: …" kalıbı. */
export function kimse(ust: string, ben: string, ikon: string, renk: string): Layer[] {
  return [
    t(ust, 'inter', 0.5, 0.12, 0.1, C.gri, { bold: true, mw: 0.9 }),
    t('Ben:', 'inter', 0.5, 0.31, 0.12, C.siyah, { bold: true }),
    e(ikon, 0.15, 0.68, 0.38, -8),
    t(ben, 'archivo-black', 0.63, 0.67, 0.15, renk, { mw: 0.64 }),
  ];
}

/** İstemediğim / istediğim: iki satır, çarpı ve onay. */
export function secim(hayir: string, evet: string, ikonHayir: string, ikonEvet: string, renk: string = C.siyah): Layer[] {
  return [
    kutu('rounded', 0.5, 0.26, 0.96, 0.44, C.sis),
    e(ikonHayir, 0.15, 0.26, 0.32),
    i('x-circle', 0.3, 0.26, 0.15, C.kirmizi),
    t(hayir, 'nunito', 0.66, 0.26, 0.12, C.gri, { bold: true, mw: 0.56 }),
    e(ikonEvet, 0.15, 0.74, 0.34),
    i('check-circle', 0.3, 0.74, 0.15, C.yesil),
    t(evet, 'archivo-black', 0.66, 0.74, 0.13, renk, { mw: 0.56 }),
  ];
}

/** Yan yana iki durum: beklenti / gerçek. */
export function ikiPanel(sol: [string, string, string], sag: [string, string, string], solRenk: string = C.yesil, sagRenk: string = C.kirmizi): Layer[] {
  const side = ([baslik, ikon, alt]: [string, string, string], x: number, renk: string) => [
    t(baslik, 'archivo-black', x, 0.13, 0.12, renk, { mw: 0.44 }),
    e(ikon, x, 0.47, 0.42),
    t(alt, 'patrick-hand', x, 0.83, 0.12, C.siyah, { mw: 0.44 }),
  ];
  return [kutu('band', 0.5, 0.5, 0.008, 0.88, C.siyah), ...side(sol, 0.25, solRenk), ...side(sag, 0.75, sagRenk)];
}

/** Oyun can barları: [ad, yüzde, renk]. */
export function barlar(baslik: string, stats: [string, number, string][], font = 'pixelify-sans'): Layer[] {
  const rows = stats.slice(0, 4);
  const step = rows.length > 3 ? 0.18 : 0.22;
  return [
    t(baslik, font, 0.5, 0.12, 0.13, C.siyah, { mw: 0.9, bold: true }),
    ...rows.flatMap(([ad, pct, renk], j) => {
      const y = 0.33 + step * j;
      const fill = (0.51 * Math.max(3, Math.min(100, pct))) / 100;
      return [
        t(ad, 'vt323', 0.18, y, 0.12, C.siyah, { mw: 0.3 }),
        kutu('pill', 0.355 + fill / 2, y, fill, 0.075, renk),
        kutu('progress', 0.61, y, 0.54, 0.12, C.siyah),
        t(`${pct}`, 'vt323', 0.95, y, 0.12, C.siyah, { mw: 0.1 }),
      ];
    }),
  ];
}

/** Rol yapma oyunu karakter kartı. */
export function karakter(ad: string, sinif: string, ikon: string, renk: string, stats: [string, string][]): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.96, 0.94, C.cam),
    kutu('rounded', 0.24, 0.5, 0.38, 0.76, renk),
    e(ikon, 0.24, 0.5, 0.48),
    t(ad, 'jersey-10', 0.7, 0.2, 0.22, C.beyaz, { mw: 0.46 }),
    t(sinif, 'chakra-petch', 0.7, 0.37, 0.09, C.limon, { bold: true, mw: 0.46 }),
    kutu('dashed-line', 0.7, 0.47, 0.44, 0.03, C.gri),
    ...stats.slice(0, 3).map(([ad2, deger], j) => t(`${ad2}: ${deger}`, 'vt323', 0.7, 0.58 + j * 0.13, 0.12, C.beyaz, { mw: 0.46 })),
  ];
}

/** Oyunlardaki "başarım açıldı" bildirimi. */
export function basarim(unvan: string, alt: string, ikon: string, renk: string): Layer[] {
  return [
    e('sparkles', 0.88, 0.14, 0.2),
    e('glowing-star', 0.1, 0.16, 0.18),
    kutu('pill', 0.5, 0.48, 0.96, 0.4, C.cam),
    kutu('circle', 0.16, 0.48, 0.21, 0.315, renk),
    e(ikon, 0.16, 0.48, 0.22),
    t('BAŞARIM AÇILDI', 'chakra-petch', 0.6, 0.39, 0.075, C.limon, { bold: true, mw: 0.58 }),
    t(unvan, 'archivo-black', 0.6, 0.55, 0.11, C.beyaz, { mw: 0.58 }),
    t(alt, 'patrick-hand', 0.5, 0.83, 0.12, C.siyah, { mw: 0.9 }),
  ];
}

/** Kasa fişi: eşit aralıklı yazıyla iki sütun. */
export function fis(dukkan: string, satirlar: [string, string][], toplam: string, dip: string): Layer[] {
  const line = ([a, b]: [string, string]) => `${a.slice(0, 19 - b.length).padEnd(20 - b.length)}${b}`;
  return [
    kutu('receipt', 0.5, 0.5, 0.66, 0.98, C.sis),
    t(dukkan, 'space-mono', 0.5, 0.11, 0.09, C.siyah, { bold: true, mw: 0.58 }),
    kutu('dashed-line', 0.5, 0.2, 0.56, 0.025, C.siyah),
    t(satirlar.slice(0, 4).map(line).join('\n'), 'space-mono', 0.5, 0.4, 0.07, C.siyah, { bold: true, mw: 0.6 }),
    kutu('dashed-line', 0.5, 0.59, 0.56, 0.025, C.siyah),
    t(`TOPLAM: ${toplam}`, 'space-mono', 0.5, 0.67, 0.085, C.siyah, { bold: true, mw: 0.58 }),
    kutu('barcode', 0.5, 0.79, 0.4, 0.09, C.siyah),
    t(dip, 'space-mono', 0.5, 0.9, 0.065, C.siyah, { mw: 0.58 }),
  ];
}

/** Besin değerleri etiketi. */
export function besin(urun: string, satirlar: [string, string][], dip: string): Layer[] {
  const line = ([a, b]: [string, string]) => `${a.slice(0, 16).padEnd(16)}${b.slice(0, 5).padStart(5)}`;
  return [
    kutu('frame', 0.5, 0.5, 0.86, 0.96, C.siyah),
    t('BESİN DEĞERLERİ', 'archivo-black', 0.5, 0.13, 0.11, C.siyah, { mw: 0.76 }),
    t(urun, 'inter', 0.5, 0.25, 0.075, C.siyah, { mw: 0.76 }),
    kutu('band', 0.5, 0.32, 0.76, 0.035, C.siyah),
    t(satirlar.slice(0, 5).map(line).join('\n'), 'space-mono', 0.5, 0.58, 0.07, C.siyah, { bold: true, mw: 0.74 }),
    kutu('band', 0.5, 0.82, 0.76, 0.018, C.siyah),
    t(dip, 'inter', 0.5, 0.89, 0.07, C.siyah, { italic: true, mw: 0.76 }),
  ];
}

/** İlaç kutusu etiketi. */
export function ilac(ad: string, doz: string, kullanim: string, uyari: string, renk: string): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.94, 0.86, C.sis),
    kutu('band', 0.5, 0.2, 0.9, 0.2, renk),
    i('first-aid', 0.13, 0.2, 0.14, C.beyaz),
    t(ad, 'archivo-black', 0.56, 0.2, 0.13, C.beyaz, { mw: 0.7 }),
    t(doz, 'oswald', 0.5, 0.42, 0.13, renk, { bold: true, mw: 0.84 }),
    t(kullanim, 'inter', 0.5, 0.59, 0.09, C.siyah, { bold: true, mw: 0.84 }),
    kutu('dashed-line', 0.5, 0.7, 0.82, 0.025, C.gri),
    t(uyari, 'inter', 0.5, 0.82, 0.075, C.koyuGri, { italic: true, mw: 0.84 }),
  ];
}

/** Periyodik tablo karesi; yanında iki satır açıklama. */
export function element(sembol: string, ad: string, no: string, kutle: string, renk: string, soz: string): Layer[] {
  return [
    kutu('rounded', 0.28, 0.5, 0.46, 0.84, renk),
    t(no, 'oswald', 0.12, 0.17, 0.1, C.beyaz, { bold: true }),
    t(kutle, 'oswald', 0.41, 0.17, 0.08, C.beyaz, { mw: 0.16 }),
    t(sembol, 'playfair-display', 0.28, 0.47, 0.42, C.beyaz, { bold: true, mw: 0.4 }),
    t(ad, 'oswald', 0.28, 0.79, 0.11, C.beyaz, { bold: true, mw: 0.4 }),
    t(soz, 'caveat', 0.76, 0.5, 0.15, C.siyah, { bold: true, mw: 0.42 }),
  ];
}

/** Arama çubuğu ve öneriler. */
export function arama(soru: string, oneriler: string[], renk: string = C.mavi): Layer[] {
  return [
    kutu('pill', 0.5, 0.2, 0.94, 0.2, C.sis),
    i('magnifying-glass', 0.11, 0.2, 0.12, renk),
    t(soru, 'inter', 0.55, 0.2, 0.095, C.siyah, { bold: true, mw: 0.74 }),
    ...oneriler.slice(0, 3).flatMap((o, j) => {
      const y = 0.46 + j * 0.19;
      return [i('magnifying-glass', 0.1, y, 0.085, C.gri), t(o, 'inter', 0.54, y, 0.09, j === 2 ? renk : C.koyuGri, { bold: j === 2, mw: 0.76 })];
    }),
  ];
}

/** Aç / kapat anahtarları. */
export function anahtarlar(baslik: string, list: [string, boolean][], renk: string = C.yesil): Layer[] {
  return [
    t(baslik, 'archivo-black', 0.5, 0.13, 0.12, C.siyah, { mw: 0.9 }),
    ...list.slice(0, 4).flatMap(([ad, on], j) => {
      const y = 0.34 + j * 0.18;
      return [
        t(ad, 'nunito', 0.37, y, 0.11, C.siyah, { bold: true, mw: 0.58 }),
        kutu('pill', 0.82, y, 0.2, 0.135, on ? renk : C.acikGri),
        kutu('circle', on ? 0.874 : 0.766, y, 0.072, 0.108, C.beyaz),
      ];
    }),
  ];
}

/** Müzik çalar görünümü. */
export function calar(parca: string, soyleyen: string, ikon: string, renk: string, oran = 0.6): Layer[] {
  const fill = 0.46 * oran;
  return [
    kutu('rounded', 0.23, 0.46, 0.38, 0.62, renk),
    e(ikon, 0.23, 0.46, 0.42),
    t(parca, 'archivo-black', 0.72, 0.25, 0.12, C.siyah, { mw: 0.5 }),
    t(soyleyen, 'inter', 0.72, 0.42, 0.085, C.gri, { bold: true, mw: 0.5 }),
    kutu('pill', 0.72, 0.58, 0.46, 0.03, C.acikGri),
    kutu('pill', 0.49 + fill / 2, 0.58, fill, 0.03, renk),
    kutu('circle', 0.49 + fill, 0.58, 0.04, 0.06, renk),
    i('skip-back', 0.58, 0.76, 0.12, C.siyah),
    i('play-circle', 0.72, 0.76, 0.2, C.siyah),
    i('skip-forward', 0.86, 0.76, 0.12, C.siyah),
    kutu('equalizer', 0.23, 0.87, 0.32, 0.09, renk),
  ];
}

/** Sosyal profil kartı. */
export function profil(ad: string, kullanici: string, ikon: string, renk: string, sayilar: [string, string][], not: string): Layer[] {
  return [
    kutu('circle', 0.18, 0.28, 0.28, 0.42, renk),
    e(ikon, 0.18, 0.28, 0.3),
    t(ad, 'archivo-black', 0.66, 0.19, 0.13, C.siyah, { mw: 0.6 }),
    t(kullanici, 'inter', 0.66, 0.34, 0.085, renk, { bold: true, mw: 0.6 }),
    t(not, 'inter', 0.66, 0.47, 0.075, C.koyuGri, { mw: 0.62 }),
    kutu('line', 0.5, 0.59, 0.9, 0.02, C.acikGri),
    ...sayilar.slice(0, 3).flatMap(([n, ad2], j) => {
      const x = 0.2 + j * 0.3;
      return [t(n, 'unbounded', x, 0.73, 0.12, C.siyah, { bold: true, mw: 0.27 }), t(ad2, 'inter', x, 0.87, 0.085, C.koyuGri, { bold: true, mw: 0.28 })];
    }),
  ];
}

/** Takvimden koparılan yaprak ve yanında not. */
export function takvim(ay: string, gun: string, not: string, renk: string, ikon?: string): Layer[] {
  return [
    kutu('rounded', 0.27, 0.52, 0.44, 0.82, C.sis),
    kutu('band', 0.27, 0.24, 0.42, 0.2, renk),
    t(ay, 'oswald', 0.27, 0.24, 0.11, C.beyaz, { bold: true, mw: 0.38 }),
    t(gun, 'anton', 0.27, 0.61, 0.38, C.siyah, { mw: 0.38 }),
    kutu('circle', 0.16, 0.11, 0.035, 0.055, C.siyah),
    kutu('circle', 0.38, 0.11, 0.035, 0.055, C.siyah),
    t(not, 'caveat-brush', 0.75, ikon ? 0.38 : 0.5, 0.15, renk, { mw: 0.44 }),
    ...(ikon ? [e(ikon, 0.75, 0.75, 0.3)] : []),
  ];
}

/** Siyah komut satırı. */
export function terminal(komut: string, cevap: string, renk: string = C.cimen): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.96, 0.84, C.cam),
    kutu('circle', 0.09, 0.17, 0.035, 0.052, C.kirmizi),
    kutu('circle', 0.145, 0.17, 0.035, 0.052, C.sari),
    kutu('circle', 0.2, 0.17, 0.035, 0.052, C.yesil),
    t(`> ${komut}`, 'jetbrains-mono', 0.5, 0.38, 0.09, C.beyaz, { bold: true, mw: 0.84 }),
    t(cevap, 'jetbrains-mono', 0.5, 0.66, 0.09, renk, { mw: 0.84 }),
  ];
}

/** Yeşil yol tabelası: [ok simgesi, yer, mesafe]. */
export function yol(satirlar: [string, string, string][], renk: string = C.koyu, alt?: string): Layer[] {
  const rows = satirlar.slice(0, 3);
  return [
    kutu('rounded', 0.5, alt ? 0.44 : 0.5, 0.96, alt ? 0.78 : 0.86, renk),
    kutu('frame', 0.5, alt ? 0.44 : 0.5, 0.92, alt ? 0.72 : 0.8, C.beyaz),
    ...rows.flatMap(([ok, yer, mesafe], j) => {
      const y = (alt ? 0.22 : 0.26) + j * (alt ? 0.22 : 0.24);
      return [
        i(ok, 0.13, y, 0.14, C.beyaz),
        t(yer, 'oswald', 0.49, y, 0.13, C.beyaz, { bold: true, mw: 0.52 }),
        t(mesafe, 'oswald', 0.84, y, 0.1, C.limon, { bold: true, mw: 0.16 }),
      ];
    }),
    ...(alt ? [t(alt, 'caveat', 0.5, 0.92, 0.12, C.siyah, { bold: true, mw: 0.9 })] : []),
  ];
}

/** Uyarı şeritli levha. */
export function serit(ust: string, baslik: string, alt: string, renk: string = C.sari): Layer[] {
  return [
    kutu('band', 0.5, 0.09, 0.98, 0.13, renk),
    kutu('stripes', 0.5, 0.09, 0.98, 0.13, C.siyah),
    t(ust, 'oswald', 0.5, 0.27, 0.1, C.siyah, { bold: true, mw: 0.9 }),
    t(baslik, 'archivo-black', 0.5, 0.5, 0.22, C.siyah, { mw: 0.92 }),
    t(alt, 'oswald', 0.5, 0.72, 0.095, C.siyah, { bold: true, mw: 0.9 }),
    kutu('band', 0.5, 0.9, 0.98, 0.13, renk),
    kutu('stripes', 0.5, 0.9, 0.98, 0.13, C.siyah),
  ];
}

/** Gazete birinci sayfası. */
export function gazete(ad: string, manset: string, haber: string, ikon: string, renk: string = C.siyah): Layer[] {
  return [
    t(ad, 'pirata-one', 0.5, 0.1, 0.16, C.siyah, { mw: 0.9 }),
    kutu('double-line', 0.5, 0.2, 0.96, 0.05, C.siyah),
    t(manset, 'oswald', 0.5, 0.39, 0.2, renk, { bold: true, mw: 0.94 }),
    kutu('line', 0.5, 0.53, 0.96, 0.018, C.siyah),
    e(ikon, 0.19, 0.76, 0.36),
    t(haber, 'lora', 0.65, 0.75, 0.085, C.siyah, { mw: 0.6 }),
  ];
}

/** Film afişi. */
export function film(ustYazi: string, ad: string, slogan: string, ikon: string, renk: string = C.cam): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.96, 0.96, renk),
    t(ustYazi, 'cinzel', 0.5, 0.1, 0.07, C.limon, { bold: true, mw: 0.84 }),
    e(ikon, 0.5, 0.4, 0.44),
    e('glowing-star', 0.14, 0.34, 0.14),
    e('glowing-star', 0.86, 0.46, 0.11),
    t(ad, 'limelight', 0.5, 0.72, 0.18, C.beyaz, { mw: 0.88 }),
    t(slogan, 'inter', 0.5, 0.88, 0.065, C.beyaz, { mw: 0.86 }),
  ];
}

/** Yetmişler yayları. */
export function retro(ust: string, baslik: string, renkler: [string, string, string], font = 'shrikhand', ikon?: string): Layer[] {
  const base = 0.62;
  return [
    kutu('arc', 0.5, base - 0.27, 0.8, 0.54, renkler[0]),
    kutu('arc', 0.5, base - 0.2, 0.6, 0.4, renkler[1]),
    kutu('arc', 0.5, base - 0.13, 0.4, 0.26, renkler[2]),
    ...(ikon ? [e(ikon, 0.5, base - 0.07, 0.15)] : []),
    t(baslik, font, 0.5, 0.76, 0.19, renkler[0], { mw: 0.92 }),
    t(ust, 'josefin-sans', 0.5, 0.92, 0.075, C.siyah, { bold: true, mw: 0.86 }),
  ];
}

/** Dilimli gün batımı. */
export function gunBatimi(baslik: string, alt: string, renk: string, yazi: string = C.siyah, ikon?: string): Layer[] {
  return [
    kutu('sunset', 0.5, 0.31, 0.56, 0.5, renk),
    ...(ikon ? [e(ikon, 0.22, 0.46, 0.24), e(ikon, 0.78, 0.46, 0.24)] : []),
    t(baslik, 'righteous', 0.5, 0.71, 0.19, yazi, { mw: 0.92 }),
    t(alt, 'josefin-sans', 0.5, 0.9, 0.08, yazi, { bold: true, mw: 0.86 }),
  ];
}

/** Üç dilimli pasta grafik; dilimler: [ad, renk]. İlk iki dilimin payı çizimden gelir. */
export function pasta(baslik: string, dilimler: [[string, string], [string, string], [string, string]], paylar: [number, number] = [65, 35]): Layer[] {
  const [a, b, c] = dilimler;
  return [
    t(baslik, 'archivo-black', 0.5, 0.12, 0.11, C.siyah, { mw: 0.92 }),
    kutu('circle', 0.24, 0.6, 0.4, 0.6, c[1]),
    kutu(`pie-${paylar[0]}`, 0.24, 0.6, 0.4, 0.6, b[1]),
    kutu(`pie-${paylar[1]}`, 0.24, 0.6, 0.4, 0.6, a[1]),
    ...[[a, paylar[1]], [b, paylar[0] - paylar[1]], [c, 100 - paylar[0]]].flatMap((item, j) => {
      const [[ad, renk], pay] = item as [[string, string], number];
      const y = 0.4 + j * 0.2;
      return [kutu('rounded', 0.52, y, 0.06, 0.09, renk), t(`%${pay} ${ad}`, 'nunito', 0.775, y, 0.105, C.siyah, { bold: true, mw: 0.43 })];
    }),
  ];
}

/** İbreli gösterge; oran 0–1. */
export function gosterge(baslik: string, oran: number, solAd: string, sagAd: string, sonuc: string, renk: string): Layer[] {
  const cx = 0.5;
  const cy = 0.67;
  const angle = Math.PI * (1 + Math.max(0.04, Math.min(0.96, oran)));
  const length = 0.34;
  const deg = (Math.atan2(Math.sin(angle), Math.cos(angle)) * 180) / Math.PI;
  return [
    t(baslik, 'archivo-black', 0.5, 0.11, 0.11, C.siyah, { mw: 0.92 }),
    kutu('gauge', cx, cy - 0.2, 0.66, 0.5, renk),
    kutu('line', cx + (Math.cos(angle) * length) / 3, cy + (Math.sin(angle) * length) / 2, (length / 1.5) * 1, 0.09, C.siyah, Math.round(deg)),
    kutu('circle', cx, cy, 0.07, 0.105, C.siyah),
    t(solAd, 'nunito', 0.14, 0.76, 0.095, C.koyuGri, { bold: true, mw: 0.26 }),
    t(sagAd, 'nunito', 0.86, 0.76, 0.095, C.koyuGri, { bold: true, mw: 0.26 }),
    t(sonuc, 'caveat-brush', 0.5, 0.89, 0.15, renk, { mw: 0.92 }),
  ];
}

/** Pil durumu. */
export function pil(baslik: string, yuzde: number, alt: string, renk: string, ikon: string): Layer[] {
  const full = 0.6 * Math.max(0.03, yuzde / 100);
  return [
    t(baslik, 'unbounded', 0.5, 0.14, 0.095, C.siyah, { bold: true, mw: 0.9 }),
    kutu('rounded', 0.16 + full / 2, 0.46, full, 0.24, renk),
    kutu('battery', 0.5, 0.46, 0.76, 0.36, C.siyah),
    t(`%${yuzde}`, 'unbounded', 0.38, 0.75, 0.14, renk, { bold: true, mw: 0.4 }),
    e(ikon, 0.72, 0.74, 0.26),
    t(alt, 'nunito', 0.5, 0.92, 0.08, C.koyuGri, { bold: true, mw: 0.9 }),
  ];
}

/** Dev puan: "+1000 aura". */
export function puan(sayi: string, birim: string, sebep: string, renk: string, ikon: string): Layer[] {
  return [
    kutu('halftone', 0.5, 0.42, 0.94, 0.56, C.acikGri),
    t(sayi, 'dela-gothic-one', 0.5, 0.4, 0.36, renk, { fx: 'shadow', fxColor: C.siyah, mw: 0.74 }),
    t(birim, 'unbounded', 0.5, 0.68, 0.12, C.siyah, { bold: true, mw: 0.8 }),
    t(sebep, 'caveat', 0.5, 0.88, 0.13, C.siyah, { bold: true, mw: 0.9 }),
    e(ikon, 0.1, 0.18, 0.22, -12),
    e(ikon, 0.9, 0.62, 0.2, 12),
  ];
}

/** Elle çizilmiş halka ve okla vurgulanan söz. */
export function vurgu(ust: string, vurgulu: string, alt: string, renk: string, ikon: string): Layer[] {
  return [
    t(ust, 'patrick-hand', 0.46, 0.18, 0.14, C.siyah, { mw: 0.8 }),
    t(vurgulu, 'caveat-brush', 0.5, 0.49, 0.24, C.siyah, { mw: 0.62 }),
    kutu('scribble', 0.5, 0.5, 0.8, 0.38, renk),
    t(alt, 'patrick-hand', 0.43, 0.86, 0.12, C.siyah, { mw: 0.66 }),
    kutu('arrow', 0.88, 0.77, 0.14, 0.14, renk, -150),
    e(ikon, 0.9, 0.16, 0.22, 10),
  ];
}

/** Yırtık kâğıt bandı. */
export function yirtik(ust: string, baslik: string, alt: string, renk: string, font = 'archivo-black'): Layer[] {
  return [
    t(ust, 'caveat', 0.5, 0.12, 0.13, C.siyah, { bold: true, mw: 0.9 }),
    kutu('torn', 0.5, 0.5, 0.96, 0.5, renk, -2),
    t(baslik, font, 0.5, 0.5, 0.2, C.beyaz, { r: -2, mw: 0.86 }),
    t(alt, 'caveat', 0.5, 0.88, 0.13, C.siyah, { bold: true, mw: 0.9 }),
  ];
}

/** Klavye tuşlarıyla yazılan kısayol. */
export function tuslar(ust: string, dizi: string[], alt: string, renk: string = C.cam): Layer[] {
  const keys = dizi.slice(0, 5);
  const widths = keys.map((key) => Math.max(0.15, key.length * 0.062 + 0.07));
  const gap = 0.025;
  const total = widths.reduce((n, w) => n + w, 0) + gap * (keys.length - 1);
  const scale = Math.min(1, 0.94 / total);
  let x = 0.5 - (total * scale) / 2;
  return [
    t(ust, 'inter', 0.5, 0.18, 0.1, C.siyah, { bold: true, mw: 0.9 }),
    ...keys.flatMap((key, j) => {
      const w = widths[j] * scale;
      const cx = x + w / 2;
      x += w + gap * scale;
      return [
        kutu('rounded', cx, 0.52, w, 0.26 * scale, renk),
        t(key, 'jetbrains-mono', cx, 0.51, 0.11 * scale, C.beyaz, { bold: true, mw: Math.max(0.1, w - 0.03) }),
      ];
    }),
    t(alt, 'caveat', 0.5, 0.82, 0.14, C.siyah, { bold: true, mw: 0.9 }),
  ];
}

/** İki sözcüğü ortak harften kesiştiren bulmaca; ortak harf yoksa alt alta kutular. */
export function bulmaca(yatay: string, dikey: string, renk: string, ikinci: string): Layer[] {
  const letters = (word: string) => Array.from(upper(word).replace(/\s+/g, '')).slice(0, 7);
  const a = letters(yatay);
  const b = letters(dikey);
  let cross: [number, number] | null = null;
  for (let x = 0; x < a.length && !cross; x += 1) {
    const y = b.indexOf(a[x]);
    if (y >= 0) cross = [x, y];
  }
  const [ax, by] = cross ?? [0, -1];
  const rows = cross ? b.length : b.length + 1;
  const cols = Math.max(a.length, cross ? ax + 1 : b.length);
  const row = cross ? by : 0;
  const size = Math.min(0.2, 0.94 / rows, (0.92 * 1.5) / cols);
  const step = size / 1.5;
  const x0 = 0.5 - (step * (cols - 1)) / 2;
  const y0 = 0.5 - (size * (rows - 1)) / 2;
  const cell = (letter: string, x: number, y: number, color: string) => [
    kutu('rounded', x0 + x * step, y0 + y * size, step * 0.92, size * 0.92, color),
    t(letter, 'baloo-2', x0 + x * step, y0 + y * size, size * 0.68, C.beyaz, { bold: true }),
  ];
  return [
    ...a.flatMap((letter, x) => cell(letter, x, row, renk)),
    ...b.flatMap((letter, y) => (cross && y === by ? [] : cell(letter, cross ? ax : y, cross ? y : 1, ikinci))),
  ];
}

/** Kelime avı: sekiz harflik satırlar; gizli sözcüğün yeri [satır, başlangıç, uzunluk]. */
export function kelimeAvi(baslik: string, satirlar: string[], bulunan: [number, number, number][], renk: string): Layer[] {
  const s = 0.11;
  const rows = satirlar.slice(0, 5);
  const width = monoWidth(15, s);
  return [
    t(baslik, 'archivo-black', 0.5, 0.1, 0.09, C.siyah, { mw: 0.92 }),
    ...bulunan.slice(0, 3).map(([r, from, len]) => {
      const w = monoWidth(len * 2 - 1, s) + 0.03;
      const left = 0.5 - width / 2 + monoWidth(from * 2, s) - 0.015;
      return kutu('pill', left + w / 2, 0.28 + r * 0.15, w, 0.13, renk);
    }),
    ...rows.map((row, r) => t(Array.from(upper(row)).slice(0, 8).join(' '), 'space-mono', 0.5, 0.28 + r * 0.15, s, C.siyah, { bold: true })),
  ];
}

const MORS: Record<string, string> = {
  A: '·−', B: '−···', C: '−·−·', Ç: '−·−··', D: '−··', E: '·', F: '··−·', G: '−−·', Ğ: '−−·−·', H: '····', I: '··', İ: '·−··−', J: '·−−−', K: '−·−', L: '·−··',
  M: '−−', N: '−·', O: '−−−', Ö: '−−−·', P: '·−−·', Q: '−−·−', R: '·−·', S: '···', Ş: '·−−··', T: '−', U: '··−', Ü: '··−−', V: '···−', W: '·−−', X: '−··−', Y: '−·−−', Z: '−−··',
};

/** İsim ve altında mors alfabesi karşılığı: nokta daire, çizgi hap şeklinde. */
export function mors(ad: string, alt: string, renk: string): Layer[] {
  // Katman sınırı: isimden sığan kadar harf alınır.
  let room = 27;
  const letters = Array.from(upper(ad).replace(/\s+/g, '')).slice(0, 6).filter((letter) => {
    room -= (MORS[letter]?.length ?? 0) + 1;
    return room >= 0;
  });
  const step = 0.94 / Math.max(3, letters.length);
  const x0 = 0.5 - (step * (letters.length - 1)) / 2;
  const w = Math.min(0.11, step * 0.66);
  return [
    ...letters.flatMap((letter, j) => {
      const x = x0 + step * j;
      return [
        t(letter, 'archivo-black', x, 0.2, 0.2, renk, { mw: step - 0.02 }),
        ...Array.from(MORS[letter] ?? '').map((mark, n) => (mark === '·'
          ? kutu('circle', x, 0.4 + n * 0.09, 0.047, 0.07, C.siyah)
          : kutu('pill', x, 0.4 + n * 0.09, w, 0.052, C.siyah))),
      ];
    }),
    t(alt, 'caveat', 0.5, 0.9, 0.13, C.siyah, { bold: true, mw: 0.9 }),
  ];
}

const ASCII: Record<string, string> = { Ç: 'C', Ğ: 'G', İ: 'I', Ö: 'O', Ş: 'S', Ü: 'U' };

/** İsmin harfleri ikilik sayılarla. */
export function ikilik(ad: string, ust: string, renk: string): Layer[] {
  const letters = Array.from(upper(ad).replace(/\s+/g, '')).slice(0, 5);
  const lines = letters.map((l) => `${l}  ${(ASCII[l] ?? l).charCodeAt(0).toString(2).padStart(8, '0').slice(-8)}`);
  return [
    t(ust, 'jetbrains-mono', 0.5, 0.12, 0.09, C.siyah, { bold: true, mw: 0.9 }),
    t(lines.join('\n'), 'jetbrains-mono', 0.5, 0.57, 0.1, renk, { bold: true, mw: 0.84 }),
  ];
}

/** Süs barkod ve altında yazı (okutulmaz). */
export function barkod(ust: string, no: string, alt: string, renk: string = C.siyah): Layer[] {
  return [
    t(ust, 'archivo-black', 0.5, 0.15, 0.13, renk, { mw: 0.9 }),
    kutu('barcode', 0.5, 0.47, 0.82, 0.38, C.siyah),
    t(no, 'space-mono', 0.5, 0.74, 0.09, C.siyah, { mw: 0.82 }),
    t(alt, 'caveat', 0.5, 0.89, 0.13, renk, { bold: true, mw: 0.9 }),
  ];
}

/** İki isim arasında kalp atışı. */
export function nabiz(sol: string, sag: string, alt: string, renk: string = C.kirmizi): Layer[] {
  return [
    t(sol, 'dancing-script', 0.25, 0.2, 0.18, C.siyah, { bold: true, mw: 0.42 }),
    t(sag, 'dancing-script', 0.75, 0.2, 0.18, C.siyah, { bold: true, mw: 0.42 }),
    kutu('pulse', 0.5, 0.52, 0.96, 0.4, renk),
    e('red-heart', 0.5, 0.18, 0.16),
    t(alt, 'josefin-sans', 0.5, 0.86, 0.09, C.siyah, { bold: true, mw: 0.9 }),
  ];
}

/** Koordinatla "tam burada". */
export function koordinat(ust: string, enlem: string, boylam: string, yer: string, alt: string, renk: string): Layer[] {
  return [
    t(ust, 'caveat', 0.5, 0.1, 0.12, C.siyah, { bold: true, mw: 0.9 }),
    i('map-pin', 0.5, 0.27, 0.2, renk),
    t(`${enlem}\n${boylam}`, 'space-mono', 0.5, 0.52, 0.11, C.siyah, { bold: true, mw: 0.86 }),
    t(yer, 'archivo-black', 0.5, 0.74, 0.11, renk, { mw: 0.9 }),
    t(alt, 'josefin-sans', 0.5, 0.9, 0.075, C.gri, { bold: true, mw: 0.86 }),
  ];
}

/** Gece göğünde takımyıldız. */
export function gokyuzu(ust: string, ad: string, alt: string, renk: string = C.lacivert): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.96, 0.96, renk),
    t(ust, 'josefin-sans', 0.5, 0.12, 0.075, C.beyaz, { bold: true, mw: 0.86 }),
    kutu('constellation', 0.5, 0.41, 0.76, 0.4, C.limon),
    i('star-four', 0.12, 0.3, 0.09, C.beyaz),
    i('star-four', 0.88, 0.55, 0.07, C.beyaz),
    t(ad, 'great-vibes', 0.5, 0.72, 0.2, C.beyaz, { mw: 0.86 }),
    t(alt, 'josefin-sans', 0.5, 0.89, 0.065, C.limon, { mw: 0.86 }),
  ];
}

/** Anlık fotoğraf kartları; `adet` 1 ya da 2. */
export function polaroid(adet: 1 | 2, yazi: string, yan?: string, ikon = 'sparkles'): Layer[] {
  const card = (n: number, x: number, r: number) => [
    kutu('band', x, 0.5, 0.44, 0.9, C.sis, r),
    foto(n, x, 0.44, 0.62, { r }),
  ];
  if (adet === 2) {
    return [...card(0, 0.27, -5), ...card(1, 0.73, 5), t(yazi, 'caveat', 0.27, 0.85, 0.1, C.siyah, { bold: true, r: -5, mw: 0.38 }), t(yan ?? yazi, 'caveat', 0.73, 0.85, 0.1, C.siyah, { bold: true, r: 5, mw: 0.38 }), e(ikon, 0.5, 0.12, 0.18)];
  }
  return [
    ...card(0, 0.28, -4),
    t(yazi, 'caveat', 0.28, 0.85, 0.1, C.siyah, { bold: true, r: -4, mw: 0.38 }),
    t(yan ?? '', 'caveat-brush', 0.76, 0.46, 0.17, C.siyah, { mw: 0.42 }),
    e(ikon, 0.78, 0.78, 0.24, 8),
  ].filter((l) => l.kind !== 'text' || l.text);
}

/** Dergi kapağı: solda fotoğraf, sağda manşetler. */
export function dergi(ad: string, manset: string, satirlar: string[], renk: string): Layer[] {
  return [
    foto(0, 0.3, 0.57, 0.8, { crop: 0.95 }),
    t(ad, 'abril-fatface', 0.5, 0.12, 0.2, renk, { mw: 0.94 }),
    t(manset, 'oswald', 0.78, 0.4, 0.13, C.siyah, { bold: true, mw: 0.4 }),
    kutu('line', 0.78, 0.54, 0.3, 0.025, renk),
    ...satirlar.slice(0, 3).map((s, j) => t(s, 'inter', 0.78, 0.65 + j * 0.12, 0.08, C.siyah, { bold: j === 0, mw: 0.42 })),
  ];
}

/** Koleksiyon kartı: fotoğraf, isim ve güçler. */
export function koleksiyon(ad: string, unvan: string, stats: [string, string][], renk: string, ikon = 'glowing-star'): Layer[] {
  return [
    kutu('rounded', 0.5, 0.5, 0.96, 0.96, renk),
    kutu('rounded', 0.5, 0.5, 0.9, 0.86, C.sis),
    foto(0, 0.26, 0.5, 0.68, { shape: 'rounded' }),
    t(ad, 'bungee', 0.72, 0.22, 0.13, renk, { mw: 0.42 }),
    t(unvan, 'inter', 0.72, 0.36, 0.075, C.siyah, { bold: true, mw: 0.42 }),
    ...stats.slice(0, 3).map(([a, b], j) => t(`${a} ${b}`, 'vt323', 0.72, 0.53 + j * 0.12, 0.11, C.siyah, { mw: 0.42 })),
    e(ikon, 0.9, 0.84, 0.18),
  ];
}

/** Süs deseni üstünde yuvarlak rozet. */
export function rozet(ust: string, orta: string, alt: string, renk: string, simge: string): Layer[] {
  return [
    desen('ph', simge, renk, 0.22, 0.2),
    kutu('sunburst', 0.5, 0.5, 0.68, 1.02, C.sari),
    kutu('circle', 0.5, 0.5, 0.52, 0.78, renk),
    kutu('dotted-ring', 0.5, 0.5, 0.47, 0.705, C.beyaz),
    t(ust, 'oswald', 0.5, 0.3, 0.085, C.beyaz, { bold: true, mw: 0.32 }),
    t(orta, 'dela-gothic-one', 0.5, 0.5, 0.17, C.beyaz, { mw: 0.42 }),
    t(alt, 'oswald', 0.5, 0.69, 0.075, C.limon, { bold: true, mw: 0.34 }),
  ];
}

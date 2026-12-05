// Takvimli şablonlar: ay ya da bütün yıl takvimi, işaretli günlerle. Takvim tek bir şekildir; müşteri
// seçince araç çubuğundaki "Takvim" ile ayı, yılı ve günleri değiştirir (`lib/tasarim/takvim.ts`).
import type { Layer } from '../model';
import { CAL_WIDE, CalMark, monthCal, nthWeekday, upcomingYear, yearCal } from '../takvim';
import { C, Template, e, foto, group, k, t } from './araclar';

type Item = Omit<Template, 'grup' | 'id'>;

/** Bu ay (şablon açıldığı gün). */
function thisMonth(): [number, number] {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1];
}
/** Gelecek yılın takvimi aralıkta, bu yılınki diğer aylarda. */
const calendarYear = () => { const now = new Date(); return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear(); };

/** Aylık takvim şekli. */
const ay = (year: number, month: number, mark: CalMark, days: number[], x: number, y: number, s: number, color: string): Layer =>
  k(monthCal(year, month, mark, days), x, y, s, color, CAL_WIDE.ay);
const yil = (mark: CalMark, days: number[], x: number, y: number, s: number, color: string): Layer =>
  k(yearCal(calendarYear(), mark, days), x, y, s, color, CAL_WIDE.yil);

/** Solda yazılar, sağda takvim. */
function yanTakvim(cal: Layer, ust: Layer[], sus?: string): Layer[] {
  return [cal, ...ust, ...(sus ? [e(sus, 0.16, 0.16, 0.18, -10)] : [])];
}

const liste: Item[] = [
  { ad: 'Bizim günümüz', etiket: 'sevgili tanışma yıl dönümü tarih', ornek: ['Elif', 'Can'], make: () => {
    const [y, m] = thisMonth();
    return yanTakvim(ay(y, m, 'kalp', [14], 0.64, 0.5, 0.9, C.kirmizi), [
      t('{ad}\n&\n{es}', 'great-vibes', 0.15, 0.46, 0.13, C.kirmizi, { mw: 0.27 }),
      t('bizim günümüz', 'caveat', 0.15, 0.86, 0.1, C.gri, { bold: true, mw: 0.27 }),
    ]);
  } },
  { ad: 'Sevgililer Günü takvimi', etiket: '14 şubat sevgililer günü', make: () => yanTakvim(ay(upcomingYear(2), 2, 'kalp', [14], 0.64, 0.5, 0.9, C.pembe), [
    t('14', 'luckiest-guy', 0.15, 0.36, 0.26, C.pembe), t('ŞUBAT', 'oswald', 0.15, 0.6, 0.1, C.siyah, { bold: true }),
    t('seninle', 'great-vibes', 0.15, 0.8, 0.12, C.kirmizi, { mw: 0.27 }),
  ]) },
  { ad: 'Doğum günü takvimi', etiket: 'doğum günü tarih', ornek: ['Ece'], make: () => {
    const [y, m] = thisMonth();
    return [
      ay(y, m, 'yildiz', [21], 0.36, 0.5, 0.9, C.mor),
      e('birthday-cake', 0.84, 0.3, 0.26),
      t('{ad}', 'pacifico', 0.84, 0.6, 0.15, C.mor, { mw: 0.28 }), t('günün kutlu olsun', 'caveat', 0.84, 0.82, 0.1, C.gri, { bold: true, mw: 0.28 }),
    ];
  } },
  { ad: 'Evlilik yıl dönümü', etiket: 'evlilik düğün nikâh tarih', ornek: ['Ayşe', 'Mehmet'], make: () => {
    const [y, m] = thisMonth();
    return yanTakvim(ay(y, m, 'kalp', [9], 0.64, 0.5, 0.9, C.bordo), [
      e('ring', 0.15, 0.2, 0.18), t('{ad}\n&\n{es}', 'great-vibes', 0.15, 0.52, 0.11, C.bordo, { mw: 0.27 }),
      t('evet dediğimiz gün', 'caveat', 0.15, 0.85, 0.08, C.gri, { bold: true, mw: 0.27 }),
    ]);
  } },
  { ad: 'Özel günlerimiz', etiket: 'yıllık takvim özel gün', make: () => [yil('kalp', [214, 523, 1009], 0.5, 0.5, 0.97, C.lacivert)] },
  { ad: 'Yıllık takvim', etiket: 'yıllık takvim sade ofis', make: () => [yil('daire', [], 0.5, 0.5, 0.97, C.siyah)] },
  { ad: 'Ailemizin doğum günleri', etiket: 'aile doğum günü yıllık', make: () => [yil('yildiz', [117, 412, 730, 1105], 0.5, 0.5, 0.97, C.turuncu)] },
  { ad: 'Fotoğraflı takvim', etiket: 'fotoğraf takvim', make: () => {
    const [y, m] = thisMonth();
    return [foto(0, 0.21, 0.5, 0.62, { shape: 'rounded' }), ay(y, m, 'kalp', [], 0.7, 0.5, 0.78, C.mavi)];
  } },
  { ad: 'Maaş günü', etiket: 'maaş ofis komik para', make: () => {
    const [y, m] = thisMonth();
    return [
      ay(y, m, 'yildiz', [15], 0.36, 0.5, 0.9, C.yesil),
      e('money-bag', 0.85, 0.32, 0.28), t('ayın en\ngüzel günü', 'caveat', 0.85, 0.72, 0.11, C.yesil, { bold: true, mw: 0.27 }),
    ];
  } },
  { ad: 'Hoş geldin bebek', etiket: 'bebek doğum tarih', ornek: ['Ada'], make: () => {
    const [y, m] = thisMonth();
    return yanTakvim(ay(y, m, 'daire', [3], 0.64, 0.5, 0.9, C.gok), [
      e('baby-bottle', 0.15, 0.24, 0.2, -10), t('Hoş geldin', 'pacifico', 0.15, 0.5, 0.1, C.gok, { mw: 0.27 }),
      t('{ad}', 'luckiest-guy', 0.15, 0.74, 0.14, C.lacivert, { mw: 0.27 }),
    ]);
  } },
  { ad: 'Nöbet takvimim', etiket: 'nöbet doktor hemşire vardiya', make: () => {
    const [y, m] = thisMonth();
    return yanTakvim(ay(y, m, 'daire', [2, 9, 16, 23, 30], 0.64, 0.5, 0.9, C.turkuaz), [
      e('stethoscope', 0.15, 0.3, 0.24), t('NÖBET', 'anton', 0.15, 0.6, 0.12, C.turkuaz),
      t('günlerim', 'caveat', 0.15, 0.8, 0.1, C.gri, { bold: true }),
    ]);
  } },
  { ad: 'Tatile kaç gün kaldı', etiket: 'tatil geri sayım yaz', make: () => {
    const [y, m] = thisMonth();
    return [
      ay(y, m, 'daire', [27, 28], 0.36, 0.5, 0.9, C.turuncu),
      e('beach-with-umbrella', 0.85, 0.3, 0.28), t('tatile\nsayıyorum', 'caveat', 0.85, 0.72, 0.11, C.turuncu, { bold: true, mw: 0.27 }),
    ];
  } },
  { ad: 'Anneler Günü takvimi', etiket: 'anneler günü mayıs', make: () => {
    const y = upcomingYear(5);
    return yanTakvim(ay(y, 5, 'kalp', [nthWeekday(y, 5, 6, 2)], 0.64, 0.5, 0.9, C.pembe), [
      e('bouquet', 0.15, 0.26, 0.24), t('Anneler\nGünü', 'great-vibes', 0.15, 0.6, 0.13, C.pembe, { mw: 0.27 }),
    ]);
  } },
  { ad: 'Babalar Günü takvimi', etiket: 'babalar günü haziran', make: () => {
    const y = upcomingYear(6);
    return yanTakvim(ay(y, 6, 'yildiz', [nthWeekday(y, 6, 6, 3)], 0.64, 0.5, 0.9, C.lacivert), [
      e('necktie', 0.15, 0.26, 0.24), t('Babalar\nGünü', 'oswald', 0.15, 0.6, 0.11, C.lacivert, { bold: true, mw: 0.27 }),
    ]);
  } },
  { ad: 'Sınav günleri', etiket: 'sınav okul öğrenci', make: () => {
    const [y, m] = thisMonth();
    return [
      ay(y, m, 'daire', [12, 19], 0.36, 0.5, 0.9, C.kirmizi),
      e('books', 0.85, 0.3, 0.26), t('sınav\ngünleri', 'caveat-brush', 0.85, 0.72, 0.12, C.kirmizi, { mw: 0.27 }),
    ];
  } },
];

export const takvim: Template[] = group('Takvim', 'tkv', liste);

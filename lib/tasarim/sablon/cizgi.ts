// Çizgi dostlar: kedi ile fare kovalamacası, köpek, ayıcık, tilki. Hepsi sitenin kendi çizimleri; bilinen
// çizgi film karakterleri (ad, görünüş, logo) telif ve marka hakkı nedeniyle kullanılmaz.
import { C, Template, desen, e, group, k, t } from './araclar';
import { ikiSatir, liste, uyari, yanCizim } from './kalip';
import { ikiPanel, kimse, kutu, sohbet } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });

const liste_: Item[] = [
  { ad: 'Bitmeyen kovalamaca', etiket: 'kedi fare kovalamaca', make: () => [
    t('Bitmeyen kovalamaca', 'luckiest-guy', 0.5, 0.18, 0.14, C.turuncu, { mw: 0.9 }),
    e('mouse', 0.16, 0.7, 0.26, -6), k('dashed-line', 0.36, 0.7, 0.03, C.acikGri, 8), e('cat', 0.66, 0.64, 0.46, -4),
    k('dashed-line', 0.92, 0.6, 0.03, C.acikGri, 3),
  ] },
  { ad: 'Biz kedi ile fare', etiket: 'sevgili kardeş kavga', ornek: ['Elif', 'Can'], make: () => [
    t('{ad}', 'pacifico', 0.22, 0.24, 0.15, C.turuncu, { mw: 0.36 }), e('cat-face', 0.22, 0.58, 0.32),
    t('&', 'luckiest-guy', 0.5, 0.48, 0.2, C.siyah),
    t('{es}', 'pacifico', 0.78, 0.24, 0.15, C.gri, { mw: 0.36 }), e('mouse-face', 0.78, 0.58, 0.32),
    t('kavga ederiz ama ayrılmayız', 'caveat', 0.5, 0.9, 0.12, C.siyah, { bold: true, mw: 0.9 }),
  ] },
  { ad: 'Kardeş kavgası', etiket: 'kardeş abla abi', make: () => ikiPanel(['ABLA', 'cat-face', 'her şeyi bilir'], ['KARDEŞ', 'mouse-face', 'her şeyi yapar'], C.turuncu, C.gri) },
  { ad: 'Peynir nerede', etiket: 'fare peynir', make: () => [
    e('mouse', 0.18, 0.62, 0.42), e('cheese-wedge', 0.44, 0.26, 0.2, 12),
    t('Peynir', 'luckiest-guy', 0.7, 0.36, 0.2, C.sari, { mw: 0.5, fx: 'outline', fxColor: C.kahve }),
    t('nerede?', 'caveat-brush', 0.7, 0.66, 0.2, C.kahve, { mw: 0.5 }),
  ] },
  { ad: 'Kedi numara yapıyor', etiket: 'uyarı kedi uyku', make: () => uyari('DİKKAT', ['KEDİ', 'UYUMUYOR', 'NUMARA YAPIYOR'], 'cat', C.turuncu) },
  { ad: 'Kedinin planı', etiket: 'liste kedi', make: () => liste('Kedinin planı', [['Fareyi bul', true], ['Kovala', true], ['Yakala', false], ['Uyu', true]], C.turuncu, 'cat-face') },
  { ad: 'Kedi uyuyor mu', etiket: 'sohbet fare kedi', make: () => sohbet([['Peynir var mı?', false], ['Var ama kedi de var', true], ['Kedi uyuyor mu?', false], ['Sana öyle diyor', true]], C.turuncu, 'mouse-face') },
  { ad: 'Köpek ve kedi', etiket: 'köpek kedi fark', make: () => ikiPanel(['KÖPEK', 'dog-face', 'seni hep sever'], ['KEDİ', 'cat-face', 'izin verirse'], C.kahve, C.turuncu) },
  { ad: 'Ayıcık sarılması', etiket: 'ayı sarılma sevgi', make: () => [
    e('teddy-bear', 0.2, 0.52, 0.52),
    t('Ayıcık', 'pacifico', 0.64, 0.28, 0.16, C.kahve), t('SARILMASI', 'luckiest-guy', 0.64, 0.54, 0.16, C.kirmizi, { mw: 0.56 }),
    t('bedava', 'caveat', 0.64, 0.8, 0.15, C.gri, { bold: true }),
  ] },
  { ad: 'Tavşan hızı', etiket: 'tavşan hızlı', make: () => kimse('Hafta sonu planı yapılınca', 'tavşan hızındayım', 'rabbit', C.pembe) },
  { ad: 'Vak vak sakin ol', etiket: 'ördek sakin', make: () => yanCizim('duck', [
    ['vak vak', cav(C.turuncu), 0.16], ['SAKİN OL', { font: 'bebas-neue', color: C.siyah }, 0.28], ['her şey yolunda', cav(C.gri), 0.13],
  ]) },
  { ad: 'Kurnaz tilki', etiket: 'tilki isim', ornek: ['Deniz'], make: () => yanCizim('fox', [
    ['kurnaz', cav(C.turuncu), 0.16], ['TİLKİ', { font: 'luckiest-guy', color: C.turuncu }, 0.3], ['{ad}', pac(C.siyah), 0.16],
  ]) },
  { ad: 'Pati izleri', etiket: 'pati desen isim', ornek: ['Mia'], make: () => [
    desen('fl', 'paw-prints', C.kahve, 0.3, 0.2), kutu('rounded', 0.5, 0.5, 0.6, 0.4, C.beyaz),
    t('{ad}', 'pacifico', 0.5, 0.5, 0.22, C.kahve, { mw: 0.54 }),
  ] },
  { ad: 'Fare ile fil', etiket: 'fil fare dost', make: () => ikiSatir('boyumuz farklı', 'KALBİMİZ AYNI', cav(C.gri), { font: 'luckiest-guy', color: C.mor }, ['elephant', 'mouse']) },
];

export const cizgi: Template[] = group('Çizgi dostlar', 'czg', liste_);

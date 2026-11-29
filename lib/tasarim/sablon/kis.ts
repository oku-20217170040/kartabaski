// Kış koleksiyonu: soğuk hava, çay kahve keyfi ve fotoğraflı kış düzenleri. Kutlama ya da yıl teması yoktur.
import { C, Template, e, foto, group, i, k, t } from './araclar';
import {
  barlar, bildirim, dergi, film, fis, gazete, gosterge, gunBatimi, polaroid, retro, takvim, vurgu,
} from './kalip2';
import { afis, cerceve, desenliSoz, muhur, uyari, yanCizim, yukleniyor } from './kalip';

type Item = Omit<Template, 'grup' | 'id'>;
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });
const KAR = 'snowflake';
const CAY = 'hot-beverage';

const liste: Item[] = [
  { ad: 'Kış geldi', etiket: 'kış çay', make: () => afis(['kış', pac(C.mavi), 0.22], ['GELDİ', { font: 'bungee', color: C.lacivert }, 0.3], ['çayı koy', cav(C.koyu), 0.17], [[KAR, 0.1, 0.3, 0.24], [CAY, 0.9, 0.68, 0.3]]) },
  { ad: 'Sıcak mola', etiket: 'kahve çay mola', make: () => vurgu('soğuk havaya', 'SICAK MOLA', 'bir yudum daha', C.kahve, CAY) },
  { ad: 'Battaniye modu', etiket: 'yükleniyor battaniye', make: () => yukleniyor('BATTANİYE MODU', 100, 'dışarı çıkılmaz', C.bordo, CAY) },
  { ad: 'Çay saati yaprağı', etiket: 'takvim çay', make: () => takvim('OCAK', '17', 'çay saati hiç bitmez', C.koyu, 'teacup-without-handle') },
  { ad: 'Kış durumu', etiket: 'can barı komik', make: () => barlar('KIŞ DURUMU', [['ÜŞÜME', 99, C.mavi], ['ÇAY', 100, C.kahve], ['BATTANİYE', 90, C.bordo], ['DIŞARI', 5, C.yesil]]) },
  { ad: 'Kış bildirimi', etiket: 'bildirim hava', make: () => bildirim('07:30', [{ ikon: KAR, renk: C.mavi, baslik: 'Hava', metin: 'Dışarısı buz gibi' }, { ikon: CAY, renk: C.kahve, baslik: 'Kupan', metin: 'İçerisi sıcacık' }]) },
  { ad: 'Kış gün batımı', etiket: 'retro kış', make: () => gunBatimi('KIŞ MOLASI', 'sıcak bir şeyler al', C.mavi, C.lacivert, KAR) },
  { ad: 'Retro kış', etiket: 'retro', make: () => retro('soğuk günler', 'SICAK KUPA', [C.mavi, C.gok, C.lacivert], 'shrikhand', KAR) },
  {
    ad: 'İlmek deseni', etiket: 'klasik desen kazak', ornek: ['Elif'],
    make: () => [
      k('zigzag', 0.5, 0.1, 0.12, C.lacivert, 11), k('dots', 0.5, 0.24, 0.07, C.mavi, 19),
      t('{ad}', 'great-vibes', 0.5, 0.48, 0.3, C.lacivert, { mw: 0.7 }), t('KIŞ KEYFİ', 'oswald', 0.5, 0.67, 0.12, C.mavi, { bold: true }),
      k('dots', 0.5, 0.79, 0.07, C.mavi, 19), k('zigzag', 0.5, 0.92, 0.12, C.lacivert, 11),
      i(KAR, 0.09, 0.5, 0.22, C.mavi), i(KAR, 0.91, 0.5, 0.22, C.mavi),
    ],
  },
  { ad: 'Salep molası', etiket: 'salep tarçın', ornek: ['Ece'], make: () => cerceve('frame', C.kahve, [['{ad} için', cav(C.siyah), 0.15], ['sıcacık salep', pac(C.kahve), 0.23], ['üstüne tarçın', cav(C.koyu), 0.14]], CAY) },
  { ad: 'Kar tanesi isim', etiket: 'isim kar', ornek: ['Selin'], make: () => desenliSoz('snowflake', C.buz, '{ad}', { font: 'great-vibes', color: C.lacivert }, 'kış kupası') },
  { ad: 'Üşüme uyarısı', etiket: 'uyarı komik', make: () => uyari('DİKKAT: ÜŞÜYORUM', ['çayım gelmeden', 'konuşmayın'], 'cold-face', C.buz) },
  { ad: 'Üşüme göstergesi', etiket: 'gösterge komik', make: () => gosterge('ÜŞÜME GÖSTERGESİ', 0.92, 'ılık', 'buz', 'çay şart', C.mavi) },
  { ad: 'Kitap ve battaniye', etiket: 'kitap okuma', make: () => yanCizim('books', [['bir kitap', cav(C.koyu), 0.17], ['bir battaniye', pac(C.bordo), 0.17], ['bir de kupa', pac(C.kahve), 0.18]]) },
  { ad: 'Kedi ve kış', etiket: 'kedi', make: () => yanCizim('cat-face', [['dışarıda kar', cav(C.mavi), 0.18], ['içeride mırıltı', dan(C.koyu), 0.2]], true) },
  { ad: 'Kış postası', etiket: 'gazete', ornek: ['Ozan'], make: () => gazete('KIŞ POSTASI', 'ÇAY STOĞU TAMAM', '{ad} açıkladı: “Bahara\nkadar battaniyeden\nçıkmıyorum.”', KAR, C.lacivert) },
  { ad: 'Kış filmi', etiket: 'film afiş', ornek: ['Mira'], make: () => film('BU MEVSİM', 'SICAK BİR KUPA', 'başrolde {ad}', KAR, C.lacivert) },
  { ad: 'Kış fişi', etiket: 'fiş komik', make: () => fis('KIŞ BAKKALI', [['Çay', '∞'], ['Mandalina', '2 kg'], ['Yün çorap', '3 çift'], ['Üşüme', 'bol']], 'KEYİF', 'afiyet olsun') },
  { ad: 'Kış mührü', etiket: 'isim mühür', ornek: ['Yıldız'], make: () => muhur(C.lacivert, '{AD}', 'KIŞ', 'KEYFİ', 'oswald', 'snowflake') },
  { ad: 'Kış hatırası', etiket: 'fotoğraf', ornek: ['Kaya'], make: () => polaroid(1, '{ad}', 'kış\nhatırası', KAR) },
  {
    ad: 'Fotoğraflı kar', etiket: 'fotoğraf daire', ornek: ['Atlas'],
    make: () => [
      k('ring', 0.5, 0.44, 0.82, C.lacivert), foto(0, 0.5, 0.44, 0.72, { shape: 'circle' }),
      e(KAR, 0.12, 0.45, 0.32), e(CAY, 0.88, 0.62, 0.32), t('{ad} · kış keyfi', 'berkshire-swash', 0.5, 0.9, 0.15, C.lacivert),
    ],
  },
  { ad: 'Kış dergisi', etiket: 'fotoğraf dergi', ornek: ['Lara'], make: () => dergi('KIŞ', 'SICAK\nKÖŞE', ['{ad} anlatıyor', 'çay tarifleri', 'battaniye köşesi'], C.mavi) },
];

export const kis: Template[] = group('Kış', 'kis', liste);

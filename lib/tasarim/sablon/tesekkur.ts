// Teşekkür koleksiyonu: öğretmene, ekibe, aileye, komşuya ve arkadaşa.
import { C, Template, group } from './araclar';
import { barlar, bildirim, fis, gazete, polaroid, puan, rozet, sohbet, vurgu } from './kalip2';
import { afis, cerceve, desenliSoz, etiket, odul, yanCizim } from './kalip';

type Item = Omit<Template, 'grup' | 'id'>;
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });
const KALP = 'red-heart';
const CAY = 'hot-beverage';

const liste: Item[] = [
  { ad: 'Çok teşekkürler', etiket: 'teşekkür', ornek: ['Deniz'], make: () => afis(['çok', cav(C.koyu), 0.18], ['TEŞEKKÜRLER', { font: 'anton', color: C.mavi }, 0.3], ['{ad}', dan(C.pembe), 0.22], [[KALP, 0.09, 0.5, 0.24], ['sparkles', 0.91, 0.5, 0.26]]) },
  { ad: 'İyi ki varsın', etiket: 'teşekkür kalp', ornek: ['Ece'], make: () => cerceve('double-frame', C.bordo, [['{ad}', { font: 'great-vibes', color: C.bordo }, 0.32], ['iyi ki varsın', cav(C.siyah), 0.18]], KALP) },
  { ad: 'Emeğine sağlık', etiket: 'emek ekip', ornek: ['Mert'], make: () => vurgu('her şey için', 'EMEĞİNE SAĞLIK', '{ad}', C.koyu, 'clapping-hands') },
  { ad: 'Öğretmenime teşekkür', etiket: 'öğretmen', ornek: ['Ayşe'], make: () => yanCizim('red-apple', [['{ad} Öğretmenim', cav(C.koyu), 0.15], ['emeğiniz için', pac(C.kirmizi), 0.18], ['sağ olun', pac(C.kirmizi), 0.2]]) },
  { ad: 'Sabrınız için', etiket: 'öğretmen sabır', make: () => cerceve('frame', C.koyu, [['sabrınız için', cav(C.siyah), 0.16], ['teşekkürler', dan(C.koyu), 0.26], ['öğretmenim', cav(C.kirmizi), 0.15]], 'books') },
  { ad: 'Ekip yıldızı', etiket: 'ekip iş rozet', ornek: ['Naz'], make: () => rozet('EKİPTE', '{AD}', 'iyi ki', C.mavi, 'star') },
  { ad: 'İş arkadaşı sohbeti', etiket: 'iş ofis mesaj', make: () => sohbet([['Raporu bitirdin mi?', false], ['Bitti bile', true], ['Bir tanesin', false], ['Çay ısmarla yeter', true]], C.mavi, CAY) },
  { ad: 'Teşekkür belgesi', etiket: 'ödül belge', ornek: ['Kaan'], make: () => odul('TEŞEKKÜR BELGESİ', '{AD}', 'her zaman yanımızda', C.altin) },
  { ad: 'Anneme teşekkür', etiket: 'anne', make: () => cerceve('corners', C.pembe, [['canım annem', cav(C.siyah), 0.16], ['her şey için', dan(C.pembe), 0.26], ['teşekkür ederim', cav(C.koyu), 0.14]], 'bouquet') },
  { ad: 'Babama teşekkür', etiket: 'baba', make: () => etiket('fl', 'star', C.koyu, C.lacivert, [['her şey için', cav(C.limon), 0.13], ['SAĞ OL BABA', { font: 'anton', color: C.beyaz }, 0.19], ['iyi ki varsın', cav(C.beyaz), 0.13]]) },
  { ad: 'İyi komşu', etiket: 'komşu ev', make: () => yanCizim('house', [['iyi komşumuza', cav(C.koyu), 0.16], ['her derde', pac(C.turuncu), 0.2], ['yetiştiniz', pac(C.turuncu), 0.2]], true) },
  { ad: 'Şifalı eller', etiket: 'doktor hemşire sağlık', ornek: ['Selin'], make: () => yanCizim('stethoscope', [['{ad}', cav(C.koyu), 0.17], ['şifalı eller', pac(C.turkuaz), 0.2], ['teşekkürler', pac(C.turkuaz), 0.18]]) },
  { ad: 'Minnet fişi', etiket: 'fiş komik', make: () => fis('MİNNET BAKKALI', [['Sabır', 'sonsuz'], ['Yardım', 'çok'], ['Gülümseme', 'bol'], ['Borcum', 'büyük']], 'TEŞEKKÜR', 'iyi ki varsın') },
  { ad: 'İyilik puanı', etiket: 'trend aura', make: () => puan('+1000', 'İYİLİK', 'yardımın için', C.yesil, 'sparkles') },
  { ad: 'Teşekkür bildirimi', etiket: 'bildirim', ornek: ['Su'], make: () => bildirim('09:00', [{ ikon: KALP, renk: C.pembe, baslik: 'Teşekkür', metin: '{ad}, iyi ki varsın' }, { ikon: CAY, renk: C.kahve, baslik: 'Kupan', metin: 'Bu çay benden' }]) },
  { ad: 'Minnet gazetesi', etiket: 'gazete', ornek: ['Aras'], make: () => gazete('MİNNET POSTASI', 'KAHRAMAN BULUNDU', '{ad} yine yardıma koştu.\nTanıklar: “Onsuz\nne yapardık?”', 'glowing-star', C.koyu) },
  { ad: 'Elinize sağlık', etiket: 'ev sahibi misafir ikram', make: () => cerceve('dashed-frame', C.kahve, [['güzel ikramınız için', cav(C.siyah), 0.14], ['elinize sağlık', dan(C.kahve), 0.24], ['çayınız şahaneydi', cav(C.koyu), 0.13]], 'teacup-without-handle') },
  { ad: 'Yardımsever profili', etiket: 'can barı', ornek: ['Efe'], make: () => barlar('{AD} PROFİLİ', [['YARDIM', 100, C.yesil], ['SABIR', 95, C.mavi], ['KAHKAHA', 90, C.pembe], ['HAYIR DEME', 3, C.kirmizi]]) },
  { ad: 'Yol gösterene', etiket: 'usta rehber', ornek: ['Ozan'], make: () => vurgu('yol gösterdiğin için', 'SAĞ OL', '{ad}', C.mor, 'sunflower') },
  { ad: 'Kalpli teşekkür', etiket: 'kalp desen', ornek: ['Lara'], make: () => desenliSoz('heart', C.seker, 'teşekkürler', { font: 'great-vibes', color: C.bordo }, '{ad}') },
  { ad: 'Fotoğraflı teşekkür', etiket: 'fotoğraf', ornek: ['Kaya'], make: () => polaroid(1, '{ad}', 'teşekkür\nederiz', KALP) },
  { ad: 'İki kare minnet', etiket: 'fotoğraf iki', ornek: ['Mira'], make: () => polaroid(2, '{ad}', 'iyi ki', 'sparkles') },
];

export const tesekkur: Template[] = group('Teşekkür', 'tsk', liste);

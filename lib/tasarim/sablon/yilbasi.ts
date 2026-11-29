// Yılbaşı koleksiyonu: eşe, öğretmene, ofis çekilişine, aileye ve arkadaşa.
import { C, Template, e, group, k, t } from './araclar';
import {
  barlar, bildirim, dergi, film, fis, gazete, gosterge, gunBatimi, koleksiyon, polaroid, puan, retro, rozet, sohbet, takvim, vurgu, yirtik,
} from './kalip2';
import { bant, cerceve, etiket, yukleniyor } from './kalip';

type Item = Omit<Template, 'grup' | 'id'>;
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const CAM = 'christmas-tree';

const liste: Item[] = [
  // Ofis ve çekiliş
  { ad: 'Çekiliş sonucu', etiket: 'çekiliş ofis hediye', ornek: ['Deniz'], make: () => yirtik('büyük çekiliş sonucu', '{AD} KAZANDI', 'ödül: bu kupa', C.kirmizi) },
  { ad: 'Çekiliş sohbeti', etiket: 'çekiliş ofis mesaj', make: () => sohbet([['Sana kim çıktı?', false], ['Söyleyemem', true], ['İpucu ver', false], ['Çay seviyor', true]], C.kirmizi, 'wrapped-gift') },
  { ad: 'Gizli hediyen', etiket: 'çekiliş ofis gizli', ornek: ['Ece'], make: () => cerceve('dashed-frame', C.kirmizi, [['gizli Noel babandan', cav(C.siyah), 0.14], ['{ad}', { font: 'great-vibes', color: C.kirmizi }, 0.3], ['kim olduğumu sorma', cav(C.koyu), 0.12]], 'wrapped-gift') },
  { ad: 'Ofis yılbaşı fişi', etiket: 'ofis fiş', make: () => fis('OFİS 2026', [['Toplantı', '412'], ['Kahve', '∞'], ['Zam', '?'], ['Dayanışma', 'bol']], 'HELAL OLSUN', 'seneye aynı masada') },
  { ad: 'Yılın ekip üyesi', etiket: 'ofis ödül rozet', make: () => rozet('2026', 'EKİP', 'yıldızı', C.koyu, 'star') },
  { ad: 'Yıl sonu enerjisi', etiket: 'ofis can barı', make: () => barlar('YIL SONU DURUMU', [['ENERJİ', 6, C.kirmizi], ['KAHVE', 100, C.kahve], ['TATİL İSTEĞİ', 99, C.yesil], ['MESAİ', 12, C.mavi]]) },
  { ad: 'Mesai bitti 2026', etiket: 'ofis yükleniyor', make: () => yukleniyor('2027 YÜKLENİYOR', 99, 'lütfen toplantı koymayın', C.kirmizi, 'rocket') },

  // Eş ve sevgili
  { ad: 'Seninle yeni yıl', etiket: 'eş sevgili', ornek: ['Selin', 'Can'], make: () => cerceve('double-frame', C.bordo, [['yeni yılda da', cav(C.siyah), 0.15], ['{ad} & {es}', { font: 'great-vibes', color: C.bordo }, 0.28], ['yan yana', cav(C.koyu), 0.15]], 'red-heart') },
  { ad: 'Yılbaşı mesajı: aşk', etiket: 'eş sevgili mesaj', make: () => sohbet([['Yeni yıl dileğin?', false], ['Sen', true], ['Zaten bendesin', false], ['Dilek tuttu işte', true]], C.pembe, 'sparkling-heart') },
  { ad: 'Aşk gazetesi: yılbaşı', etiket: 'eş sevgili gazete', ornek: ['Naz', 'Efe'], make: () => gazete('YILBAŞI POSTASI', 'YİNE BİRLİKTE', '{ad} ile {es} yeni yıla\naynı kanepede girdi.\nKumanda krizi sürüyor.', CAM, C.kirmizi) },
  { ad: 'Çiftler için film', etiket: 'eş sevgili film', ornek: ['Mira', 'Aras'], make: () => film('YILBAŞI ÖZEL', '{AD} & {ES}', 'kar yağsa da yağmasa da', CAM, C.koyu) },
  { ad: 'Dileğim sensin', etiket: 'eş sevgili', make: () => vurgu('bu yılki dileğim', 'YİNE SEN', 'seneye de aynısı', C.kirmizi, 'glowing-star') },
  { ad: 'İkimizin karesi', etiket: 'eş sevgili fotoğraf', ornek: ['Su', 'Kaan'], make: () => polaroid(2, '{ad}', '{es}', CAM) },

  // Öğretmen
  { ad: 'Öğretmenime yeni yıl', etiket: 'öğretmen', ornek: ['Ayşe'], make: () => cerceve('frame', C.koyu, [['{ad} Öğretmenim', { font: 'great-vibes', color: C.koyu }, 0.26], ['yeni yılınız kutlu olsun', cav(C.siyah), 0.13], ['iyi ki sizden öğrendik', cav(C.kirmizi), 0.12]], 'red-apple') },
  { ad: 'Not defteri: pekiyi', etiket: 'öğretmen karne', make: () => vurgu('2026 karneniz', 'PEKİYİ', 'sevgi dersinden tam not', C.kirmizi, 'red-apple') },
  { ad: 'Öğretmen yakıtı yılbaşı', etiket: 'öğretmen gösterge', make: () => gosterge('SÖMESTİR YAKINLIĞI', 0.9, 'uzak', 'geldi', 'az kaldı hocam', C.koyu) },
  { ad: 'Sınıfça kutlama', etiket: 'öğretmen sınıf', ornek: ['4/B'], make: () => bant(C.koyu, 'öğretmenimize', '{AD} SINIFI', 'mutlu yıllar diler', cav(C.siyah), 'oswald', 'banner', 'sparkles') },

  // Aile
  { ad: 'Aile fişi: yılbaşı', etiket: 'aile fiş', ornek: ['Yıldız'], make: () => fis('{AD} AİLESİ', [['Sarma', '2 tepsi'], ['Tombala', '5 el'], ['Mandalina', '3 kg'], ['Uyuyan', '2']], 'MUTLULUK', 'seneye yine bizde') },
  { ad: 'Tombala kralı', etiket: 'aile tombala', ornek: ['Dede'], make: () => rozet('TOMBALA', '{AD}', 'şampiyonu', C.kirmizi, 'star') },
  { ad: 'Anneme yeni yıl', etiket: 'anne', make: () => cerceve('corners', C.pembe, [['canım annem', cav(C.siyah), 0.16], ['iyi ki varsın', { font: 'dancing-script', color: C.pembe, bold: true }, 0.26], ['mutlu yıllar', cav(C.koyu), 0.14]], 'bouquet') },
  { ad: 'Babama yeni yıl', etiket: 'baba', make: () => etiket('fl', CAM, C.koyu, C.lacivert, [['2027’nin', cav(C.limon), 0.13], ['EN İYİ BABA', { font: 'anton', color: C.beyaz }, 0.19], ['yine sensin', cav(C.beyaz), 0.13]]) },
  { ad: 'Aile karesi', etiket: 'aile fotoğraf', ornek: ['Kaya'], make: () => polaroid(1, '{ad} · 2027', 'bizim\nyılbaşımız', CAM) },

  // Arkadaş ve genel
  { ad: 'Gece yarısı bildirimi', etiket: 'bildirim', make: () => bildirim('00:00', [{ ikon: 'party-popper', renk: C.mor, baslik: '2027', metin: 'Yeni yıl yüklendi' }, { ikon: 'hot-beverage', renk: C.kahve, baslik: 'Kupan', metin: 'Mutlu yıllar diler' }]) },
  { ad: 'Aura 2027', etiket: 'trend aura', make: () => puan('+2027', 'AURA', 'yeni yıl hediyesi', C.kirmizi, 'sparkles') },
  { ad: '31 Aralık yaprağı', etiket: 'takvim', make: () => takvim('ARALIK', '31', 'son sayfa, iyi kapanış', C.kirmizi, 'fireworks') },
  { ad: 'Retro yeni yıl', etiket: 'retro', make: () => retro('hoş geldin', 'MUTLU YILLAR', [C.kirmizi, C.altin, C.koyu], 'shrikhand', CAM) },
  { ad: 'Kış gün batımı', etiket: 'retro kış', make: () => gunBatimi('KIŞ MASALI', 'sıcak bir şeyler al', C.mavi, C.lacivert, 'snowman') },
  { ad: 'Yılbaşı manşeti', etiket: 'gazete', ornek: ['Ozan'], make: () => gazete('SON DAKİKA', 'DİYET ERTELENDİ', '{ad} açıkladı: “Pazartesi\nbaşlıyorum.” Hangi\npazartesi belli değil.', 'cookie', C.koyu) },
  { ad: 'Karar listesi dergi', etiket: 'fotoğraf dergi', ornek: ['Lara'], make: () => dergi('2027', 'YILIN\nYÜZÜ', ['{ad} anlatıyor', 'yeni kararlar', 'bol kahkaha'], C.kirmizi) },
  { ad: 'Koleksiyon: yılbaşı', etiket: 'fotoğraf kart', ornek: ['Atlas'], make: () => koleksiyon('{AD}', 'kış kartı', [['NEŞE', '100'], ['HEDİYE', '??'], ['UYKU', '07']], C.kirmizi, CAM) },
  {
    ad: 'Kazak deseni', etiket: 'klasik desen', ornek: ['Elif'],
    make: () => [
      k('zigzag', 0.5, 0.1, 0.12, C.kirmizi, 11), k('dots', 0.5, 0.24, 0.07, C.koyu, 19),
      t('{ad}', 'great-vibes', 0.5, 0.48, 0.3, C.kirmizi, { mw: 0.7 }), t('MUTLU YILLAR', 'oswald', 0.5, 0.67, 0.12, C.koyu, { bold: true }),
      k('dots', 0.5, 0.79, 0.07, C.koyu, 19), k('zigzag', 0.5, 0.92, 0.12, C.kirmizi, 11),
      e(CAM, 0.09, 0.5, 0.24), e(CAM, 0.91, 0.5, 0.24),
    ],
  },
];

export const yilbasi: Template[] = group('Yılbaşı', 'yb2', liste);

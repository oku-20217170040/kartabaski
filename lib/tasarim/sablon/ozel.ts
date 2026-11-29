// Özel günler, kurumsal ve fotoğraflı düzenler.
import { C, Template, desen, e, foto, group, i, k, t } from './araclar';
import { afis, bant, cerceve, desenliSoz, muhur, ustCizim, yanCizim, yayli } from './kalip';

const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const mon = (color: string) => ({ font: 'montserrat', color, bold: true });
const osw = (color: string) => ({ font: 'oswald', color, bold: true });

export const yilbasi: Template[] = group('Yılbaşı', 'yb', [
  { ad: 'Mutlu yıllar', make: () => [desen('ph', 'snowflake', C.gok, 0.35), t('Mutlu Yıllar', 'berkshire-swash', 0.5, 0.45, 0.28, C.kirmizi), t('2027', 'cinzel', 0.5, 0.78, 0.17, C.koyu, { bold: true }), e('christmas-tree', 0.08, 0.7, 0.34)] },
  { ad: 'Yeni yıl yeni ben', make: () => afis(['yeni yıl', cav(C.gri), 0.18], ['YENİ BEN', { font: 'bungee', color: C.mor }, 0.24], ['(eski kupa)', pac(C.turuncu), 0.15], [['fireworks', 0.1, 0.17, 0.26], ['sparkler', 0.9, 0.17, 0.26]]) },
  { ad: 'Noel baba', ornek: ['Ece'], make: () => yanCizim('santa-claus', [['sevgili {ad},', cav(C.koyu), 0.16], ['bu yıl çok', pac(C.kirmizi), 0.2], ['uslu durdun', pac(C.kirmizi), 0.2]]) },
  { ad: 'Kardan adam', make: () => [desen('ph', 'snowflake', C.buz, 0.6, 0.2), e('snowman', 0.17, 0.56, 0.7), t('kış', 'pacifico', 0.65, 0.3, 0.3, C.mavi), t('masalı', 'sacramento', 0.65, 0.66, 0.3, C.lacivert)] },
  { ad: 'Yılbaşı mührü', ornek: ['Yılmaz'], make: () => muhur(C.kirmizi, '{AD} AİLESİ', '2027', 'MUTLU YILLAR', 'oswald', 'christmas-tree') },
  { ad: 'Çam ağacı', make: () => [e('christmas-tree', 0.5, 0.46, 0.78), t('mutlu', 'great-vibes', 0.17, 0.42, 0.3, C.kirmizi, { mw: 0.28 }), t('yıllar', 'great-vibes', 0.83, 0.62, 0.3, C.koyu, { mw: 0.28 }), e('wrapped-gift', 0.3, 0.84, 0.22), e('glowing-star', 0.72, 0.18, 0.18)] },
  { ad: 'Hediye yağmuru', make: () => [desen('fl', 'wrapped-gift', C.kirmizi, 0.35, 0.22), k('banner', 0.5, 0.5, 0.36, C.kirmizi, 3.8), t('HEDİYEN BU KUPA', 'oswald', 0.5, 0.47, 0.15, C.beyaz, { bold: true, mw: 0.66 })] },
  { ad: 'Kırmızı kazak', make: () => [k('band', 0.5, 0.5, 0.8, C.kirmizi, 1.8), k('zigzag', 0.5, 0.2, 0.1, C.beyaz, 10), k('zigzag', 0.5, 0.8, 0.1, C.beyaz, 10), i('snowflake', 0.14, 0.5, 0.24, C.beyaz), i('snowflake', 0.86, 0.5, 0.24, C.beyaz), t('Sıcacık Yıllar', 'lobster', 0.5, 0.5, 0.2, C.beyaz, { mw: 0.54 })] },
  { ad: '2027 hedefleri', make: () => cerceve('dashed-frame', C.koyu, [['2027 planım', dan(C.koyu), 0.2], ['bol kahve', cav(C.kahve), 0.15], ['bol kahkaha', cav(C.pembe), 0.15], ['az dert', cav(C.turkuaz), 0.15]], 'spiral-calendar') },
  { ad: 'Işıl ışıl', make: () => desenliSoz('star-four', C.sari, 'ışıl ışıl', { font: 'allura', color: C.altin, fx: 'shadow', fxColor: C.limon }, 'bir yıl dilerim') },
  { ad: 'Fotoğraflı yılbaşı', ornek: ['Kaya'], make: () => [k('ring', 0.5, 0.44, 0.82, C.koyu), foto(0, 0.5, 0.44, 0.72, { shape: 'circle' }), e('christmas-tree', 0.12, 0.55, 0.35), e('wrapped-gift', 0.88, 0.62, 0.32), t('{ad} · mutlu yıllar', 'berkshire-swash', 0.5, 0.9, 0.15, C.kirmizi)] },
]);

export const gunler: Template[] = group('Özel günler', 'ozg', [
  { ad: 'Sevgililer günü', make: () => [desen('ph', 'heart', C.seker, 0.55), t('14', 'abril-fatface', 0.22, 0.5, 0.5, C.kirmizi), t('Şubat', 'great-vibes', 0.66, 0.36, 0.3, C.bordo), t('sevgililer günün kutlu olsun', 'caveat', 0.66, 0.68, 0.12, C.siyah, { bold: true, mw: 0.54 })] },
  { ad: '8 Mart', make: () => yayli('Dünya Emekçi Kadınlar Günü', 'bouquet', '8 Mart kutlu olsun', { font: 'lora', color: C.mor, bold: true }, dan(C.pembe)) },
  { ad: 'Kadın gücü', make: () => afis(['güçlü', pac(C.pembe), 0.2], ['KADIN', { font: 'anton', color: C.mor }, 0.36], ['her yerde', cav(C.siyah), 0.16], [['flexed-biceps', 0.12, 0.5, 0.34], ['tulip', 0.88, 0.52, 0.38]]) },
  { ad: '23 Nisan', make: () => [e('balloon', 0.1, 0.3, 0.34, -12), e('balloon', 0.9, 0.34, 0.34, 12), t('23 NİSAN', 'luckiest-guy', 0.5, 0.3, 0.25, C.kirmizi, { mw: 0.6 }), t('Ulusal Egemenlik ve', 'patrick-hand', 0.5, 0.57, 0.12, C.siyah), t('Çocuk Bayramı', 'pacifico', 0.5, 0.8, 0.17, C.mavi, { mw: 0.6 }), e('kite', 0.09, 0.8, 0.22)] },
  { ad: '19 Mayıs', make: () => muhur(C.kirmizi, 'GENÇLİK VE SPOR', '19', 'MAYIS BAYRAMI', 'oswald') },
  { ad: '30 Ağustos', make: () => bant(C.kirmizi, 'kutlu olsun', '30 AĞUSTOS', 'Zafer Bayramı', osw(C.kirmizi), 'anton', 'band') },
  { ad: '29 Ekim', make: () => [t('29', 'anton', 0.22, 0.5, 0.58, C.kirmizi), t('EKİM', 'cinzel', 0.66, 0.26, 0.22, C.kirmizi, { bold: true }), t('Cumhuriyet Bayramı', 'dancing-script', 0.66, 0.55, 0.16, C.siyah, { bold: true, mw: 0.56 }), t('kutlu olsun', 'caveat', 0.66, 0.8, 0.15, C.bordo, { bold: true })] },
  { ad: 'Cumhuriyet', make: () => [k('laurel', 0.5, 0.5, 1, C.kirmizi, 1.45), t('YAŞASIN', 'oswald', 0.5, 0.32, 0.11, C.siyah, { bold: true }), t('CUMHURİYET', 'bebas-neue', 0.5, 0.52, 0.2, C.kirmizi, { mw: 0.56 }), t('29 Ekim 1923', 'cormorant-garamond', 0.5, 0.72, 0.1, C.siyah, { bold: true })] },
  { ad: 'Ramazan bayramı', make: () => [e('crescent-moon', 0.13, 0.34, 0.4), e('candy', 0.86, 0.72, 0.32), t('İyi Bayramlar', 'berkshire-swash', 0.55, 0.42, 0.24, C.koyu, { mw: 0.62 }), t('tatlı tatlı geçsin', 'caveat', 0.5, 0.72, 0.15, C.turuncu, { bold: true }), i('star-four', 0.84, 0.18, 0.14, C.altin)] },
  { ad: 'Ramazan geldi', make: () => [k('arch', 0.5, 0.5, 0.96, C.koyu, 1.1), t('Hoş geldin', 'sacramento', 0.5, 0.4, 0.17, C.limon, { mw: 0.46 }), t('RAMAZAN', 'cinzel', 0.5, 0.62, 0.16, C.beyaz, { bold: true, mw: 0.5 }), i('moon-stars', 0.5, 0.2, 0.18, C.limon), e('mosque', 0.1, 0.72, 0.34), e('crescent-moon', 0.9, 0.22, 0.24)] },
  { ad: 'Kurban bayramı', make: () => cerceve('double-frame', C.koyu, [['Kurban Bayramınız', { font: 'cormorant-garamond', color: C.siyah, bold: true }, 0.14], ['Mübarek Olsun', { font: 'great-vibes', color: C.koyu }, 0.27]], 'crescent-moon') },
  { ad: 'Hayırlı cumalar', make: () => yayli('hayırlı', 'mosque', 'cumalar', { font: 'berkshire-swash', color: C.koyu }, { font: 'berkshire-swash', color: C.koyu }) },
  { ad: 'Hayırlı kandiller', make: () => [k('circle', 0.5, 0.5, 0.96, C.lacivert), i('moon-stars', 0.5, 0.27, 0.22, C.limon), t('Hayırlı', 'great-vibes', 0.5, 0.52, 0.17, C.beyaz, { mw: 0.46 }), t('KANDİLLER', 'cinzel', 0.5, 0.73, 0.1, C.limon, { bold: true, mw: 0.46 })] },
  { ad: 'Cadılar bayramı', make: () => [e('jack-o-lantern', 0.15, 0.56, 0.45), e('ghost', 0.86, 0.36, 0.42), t('BÖÖ!', 'rubik-wet-paint', 0.5, 0.36, 0.34, C.turuncu, { mw: 0.44 }), t('korkma, kahve var', 'caveat', 0.5, 0.74, 0.13, C.siyah, { bold: true, mw: 0.46 }), e('bat', 0.5, 0.12, 0.2)] },
  { ad: 'Hıdırellez', make: () => yayli('dilek vakti', 'herb', 'Hıdırellez kutlu olsun', { font: 'merienda', color: C.koyu, bold: true }, cav(C.pembe)) },
  { ad: '14 Mart Tıp', make: () => muhur(C.gok, 'TIP BAYRAMI', '14', 'MART', 'oswald', 'stethoscope') },
  { ad: 'Hemşireler günü', make: () => yanCizim('woman-health-worker', [['12 Mayıs', cav(C.pembe), 0.17], ['Hemşireler', pac(C.pembe), 0.22], ['günü kutlu olsun', cav(C.siyah), 0.14]]) },
  { ad: '1 Mayıs', make: () => bant(C.kirmizi, 'alın terine saygı', '1 MAYIS', 'Emek ve Dayanışma Günü', cav(C.siyah), 'anton', 'banner', 'hammer-and-wrench') },
  { ad: 'Dünya kahve günü', make: () => muhur(C.kahve, '1 EKİM', 'KAHVE', 'DÜNYA GÜNÜ', 'oswald', 'hot-beverage') },
  { ad: 'Dünya kedi günü', make: () => yanCizim('black-cat', [['8 Ağustos', cav(C.turuncu), 0.17], ['Dünya', pac(C.siyah), 0.22], ['Kedi Günü', pac(C.siyah), 0.2]], true) },
  { ad: 'Kitap günü', make: () => ustCizim('open-book', 'Dünya Kitap Günü', { font: 'playfair-display', color: C.bordo, bold: true }, '23 Nisan', cav(C.siyah)) },
  { ad: 'Yaza merhaba', make: () => desenliSoz('sun', C.limon, 'Merhaba Yaz', { font: 'pacifico', color: C.turuncu }, '21 Haziran') },
]);

const logo = (x: number, y: number, s: number) => foto(0, x, y, s, { crop: undefined });

export const kurumsal: Template[] = group('Kurumsal', 'krm', [
  { ad: 'Logo ve firma adı', ornek: ['Firma Adı'], make: () => [logo(0.5, 0.37, 0.62), t('{AD}', 'montserrat', 0.5, 0.78, 0.14, C.siyah, { bold: true }), t('www.firmaniz.com', 'montserrat', 0.5, 0.92, 0.08, C.gri)] },
  { ad: 'Solda logo', ornek: ['Firma Adı'], make: () => [logo(0.24, 0.5, 0.66), k('band', 0.49, 0.5, 0.66, C.lacivert, 0.03), t('{AD}', 'montserrat', 0.74, 0.36, 0.15, C.lacivert, { bold: true, mw: 0.44 }), t('0 5XX XXX XX XX', 'inter', 0.74, 0.58, 0.085, C.siyah, { mw: 0.44 }), t('www.firmaniz.com', 'inter', 0.74, 0.74, 0.08, C.gri, { mw: 0.44 })] },
  { ad: 'Alt bantlı', ornek: ['Firma Adı'], make: () => [logo(0.5, 0.36, 0.58), k('band', 0.5, 0.83, 0.28, C.lacivert, 5.2), t('{AD}', 'oswald', 0.5, 0.79, 0.12, C.beyaz, { bold: true, mw: 0.8 }), t('kalite bizim işimiz', 'inter', 0.5, 0.91, 0.065, C.beyaz, { mw: 0.8 })] },
  { ad: 'Yeşil kurumsal', ornek: ['Firma Adı'], make: () => [logo(0.5, 0.32, 0.5), t('{AD}', 'josefin-sans', 0.5, 0.67, 0.17, C.koyu, { bold: true }), k('line', 0.5, 0.8, 0.04, C.cimen, 10), t('doğadan gelen güç', 'sacramento', 0.5, 0.9, 0.12, C.yesil)] },
  { ad: 'Yuvarlak logo', ornek: ['Firma Adı'], make: () => [k('double-ring', 0.5, 0.5, 0.96, C.siyah), logo(0.5, 0.5, 0.4), t('{AD}', 'oswald', 0.5, 0.17, 0.1, C.siyah, { bold: true, curve: 60, mw: 0.42 }), t('KURULUŞ 2020', 'oswald', 0.5, 0.84, 0.08, C.siyah, { bold: true, curve: -58, mw: 0.4 })] },
  { ad: 'Ekip kupası', ornek: ['Deniz'], make: () => [logo(0.18, 0.2, 0.28), t('{AD}', 'bebas-neue', 0.5, 0.55, 0.34, C.siyah), t('EKİBİN PARÇASI', 'montserrat', 0.5, 0.82, 0.09, C.turuncu, { bold: true })] },
  { ad: 'Kartvizit kupa', ornek: ['Ayşe Demir'], make: () => [t('{ad}', 'playfair-display', 0.5, 0.26, 0.19, C.siyah, { bold: true }), t('Satış Müdürü', 'inter', 0.5, 0.46, 0.09, C.gri), k('line', 0.5, 0.57, 0.035, C.siyah, 5), t('0 5XX XXX XX XX', 'inter', 0.5, 0.69, 0.095, C.siyah), t('ad@firmaniz.com', 'inter', 0.5, 0.82, 0.085, C.siyah)] },
  { ad: 'Kafe kupası', ornek: ['Köşe Kafe'], make: () => [e('hot-beverage', 0.5, 0.2, 0.3), t('{ad}', 'lobster', 0.5, 0.55, 0.25, C.kahve), t('taze kahve · tatlı · sohbet', 'courier-prime', 0.5, 0.82, 0.08, C.siyah, { bold: true })] },
  { ad: 'Kuaför salonu', ornek: ['Güzellik Evi'], make: () => [i('scissors', 0.11, 0.5, 0.32, C.mor, -20), i('scissors', 0.89, 0.5, 0.32, C.mor, 20), t('{ad}', 'allura', 0.5, 0.4, 0.26, C.mor, { mw: 0.54 }), t('KUAFÖR · BAKIM', 'josefin-sans', 0.5, 0.68, 0.1, C.siyah, { bold: true, mw: 0.5 })] },
  { ad: 'Emlak ofisi', ornek: ['Anahtar Emlak'], make: () => yanCizim('house-with-garden', [['{ad}', { font: 'oswald', color: C.lacivert, bold: true }, 0.2], ['güvenilir adres', cav(C.turuncu), 0.15], ['0 5XX XXX XX XX', mon(C.siyah), 0.085]]) },
  { ad: 'Spor salonu', ornek: ['Güç Spor'], make: () => muhur(C.siyah, '{AD}', 'FIT', 'ÜYE KUPASI', 'oswald') },
  { ad: 'Teknoloji', ornek: ['Kod Atölyesi'], make: () => [k('hexagon', 0.18, 0.5, 0.54, C.mor, 0.9), t('<>', 'fira-code', 0.18, 0.5, 0.17, C.beyaz, { bold: true }), t('{ad}', 'audiowide', 0.68, 0.4, 0.16, C.siyah, { mw: 0.54 }), t('yazılım & tasarım', 'inter', 0.68, 0.64, 0.09, C.mor, { mw: 0.52 })] },
  { ad: 'Oto servis', ornek: ['Usta Oto'], make: () => bant(C.siyah, '{ad}', 'OTO SERVİS', '0 5XX XXX XX XX', osw(C.siyah), 'bebas-neue', 'band', 'wrench') },
  { ad: 'Fırın', ornek: ['Başak Fırın'], make: () => yayli('{ad}', 'bread', 'her sabah sıcacık', { font: 'berkshire-swash', color: C.kahve }, cav(C.turuncu)) },
  { ad: 'Promosyon', ornek: ['Firma Adı'], make: () => [t('{ad} ile', 'caveat', 0.5, 0.18, 0.17, C.gri, { bold: true }), logo(0.5, 0.52, 0.46), t('güne güzel başlayın', 'pacifico', 0.5, 0.88, 0.14, C.turuncu)] },
  { ad: 'Etkinlik hatırası', ornek: ['Bahar Şenliği'], make: () => [k('ticket', 0.5, 0.5, 0.74, C.lacivert, 2), t('{AD}', 'bebas-neue', 0.5, 0.38, 0.2, C.beyaz, { mw: 0.68 }), t('KATILIMCI HATIRASI · 2027', 'oswald', 0.5, 0.62, 0.09, C.limon, { bold: true, mw: 0.66 })] },
]);

export const fotoDuzen: Template[] = group('Fotoğraflı', 'ft', [
  { ad: 'Tam kaplama', make: () => [foto(0, 0.5, 0.5, 1.02, { crop: 1.55 })] },
  { ad: 'Yuvarlak köşe', make: () => [foto(0, 0.5, 0.5, 0.9, { crop: 1.55, shape: 'rounded' })] },
  { ad: 'Yumuşak geçiş', make: () => [foto(0, 0.5, 0.5, 1.04, { crop: 1.5, shape: 'soft' })] },
  { ad: 'Büyük daire', make: () => [foto(0, 0.5, 0.5, 0.94, { shape: 'circle', border: C.sari })] },
  { ad: 'Büyük kalp', make: () => [foto(0, 0.5, 0.5, 0.94, { shape: 'heart', border: C.kirmizi })] },
  { ad: 'Yıldız', make: () => [foto(0, 0.5, 0.5, 0.96, { shape: 'star' }), e('sparkles', 0.12, 0.24, 0.26), e('glowing-star', 0.88, 0.72, 0.24)] },
  { ad: 'İkili yan yana', make: () => [foto(0, 0.26, 0.5, 0.92, { crop: 0.75 }), foto(1, 0.74, 0.5, 0.92, { crop: 0.75 })] },
  { ad: 'İki daire', make: () => [foto(0, 0.27, 0.5, 0.74, { shape: 'circle', border: C.turkuaz }), foto(1, 0.73, 0.5, 0.74, { shape: 'circle', border: C.mercan })] },
  { ad: 'Üç sütun', make: () => [foto(0, 0.18, 0.5, 0.94, { crop: 0.52 }), foto(1, 0.5, 0.5, 0.94, { crop: 0.52 }), foto(2, 0.82, 0.5, 0.94, { crop: 0.52 })] },
  { ad: 'Biri büyük ikisi küçük', make: () => [foto(0, 0.31, 0.5, 0.94, { crop: 0.95 }), foto(1, 0.79, 0.27, 0.46, { crop: 1.25 }), foto(2, 0.79, 0.75, 0.46, { crop: 1.25 })] },
  { ad: 'Dörtlü ızgara', make: () => [foto(0, 0.27, 0.27, 0.46, { crop: 1.45 }), foto(1, 0.73, 0.27, 0.46, { crop: 1.45 }), foto(2, 0.27, 0.75, 0.46, { crop: 1.45 }), foto(3, 0.73, 0.75, 0.46, { crop: 1.45 })] },
  { ad: 'Dağınık polaroid', make: () => [k('band', 0.22, 0.44, 0.68, C.bej, 0.92, -9), foto(0, 0.22, 0.41, 0.54, { r: -9 }), k('band', 0.52, 0.56, 0.68, C.buz, 0.92, 4), foto(1, 0.52, 0.53, 0.54, { r: 4 }), k('band', 0.8, 0.44, 0.68, C.seker, 0.92, 10), foto(2, 0.8, 0.41, 0.54, { r: 10 })] },
  { ad: 'Altıgen petek', make: () => [foto(0, 0.22, 0.34, 0.56, { shape: 'hexagon', crop: 0.9 }), foto(1, 0.5, 0.66, 0.56, { shape: 'hexagon', crop: 0.9 }), foto(2, 0.78, 0.34, 0.56, { shape: 'hexagon', crop: 0.9 }), i('heart', 0.5, 0.18, 0.18, C.kirmizi)] },
  { ad: 'Beşli daire', make: () => [foto(0, 0.5, 0.5, 0.62, { shape: 'circle', border: C.altin }), foto(1, 0.14, 0.27, 0.4, { shape: 'circle' }), foto(2, 0.86, 0.27, 0.4, { shape: 'circle' }), foto(3, 0.14, 0.74, 0.4, { shape: 'circle' }), foto(4, 0.86, 0.74, 0.4, { shape: 'circle' })] },
  { ad: 'Altılı mozaik', make: () => [0, 1, 2, 3, 4, 5].map((n) => foto(n, 0.18 + (n % 3) * 0.32, n < 3 ? 0.27 : 0.75, 0.46, { crop: 1 })) },
  { ad: 'Film karesi', make: () => [k('band', 0.5, 0.5, 0.88, C.siyah, 1.68), ...[0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].flatMap((x) => [k('rounded', x + 0.02, 0.12, 0.07, C.beyaz), k('rounded', x + 0.02, 0.88, 0.07, C.beyaz)]), foto(0, 0.28, 0.5, 0.58, { crop: 1.05 }), foto(1, 0.72, 0.5, 0.58, { crop: 1.05 })] },
  { ad: 'Fotoğraf + isim bandı', ornek: ['Ela'], make: () => [foto(0, 0.5, 0.5, 1.02, { crop: 1.55 }), k('band', 0.5, 0.82, 0.22, C.siyah, 4.4), t('{AD}', 'bebas-neue', 0.5, 0.82, 0.17, C.beyaz)] },
  { ad: 'Dergi kapağı', ornek: ['Mina'], make: () => [foto(0, 0.34, 0.54, 0.88, { crop: 0.85 }), t('{AD}', 'abril-fatface', 0.34, 0.12, 0.2, C.kirmizi, { mw: 0.56, fx: 'outline', fxColor: C.beyaz }), t('YILIN\nYILDIZI', 'anton', 0.8, 0.34, 0.17, C.siyah, { mw: 0.34 }), t('özel sayı', 'caveat-brush', 0.8, 0.64, 0.14, C.pembe), t('2027', 'oswald', 0.8, 0.85, 0.13, C.gri, { bold: true })] },
  { ad: 'Anı defteri', ornek: ['Biz'], make: () => [k('rounded', 0.5, 0.5, 0.94, C.bej, 1.55), foto(0, 0.29, 0.5, 0.64, { r: -4 }), foto(1, 0.71, 0.5, 0.64, { r: 4 }), k('tape', 0.29, 0.16, 0.11, C.nane, 2.6, -12), k('tape', 0.71, 0.16, 0.11, C.seker, 2.6, 12), t('{ad} · anılar', 'indie-flower', 0.5, 0.9, 0.12, C.siyah)] },
  { ad: 'Şimdi & o zaman', make: () => [foto(0, 0.27, 0.43, 0.72, { shape: 'rounded', filter: 'sepia' }), foto(1, 0.73, 0.43, 0.72, { shape: 'rounded' }), t('o zaman', 'special-elite', 0.27, 0.9, 0.11, C.kahve), t('şimdi', 'pacifico', 0.73, 0.9, 0.14, C.turkuaz)] },
  { ad: 'Siyah beyaz zarif', ornek: ['Anılar'], make: () => [foto(0, 0.5, 0.42, 0.76, { crop: 1.6, filter: 'bw' }), t('{ad}', 'cormorant-garamond', 0.5, 0.9, 0.14, C.siyah, { italic: true, bold: true })] },
  { ad: 'Kemer pencere', ornek: ['İyi ki'], make: () => [k('arch', 0.27, 0.5, 0.96, C.turuncu, 0.8), foto(0, 0.27, 0.52, 0.72, { crop: 0.8, shape: 'rounded' }), t('{ad}', 'shrikhand', 0.74, 0.4, 0.22, C.turuncu, { mw: 0.44 }), t('güzel bir gündü', 'caveat', 0.74, 0.68, 0.14, C.siyah, { bold: true, mw: 0.44 })] },
  { ad: 'Güneşli kare', make: () => [k('sunburst', 0.5, 0.5, 1.4, C.limon, 1.45), foto(0, 0.5, 0.5, 0.78, { shape: 'circle', border: C.turuncu })] },
  { ad: 'Konfetili portre', make: () => [k('confetti', 0.5, 0.5, 1, C.kirmizi, 1.52), foto(0, 0.5, 0.5, 0.74, { shape: 'circle', border: C.pembe })] },
  { ad: 'Çiçek çelengi', make: () => [k('dotted-ring', 0.5, 0.5, 0.92, C.pembe), foto(0, 0.5, 0.5, 0.72, { shape: 'circle' }), e('cherry-blossom', 0.28, 0.16, 0.26), e('hibiscus', 0.73, 0.84, 0.28), e('blossom', 0.74, 0.18, 0.18), e('tulip', 0.27, 0.82, 0.24, -20)] },
  { ad: 'Dörtlü şerit + yazı', ornek: ['Hatıralar'], make: () => [foto(0, 0.14, 0.36, 0.54, { crop: 0.78 }), foto(1, 0.38, 0.36, 0.54, { crop: 0.78 }), foto(2, 0.62, 0.36, 0.54, { crop: 0.78 }), foto(3, 0.86, 0.36, 0.54, { crop: 0.78 }), t('{ad}', 'kaushan-script', 0.5, 0.82, 0.2, C.lacivert)] },
]);

export const OZEL = [...yilbasi, ...gunler, ...kurumsal, ...fotoDuzen];

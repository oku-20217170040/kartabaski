// Öğretmen, okul ve mezuniyet, meslekler.
import { C, Template, desen, e, foto, group, i, k, t } from './araclar';
import { cerceve, fotoYan, ikiSatir, liste, muhur, odul, tanim, ustCizim, uyari, yanCizim, yukleniyor, kutular } from './kalip';

const dan = (color: string) => ({ font: 'dancing-script', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const mon = (color: string) => ({ font: 'montserrat', color, bold: true });
const pat = (color: string) => ({ font: 'patrick-hand', color });

export const ogretmen: Template[] = group('Öğretmen', 'ogr', [
  { ad: 'Sevgili öğretmenim', make: () => [t('Sevgili', 'caveat', 0.5, 0.22, 0.16, C.mavi, { bold: true }), t('Öğretmenim', 'lobster', 0.5, 0.52, 0.25, C.kirmizi), t('iyi ki varsınız', 'patrick-hand', 0.5, 0.83, 0.13, C.siyah), e('red-apple', 0.09, 0.3, 0.26), e('books', 0.91, 0.74, 0.28)] },
  { ad: 'Kara tahta', ornek: ['Ayşe'], make: () => [k('rounded', 0.5, 0.5, 0.94, C.koyu, 1.55), k('frame', 0.5, 0.5, 0.82, C.sutlu, 1.62), t('{ad} Öğretmen', 'gloria-hallelujah', 0.5, 0.38, 0.17, C.beyaz, { mw: 0.74 }), t('1 + 1 = sevgi', 'gloria-hallelujah', 0.5, 0.66, 0.13, C.limon), e('red-apple', 0.88, 0.84, 0.2)] },
  { ad: 'Öğretmen tanımı', make: () => tanim('öğretmen', '(isim) gelecek mimarı', ['1. Sabrı sınırsız olan.', '2. İlk harfi öğreten.', '3. Unutulmayan insan.'], C.lacivert, 'red-apple') },
  { ad: 'Elma', make: () => yanCizim('red-apple', [['en tatlı', cav(C.kirmizi), 0.17], ['öğretmen', pac(C.koyu), 0.24], ['sizsiniz', cav(C.siyah), 0.16]]) },
  { ad: 'Yıldızlı pekiyi', make: () => muhur(C.kirmizi, 'ÖĞRETMENİME', 'PEKİYİ', 'YILDIZLI', 'oswald', 'glowing-star') },
  { ad: 'Harf harf', make: () => [...kutular('TEŞEKKÜR', [C.kirmizi, C.mavi, C.yesil, C.turuncu], 0.44, 0.28), t('her harfi sizden', 'caveat', 0.5, 0.78, 0.17, C.siyah, { bold: true }), e('pencil', 0.9, 0.15, 0.22, 10), e('open-book', 0.1, 0.82, 0.22)] },
  { ad: 'Matematik', make: () => [t('π', 'playfair-display', 0.13, 0.4, 0.42, C.mavi), t('√x', 'playfair-display', 0.87, 0.62, 0.3, C.kirmizi), t('Matematik', 'lobster', 0.5, 0.34, 0.23, C.siyah, { mw: 0.52 }), t('öğretmeni', 'caveat', 0.5, 0.62, 0.19, C.mavi, { bold: true }), t('sonuç: harika', 'courier-prime', 0.5, 0.86, 0.1, C.gri, { bold: true })] },
  { ad: 'Fen bilimleri', make: () => yanCizim('microscope', [['merakın', cav(C.siyah), 0.17], ['öğretmeni', pac(C.turkuaz), 0.22], ['FEN BİLİMLERİ', mon(C.koyu), 0.095]]) },
  { ad: 'Türkçe', make: () => cerceve('corners', C.bordo, [['sözün güzelini', dan(C.bordo), 0.18], ['sizden öğrendim', { font: 'cormorant-garamond', color: C.siyah, bold: true }, 0.14], ['TÜRKÇE ÖĞRETMENİ', mon(C.gri), 0.075]], 'open-book') },
  { ad: 'İngilizce', make: () => ikiSatir('best', 'TEACHER', pac(C.kirmizi), { font: 'alfa-slab-one', color: C.lacivert }, ['books', 'red-apple', 'sparkles']) },
  { ad: 'Anaokulu', ornek: ['Elif'], make: () => [e('crayon', 0.1, 0.28, 0.32, -30), e('rainbow', 0.88, 0.26, 0.34), e('teddy-bear', 0.11, 0.76, 0.28), e('artist-palette', 0.89, 0.76, 0.28), t('{ad}', 'baloo-2', 0.5, 0.36, 0.25, C.pembe, { bold: true, mw: 0.56 }), t('öğretmenim', 'pacifico', 0.5, 0.66, 0.18, C.mor, { mw: 0.56 })] },
  { ad: 'Müzik öğretmeni', make: () => yanCizim('musical-score', [['notaların', cav(C.mor), 0.17], ['ustası', { font: 'great-vibes', color: C.mor }, 0.32], ['MÜZİK ÖĞRETMENİM', mon(C.siyah), 0.08]], true) },
  { ad: 'Beden eğitimi', make: () => muhur(C.turkuaz, 'BEDEN EĞİTİMİ', 'KOŞ!', 'BİR TUR DAHA', 'oswald', 'running-shoe') },
  { ad: 'Resim öğretmeni', make: () => yanCizim('artist-palette', [['hayatımı', cav(C.siyah), 0.17], ['renklendiren', pac(C.turuncu), 0.18], ['öğretmenim', pac(C.mor), 0.18]]) },
  { ad: 'Müdür', ornek: ['Kemal'], make: () => odul('OKUL MÜDÜRÜMÜZ', '{ad}', 'SAYGIYLA', C.lacivert, 'school') },
  { ad: 'Sınıfımız', ornek: ['4/B'], make: () => [t('{AD}', 'bungee', 0.5, 0.18, 0.22, C.mavi), foto(0, 0.5, 0.58, 0.56, { shape: 'rounded', crop: 1.8 }), t('iyi ki sınıfınızdayız', 'caveat', 0.5, 0.92, 0.12, C.siyah, { bold: true }), e('school', 0.1, 0.2, 0.24), e('books', 0.9, 0.2, 0.24)] },
  { ad: 'Kırmızı kalem', make: () => [t('Not:', 'caveat', 0.2, 0.2, 0.17, C.siyah, { bold: true }), t('100', 'caveat-brush', 0.5, 0.5, 0.42, C.kirmizi, { r: -8 }), k('ring', 0.5, 0.5, 0.78, C.kirmizi, 1.45, -8), t('en iyi öğretmen', 'caveat-brush', 0.5, 0.9, 0.14, C.siyah)] },
  { ad: 'Öğretmen yakıtı', make: () => yukleniyor('ÖĞRETMEN YAKITI', 25, 'teneffüste kahve gerekli', C.kahve, 'hot-beverage', 'bungee') },
  { ad: '24 Kasım', make: () => [desen('ph', 'book-open', C.mavi, 0.2), t('24', 'abril-fatface', 0.2, 0.5, 0.56, C.kirmizi), t('KASIM', 'cinzel', 0.65, 0.27, 0.17, C.lacivert, { bold: true }), t('Öğretmenler Günü', 'dancing-script', 0.65, 0.55, 0.17, C.siyah, { bold: true, mw: 0.56 }), t('kutlu olsun', 'caveat', 0.65, 0.8, 0.15, C.bordo, { bold: true })] },
  { ad: 'Fotoğraflı öğretmen', make: () => fotoYan('circle', C.kirmizi, [['canım', cav(C.siyah), 0.16], ['Öğretmenim', pac(C.kirmizi), 0.16], ['sizi seviyoruz', pat(C.siyah), 0.1]], 'red-apple') },
]);

export const okul: Template[] = group('Mezuniyet ve okul', 'mzn', [
  { ad: 'Mezun oldum', ornek: ['Deniz Yılmaz'], make: () => [e('graduation-cap', 0.5, 0.2, 0.34), t('Mezun oldum', 'playfair-display', 0.5, 0.55, 0.2, C.lacivert, { bold: true }), t('{ad} · 2027', 'montserrat', 0.5, 0.83, 0.11, C.siyah)] },
  { ad: 'Kep atma', ornek: ['Burcu'], make: () => [e('graduation-cap', 0.14, 0.24, 0.3, -20), e('graduation-cap', 0.86, 0.2, 0.24, 24), e('graduation-cap', 0.76, 0.8, 0.2, -12), t('BAŞARDIM', 'anton', 0.5, 0.45, 0.3, C.bordo, { mw: 0.56 }), t('{ad} · mezun', 'dancing-script', 0.45, 0.76, 0.16, C.siyah, { bold: true, mw: 0.5 })] },
  { ad: 'Sınıfı 2027', make: () => muhur(C.lacivert, 'MEZUNLAR', '2027', 'GURURLUYUZ', 'oswald', 'graduation-cap') },
  { ad: 'Diploma', ornek: ['Ece Kurt'], make: () => odul('DİPLOMA', '{ad}', 'BAŞARIYLA MEZUN', C.altin, 'graduation-cap') },
  { ad: 'Yükleniyor: diploma', make: () => yukleniyor('DİPLOMA İNDİRİLİYOR', 100, 'artık iş arama modu', C.yesil, 'graduation-cap', 'vt323') },
  { ad: 'Sınav modu', make: () => uyari('DİKKAT', ['SINAV', 'HAFTASI', 'SESSİZLİK'], 'nerd-face') },
  { ad: 'Çalışkan öğrenci', make: () => liste('Ders planı', [['Kahve', true], ['Not çıkar', true], ['Uyku', true], ['Ders', false]], C.mavi, 'books') },
  { ad: 'Üniversiteli', make: () => ikiSatir('artık', 'ÜNİVERSİTELİ', cav(C.mor), { font: 'bebas-neue', color: C.lacivert }, ['backpack', 'party-popper', 'glowing-star']) },
  { ad: 'Kazandım', ornek: ['Umut'], make: () => ikiSatir('{ad}', 'KAZANDI!', pac(C.yesil), { font: 'anton', color: C.koyu }, ['trophy', 'confetti-ball', 'party-popper']) },
  { ad: 'Karne günü', make: () => yanCizim('spiral-notepad', [['karne', cav(C.siyah), 0.18], ['PEKİYİ', { font: 'luckiest-guy', color: C.kirmizi }, 0.28], ['tatil başlasın', pac(C.turuncu), 0.15]]) },
  { ad: 'İlk gün', ornek: ['Zeynep'], make: () => [e('school', 0.16, 0.5, 0.46), t('{ad}', 'gloria-hallelujah', 0.65, 0.24, 0.22, C.mor, { mw: 0.54 }), t('okulun ilk günü', 'patrick-hand', 0.65, 0.52, 0.15, C.siyah, { mw: 0.54 }), t('1. SINIF', 'bungee', 0.65, 0.78, 0.16, C.turuncu)] },
  { ad: 'Kütüphane', make: () => [e('books', 0.15, 0.52, 0.48), t('bir kitap daha', 'caveat', 0.64, 0.26, 0.17, C.kahve, { bold: true }), t('ve yatacağım', 'cormorant-garamond', 0.64, 0.52, 0.16, C.siyah, { bold: true, italic: true }), t('(yalan)', 'courier-prime', 0.64, 0.78, 0.12, C.kirmizi, { bold: true })] },
  { ad: 'Fotoğraflı mezun', ornek: ['Selin'], make: () => [foto(0, 0.27, 0.5, 0.78, { shape: 'circle', border: C.altin }), e('graduation-cap', 0.14, 0.16, 0.3, -20), t('MEZUN', 'cinzel', 0.75, 0.3, 0.19, C.lacivert, { bold: true }), t('{ad}', 'great-vibes', 0.75, 0.57, 0.25, C.altin, { mw: 0.44 }), t('2027', 'cinzel', 0.75, 0.82, 0.14, C.siyah, { bold: true })] },
  { ad: 'Staj bitti', make: () => ustCizim('party-popper', 'Staj bitti!', { font: 'luckiest-guy', color: C.pembe }, 'kahveleri artık ben yapmıyorum', cav(C.siyah)) },
]);

/** Meslek: iki farklı görünüm. */
interface Job { ad: string; ikon: string; simge: string; renk: string; soz: string }
const JOBS: Job[] = [
  { ad: 'Doktor', ikon: 'health-worker', simge: 'stethoscope', renk: C.gok, soz: 'şifa dağıtır' },
  { ad: 'Hemşire', ikon: 'woman-health-worker', simge: 'heartbeat', renk: C.pembe, soz: 'iyiliğin eli' },
  { ad: 'Diş Hekimi', ikon: 'tooth', simge: 'tooth', renk: C.turkuaz, soz: 'gülüş mimarı' },
  { ad: 'Eczacı', ikon: 'pill', simge: 'pill', renk: C.yesil, soz: 'derdin dermanı' },
  { ad: 'Veteriner', ikon: 'dog-face', simge: 'paw-print', renk: C.turuncu, soz: 'patilerin dostu' },
  { ad: 'Mühendis', ikon: 'construction-worker', simge: 'gear', renk: C.mavi, soz: 'çözüm üretir' },
  { ad: 'Mimar', ikon: 'building-construction', simge: 'ruler', renk: C.kahve, soz: 'hayali çizer' },
  { ad: 'Yazılımcı', ikon: 'technologist', simge: 'code', renk: C.mor, soz: 'bende çalışıyordu' },
  { ad: 'Avukat', ikon: 'balance-scale', simge: 'scales', renk: C.bordo, soz: 'adaletin sesi' },
  { ad: 'Muhasebeci', ikon: 'bar-chart', simge: 'calculator', renk: C.koyu, soz: 'kuruşu kuruşuna' },
  { ad: 'Aşçı', ikon: 'cook', simge: 'cooking-pot', renk: C.kirmizi, soz: 'lezzet ustası' },
  { ad: 'Pastacı', ikon: 'birthday-cake', simge: 'cake', renk: C.pembe, soz: 'tatlı eller' },
  { ad: 'Kuaför', ikon: 'person-getting-haircut', simge: 'scissors', renk: C.mor, soz: 'saçın sihirbazı' },
  { ad: 'Berber', ikon: 'barber-pole', simge: 'scissors', renk: C.lacivert, soz: 'tıraş sohbetle' },
  { ad: 'Polis', ikon: 'police-officer', simge: 'police-car', renk: C.lacivert, soz: 'huzurun bekçisi' },
  { ad: 'İtfaiyeci', ikon: 'firefighter', simge: 'fire', renk: C.kirmizi, soz: 'cesur yürek' },
  { ad: 'Pilot', ikon: 'pilot', simge: 'airplane', renk: C.gok, soz: 'bulutların üstünde' },
  { ad: 'Kaptan', ikon: 'ship', simge: 'anchor', renk: C.lacivert, soz: 'rotası belli' },
  { ad: 'Şoför', ikon: 'delivery-truck', simge: 'steering-wheel', renk: C.turuncu, soz: 'yolların ustası' },
  { ad: 'Çiftçi', ikon: 'farmer', simge: 'tractor', renk: C.yesil, soz: 'toprağın emeği' },
  { ad: 'Fotoğrafçı', ikon: 'camera-with-flash', simge: 'camera', renk: C.siyah, soz: 'anı yakalar' },
  { ad: 'Tasarımcı', ikon: 'artist-palette', simge: 'paint-brush', renk: C.pembe, soz: 'pikseline kadar' },
  { ad: 'Müzisyen', ikon: 'guitar', simge: 'music-notes', renk: C.mor, soz: 'ritmi tutar' },
  { ad: 'Gazeteci', ikon: 'newspaper', simge: 'newspaper', renk: C.siyah, soz: 'haberin peşinde' },
  { ad: 'Psikolog', ikon: 'brain', simge: 'brain', renk: C.turkuaz, soz: 'dinlemeyi bilir' },
  { ad: 'Fizyoterapist', ikon: 'person-cartwheeling', simge: 'barbell', renk: C.gok, soz: 'harekete devam' },
  { ad: 'Laborant', ikon: 'test-tube', simge: 'flask', renk: C.turkuaz, soz: 'sonuç birazdan' },
  { ad: 'Satışçı', ikon: 'chart-increasing', simge: 'handshake', renk: C.turuncu, soz: 'hedef aşıldı' },
  { ad: 'Garson', ikon: 'fork-and-knife-with-plate', simge: 'fork-knife', renk: C.bordo, soz: 'hemen geliyor' },
  { ad: 'Elektrikçi', ikon: 'high-voltage', simge: 'lightning', renk: C.sari, soz: 'şalteri indir' },
  { ad: 'Tamirci', ikon: 'hammer-and-wrench', simge: 'wrench', renk: C.gri, soz: 'sesi dinler anlar' },
  { ad: 'Terzi', ikon: 'sewing-needle', simge: 'scissors', renk: C.mor, soz: 'tam ölçüsünde' },
  { ad: 'Emlakçı', ikon: 'house', simge: 'house', renk: C.koyu, soz: 'doğru adres' },
  { ad: 'Kuryeci', ikon: 'motor-scooter', simge: 'package', renk: C.kirmizi, soz: 'kapıdayım' },
  { ad: 'Antrenör', ikon: 'sports-medal', simge: 'barbell', renk: C.yesil, soz: 'son bir set' },
  { ad: 'Bankacı', ikon: 'bank', simge: 'bank', renk: C.lacivert, soz: 'sıra numaranız' },
];

export const meslek: Template[] = [
  ...group('Meslekler', 'msl', JOBS.map((j) => ({
    ad: j.ad,
    etiket: j.soz,
    ornek: ['Deniz'] as [string],
    make: () => [
      e(j.ikon, 0.17, 0.5, 0.48),
      t('{ad}', 'caveat', 0.67, 0.2, 0.17, C.gri, { bold: true, mw: 0.54 }),
      t(j.ad.toLocaleUpperCase('tr-TR'), 'bebas-neue', 0.67, 0.48, 0.32, j.renk, { mw: 0.56 }),
      t(j.soz, 'pacifico', 0.67, 0.78, 0.14, C.siyah, { mw: 0.54 }),
    ],
  }))),
  ...group('Meslekler', 'msm', JOBS.map((j, n) => ({
    ad: `${j.ad} mührü`,
    etiket: j.soz,
    ornek: ['Deniz'] as [string],
    make: () => {
      const dark = j.renk === C.sari ? C.siyah : j.renk;
      if (n % 3 === 0) return muhur(dark, `${j.ad.toLocaleUpperCase('tr-TR')}`, '{AD}', j.soz.toLocaleUpperCase('tr-TR'), 'oswald', j.ikon);
      if (n % 3 === 1) {
        return [
          desen('ph', j.simge, dark, 0.25, 0.22),
          k('rounded', 0.5, 0.5, 0.6, dark, 2.15),
          t(j.ad, 'lobster', 0.5, 0.42, 0.23, C.beyaz, { mw: 0.7 }),
          t('{AD}', 'montserrat', 0.5, 0.68, 0.1, C.beyaz, { bold: true, mw: 0.68 }),
        ];
      }
      return odul(`EN İYİ ${j.ad.toLocaleUpperCase('tr-TR')}`, '{ad}', j.soz.toLocaleUpperCase('tr-TR'), dark, j.ikon);
    },
  }))),
];

export const MESLEK = [...ogretmen, ...okul, ...meslek];

// Penguen: sevgili ve çift (penguenler ömür boyu tek eşlidir, sevdiğine çakıl taşı verir), mizah ve meme,
// çocuk ve aile. Bütün çizimler sitenin kendi süsleridir; çizgi film karakteri kullanılmaz.
import { C, Template, desen, e, foto, group, k, t } from './araclar';
import { fotoYan, ikiSatir, liste, odul, uyari, yanCizim, yukleniyor } from './kalip';
import { barlar, ikiPanel, kimse, kutu, sohbet } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const BUZ = '#A8DCF0';
const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });

const liste_: Item[] = [
  // Sevgili ve çift
  { ad: 'Sen benim penguenimsin', etiket: 'sevgili aşk çift', make: () => [
    e('penguin', 0.11, 0.56, 0.4, -6), e('penguin', 0.89, 0.56, 0.4, 6),
    t('Sen benim', 'great-vibes', 0.5, 0.3, 0.2, C.lacivert, { mw: 0.5 }),
    t('PENGUENİMSİN', 'luckiest-guy', 0.5, 0.56, 0.15, C.mavi, { mw: 0.5 }),
    e('red-heart', 0.5, 0.82, 0.18),
  ] },
  { ad: 'Çakıl taşı', etiket: 'sevgili aşk taş hediye', ornek: ['Elif', 'Can'], make: () => [
    e('penguin', 0.17, 0.5, 0.56, -4), e('rock', 0.34, 0.82, 0.14),
    t('Penguenler sevdiğine\nen güzel çakıl taşını verir', 'patrick-hand', 0.65, 0.24, 0.1, C.gri, { mw: 0.6 }),
    t('Benim taşım sensin', 'great-vibes', 0.65, 0.58, 0.17, C.kirmizi, { mw: 0.6 }),
    t('{es}', 'luckiest-guy', 0.65, 0.83, 0.14, C.lacivert, { mw: 0.5 }),
  ] },
  { ad: 'Ömür boyu tek eş', etiket: 'sevgili evlilik yıl dönümü', ornek: ['Elif', 'Can'], make: () => [
    k('heart', 0.24, 0.5, 0.82, BUZ, 1.12),
    e('penguin', 0.17, 0.53, 0.3, -4), e('penguin', 0.31, 0.53, 0.3, 4),
    t('PENGUENLER', 'oswald', 0.7, 0.2, 0.1, C.gri, { bold: true, mw: 0.5 }),
    t('ömür boyu\ntek eşlidir', 'great-vibes', 0.7, 0.46, 0.15, C.lacivert, { mw: 0.52 }),
    t('{ad} & {es}', 'luckiest-guy', 0.7, 0.8, 0.12, C.kirmizi, { mw: 0.52 }),
  ] },
  { ad: 'Gel sarılalım', etiket: 'sarılma sevgi kış', make: () => [
    e('penguin', 0.12, 0.6, 0.36, -8), e('penguin', 0.25, 0.56, 0.42), e('penguin', 0.38, 0.6, 0.36, 8),
    t('Penguenler ısınmak için\nbirbirine sokulur', 'patrick-hand', 0.74, 0.28, 0.1, C.gri, { mw: 0.48 }),
    t('Gel sarılalım', 'great-vibes', 0.74, 0.64, 0.17, C.kirmizi, { mw: 0.48 }),
  ] },
  { ad: 'Penguen çift fotoğraflı', etiket: 'fotoğraf sevgili', make: () => fotoYan('heart', undefined, [
    ['benim', cav(C.gri), 0.15], ['PENGUENİM', { font: 'luckiest-guy', color: C.lacivert }, 0.2], ['ömür boyu', pac(C.kirmizi), 0.15],
  ], 'penguin') },

  // Mizah ve meme
  { ad: 'Dağlara gidiyorum', etiket: 'meme bırakıp gitmek dağ', make: () => [
    e('snow-capped-mountain', 0.74, 0.42, 0.62), e('penguin', 0.4, 0.7, 0.34, 6),
    t('Her şeyi bırakıp', 'archivo-black', 0.3, 0.16, 0.1, C.siyah, { mw: 0.56 }),
    t('dağlara gidiyorum', 'archivo-black', 0.3, 0.3, 0.1, C.mavi, { mw: 0.56 }),
    t('beni aramayın', 'caveat', 0.74, 0.9, 0.12, C.gri, { bold: true }),
  ] },
  { ad: 'Pazartesi penguen', etiket: 'pazartesi alarm meme', make: () => kimse('Pazartesi sabahı alarm çaldı', 'yataktan çıkmayan penguen', 'penguin', C.lacivert) },
  { ad: 'Klima 16 derece', etiket: 'ofis klima soğuk iş', make: () => kimse('Ofiste klima 16 dereceye ayarlandı', 'işe uyum sağladım', 'penguin', C.gok) },
  { ad: 'Penguen hızı', etiket: 'yavaş acele yok', make: () => [
    e('penguin', 0.12, 0.72, 0.3), e('penguin', 0.27, 0.74, 0.26), e('penguin', 0.4, 0.76, 0.22),
    t('Acelem yok', 'luckiest-guy', 0.66, 0.24, 0.16, C.lacivert, { mw: 0.6 }),
    t('penguen hızıyla\ngeliyorum', 'caveat', 0.66, 0.54, 0.14, C.gri, { bold: true, mw: 0.6 }),
  ] },
  { ad: 'Uçamıyorum ama', etiket: 'tatlı komik', make: () => ikiSatir('uçamıyorum ama', 'ÇOK TATLIYIM', cav(C.gri), { font: 'luckiest-guy', color: C.lacivert }, ['penguin', 'sparkles']) },
  { ad: 'Balık yoksa', etiket: 'yemek açlık komik', make: () => [
    e('penguin', 0.18, 0.52, 0.52), e('fish', 0.38, 0.2, 0.16, -20),
    t('Balık yoksa', 'archivo-black', 0.66, 0.34, 0.13, C.gok, { mw: 0.6 }),
    t('ben de yokum', 'pacifico', 0.66, 0.62, 0.17, C.turuncu, { mw: 0.6 }),
  ] },
  { ad: 'Soğuk mu', etiket: 'kış soğuk serin', make: () => [
    e('penguin', 0.18, 0.52, 0.52), e('snowflake', 0.38, 0.18, 0.14),
    t('Soğuk mu?', 'archivo-black', 0.66, 0.32, 0.15, C.gok, { mw: 0.6 }),
    t('Ben buna serin derim', 'caveat', 0.66, 0.62, 0.15, C.lacivert, { bold: true, mw: 0.6 }),
  ] },
  { ad: 'Kış modu yükleniyor', etiket: 'kış battaniye', make: () => yukleniyor('KIŞ MODU AÇILIYOR', 72, 'battaniye aranıyor', C.gok, 'penguin') },
  { ad: 'Penguen geçidi', etiket: 'uyarı levha', make: () => uyari('DİKKAT', ['PENGUEN', 'GEÇİDİ', 'YAVAŞ YÜRÜYÜN'], 'penguin', BUZ) },
  { ad: 'Bir penguenin günü', etiket: 'grafik istatistik', make: () => barlar('BİR PENGUENİN GÜNÜ', [['Balık', 92, C.turuncu], ['Kayma', 80, C.gok], ['Uyku', 70, C.lacivert], ['Uçmak', 3, C.kirmizi]], 'oswald') },
  { ad: 'Penguen işleri', etiket: 'liste yapılacaklar', make: () => liste('Penguen işleri', [['Balık ye', true], ['Buzda kay', true], ['Uç', false], ['Tekrar kay', true]], C.gok, 'penguin') },
  { ad: 'Uçabiliyor musun', etiket: 'sohbet mesaj', make: () => sohbet([['Uçabiliyor musun?', false], ['Hayır', true], ['Peki ne yapıyorsun?', false], ['Çok güzel yürüyorum', true]], C.lacivert, 'penguin') },
  { ad: 'Beklenti ve gerçek', etiket: 'beklenti gerçek meme', make: () => ikiPanel(['BEKLENTİ', 'eagle', 'süzülerek uçmak'], ['GERÇEK', 'penguin', 'göbekle kaymak'], C.gok, C.lacivert) },
  { ad: 'Buz gibi sakin', etiket: 'sakin huzur', make: () => [
    k('circle', 0.5, 0.46, 0.8, BUZ), e('penguin', 0.5, 0.44, 0.5),
    t('BUZ GİBİ SAKİN', 'bebas-neue', 0.5, 0.92, 0.12, C.lacivert, { mw: 0.8 }),
  ] },

  // Aile ve çocuk
  { ad: 'Takım elbise doğuştan', etiket: 'baba damat şık', ornek: ['Baba'], make: () => yanCizim('penguin', [
    ['bu takım elbise', cav(C.gri), 0.14], ['DOĞUŞTAN', { font: 'bebas-neue', color: C.siyah }, 0.3], ['{ad}', pac(C.mavi), 0.17],
  ]) },
  { ad: 'Penguen ailesi', etiket: 'aile kalabalık', ornek: ['Yılmaz'], make: () => [
    e('penguin', 0.13, 0.58, 0.48), e('penguin', 0.31, 0.58, 0.44), e('penguin', 0.46, 0.7, 0.26),
    t('{AD} AİLESİ', 'archivo-black', 0.78, 0.38, 0.11, C.lacivert, { mw: 0.4 }),
    t('kalabalık ve sıcak', 'caveat', 0.78, 0.62, 0.13, C.gri, { bold: true, mw: 0.4 }),
  ] },
  { ad: 'Minik penguen doğum günü', etiket: 'doğum günü çocuk', ornek: ['Ece'], make: () => [
    e('penguin', 0.18, 0.52, 0.5), e('birthday-cake', 0.35, 0.82, 0.18),
    t('İyi ki doğdun', 'pacifico', 0.66, 0.28, 0.16, C.mavi, { mw: 0.58 }),
    t('minik penguen', 'caveat', 0.66, 0.52, 0.14, C.gri, { bold: true, mw: 0.58 }),
    t('{ad}', 'luckiest-guy', 0.66, 0.78, 0.18, C.turuncu, { mw: 0.58 }),
  ] },
  { ad: 'Kardeşim penguenim', etiket: 'kardeş abla abi', make: () => ikiSatir('kardeşim', 'PENGUENİM', pac(C.mavi), { font: 'archivo-black', color: C.siyah }, ['penguin', 'red-heart']) },
  { ad: 'Penguen desenli isim', etiket: 'isim desen çocuk', ornek: ['Defne'], make: () => [
    desen('fl', 'penguin', C.siyah, 0.35, 0.22), kutu('rounded', 0.5, 0.5, 0.62, 0.4, C.beyaz),
    t('{ad}', 'pacifico', 0.5, 0.5, 0.22, C.lacivert, { mw: 0.56 }),
  ] },
  { ad: 'Yılın pengueni', etiket: 'ödül sertifika', ornek: ['Mert'], make: () => odul('YILIN PENGUENİ', '{ad}', 'en tatlı yürüyüş ödülü', C.gok, 'penguin') },
  { ad: 'Penguenle fotoğraf', etiket: 'fotoğraf çocuk', make: () => [
    foto(0, 0.3, 0.5, 0.78, { shape: 'circle', border: C.gok }), e('penguin', 0.52, 0.76, 0.26, 8),
    t('Benim', 'caveat', 0.78, 0.3, 0.15, C.gri, { bold: true }), t('minik', 'pacifico', 0.78, 0.52, 0.17, C.mavi),
    t('penguenim', 'pacifico', 0.78, 0.74, 0.15, C.lacivert, { mw: 0.4 }),
  ] },
];

export const penguen: Template[] = group('Penguen', 'pgn', liste_);

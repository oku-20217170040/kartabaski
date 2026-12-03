// Taraftar şablonları: dört büyükler, Vanspor ve Amedspor. Kulüp renkleri, lakaplar ve kuruluş yılları;
// arma çizimi kendi şekillerimizle yapılır (resmi logo dosyası kullanılmaz). Sonda takımdan bağımsız taraftar şakaları.
import type { Layer } from '../model';
import { C, Template, desen, e, foto, group, i, k, t } from './araclar';
import { barlar, fis, gazete, koleksiyon, kutu, rozet, sohbet } from './kalip2';
import { muhur } from './kalip';

type Item = Omit<Template, 'grup' | 'id'>;

interface Takim {
  /** Kupada yazan ad. */
  ad: string;
  kisa: string;
  lakap: string;
  /** Koyu zemindeki yazı rengi; açık renk koyunun üstünde okunmuyorsa (Amedspor: kırmızı-yeşil). */
  yazi?: string;
  /** Kuruluş yılı; kaynaklar ayrışıyorsa boş. */
  yil?: string;
  sehir: string;
  /** Koyu renk: beyaz kupada yazı rengi ve dolgu. */
  koyu: string;
  /** Açık renk: yalnız dolgu ya da koyu zemin üstünde yazı. */
  acik: string;
  /** Renklerin adı: "SARI KIRMIZI". */
  renkler: [string, string];
  /** Hangi renk önce okunur (yazı sırası). */
  ilkAcik: boolean;
  ikon: string;
  no: string;
  slogan: string;
  ses: string;
}

const TAKIMLAR: Takim[] = [
  { ad: 'GALATASARAY', kisa: 'GS', lakap: 'Cimbom', yil: '1905', sehir: 'İstanbul', koyu: '#A90432', acik: '#FDB912', renkler: ['SARI', 'KIRMIZI'], ilkAcik: true, ikon: 'lion', no: '10', slogan: 'Doğuştan aslan', ses: 'Cimbombom' },
  { ad: 'FENERBAHÇE', kisa: 'FB', lakap: 'Kanarya', yil: '1907', sehir: 'İstanbul', koyu: '#163962', acik: '#FFD200', renkler: ['SARI', 'LACİVERT'], ilkAcik: true, ikon: 'bird', no: '7', slogan: 'Kanarya ruhu', ses: 'Fener ol' },
  { ad: 'BEŞİKTAŞ', kisa: 'BJK', lakap: 'Kara Kartal', yil: '1903', sehir: 'İstanbul', koyu: '#141414', acik: '#FFFFFF', renkler: ['SİYAH', 'BEYAZ'], ilkAcik: false, ikon: 'eagle', no: '9', slogan: 'Kartal yuvasında', ses: 'Çarşı her yerde' },
  { ad: 'TRABZONSPOR', kisa: 'TS', lakap: 'Fırtına', yil: '1967', sehir: 'Trabzon', koyu: '#7A1E3A', acik: '#4BB4E6', renkler: ['BORDO', 'MAVİ'], ilkAcik: false, ikon: 'water-wave', no: '61', slogan: 'Karadeniz fırtınası', ses: 'Fırtına geliyor' },
  { ad: 'VANSPOR', kisa: 'VAN', lakap: 'Van', yil: '1982', sehir: 'Van', koyu: '#141414', acik: '#D7141A', renkler: ['KIRMIZI', 'SİYAH'], ilkAcik: true, ikon: 'cat-face', no: '65', slogan: 'Van’ın gururu', ses: 'Haydi Vanspor' },
  { ad: 'AMEDSPOR', kisa: 'AMED', lakap: 'Amed', yil: '1990', sehir: 'Diyarbakır', yazi: C.beyaz, koyu: '#1F7A3A', acik: '#D3202A', renkler: ['KIRMIZI', 'YEŞİL'], ilkAcik: true, ikon: 'red-heart', no: '21', slogan: 'Amed’in gururu', ses: 'Haydi Amed' },
];

const anton = (text: string, x: number, y: number, s: number, color: string, mw = 0.86) => t(text, 'anton', x, y, s, color, { mw });
const osw = (text: string, x: number, y: number, s: number, color: string, mw = 0.86) => t(text, 'oswald', x, y, s, color, { bold: true, mw });
/** Koyu zemin üstünde okunur yazı rengi. */
const ustYazi = (tk: Takim) => tk.yazi ?? (tk.acik === '#FFFFFF' ? C.beyaz : tk.acik);

/** Formanın sırtı: isim ve numara, iki yanda kulüp renginde şeritler. */
const forma = (tk: Takim): Layer[] => [
  kutu('rounded', 0.5, 0.5, 0.62, 0.96, tk.koyu),
  kutu('band', 0.235, 0.5, 0.05, 0.96, tk.acik),
  kutu('band', 0.765, 0.5, 0.05, 0.96, tk.acik),
  t('{AD}', 'oswald', 0.5, 0.2, 0.12, ustYazi(tk), { bold: true, mw: 0.46 }),
  anton(tk.no, 0.5, 0.58, 0.52, ustYazi(tk), 0.46),
  t(tk.ad, 'oswald', 0.5, 0.9, 0.055, C.beyaz, { mw: 0.44 }),
];

/** Atkı: renk renk bantlar, ortada takım adı. */
const atki = (tk: Takim): Layer[] => [
  ...[0, 1, 2, 3, 4].map((j) => k('band', 0.5, 0.1 + j * 0.2, 0.2, j % 2 ? tk.acik : tk.koyu, 7.5)),
  anton(tk.ad, 0.5, 0.5, 0.17, ustYazi(tk), 0.9),
  osw(tk.slogan.toLocaleUpperCase('tr-TR'), 0.5, 0.1, 0.1, ustYazi(tk), 0.9),
  osw(tk.yil ? `${tk.sehir.toLocaleUpperCase('tr-TR')} · ${tk.yil}` : tk.sehir.toLocaleUpperCase('tr-TR'), 0.5, 0.9, 0.1, ustYazi(tk), 0.9),
];

/** Kısa adın altına lakap; lakap kısa adla aynıysa (VAN, AMED) tam ad. */
const altAd = (tk: Takim): string => {
  const l = tk.lakap.toLocaleUpperCase('tr-TR');
  return l === tk.kisa ? tk.ad : l;
};

/** Açık renk adı koyu kenarlı, koyu renk adı düz yazılır (kenar koyuyu boğmasın). */
const renkYazi = (text: string, y: number, acikMi: boolean, acik: string, koyu: string): Layer =>
  t(text, 'anton', 0.5, y, 0.24, acikMi ? acik : koyu, acikMi ? { mw: 0.8, fx: 'outline', fxColor: koyu } : { mw: 0.8 });

/** "kalbim" el yazısı, altında iki renk adı kendi renginde. */
const kalbim = (tk: Takim): Layer[] => {
  const [a, b] = tk.renkler;
  const acikYazi = tk.acik === '#FFFFFF' ? C.gri : tk.acik;
  return [
    t('kalbim', 'pacifico', 0.5, 0.22, 0.17, C.siyah),
    renkYazi(a, 0.49, tk.ilkAcik, acikYazi, tk.koyu),
    renkYazi(b, 0.77, !tk.ilkAcik, acikYazi, tk.koyu),
    e('red-heart', 0.12, 0.24, 0.16, -10), e(tk.ikon, 0.88, 0.24, 0.18, 8),
  ];
};

/** Kendi çizimimiz arma: kalkan içinde kısa ad ve yıl. */
const arma = (tk: Takim): Layer[] => [
  kutu('shield', 0.5, 0.5, 0.5, 0.94, tk.acik === '#FFFFFF' ? C.gri : tk.acik),
  kutu('shield', 0.5, 0.48, 0.42, 0.8, tk.koyu),
  anton(tk.kisa, 0.5, 0.42, 0.3, ustYazi(tk), 0.34),
  osw(tk.yil ?? tk.sehir.toLocaleUpperCase('tr-TR'), 0.5, 0.68, 0.1, ustYazi(tk), 0.3),
  e(tk.ikon, 0.13, 0.5, 0.26, -8),
  e('soccer-ball', 0.87, 0.5, 0.22, 8),
];

/** Kuruluş yılı dev rakamla. */
const yil = (tk: Takim): Layer[] => [
  t('SINCE', 'oswald', 0.5, 0.12, 0.08, C.gri, { bold: true }),
  anton(tk.yil ?? tk.no, 0.5, 0.46, 0.56, tk.koyu, 0.8),
  kutu('band', 0.5, 0.84, 0.8, 0.16, tk.koyu),
  osw(tk.ad, 0.5, 0.84, 0.11, ustYazi(tk), 0.76),
];

/** Maç bileti. */
const bilet = (tk: Takim): Layer[] => [
  kutu('ticket', 0.5, 0.5, 0.92, 0.78, tk.koyu),
  kutu('dashed-line', 0.72, 0.5, 0.012, 0.66, C.beyaz, 90),
  osw('MAÇ GÜNÜ · TRİBÜN BİLETİ', 0.37, 0.26, 0.07, ustYazi(tk), 0.56),
  anton(tk.ad, 0.37, 0.48, 0.17, C.beyaz, 0.56),
  t('{AD} · KAPALI TRİBÜN', 'oswald', 0.37, 0.7, 0.065, C.beyaz, { mw: 0.56 }),
  anton(tk.no, 0.85, 0.42, 0.22, ustYazi(tk), 0.2),
  osw('KOLTUK', 0.85, 0.64, 0.055, C.beyaz, 0.2),
];

/** Skor tabelası: biz 3, onlar 0. */
const skor = (tk: Takim): Layer[] => [
  kutu('rounded', 0.5, 0.48, 0.92, 0.66, C.cam),
  osw(tk.kisa, 0.2, 0.3, 0.1, C.beyaz, 0.28),
  osw('RAKİP', 0.8, 0.3, 0.1, C.acikGri, 0.28),
  t('3', 'vt323', 0.32, 0.58, 0.36, tk.acik === '#FFFFFF' ? C.beyaz : tk.acik),
  t('-', 'vt323', 0.5, 0.56, 0.3, C.beyaz),
  t('0', 'vt323', 0.68, 0.58, 0.36, C.acikGri),
  osw('90+4 · MAÇ SONUCU', 0.5, 0.9, 0.07, tk.koyu, 0.8),
];

const listeFor = (tk: Takim): Item[] => {
  const ad = tk.ad.charAt(0) + tk.ad.slice(1).toLocaleLowerCase('tr-TR');
  const etiket = `${tk.ad.toLocaleLowerCase('tr-TR')} ${tk.kisa.toLocaleLowerCase('tr-TR')} ${tk.lakap.toLocaleLowerCase('tr-TR')} taraftar futbol`;
  return [
    { ad: `${ad}: forma`, etiket, ornek: ['Emre'], make: () => forma(tk) },
    { ad: `${ad}: atkı`, etiket, make: () => atki(tk) },
    { ad: `${ad}: kalbim`, etiket, make: () => kalbim(tk) },
    { ad: `${ad}: arma`, etiket, make: () => arma(tk) },
    { ad: `${ad}: kuruluş`, etiket, make: () => yil(tk) },
    { ad: `${ad}: bilet`, etiket, ornek: ['Kerem'], make: () => bilet(tk) },
    { ad: `${ad}: skor`, etiket, make: () => skor(tk) },
    { ad: `${ad}: rozet`, etiket, make: () => rozet('DOĞUŞTAN', tk.kisa, altAd(tk), tk.koyu, 'soccer-ball') },
    { ad: `${ad}: mühür`, etiket, ornek: ['Burak'], make: () => muhur(tk.koyu, `${tk.ad} TARAFTARI`, '{AD}', tk.yil ? `SINCE ${tk.yil}` : tk.sehir.toLocaleUpperCase('tr-TR'), 'oswald', tk.ikon) },
    { ad: `${ad}: taraftar profili`, etiket, ornek: ['Deniz'], make: () => barlar(`{AD} · ${tk.kisa}`, [['SADAKAT', 100, tk.koyu], ['SES', 95, tk.acik === '#FFFFFF' ? C.gri : tk.acik], ['MAÇ KAÇIRMA', 2, C.kirmizi], ['DERBİ HEYECANI', 100, C.turuncu]]) },
    { ad: `${ad}: gazete`, etiket, make: () => gazete(`${tk.lakap.toLocaleUpperCase('tr-TR')} POSTASI`, 'ŞAMPİYON!', `${ad} taraftarı\nsevinçten uyumadı.\nKupalar havada.`, 'trophy', tk.koyu) },
    { ad: `${ad}: tezahürat`, etiket, make: () => [
      e('megaphone', 0.16, 0.5, 0.42, -10),
      anton(tk.ses.toLocaleUpperCase('tr-TR'), 0.62, 0.38, 0.2, tk.koyu, 0.6),
      t(tk.slogan, 'caveat-brush', 0.62, 0.66, 0.15, C.siyah, { mw: 0.6 }),
    ] },
    { ad: `${ad}: babamın takımı`, etiket: `${etiket} baba aile`, make: () => [
      e('man', 0.11, 0.52, 0.3), e('boy', 0.89, 0.6, 0.24),
      t('babamın takımı', 'caveat', 0.5, 0.26, 0.15, C.siyah, { bold: true, mw: 0.6 }),
      anton(tk.ad, 0.5, 0.52, 0.2, tk.koyu, 0.52),
      t('benim de takımım', 'caveat', 0.5, 0.78, 0.15, C.siyah, { bold: true, mw: 0.6 }),
    ] },
    { ad: `${ad}: fotoğraflı kart`, etiket: `${etiket} fotoğraf`, ornek: ['Arda'], make: () => koleksiyon('{AD}', `${ad} taraftarı`, [['SADAKAT', '99'], ['SES', '97'], ['TUTKU', '100']], tk.koyu, 'soccer-ball') },
    { ad: `${ad}: renk deseni`, etiket, make: () => [
      desen('ph', 'soccer-ball', tk.koyu, 0.16, 0.16),
      kutu('circle', 0.5, 0.5, 0.5, 0.75, tk.koyu),
      kutu('ring', 0.5, 0.5, 0.45, 0.68, tk.acik === '#FFFFFF' ? C.beyaz : tk.acik),
      anton(tk.kisa, 0.5, 0.46, 0.26, ustYazi(tk), 0.36),
      osw(altAd(tk), 0.5, 0.66, 0.07, C.beyaz, 0.3),
    ] },
  ];
};

const genel: Item[] = [
  { ad: 'Derbi günü', etiket: 'derbi maç taraftar', make: () => [
    kutu('band', 0.5, 0.5, 1, 0.42, C.kirmizi), anton('DERBİ GÜNÜ', 0.5, 0.48, 0.24, C.beyaz, 0.9),
    t('bugün bana kimse dokunmasın', 'caveat-brush', 0.5, 0.86, 0.12, C.siyah, { mw: 0.9 }), e('soccer-ball', 0.5, 0.14, 0.16),
  ] },
  { ad: 'Maç var', etiket: 'maç taraftar', ornek: ['Ali'], make: () => [
    e('stadium', 0.2, 0.5, 0.46), anton('MAÇ VAR', 0.64, 0.36, 0.24, C.yesil, 0.56), t('{ad} şu an meşgul', 'caveat', 0.64, 0.66, 0.14, C.siyah, { bold: true, mw: 0.56 }),
  ] },
  { ad: 'VAR incelemesi', etiket: 'var hakem', make: () => [
    kutu('rounded', 0.5, 0.42, 0.62, 0.54, C.cam), anton('VAR', 0.5, 0.36, 0.26, C.beyaz, 0.5), osw('İNCELEMEDE', 0.5, 0.58, 0.07, C.limon, 0.5),
    t('kahvem bitti mi? VAR’a soralım', 'caveat-brush', 0.5, 0.88, 0.11, C.siyah, { mw: 0.9 }),
  ] },
  { ad: 'Taraftar fişi', etiket: 'fiş maç komik', make: () => fis('TRİBÜN BÜFESİ', [['Çekirdek', '2 paket'], ['Çay', '4 bardak'], ['Bağırmak', '90 dk'], ['Ses kısıklığı', 'bedava']], 'TUTKU', 'kaybetsek de buradayız') },
  { ad: 'Tribün sohbeti', etiket: 'mesaj maç', make: () => sohbet([['Maç kaçta?', false], ['Akşam 8', true], ['Formayı giydin mi?', false], ['Sabahtan beri üstümde', true]], C.yesil, 'soccer-ball') },
  { ad: 'Futbol değil tutku', etiket: 'tutku futbol', make: () => [
    i('soccer-ball', 0.09, 0.5, 0.22, C.siyah, -12), i('soccer-ball', 0.91, 0.5, 0.22, C.siyah, 12),
    t('bu sadece', 'caveat', 0.5, 0.24, 0.13, C.gri, { bold: true }), t('FUTBOL DEĞİL', 'anton', 0.5, 0.5, 0.24, C.siyah, { mw: 0.62 }), t('tutku', 'pacifico', 0.5, 0.8, 0.18, C.kirmizi),
  ] },
  { ad: 'Takımımı kim sorarsa', etiket: 'isim takım', ornek: ['Mert', 'Bizim Takım'], make: () => [
    kutu('pill', 0.5, 0.3, 0.8, 0.28, C.lacivert), t('{AD}', 'anton', 0.5, 0.3, 0.17, C.beyaz, { mw: 0.74 }),
    t('takımı sorulmaz,', 'caveat', 0.5, 0.62, 0.13, C.siyah, { bold: true, mw: 0.86 }), t('yaşanır', 'pacifico', 0.5, 0.84, 0.15, C.lacivert),
  ] },
  { ad: 'Fotoğraflı tribün', etiket: 'fotoğraf maç', make: () => [
    foto(0, 0.3, 0.5, 0.84, { shape: 'rounded' }), e('stadium', 0.76, 0.26, 0.26),
    anton('MAÇ GÜNÜ', 0.76, 0.56, 0.14, C.siyah, 0.42), t('hep birlikte', 'caveat', 0.76, 0.76, 0.13, C.kirmizi, { bold: true, mw: 0.42 }),
  ] },
];

export const taraftar: Template[] = group('Taraftar', 'trf', [...TAKIMLAR.flatMap(listeFor), ...genel]);

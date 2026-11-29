// Retro ve afiş görünümleri ile günler, aylar: yaylar, gün batımı, gazete, film afişi, tabela, takvim.
import { C, Template, group } from './araclar';
import { film, gazete, gunBatimi, retro, serit, takvim, yol } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;
type Uclu = [string, string, string];

const SICAK: Uclu = [C.turuncu, C.sari, C.kirmizi];
const SERIN: Uclu = [C.lacivert, C.turkuaz, C.nane];
const TATLI: Uclu = [C.pembe, C.toz, C.lila];
const DOGA: Uclu = [C.koyu, C.yesil, C.cimen];
const TOPRAK: Uclu = [C.kahve, C.sutlu, C.altin];

const ARCS: [string, string, string, Uclu, string, string?][] = [
  ['Güzel günler', 'çok yakında', 'GÜZEL GÜNLER', SICAK, 'shrikhand', 'sun-with-face'],
  ['Sakin ol', 'acelesi yok', 'YAVAŞ YAVAŞ', SERIN, 'righteous', 'snail'],
  ['Tatlı hayat', 'afiyet olsun', 'TATLI HAYAT', TATLI, 'shrikhand', 'lollipop'],
  ['Doğa çocuğu', 'toprak iyi gelir', 'DOĞA ÇOCUĞU', DOGA, 'alfa-slab-one', 'evergreen-tree'],
  ['Eski toprak', 'klasik daima', 'ESKİ TOPRAK', TOPRAK, 'alfa-slab-one', 'radio'],
  ['2000’ler çocuğu', 'kasetten gelen nesil', '2000’LER ÇOCUĞU', SERIN, 'bungee', 'floppy-disk'],
  ['Doksanlar', 'sokakta büyüdük', '90’LAR RUHU', TATLI, 'bungee', 'videocassette'],
  ['İyi enerji', 'bulaştır gitsin', 'İYİ ENERJİ', SICAK, 'shrikhand', 'sparkles'],
  ['İsim retro', 'since forever', '{AD}', SICAK, 'shrikhand', 'glowing-star'],
  ['Kahve kulübü', 'üyelik ömür boyu', 'KAHVE KULÜBÜ', TOPRAK, 'righteous', 'hot-beverage'],
];

const SUNSETS: [string, string, string, string, string?, string?][] = [
  ['Gün batımı: Ege', 'EGE AKŞAMI', 'tuz, zeytin, huzur', C.turuncu, C.lacivert, 'olive'],
  ['Gün batımı: sahil', 'SAHİL KASABASI', 'bir gün taşınacağız', C.mercan, C.bordo, 'palm-tree'],
  ['Gün batımı: yaz', 'YAZ BİTMESİN', 'bir gün daha lütfen', C.sari, C.turuncu, 'beach-with-umbrella'],
  ['Gün batımı: mor', 'AKŞAM ÇAYI', 'ufka karşı', C.mor, C.lacivert, 'teapot'],
  ['Gün batımı: kamp', 'KAMP ATEŞİ', 'yıldızlar bedava', C.kirmizi, C.koyu, 'camping'],
  ['Gün batımı: isim', '{AD}', 'güneş gibi', C.turuncu, C.kahve, 'sparkles'],
  ['Gün batımı: balıkçı', 'RASTGELE', 'ağlar dolsun', C.altin, C.lacivert, 'sailboat'],
];

const PAPERS: [string, string, string, string, string, string?][] = [
  ['Gazete: doğum', 'DOĞUM GÜNÜ POSTASI', '{AD} DOĞDU!', 'Kutlamalar tüm yurtta\nsürüyor. Pasta stokları\ntükenmek üzere.', 'birthday-cake', C.kirmizi],
  ['Gazete: kahve', 'GÜNLÜK FİNCAN', 'KAHVE BİTTİ', 'Evde büyük panik.\nYetkililer markete\ndoğru yola çıktı.', 'hot-beverage', C.siyah],
  ['Gazete: aşk', 'AŞK HABERLERİ', 'EVET DEDİ!', '{ad} ile {es} hayatlarını\nbirleştiriyor. Tanıklar\nçok duygulandı.', 'ring', C.pembe],
  ['Gazete: emekli', 'ÖZGÜRLÜK TİMES', 'EMEKLİ OLDU', '{ad} alarmı kapattı.\nUzmanlar: “Bir daha\nkurmayacak.”', 'beach-with-umbrella', C.koyu],
  ['Gazete: kedi', 'PATİ GAZETESİ', 'KEDİ YİNE İTTİ', 'Olay yerinde bir bardak.\nŞüpheli hiç pişman\ndeğil.', 'cat-face', C.turuncu],
  ['Gazete: mezun', 'KAMPÜS SON DAKİKA', 'MEZUN OLDU', '{ad} diplomayı aldı.\nAilesi şokta: “Bitti mi\ngerçekten?”', 'graduation-cap', C.lacivert],
  ['Gazete: bebek', 'MİNİK HABERLER', 'EVE PATRON GELDİ', 'Yeni yönetici geceleri\ntoplantı yapıyor. Adı:\n{ad}.', 'baby', C.mor],
  ['Gazete: pazartesi', 'HAFTALIK ŞİKÂYET', 'PAZARTESİ GELDİ', 'Halk tepkili. İmza\nkampanyası kahve\nsırasında sürüyor.', 'alarm-clock', C.kirmizi],
];

const MOVIES: [string, string, string, string, string, string?][] = [
  ['Film: {ad}', 'BİR KUPA FİLMİ', '{AD}', 'bu yıl vizyonda', 'clapper-board'],
  ['Film: kahve', 'GERİLİM · 18+', 'SON KAHVE', 've kavanoz boştu', 'hot-beverage', C.bordo],
  ['Film: pazartesi', 'KORKU FİLMİ', 'PAZARTESİ 2', 'geri döndü', 'woman-zombie', C.mor],
  ['Film: aşk', 'ROMANTİK KOMEDİ', '{AD} & {ES}', 'gerçek hayattan uyarlama', 'red-heart', C.bordo],
  ['Film: uzay', 'BİLİM KURGU', 'GÖREV: UYKU', 'galaksi sessizliğe muhtaç', 'rocket', C.lacivert],
  ['Film: süper', 'AKSİYON', 'SÜPER ANNE', 'pelerinsiz kahraman', 'woman-superhero', C.kirmizi],
  ['Film: ofis', 'BELGESEL', 'MESAİ', 'gerçek insanlar, gerçek esneme', 'briefcase', C.koyu],
  ['Film: kedi', 'EPİK MACERA', 'PATİLERİN GÜCÜ', 'mama uğruna', 'tiger-face', C.kahve],
];

const ROADS: [string, [string, string, string][], string?, string?][] = [
  ['Tabela: hayat', [['arrow-up', 'MUTLULUK', '1 km'], ['arrow-right', 'KAHVE', '5 m'], ['arrow-left', 'STRES', '99 km']], C.koyu, 'yön belli'],
  ['Tabela: tatil', [['arrow-up', 'DENİZ', '3 km'], ['arrow-up-right', 'HUZUR', '4 km'], ['arrow-u-down-left', 'İŞ', 'geri']], C.mavi, 'sapağı kaçırma'],
  ['Tabela: aşk', [['arrow-up', '{ad}', '0 m'], ['arrow-right', 'EV', 'birlikte'], ['arrow-left', 'YALNIZLIK', 'kapalı']], C.bordo],
  ['Tabela: öğrenci', [['arrow-up', 'MEZUNİYET', '? km'], ['arrow-right', 'KANTİN', '20 m'], ['arrow-left', 'KÜTÜPHANE', 'bir ara']], C.lacivert],
  ['Tabela: emeklilik', [['arrow-up', 'BAHÇE', '1 km'], ['arrow-right', 'BALIK', '2 km'], ['arrow-left', 'ALARM', 'yasak']], C.kahve, 'keyif yolu'],
];

const WARN: [string, string, string, string, string?][] = [
  ['Şerit: dokunma', 'DİKKAT', 'KUPAMA DOKUNMA', 'ihlal edene çay yok'],
  ['Şerit: uyanıyor', 'LÜTFEN BEKLEYİN', 'UYANIYORUM', 'tahmini süre: 2 kupa'],
  ['Şerit: odak', 'ÇALIŞMA ALANI', 'ODAKTAYIM', 'yalnız yemek haberi için bölün'],
  ['Şerit: açlık', 'TEHLİKE BÖLGESİ', 'AÇIM', 'yaklaşırken atıştırmalık getirin'],
  ['Şerit: anne', 'SON UYARI', 'ÜÇE KADAR SAYIYORUM', 'bir… iki…', C.turuncu],
  ['Şerit: yeni ehliyet', 'ACEMİ SÜRÜCÜ', '{AD} YOLDA', 'korna yerine sabır'],
];

export const retroPoster: Template[] = group('Retro ve poster', 'rtr', [
  ...ARCS.map(([ad, ust, baslik, renkler, font, ikon]): Item => ({ ad, etiket: 'retro nostalji gökkuşağı', ornek: ['Arda'], make: () => retro(ust, baslik, renkler, font, ikon) })),
  ...SUNSETS.map(([ad, baslik, alt, renk, yazi, ikon]): Item => ({ ad, etiket: 'gün batımı retro yaz', ornek: ['Güneş'], make: () => gunBatimi(baslik, alt, renk, yazi, ikon) })),
  ...PAPERS.map(([ad, isim, manset, haber, ikon, renk]): Item => ({ ad, etiket: 'gazete haber manşet', ornek: ['Duru', 'Kaan'], make: () => gazete(isim, manset, haber, ikon, renk) })),
  ...MOVIES.map(([ad, ust, isim, slogan, ikon, renk]): Item => ({ ad: ad.replace('{ad}', 'başrolde sen'), etiket: 'film afişi sinema poster', ornek: ['Mira', 'Aras'], make: () => film(ust, isim, slogan, ikon, renk) })),
  ...ROADS.map(([ad, satirlar, renk, alt]): Item => ({ ad, etiket: 'yol tabelası yön', ornek: ['Ela'], make: () => yol(satirlar, renk, alt) })),
  ...WARN.map(([ad, ust, baslik, alt, renk]): Item => ({ ad, etiket: 'uyarı şerit levha', ornek: ['Ece'], make: () => serit(ust, baslik, alt, renk) })),
]);

const GUNLER: [string, string, string, string, string][] = [
  ['PAZARTESİ', 'başlamasak mı', 'sloth', C.kirmizi, 'bir kahve daha'],
  ['SALI', 'hâlâ buradayız', 'turtle', C.turuncu, 'sallanmak serbest'],
  ['ÇARŞAMBA', 'tepeyi aştık', 'snow-capped-mountain', C.turkuaz, 'yarı yol'],
  ['PERŞEMBE', 'küçük cuma', 'hatching-chick', C.mor, 'koku geliyor'],
  ['CUMA', 'bayram ilanı', 'party-popper', C.pembe, 'kimse tutamaz'],
  ['CUMARTESİ', 'plan: yok', 'popcorn', C.mavi, 'keyif günü'],
  ['PAZAR', 'pijama resmî kıyafet', 'bed', C.yesil, 'yarını sorma'],
];

const AYLAR: [string, string, string, string][] = [
  ['OCAK', 'yeni defter ayı', 'snowman', C.mavi], ['ŞUBAT', 'kısa ama tatlı', 'heart-with-ribbon', C.pembe], ['MART', 'kapıdan baktırır', 'cat-face', C.turkuaz],
  ['NİSAN', 'yağmur ve lale', 'tulip', C.mor], ['MAYIS', 'her yer papatya', 'blossom', C.yesil], ['HAZİRAN', 'yaz resmen açıldı', 'sun-with-face', C.turuncu],
  ['TEMMUZ', 'karpuz mevsimi', 'watermelon', C.kirmizi], ['AĞUSTOS', 'klima başkanlığı', 'hot-face', C.altin], ['EYLÜL', 'defter kokusu', 'backpack', C.kahve],
  ['EKİM', 'yaprak dökümü', 'fallen-leaf', C.turuncu], ['KASIM', 'battaniye açılışı', 'mushroom', C.bordo], ['ARALIK', 'ışıkları yak', 'christmas-tree', C.koyu],
];

export const gunAy: Template[] = group('Günler ve aylar', 'gun', [
  ...GUNLER.map(([gun, , ikon, renk, alt]): Item => ({ ad: `${gun.charAt(0)}${gun.slice(1).toLocaleLowerCase('tr-TR')} kupası`, etiket: 'gün hafta takvim', make: () => retro(alt, gun, [renk, C.sari, C.mercan], 'bungee', ikon) })),
  ...GUNLER.map(([gun, soz, ikon, renk], n): Item => ({ ad: `${gun.charAt(0)}${gun.slice(1).toLocaleLowerCase('tr-TR')} yaprağı`, etiket: 'gün hafta takvim', make: () => takvim(gun, String(n + 1), soz, renk, ikon) })),
  ...AYLAR.map(([ay, soz, ikon, renk]): Item => ({ ad: `${ay.charAt(0)}${ay.slice(1).toLocaleLowerCase('tr-TR')} doğumlu`, etiket: 'ay doğum günü burç', ornek: ['Lara'], make: () => gunBatimi(`${ay} DOĞUMLU`, '{AD} · özel üretim', renk, C.siyah, ikon) })),
  ...AYLAR.map(([ay, soz, ikon, renk], n): Item => ({ ad: `${ay.charAt(0)}${ay.slice(1).toLocaleLowerCase('tr-TR')} yaprağı`, etiket: 'ay takvim tarih', make: () => takvim(ay, String(n + 1).padStart(2, '0'), soz, renk, ikon) })),
]);

// Oyun dünyası ve kelime oyunları: can barları, karakter kartı, başarım, komut satırı, bulmaca, mors.
import { C, Template, group } from './araclar';
import { barlar, basarim, bulmaca, ikilik, karakter, kelimeAvi, mors, terminal, tuslar } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const BARS: [string, string, [string, number, string][]][] = [
  ['Sabah durumu', '{AD} · SABAH', [['CAN', 15, C.kirmizi], ['ENERJİ', 8, C.sari], ['KAHVE', 100, C.kahve], ['SABIR', 22, C.mavi]]],
  ['Mesai durumu', 'MESAİ MODU', [['ODAK', 35, C.mavi], ['AÇLIK', 90, C.turuncu], ['MOTİVE', 12, C.yesil]]],
  ['Öğrenci durumu', 'SINAV HAFTASI', [['UYKU', 5, C.mor], ['BİLGİ', 40, C.mavi], ['STRES', 99, C.kirmizi], ['ÇAY', 80, C.kahve]]],
  ['Hafta sonu', 'HAFTA SONU', [['KEYİF', 95, C.pembe], ['PLAN', 10, C.gri], ['UYKU', 85, C.mor]]],
  ['Anne istatistiği', 'ANNE {AD}', [['SEVGİ', 100, C.pembe], ['GÜÇ', 98, C.kirmizi], ['UYKU', 7, C.mor], ['SABIR', 64, C.yesil]]],
  ['Baba istatistiği', 'BABA {AD}', [['ŞAKA', 99, C.sari], ['TAMİR', 70, C.mavi], ['KUMANDA', 100, C.kirmizi]]],
  ['Aşk istatistiği', '{AD} + {ES}', [['AŞK', 100, C.pembe], ['İNAT', 76, C.turuncu], ['GÜLME', 94, C.sari]]],
  ['Doktor istatistiği', 'NÖBET SONU', [['ENERJİ', 4, C.kirmizi], ['KAHVE', 100, C.kahve], ['ŞEFKAT', 88, C.pembe]]],
];

const CARDS: [string, string, string, string, [string, string][]][] = [
  ['Kahve büyücüsü', 'Kahve Büyücüsü', 'man-mage', C.mor, [['SEVİYE', '99'], ['BÜYÜ', 'espresso'], ['ZAAF', 'sabah']]],
  ['Uyku şövalyesi', 'Uyku Şövalyesi', 'crossed-swords', C.lacivert, [['SEVİYE', '48'], ['ZIRH', 'yorgan'], ['DÜŞMAN', 'alarm']]],
  ['Mutfak ustası', 'Mutfak Ustası', 'cook', C.turuncu, [['SEVİYE', '72'], ['SİLAH', 'kepçe'], ['GÜÇ', 'tuz ayarı']]],
  ['Kod savaşçısı', 'Kod Savaşçısı', 'technologist', C.koyu, [['SEVİYE', '404'], ['BÜYÜ', 'kopyala'], ['ZAAF', 'cuma']]],
  ['Yol kaşifi', 'Yol Kaşifi', 'compass', C.turkuaz, [['SEVİYE', '33'], ['EŞYA', 'harita'], ['YETENEK', 'kaybolmak']]],
  ['Sevgi şifacısı', 'Şifacı', 'sparkling-heart', C.pembe, [['SEVİYE', '100'], ['BÜYÜ', 'sarılma'], ['MENZİL', 'sonsuz']]],
  ['Ejderha terbiyecisi', 'Ejderha Terbiyecisi', 'dragon', C.kirmizi, [['SEVİYE', '3 yaş'], ['GÖREV', 'uyutmak'], ['ÖDÜL', 'sessizlik']]],
  ['Bahçe druidi', 'Bahçe Bekçisi', 'herb', C.yesil, [['SEVİYE', '57'], ['EŞYA', 'saksı'], ['YETENEK', 'filiz']]],
];

const WINS: [string, string, string, string, string][] = [
  ['Başarım: erken kalktı', 'Erken Kalkan Efsane', 'sadece bir kez oldu', 'sun-with-face', C.sari],
  ['Başarım: spor', 'Spor Ayakkabı Giydi', 'koşmak sonraki bölümde', 'running-shoe', C.mavi],
  ['Başarım: fatura', 'Faturayı Ödedi', 'yetişkinlik 1. seviye', 'receipt', C.yesil],
  ['Başarım: yemek', 'Yemek Yakmadı', 'itfaiye rahat', 'cooking', C.turuncu],
  ['Başarım: e-posta', 'Gelen Kutusu: 0', 'rüya gibi bir an', 'envelope', C.mor],
  ['Başarım: evlilik', 'Birlikte 1 Yıl', '{ad} ve {es}', 'ring', C.pembe],
  ['Başarım: mezun', 'Mezuniyet Açıldı', '{ad}, sıradaki görev: iş', 'graduation-cap', C.lacivert],
  ['Başarım: çamaşır', 'Çamaşırı Katladı', 'efsanevi seviye', 'basket', C.turkuaz],
  ['Başarım: yeni yaş', 'Yeni Seviye', '{ad} bir yaş atladı', 'birthday-cake', C.kirmizi],
];

const TERMINAL: [string, string, string, string][] = [
  ['Komut: kahve', 'kahve.hazirla()', 'Başarılı.\nİnsan moduna geçiliyor…', C.cimen],
  ['Komut: uyan', 'uyan --zorla', 'HATA: yatak izin vermiyor', C.mercan],
  ['Komut: yapay zekâ', 'yz, kupamı doldur', 'Üzgünüm, elim yok.\nAma moral verebilirim.', C.buz],
  ['Komut: cuma', 'git cuma', '3 gün çakışma var.\nÖnce perşembeyi çözün.', C.limon],
  ['Komut: aşk', 'sev {ad}', 'İşlem sürüyor…\nbitiş tarihi: yok', C.toz],
  ['Komut: sudo çay', 'sudo cay demle', 'Yetki onaylandı.\nDemlik emrinizde.', C.cimen],
  ['Komut: tatil', 'rm -rf mesai', 'İzin reddedildi.\nPatrona sorun.', C.mercan],
  ['Komut: beyin', 'beyin.durum', 'Açık sekme: 47\nSes nereden geliyor: ?', C.limon],
  ['Komut: motivasyon', 'motivasyon yukle', '%3… %3… %3…', C.buz],
];

export const oyun: Template[] = group('Oyun dünyası', 'oyn', [
  ...BARS.map(([ad, baslik, stats]): Item => ({ ad, etiket: 'can barı istatistik oyun', ornek: ['Efe', 'Naz'], make: () => barlar(baslik, stats) })),
  ...CARDS.map(([ad, sinif, ikon, renk, stats]): Item => ({ ad: `Karakter: ${ad}`, etiket: 'karakter kartı rpg', ornek: ['Atlas'], make: () => karakter('{ad}', sinif, ikon, renk, stats) })),
  ...WINS.map(([ad, unvan, alt, ikon, renk]): Item => ({ ad, etiket: 'başarım kupa oyun', ornek: ['Ada', 'Can'], make: () => basarim(unvan, alt, ikon, renk) })),
  ...TERMINAL.map(([ad, komut, cevap, renk]): Item => ({ ad, etiket: 'yazılımcı terminal komut', ornek: ['Ece'], make: () => terminal(komut, cevap, renk) })),
]);

const CROSS: [string, string, string, string, string?][] = [
  ['Bulmaca: iki isim', '{ad}', '{es}', C.kirmizi, C.lacivert],
  ['Bulmaca: anne', 'ANNEM', '{ad}', C.pembe, C.mor],
  ['Bulmaca: baba', 'BABAM', '{ad}', C.lacivert, C.turkuaz],
  ['Bulmaca: aşk', '{ad}', 'AŞKIM', C.pembe, C.kirmizi],
  ['Bulmaca: kahve', 'KAHVE', '{ad}', C.kahve, C.turuncu],
  ['Bulmaca: dost', 'KANKA', '{ad}', C.turuncu, C.mavi],
  ['Bulmaca: aile', 'AİLEM', '{ad}', C.koyu, C.yesil],
  ['Bulmaca: iyi ki', 'İYİKİ', '{ad}', C.mor, C.pembe],
];

const HUNT: [string, string, string[], [number, number, number][], string][] = [
  ['Kelime avı: yeni yıl', 'İLK GÖRDÜĞÜN SENİN YILIN', ['XPARAKLM', 'DAŞKBTRO', 'FHUZURZÇ', 'GSAĞLIKV', 'TATİLNEB'], [[0, 1, 4], [1, 1, 3], [2, 1, 5]], C.limon],
  ['Kelime avı: kahve', 'BUL BAKALIM', ['QWKAHVEB', 'UYKUZSÖT', 'ÇAYOLMAZ', 'FİNCANDR', 'KÖPÜKLÜM'], [[0, 2, 5], [3, 0, 6], [4, 0, 6]], C.bej],
  ['Kelime avı: aşk', 'KALBİNDE NE VAR?', ['SENİMKOÇ', 'RTAŞKBÇA', 'HUZURDEM', 'ÖMÜRBOYU', 'SARILBAN'], [[0, 0, 3], [1, 2, 3], [3, 0, 8]], C.seker],
  ['Kelime avı: ofis', 'MESAİDE ARANAN', ['ZAMMOLUR', 'KDİZİNPS', 'TATİLŞÇE', 'MAAŞBGHY', 'PRİMFLAN'], [[0, 0, 3], [2, 0, 5], [3, 0, 4]], C.nane],
  ['Kelime avı: dost', 'DOSTLUK TESTİ', ['SIRDAŞLM', 'KAHKAHAB', 'DESTEKZV', 'GÜVENTRQ', 'VEFALIÇŞ'], [[0, 0, 6], [1, 0, 7], [3, 0, 5]], C.buz],
];

const MORSE: [string, string, string][] = [
  ['Mors: isim', 'şifreyi çözen sever', C.kirmizi],
  ['Mors: gizli mesaj', 'sadece bilen anlar', C.lacivert],
  ['Mors: kaptan', 'kaptanın kupası', C.turkuaz],
];

const BINARY: [string, string, string][] = [
  ['İkilik isim', 'merhaba dünya, ben:', C.koyu],
  ['Yazılımcı imzası', '// bu kupanın sahibi', C.mor],
  ['Robot kimliği', 'insan doğrulaması: geçti', C.mavi],
];

const KEYS: [string, string, string[], string, string?][] = [
  ['Geri al', 'pazartesiyi', ['CTRL', 'Z'], 'keşke bu kadar kolay olsa'],
  ['Kopyala yapıştır', 'günün özeti', ['CTRL', 'C', 'V'], 'emek var mı? var'],
  ['Görev yöneticisi', 'beynim donunca', ['CTRL', 'ALT', 'DEL'], 'kahveyle yeniden başlatın'],
  ['Kaydet', 'bu güzel anı', ['CTRL', 'S'], 'otomatik kayıt: kalpte', C.pembe],
  ['Kaçış', 'toplantı uzarsa', ['ESC'], 'bir tuş uzakta özgürlük', C.kirmizi],
  ['Yenile', 'hafta sonu bitince', ['F5'], 'yine pazartesi çıktı', C.mavi],
  ['Tümünü seç', 'tatlı menüsü', ['CTRL', 'A'], 'karar veremedim', C.mor],
];

export const kelime: Template[] = group('Kelime oyunu', 'klm', [
  ...CROSS.map(([ad, a, b, r1, r2]): Item => ({
    ad, etiket: 'bulmaca çapraz isim', ornek: ['Selin', 'Kerem'],
    make: (n) => bulmaca(a.replace('{ad}', n.ad).replace('{es}', n.es), b.replace('{ad}', n.ad).replace('{es}', n.es), r1, r2 ?? C.lacivert),
  })),
  ...HUNT.map(([ad, baslik, satirlar, bulunan, renk]): Item => ({ ad, etiket: 'kelime avı bulmaca', make: () => kelimeAvi(baslik, satirlar, bulunan, renk) })),
  ...MORSE.map(([ad, alt, renk]): Item => ({ ad, etiket: 'mors alfabesi şifre isim', ornek: ['Deniz'], make: (n) => mors(n.ad, alt, renk) })),
  ...BINARY.map(([ad, ust, renk]): Item => ({ ad, etiket: 'ikilik binary yazılım isim', ornek: ['Umut'], make: (n) => ikilik(n.ad, ust, renk) })),
  ...KEYS.map(([ad, ust, dizi, alt, renk]): Item => ({ ad: `Kısayol: ${ad}`, etiket: 'klavye tuş yazılım ofis', make: () => tuslar(ust, dizi, alt, renk) })),
]);

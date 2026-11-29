// Fiş, besin değeri, ilaç, element, barkod ve grafik şablonları.
import { C, Template, group } from './araclar';
import { barkod, besin, element, fis, gosterge, ilac, pasta, pencere, rozet } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const RECEIPTS: [string, string, [string, string][], string, string][] = [
  ['Fiş: sevgi', '{AD} MARKET', [['Sarılma', '∞'], ['Sabır', '2 kg'], ['Gülüş', '100'], ['Trip', '1']], 'PAHA YOK', 'iade kabul edilmez'],
  ['Fiş: pazartesi', 'PAZARTESİ A.Ş.', [['Uyku açığı', '8 sa'], ['Kahve', '5'], ['İstek', '0'], ['E-posta', '99+']], 'YORGUNLUK', 'yine bekleriz (maalesef)'],
  ['Fiş: anne', 'ANNE MUTFAĞI', [['Çorba', '1'], ['Nasihat', '12'], ['Meyve tabağı', '3'], ['Öpücük', '50']], 'ÜCRETSİZ', 'tabağını bitir'],
  ['Fiş: öğrenci', 'ÖĞRENCİ EVİ', [['Makarna', '14'], ['Ders notu', '1'], ['Uyku', '3 sa'], ['Para', '0']], 'BURS', 'ay sonu dayanışması'],
  ['Fiş: dostluk', 'KANKA BÜFE', [['Dedikodu', '2 saat'], ['Tavsiye', '7'], ['Dinleme', '∞'], ['Borç', 'unutuldu']], 'BEDAVA', 'her zaman açık'],
  ['Fiş: tatil', 'TATİL KÖYÜ', [['Güneş', 'bol'], ['Dondurma', '9'], ['Alarm', '0'], ['Dönme isteği', '0']], 'HUZUR', 'seneye aynı yer'],
  ['Fiş: doğum günü', '{AD} PASTANESİ', [['Pasta', '1'], ['Dilek', '1'], ['Mum', 'sayma'], ['Hediye', 'bekliyor']], 'MUTLULUK', 'iyi ki doğdun'],
  ['Fiş: evlilik', '{AD} & {ES}', [['Kumanda', 'ortak'], ['Son dilim', 'kavga'], ['Kahve', 'sırayla'], ['Aşk', 'sınırsız']], 'BİR ÖMÜR', 'garanti süresi: sonsuz'],
];

const FACTS: [string, string, [string, string][], string][] = [
  ['Besin: kahve insanı', '1 porsiyon {ad}', [['Kafein', '%98'], ['Sabır', '%4'], ['Uyku', '%2'], ['Karizma', '%110'], ['İnat', '%75']], 'Sabahları dikkatli tüketin.'],
  ['Besin: anne', '1 porsiyon anne', [['Sevgi', '%100'], ['Endişe', '%90'], ['Lezzet', '%120'], ['Dinlenme', '%3'], ['Haklılık', '%100']], 'Yerine başka ürün konamaz.'],
  ['Besin: baba', '1 porsiyon baba', [['Şaka', '%85'], ['Güven', '%100'], ['Horlama', '%70'], ['Tamirat', '%60'], ['Sevgi', '%100']], 'Kumandayla birlikte servis edilir.'],
  ['Besin: öğretmen', '1 porsiyon öğretmen', [['Sabır', '%200'], ['Bilgi', '%100'], ['Ses', '%35'], ['Çay', '%90'], ['Emek', '%150']], 'Kalıcı iz bırakır.'],
  ['Besin: kanka', '1 porsiyon {ad}', [['Dedikodu', '%80'], ['Destek', '%100'], ['Kahkaha', '%150'], ['Dakiklik', '%5'], ['Sır tutma', '%99']], 'Yalnız bırakmayınız.'],
  ['Besin: hemşire', '1 porsiyon hemşire', [['Şefkat', '%100'], ['Uyku', '%8'], ['Soğukkanlılık', '%95'], ['Kahve', '%100'], ['Güç', '%130']], 'Nöbette bile gülümser.'],
];

const MEDS: [string, string, string, string, string, string][] = [
  ['İlaç: kahve', 'KAHVEMİN', '500 mg uyanıklık', 'Günde 3 kupa, aç ya da tok', 'Fazlası konuşkanlık yapar.', C.kahve],
  ['İlaç: sevgi', 'SARILMİN', '1000 mg şefkat', 'Gerektikçe sınırsız sarılın', 'Yan etkisi: mutluluk.', C.pembe],
  ['İlaç: tatil', 'TATİLOL', '7 günlük kür', 'Deniz kenarında uygulanır', 'Dönüşte hüzün görülebilir.', C.turkuaz],
  ['İlaç: sabır', 'SABIRSİL', 'forte 250 mg', 'Toplantı öncesi 2 tablet', 'Stoklarla sınırlıdır.', C.mor],
  ['İlaç: uyku', 'UYKUDİN', 'gece formu', 'Telefonu bırakın, yastığa uygulayın', 'Alarm ile etkileşir.', C.lacivert],
  ['İlaç: kahkaha', 'GÜLMEKS', 'şurup 100 ml', 'Her öğün bir fıkra', 'Bulaşıcıdır.', C.turuncu],
  ['İlaç: motivasyon', 'HADİYAP', 'çiğneme tableti', 'Erteleme başlayınca bir adet', 'Mucize beklemeyin.', C.yesil],
];

const ELEMENTS: [string, string, string, string, string, string][] = [
  ['Element: kahve', 'Kf', 'Kahve', '26', C.kahve, 'hayatın\ntemel\nelementi'],
  ['Element: çay', 'Çy', 'Çay', '100', C.bordo, 'demli olunca\nkararlı'],
  ['Element: sevgi', 'Sv', 'Sevgi', '14', C.pembe, 'her bileşiği\ngüzelleştirir'],
  ['Element: uyku', 'Uy', 'Uyku', '8', C.lacivert, 'doğada\nnadir\nbulunur'],
  ['Element: sabır', 'Sb', 'Sabır', '1', C.koyu, 'yarı ömrü\nçok kısa'],
  ['Element: anne', 'An', 'Annem', '1', C.mor, 'en değerli\nelement'],
  ['Element: çikolata', 'Çk', 'Çikolata', '70', C.kahve, 'mutluluk\nkatalizörü'],
];

const BARCODES: [string, string, string, string, string][] = [
  ['Barkod: paha biçilemez', 'PAHA BİÇİLEMEZ', '8 690000 {AD}', 'satılık değil', C.kirmizi],
  ['Barkod: limitli', 'SINIRLI ÜRETİM', '1 / 1 · {AD}', 'bir daha üretilmeyecek', C.siyah],
  ['Barkod: taze', 'TAZE KAHVE İNSANI', 'SKT: UYUYANA KADAR', 'soğutmadan tüketin', C.kahve],
  ['Barkod: orijinal', '%100 ORİJİNAL', 'SERİ NO: {AD}-001', 'taklitleri beceremez', C.lacivert],
];

const PIES: [string, string, [[string, string], [string, string], [string, string]], [number, number]][] = [
  ['Günüm', 'GÜNÜMÜN DAĞILIMI', [['kahve', C.kahve], ['yemek hayali', C.turuncu], ['iş', C.acikGri]], [75, 50]],
  ['Beynim', 'BEYNİMİN İÇİ', [['şarkı nakaratı', C.pembe], ['eski utançlar', C.mor], ['işe yarar bilgi', C.acikGri]], [90, 50]],
  ['Pazar', 'PAZAR PLANI', [['uyku', C.mor], ['kahvaltı', C.sari], ['“yarın iş var”', C.kirmizi]], [75, 50]],
  ['Öğrenci', 'DERS ÇALIŞMA', [['masayı toplama', C.gok], ['atıştırma', C.turuncu], ['ders', C.koyu]], [90, 50]],
  ['Evlilik', '{AD} NE İSTER?', [['haklı olmak', C.pembe], ['yemek', C.turuncu], ['bilmiyor', C.acikGri]], [65, 35]],
  ['Market', 'MARKETTE ALDIKLARIM', [['listede olmayan', C.kirmizi], ['atıştırmalık', C.sari], ['ekmek (unutuldu)', C.acikGri]], [90, 65]],
  ['Toplantı', 'TOPLANTIDA BEN', [['saate bakma', C.mavi], ['baş sallama', C.yesil], ['dinleme', C.acikGri]], [75, 35]],
  ['Kedi', 'KEDİMİN GÜNÜ', [['uyku', C.lacivert], ['mama', C.turuncu], ['bardak devirme', C.kirmizi]], [90, 75]],
];

const GAUGES: [string, string, number, string, string, string, string][] = [
  ['Gösterge: pazartesi', 'PAZARTESİ ÖLÇER', 0.08, 'uyku', 'hazır', 'henüz değil', C.kirmizi],
  ['Gösterge: açlık', 'AÇLIK DÜZEYİ', 0.94, 'tok', 'tehlike', 'hemen yemek!', C.turuncu],
  ['Gösterge: kahve', 'KAHVE ÖLÇER', 0.9, 'uykulu', 'uçuyor', 'tam gaz', C.kahve],
  ['Gösterge: sabır', 'SABIR İBRESİ', 0.12, 'bitti', 'dolu', 'az kaldı', C.mor],
  ['Gösterge: mutluluk', 'MUTLULUK', 0.95, 'az', 'tavan', '{ad} yanımda', C.pembe],
  ['Gösterge: cuma', 'CUMA YAKINLIĞI', 0.78, 'pzt', 'cuma', 'dayan, az kaldı', C.yesil],
  ['Gösterge: tatil', 'TATİL İSTEĞİ', 0.96, 'yok', 'bavul hazır', 'kaçıyorum', C.turkuaz],
];

const DIALOGS: [string, string, string, [string, string], string, string][] = [
  ['Hata: kahve', 'Sistem hatası', 'Kahve bulunamadı.\nİnsan açılamıyor.', ['İptal', 'Demle'], 'hot-beverage', C.mavi],
  ['Hata: uyku', 'Uyarı', 'Uyku dosyası eksik.\nYine de devam?', ['Hayır', 'Mecbur'], 'sleeping-face', C.mor],
  ['Hata: pazartesi', 'Pazartesi.exe', 'Bu program yanıt\nvermiyor.', ['Bekle', 'Kapat'], 'skull', C.kirmizi],
  ['Hata: aşk', 'Bellek dolu', '{ad} kalbimde\nçok yer kaplıyor.', ['Silme', 'Asla'], 'red-heart', C.pembe],
  ['Güncelleme', 'Güncelleme hazır', 'Yeni yaş yükleniyor:\n{ad} 2.0', ['Ertele', 'Yükle'], 'party-popper', C.turkuaz],
  ['Virüs şakası', 'Güvenlik uyarısı', 'Neşe tespit edildi.\nBulaşsın mı?', ['Engelle', 'Bulaşsın'], 'grinning-face', C.yesil],
];

const BADGES: [string, string, string, string, string, string][] = [
  ['Rozet: onaylı kanka', 'ONAYLI', 'KANKA', 'iade edilemez', C.mavi, 'star'],
  ['Rozet: resmî uykucu', 'RESMİ', 'UYKUCU', 'diplomalı', C.mor, 'moon'],
  ['Rozet: çay uzmanı', 'BAŞ', 'ÇAYCI', 'ince belli', C.bordo, 'coffee'],
  ['Rozet: yılın sabırlısı', 'YILIN', 'SABIRLI', 'rekor sahibi', C.koyu, 'heart'],
  ['Rozet: trip uzmanı', 'KIDEMLİ', 'TRİPÇİ', 'sebepsiz bile olur', C.pembe, 'heart'],
  ['Rozet: efsane', 'GERİ DÖNEN', 'EFSANE', 'hiç gitmemişti', C.kirmizi, 'star'],
];

export const fisEtiket: Template[] = group('Fiş ve etiket', 'fis', [
  ...RECEIPTS.map(([ad, dukkan, satirlar, toplam, dip]): Item => ({ ad, etiket: 'fiş makbuz market', ornek: ['Naz', 'Efe'], make: () => fis(dukkan, satirlar, toplam, dip) })),
  ...FACTS.map(([ad, urun, satirlar, dip]): Item => ({ ad, etiket: 'besin değerleri içindekiler', ornek: ['Mert'], make: () => besin(urun, satirlar, dip) })),
  ...MEDS.map(([ad, isim, doz, kullanim, uyari, renk]): Item => ({ ad, etiket: 'ilaç reçete eczane', make: () => ilac(isim, doz, kullanim, uyari, renk) })),
  ...ELEMENTS.map(([ad, sembol, isim, no, renk, soz]): Item => ({ ad, etiket: 'periyodik tablo element kimya', make: () => element(sembol, isim, no, `${no}.00`, renk, soz) })),
  {
    ad: 'Element: ismin', etiket: 'periyodik tablo element kimya isim', ornek: ['Elif'],
    make: (n) => {
      const [a = 'E', b = ''] = Array.from(n.ad);
      return element(a.toLocaleUpperCase('tr-TR') + b.toLocaleLowerCase('tr-TR'), '{ad}', '1', 'tek', C.lacivert, 'eşi benzeri\nyok');
    },
  },
  ...BARCODES.map(([ad, ust, no, alt, renk]): Item => ({ ad, etiket: 'barkod etiket', ornek: ['Ece'], make: () => barkod(ust, no, alt, renk) })),
  ...DIALOGS.map(([ad, baslik, metin, dugmeler, ikon, renk]): Item => ({ ad, etiket: 'hata penceresi bilgisayar retro', ornek: ['Ada'], make: () => pencere(baslik, metin, dugmeler, ikon, renk) })),
  ...BADGES.map(([ad, ust, orta, alt, renk, simge]): Item => ({ ad, etiket: 'rozet damga unvan', make: () => rozet(ust, orta, alt, renk, simge) })),
]);

export const grafik: Template[] = group('Grafik ve gösterge', 'grf', [
  ...PIES.map(([ad, baslik, dilimler, paylar]): Item => ({ ad: `Pasta grafik: ${ad}`, etiket: 'grafik istatistik yüzde', ornek: ['Selin'], make: () => pasta(baslik, dilimler, paylar) })),
  ...GAUGES.map(([ad, baslik, oran, sol, sag, sonuc, renk]): Item => ({ ad, etiket: 'gösterge ibre hız', ornek: ['Can'], make: () => gosterge(baslik, oran, sol, sag, sonuc, renk) })),
]);

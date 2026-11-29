// Trend kalıpları: "Kimse / Ben", seçim ikilisi, beklenti–gerçek, puan ve vurgu şakaları, telefon ekranları.
import { C, Template, group } from './araclar';
import { anahtarlar, arama, bildirim, calar, ikiPanel, kimse, pil, profil, puan, secim, sohbet, vurgu, yirtik } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const KIMSE: [string, string, string, string, string][] = [
  ['Gece üçte tost', 'Kimse:', 'gece 3’te\ntost yapıyorum', 'bread', C.turuncu],
  ['Plan iptali', 'Hiç kimse:', 'plan iptal olunca\ndans ediyorum', 'woman-dancing', C.mor],
  ['Kahve siparişi', 'Kimse sormadı:', 'kahveme\nisim taktım', 'hot-beverage', C.kahve],
  ['Evcil muhabbet', 'Kimse:', 'kediyle\ntoplantıdayım', 'cat-face', C.pembe],
  ['Alışveriş sepeti', 'Hiç kimse:', 'sepete atıp\nalmadan çıkıyorum', 'shopping-cart', C.mavi],
  ['Dizi sözü', 'Kimse:', '“son bölüm” deyip\nsezon bitiriyorum', 'television', C.kirmizi],
  ['Duşta konser', 'Mahalle:', 'duşta\nkonser veriyorum', 'microphone', C.turkuaz],
  ['Bitki konuşması', 'Hiç kimse:', 'bitkilerime\ngünaydın diyorum', 'potted-plant', C.yesil],
];

const SECIM: [string, string, string, string, string][] = [
  ['Erken kalkmak', 'Erken kalkıp spor', '5 dakika daha', 'person-lifting-weights', 'sleeping-face'],
  ['Su içmek', 'Günde 2 litre su', '7 bardak kahve', 'droplet', 'hot-beverage'],
  ['Toplantı', '1 saatlik toplantı', '2 satırlık mesaj', 'busts-in-silhouette', 'speech-balloon'],
  ['Telefon', 'Aramayı açmak', '“Yaz bana” demek', 'telephone-receiver', 'mobile-phone'],
  ['Akşam planı', 'Dışarı çıkmak', 'Battaniye + dizi', 'night-with-stars', 'popcorn'],
  ['Yemek', 'Haşlanmış brokoli', 'Gece mantısı', 'broccoli', 'pot-of-food'],
  ['Pazartesi', 'Pazartesi enerjisi', 'Cuma ruhu', 'alarm-clock', 'party-popper'],
  ['Tatil', 'Bavul hazırlamak', 'Tatil hayali kurmak', 'luggage', 'beach-with-umbrella'],
  ['Sohbet', 'Havadan sudan', 'Dedikodu, detaylı', 'cloud', 'eyes'],
  ['Para', 'Para biriktirmek', 'Kargo takip etmek', 'money-bag', 'package'],
];

const PANEL: [string, [string, string, string], [string, string, string]][] = [
  ['Hafta sonu', ['BEKLENTİ', 'person-running', 'sabah koşusu'], ['GERÇEK', 'sleeping-face', 'öğlen uyanış']],
  ['Yemek tarifi', ['TARİFTEKİ', 'birthday-cake', 'pastane işi'], ['BENDEKİ', 'collision', 'yaratıcı enkaz']],
  ['Ev çalışması', ['BEKLENTİ', 'laptop', 'verimli ofis'], ['GERÇEK', 'bed', 'yataktan mesai']],
  ['Diyet', ['PAZARTESİ', 'green-salad', 'yeni ben'], ['SALI', 'hamburger', 'eski dost']],
  ['Saç', ['KUAFÖRDE', 'sparkles', 'reklam yıldızı'], ['EVDE', 'wind-face', 'rüzgâr kurbanı']],
  ['Maaş', ['AYIN BİRİ', 'money-with-wings', 'patron benim'], ['AYIN BEŞİ', 'face-holding-back-tears', 'makarna dönemi']],
  ['Yaz tatili', ['PLAN', 'beach-with-umbrella', 'koy koy gezmek'], ['SONUÇ', 'hot-face', 'klima altında']],
  ['Spor salonu', ['İLK GÜN', 'flexed-biceps', 'efsane form'], ['İKİNCİ GÜN', 'face-with-head-bandage', 'kıpırdayamamak']],
];

const PUAN: [string, string, string, string, string, string][] = [
  ['Aura +1000', '+1000', 'AURA', 'kahveyi dökmeden taşıdım', C.mor, 'sparkles'],
  ['Aura −500', '−500', 'AURA', 'kapıyı ters yöne ittim', C.kirmizi, 'skull'],
  ['Karizma tavan', '+9999', 'KARİZMA', 'sadece oturuyordum', C.mavi, 'smiling-face-with-sunglasses'],
  ['Sabır puanı', '−1', 'SABIR', 'bir toplantı daha', C.turuncu, 'face-with-steam-from-nose'],
  ['Tatlılık', '+100', 'TATLILIK', '{ad} içeri girdi', C.pembe, 'two-hearts'],
  ['Zekâ puanı', '+200', 'BEYİN', 'anahtarı buzdolabında buldum', C.turkuaz, 'brain'],
  ['Uyku borcu', '−48', 'SAAT UYKU', 'ödeme planı yok', C.lacivert, 'zzz'],
  ['Saygınlık', '+10', 'SAYGINLIK', 'faturayı zamanında ödedim', C.yesil, 'crown'],
  ['Altı yedi', '6 – 7', 'ALTI YEDİ', 'anlayan anladı', C.kirmizi, 'person-shrugging'],
];

const VURGU: [string, string, string, string, string, string][] = [
  ['Delulu', 'ben sadece', 'DELULU’yum', 've bu bana çok iyi geliyor', C.pembe, 'unicorn'],
  ['Başrol', 'bu hikâyenin', 'BAŞROLÜ', 'figüranlar sırada beklesin', C.kirmizi, 'clapper-board'],
  ['NPC modu', 'şu an', 'NPC modu', 'aynı üç cümleyi kuruyorum', C.mavi, 'robot'],
  ['Bırak pişirsin', 'karışmayın', 'PİŞİRİYOR', 'sonucu birazdan görürsünüz', C.turuncu, 'cook'],
  ['Kendime not', 'sevgili ben', 'SAKİN OL', 'o mesajı şimdi atma', C.mor, 'memo'],
  ['Yeşil bayrak', 'ben tam bir', 'YEŞİL BAYRAK', 'atıştırmalığını paylaşan', C.yesil, 'triangular-flag'],
  ['Kırmızı bayrak', 'itiraf ediyorum', 'KIRMIZI BAYRAK', 'dizinin sonunu söylerim', C.kirmizi, 'triangular-flag'],
  ['Dönemim', 'şu sıralar', 'KAHVE DÖNEMİM', 'bir sonraki dönem de kahve', C.kahve, 'hot-beverage'],
  ['Hayatımı güzelleştirme', 'sıradan salıyı', 'FİLM YAPTIM', 'mumu yaktım, çayı demledim', C.altin, 'candle'],
  ['Fazla düşünen', 'resmî unvanım', 'OVERTHINKER', 'bunu da üç gün düşüneceğim', C.lacivert, 'thought-balloon'],
];

const YIRTIK: [string, string, string, string, string][] = [
  ['Yok artık', 'bir dakika bir dakika', 'YOK ARTIK', 'devamını anlat', C.kirmizi],
  ['Aynen', 'dinliyormuş gibi', 'AYNEN KANKA', 'ne dedin?', C.mavi],
  ['Boş ver', 'bugünün sloganı', 'BOŞ VER GİTSİN', 'yarın bakarız', C.mor],
  ['Sakin şampiyon', 'derin nefes', 'SAKİN ŞAMPİYON', 'kimse kaçmıyor', C.turuncu],
  ['Ben demiştim', 'tarihe not', 'BEN DEMİŞTİM', 'ekran görüntüsü var', C.koyu],
  ['Canım isterse', 'programım net', 'CANIM İSTERSE', 'istemezse yarın', C.pembe],
  ['Çimene dokun', 'doktor tavsiyesi', 'ÇİMENE DOKUN', 'biraz da dışarı çık', C.yesil],
  ['Rahat adam', 'hiç mesele değil', 'RAHAT ADAM', 'her şey yolunda (galiba)', C.turkuaz],
];

export const trend: Template[] = group('Trend ve meme', 'trd', [
  ...KIMSE.map(([ad, ust, ben, ikon, renk]): Item => ({ ad, etiket: 'kimse ben meme', make: () => kimse(ust, ben, ikon, renk) })),
  ...SECIM.map(([ad, hayir, evet, a, b]): Item => ({ ad: `Seçim: ${ad}`, etiket: 'tercih meme', make: () => secim(hayir, evet, a, b) })),
  ...PANEL.map(([ad, sol, sag]): Item => ({ ad: `Beklenti: ${ad}`, etiket: 'beklenti gerçek meme', make: () => ikiPanel(sol, sag) })),
  ...PUAN.map(([ad, sayi, birim, sebep, renk, ikon]): Item => ({ ad, etiket: 'aura puan meme', ornek: ['Ela'], make: () => puan(sayi, birim, sebep, renk, ikon) })),
  ...VURGU.map(([ad, ust, vur, alt, renk, ikon]): Item => ({ ad, etiket: 'delulu başrol trend meme', make: () => vurgu(ust, vur, alt, renk, ikon) })),
  ...YIRTIK.map(([ad, ust, baslik, alt, renk]): Item => ({ ad, etiket: 'söz meme', make: () => yirtik(ust, baslik, alt, renk) })),
]);

const CHAT: [string, [string, boolean][], string?][] = [
  ['Anne mesajı', [['Neredesin?', false], ['5 dk’ya evdeyim', true], ['Yataktan mı?', false], ['Peki…', true]], 'woman'],
  ['Kahve daveti', [['Kahve?', false], ['Çoktan yoldayım', true], ['Daha sormadım', false], ['Hissettim', true]], 'hot-beverage'],
  ['Aşk mesajı', [['Ne yapıyorsun?', false], ['Seni düşünüyorum', true], ['Yalancı, yiyorsun', false], ['İkisi birden', true]], 'red-heart'],
  ['Patron mesajı', [['Müsait misin?', false], ['Kupam boş', true], ['Bu cevap mı?', false], ['Acil durum', true]], 'briefcase'],
  ['Kanka planı', [['Çıkıyor muyuz?', false], ['Evet!', true], ['Hazır mısın?', false], ['Ruhen hayır', true]], 'people-hugging'],
  ['Uyku', [['Uyudun mu?', false], ['Evet', true], ['Nasıl yazıyorsun?', false], ['Rüyamda', true]], 'zzz'],
  ['Diyet', [['Diyet nasıldı?', false], ['Harikaydı', true], ['Ne kadar sürdü?', false], ['Öğlene kadar', true]], 'pizza'],
  ['Baba', [['Baba para', false], ['Selam bile yok mu', true], ['Selam, para', false]], 'money-bag'],
  ['İyi ki', [['{ad}', false], ['Efendim?', true], ['İyi ki varsın', false], ['Ağlatma beni', true]], 'face-holding-back-tears'],
  ['Kedi', [['Mama', false], ['Daha yeni yedin', true], ['Mama', false], ['Tamam', true]], 'cat-face'],
];

const NOTIFY: [string, string, [string, string, string, string][]][] = [
  ['Sabah bildirimi', '07:00', [['alarm-clock', C.kirmizi, 'Alarm', '5. kez erteliyorsunuz'], ['hot-beverage', C.kahve, 'Kahve', 'Hazırım, seni bekliyorum']]],
  ['Aşk bildirimi', '21:14', [['red-heart', C.pembe, '{ad}', 'Seni özledim yazdı'], ['pizza', C.turuncu, 'Akşam', 'Pizza yolda']]],
  ['Ofis bildirimi', '17:59', [['briefcase', C.lacivert, 'Mesai', 'Bitmesine 1 dakika'], ['envelope', C.mavi, 'Yeni e-posta', '“Küçük bir şey daha”']]],
  ['Anne bildirimi', '13:30', [['woman', C.mor, 'Annem', '17 cevapsız arama'], ['house', C.koyu, 'Hatırlatma', 'Yemek yedin mi?']]],
  ['Banka şakası', '09:00', [['money-with-wings', C.yesil, 'Hesabınız', 'Maaş geldi ve gitti'], ['package', C.kahve, 'Kargo', 'Paketiniz dağıtımda']]],
  ['Doğum günü bildirimi', '00:00', [['birthday-cake', C.pembe, 'Bugün', '{ad} doğdu!'], ['party-popper', C.mor, 'Görev', 'Kutlamaya başla']]],
  ['Sağlık bildirimi', '15:00', [['droplet', C.gok, 'Su', 'İçmedin yine'], ['chair', C.turuncu, 'Duruş', 'Dik otur lütfen'], ['hot-beverage', C.kahve, 'Kahve', 'Bu sayılmaz']]],
  ['Gece bildirimi', '03:12', [['brain', C.mor, 'Beynin', '2019’daki o anı?'], ['zzz', C.lacivert, 'Uyku', 'Randevuyu kaçırdın']]],
];

const SEARCH: [string, string, string[], string][] = [
  ['Kahvesiz', 'kahve içmeden', ['kahve içmeden konuşulur mu', 'kahve içmeden uyanılır mı', 'tavsiye edilmez'], C.kahve],
  ['Pazartesi araması', 'pazartesi neden', ['pazartesi neden var', 'pazartesi neden uzun', 'iptali mümkün mü'], C.mavi],
  ['Aşk araması', '{ad} neden', ['{ad} neden bu kadar tatlı', '{ad} neden hep haklı', 'bilim açıklayamıyor'], C.pembe],
  ['Uyku araması', 'uyumadan nasıl', ['uyumadan nasıl yaşanır', 'uyumadan kaç gün', 'git yat artık'], C.mor],
  ['Diyet araması', 'diyette', ['diyette baklava', 'diyette yarım baklava', 'diyet ne zaman bitiyor'], C.yesil],
  ['Öğrenci araması', 'sınava bir gece', ['sınava bir gece kala', 'bir gecede dönem özeti', 'mucize duası'], C.kirmizi],
  ['Kedi araması', 'kedim neden', ['kedim neden bakıyor', 'kedim neden bardağı itti', 'çünkü kedi'], C.turuncu],
];

const SWITCH: [string, string, [string, boolean][]][] = [
  ['Sabah ayarı', 'SABAH AYARLARI', [['Konuşma', false], ['Kahve', true], ['Sabır', false]]],
  ['Pazar modu', 'PAZAR MODU', [['Alarm', false], ['Pijama', true], ['Sorumluluk', false], ['Kahvaltı', true]]],
  ['Tatil modu', 'TATİL MODU', [['E-posta', false], ['Deniz', true], ['Dondurma', true]]],
  ['Ders modu', 'DERS MODU', [['Telefon', true], ['Odak', false], ['Atıştırma', true]]],
  ['Aşk ayarı', 'KALP AYARLARI', [['Kıskançlık', false], ['Sarılma', true], ['Mesaj bekleme', true]]],
  ['Mesai ayarı', 'MESAİ AYARLARI', [['Gülümseme', true], ['İstek', false], ['Saat takibi', true]]],
  ['Kış ayarı', 'KIŞ AYARLARI', [['Dışarısı', false], ['Battaniye', true], ['Sıcak çikolata', true]]],
];

const PLAYER: [string, string, string, string, string, number][] = [
  ['Çalan: sabah', 'Alarm Senfonisi', 'ertele tuşu eşliğinde', 'alarm-clock', C.kirmizi, 0.12],
  ['Çalan: kahve', 'Fokurtu', 'mutfaktan canlı yayın', 'hot-beverage', C.kahve, 0.7],
  ['Çalan: yağmur', 'Cam Sesi', 'battaniye albümü', 'cloud-with-rain', C.mavi, 0.5],
  ['Çalan: aşk', '{ad} Şarkısı', 'sonsuz tekrar açık', 'red-heart', C.pembe, 0.9],
  ['Çalan: mesai', 'Klavye Ritmi', '09:00 – bitmiyor', 'keyboard', C.lacivert, 0.35],
  ['Çalan: horlama', 'Gece Konseri', 'yan odadan', 'sleeping-face', C.mor, 0.6],
  ['Çalan: yol', 'Camlar Açık', 'hafta sonu listesi', 'automobile', C.turuncu, 0.45],
  ['Çalan: huzur', 'Sessizlik', 'çocuklar uyudu', 'crescent-moon', C.koyu, 0.8],
];

const PROFILE: [string, string, string, string, string, [string, string][], string][] = [
  ['Profil: kahveci', '{ad}', '@kahveyle.calisir', 'hot-beverage', C.kahve, [['947', 'kupa'], ['0', 'pişmanlık'], ['1', 'aşk']], 'Kahveden önce yazmayın.'],
  ['Profil: uykucu', '{ad}', '@bes.dakika.daha', 'sleeping-face', C.mor, [['14', 'alarm'], ['3', 'uyanış'], ['∞', 'esneme']], 'Yatak ile ciddi ilişkim var.'],
  ['Profil: anne', '{ad}', '@evin.patronu', 'woman', C.pembe, [['24', 'saat açık'], ['1M', 'iş'], ['0', 'izin']], 'Her şeyin yerini bilirim.'],
  ['Profil: baba', '{ad}', '@kumanda.bende', 'man', C.lacivert, [['101', 'şaka'], ['5', 'tamir'], ['1', 'kanepe']], 'Klimayı kim açtı?'],
  ['Profil: gezgin', '{ad}', '@bavul.hazir', 'luggage', C.turkuaz, [['23', 'şehir'], ['7', 'ülke'], ['99', 'hayal']], 'Bir sonraki durak neresi?'],
  ['Profil: kitap', '{ad}', '@bir.sayfa.daha', 'books', C.koyu, [['312', 'kitap'], ['2', 'raf'], ['0', 'boş vakit']], 'Spoiler veren engellenir.'],
  ['Profil: kedi', 'Pamuk', '@evin.sahibi', 'cat-face', C.turuncu, [['9', 'can'], ['18', 'saat uyku'], ['2', 'köle']], 'Mama kabı yarım = boş.'],
  ['Profil: oyuncu', '{ad}', '@son.bir.tur', 'video-game', C.kirmizi, [['999', 'saat'], ['42', 'kupa'], ['0', 'uyku']], '“Son tur” diyorsa inanmayın.'],
];

const BATTERY: [string, string, number, string, string, string][] = [
  ['Sosyal pil', 'SOSYAL PİL', 8, 'eve dönme vakti', C.kirmizi, 'house'],
  ['Kahve pili', 'KAHVE SEVİYESİ', 100, 'dünyayı kurtarabilirim', C.yesil, 'hot-beverage'],
  ['Mesai pili', 'MESAİ ENERJİSİ', 23, 'cumaya kadar idare', C.turuncu, 'briefcase'],
  ['Sevgi pili', 'SANA SEVGİM', 100, 'şarj aleti: sensin', C.pembe, 'red-heart'],
  ['Sabır pili', 'SABIR', 4, 'lütfen soru sormayın', C.kirmizi, 'face-with-steam-from-nose'],
  ['Hafta sonu pili', 'HAFTA SONU', 87, 'pazar akşamına kadar', C.yesil, 'party-popper'],
  ['Öğretmen pili', 'ÖĞRETMEN PİLİ', 31, 'teneffüste şarj olur', C.mavi, 'books'],
  ['Anne pili', 'ANNE ENERJİSİ', 12, 'çay ile dolar', C.mor, 'teapot'],
];

export const ekran: Template[] = group('Telefon ekranı', 'ekr', [
  ...CHAT.map(([ad, mesajlar, sus]): Item => ({ ad: `Sohbet: ${ad}`, etiket: 'mesaj sohbet', ornek: ['Elif'], make: () => sohbet(mesajlar, C.yesil, sus) })),
  ...NOTIFY.map(([ad, saat, list]): Item => ({ ad, etiket: 'bildirim', ornek: ['Elif'], make: () => bildirim(saat, list.map(([ikon, renk, baslik, metin]) => ({ ikon, renk, baslik, metin }))) })),
  ...SEARCH.map(([ad, soru, oneriler, renk]): Item => ({ ad: `Arama: ${ad}`, etiket: 'arama çubuğu', ornek: ['Elif'], make: () => arama(soru, oneriler, renk) })),
  ...SWITCH.map(([ad, baslik, list]): Item => ({ ad, etiket: 'ayar anahtar mod', make: () => anahtarlar(baslik, list) })),
  ...PLAYER.map(([ad, parca, kim, ikon, renk, oran]): Item => ({ ad, etiket: 'müzik çalar', ornek: ['Elif'], make: () => calar(parca, kim, ikon, renk, oran) })),
  ...PROFILE.map(([ad, isim, kullanici, ikon, renk, sayilar, not]): Item => ({ ad, etiket: 'profil takipçi', ornek: ['Elif'], make: () => profil(isim, kullanici, ikon, renk, sayilar, not) })),
  ...BATTERY.map(([ad, baslik, yuzde, alt, renk, ikon]): Item => ({ ad, etiket: 'pil şarj', make: () => pil(baslik, yuzde, alt, renk, ikon) })),
]);

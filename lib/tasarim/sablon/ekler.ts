// Var olan başlıklara yeni görünümler: fotoğraf kartları, koordinat, gökyüzü, kalp atışı, oyun ve gazete uyarlamaları.
import { C, Template, group } from './araclar';
import { bildirim, dergi, gazete, gokyuzu, karakter, koleksiyon, koordinat, nabiz, polaroid, puan, secim, sohbet, yirtik } from './kalip2';

type Item = Omit<Template, 'grup' | 'id'>;

const PLACES: [string, string, string, string][] = [
  ['İstanbul', '41.0082° K', '28.9784° D', C.lacivert], ['Ankara', '39.9334° K', '32.8597° D', C.bordo], ['İzmir', '38.4237° K', '27.1428° D', C.turkuaz],
  ['Antalya', '36.8969° K', '30.7133° D', C.turuncu], ['Bursa', '40.1885° K', '29.0610° D', C.koyu], ['Trabzon', '41.0027° K', '39.7168° D', C.mavi],
  ['Eskişehir', '39.7767° K', '30.5206° D', C.mor], ['Kapadokya', '38.6431° K', '34.8289° D', C.kahve],
];

const sevgili: Item[] = [
  { ad: 'Kalp atışı', ornek: ['Ece', 'Mert'], make: () => nabiz('{ad}', '{es}', 'aynı ritimde') },
  { ad: 'Kalp atışı: mor', ornek: ['Naz', 'Efe'], make: () => nabiz('{ad}', '{es}', 'seni görünce hızlanıyor', C.mor) },
  { ad: 'Yıldızların altında', ornek: ['Defne', 'Aras'], make: () => gokyuzu('O GECE GÖKYÜZÜ', '{ad} & {es}', 'her şey burada başladı') },
  { ad: 'Takımyıldızımız', ornek: ['Su', 'Kaan'], make: () => gokyuzu('BİZİM TAKIMYILDIZ', '{ad} + {es}', 'haritalarda arama', C.cam) },
  ...PLACES.map(([yer, enlem, boylam, renk]): Item => ({
    ad: `Tanıştığımız yer: ${yer}`, etiket: 'koordinat harita şehir', ornek: ['Elif', 'Can'],
    make: () => koordinat('her şey burada başladı', enlem, boylam, yer.toLocaleUpperCase('tr-TR'), '{ad} & {es}', renk),
  })),
  { ad: 'Seçim: sen', ornek: ['Can'], make: () => secim('Herkes', 'Sadece {ad}', 'busts-in-silhouette', 'smiling-face-with-heart-eyes', C.pembe) },
  { ad: 'Aşk puanı', ornek: ['Ada'], make: () => puan('%100', 'UYUM', '{ad} ile test edildi', C.pembe, 'two-hearts') },
  { ad: 'Günaydın mesajı', ornek: ['Ela'], make: () => sohbet([['Günaydın aşkım', false], ['Kahve hazır mı?', true], ['Romantizm öldü', false], ['Seni seviyorum', true]], C.pembe, 'red-heart') },
  { ad: 'Kalp bildirimi', ornek: ['Bora'], make: () => bildirim('14:14', [{ ikon: 'sparkling-heart', renk: C.pembe, baslik: '{ad}', metin: 'Seni düşünüyor…' }]) },
];

const fotografli: Item[] = [
  { ad: 'Anlık kart', ornek: ['Mina'], make: () => polaroid(1, '{ad} · o gün', 'iyi ki\nçekmişiz') },
  { ad: 'Anlık kart: tatil', make: () => polaroid(1, 'yaz anısı', 'tuzlu\nsaçlar', 'beach-with-umbrella') },
  { ad: 'Anlık kart: dostluk', make: () => polaroid(1, 'kankalar', 'efsane\nikili', 'people-hugging') },
  { ad: 'Önce ve sonra', make: () => polaroid(2, 'o zaman', 'şimdi', 'sparkles') },
  { ad: 'İkimiz', ornek: ['Selin', 'Can'], make: () => polaroid(2, '{ad}', '{es}', 'red-heart') },
  { ad: 'Dergi: moda', ornek: ['Lara'], make: () => dergi('{AD}', 'YILIN\nİKONU', ['stil sırları', 'sabah rutini: yok', 'özel röportaj'], C.kirmizi) },
  { ad: 'Dergi: bebek', ornek: ['Atlas'], make: () => dergi('MİNİK', 'KAPAK\nYILDIZI', ['{ad} anlatıyor', 'uyku neden gereksiz', 'süt incelemesi'], C.gok) },
  { ad: 'Dergi: baba', ornek: ['Murat'], make: () => dergi('BABA', 'YILIN\nUSTASI', ['mangal teknikleri', '{ad}: “ben hallederim”', 'kumanda hakları'], C.lacivert) },
  { ad: 'Dergi: kedi', ornek: ['Pamuk'], make: () => dergi('MİYAV', 'EVİN\nSAHİBİ', ['{ad} ifşa ediyor', 'bardak devirme sanatı', '18 saat uyku'], C.turuncu) },
  { ad: 'Dergi: gelin', ornek: ['Zeynep'], make: () => dergi('GELİN', 'BÜYÜK\nGÜN', ['{ad} evet diyor', 'kına gecesi özel', 'dans pistinde biz'], C.pembe) },
  { ad: 'Koleksiyon: efsane', ornek: ['Efe'], make: () => koleksiyon('{AD}', 'efsane kart', [['GÜÇ', '99'], ['ŞANS', '87'], ['UYKU', '03']], C.lacivert) },
  { ad: 'Koleksiyon: kanka', ornek: ['Mert'], make: () => koleksiyon('{AD}', 'nadir kanka', [['SADAKAT', '100'], ['ESPRİ', '92'], ['DAKİK', '11']], C.turuncu, 'handshake') },
  { ad: 'Koleksiyon: pati', ornek: ['Zeytin'], make: () => koleksiyon('{AD}', 'tüylü kart', [['TATLI', '100'], ['İNAT', '95'], ['MAMA', '99']], C.koyu, 'paw-prints') },
  { ad: 'Koleksiyon: bebek', ornek: ['Mavi'], make: () => koleksiyon('{AD}', 'yeni karakter', [['TATLI', '999'], ['UYKU', '??'], ['SES', '120']], C.mor, 'baby-bottle') },
  { ad: 'Koleksiyon: sporcu', ornek: ['Kerem'], make: () => koleksiyon('{AD}', 'yıldız oyuncu', [['HIZ', '91'], ['ŞUT', '88'], ['AZİM', '99']], C.kirmizi, 'soccer-ball') },
];

const kutlama: Item[] = [
  { ad: 'Doğum günü manşeti', ornek: ['Nil'], make: () => gazete('MUTLU YILLAR', '{AD} ŞOKTA', 'Bir yaş daha aldı.\nGörgü tanıkları pastayı\nsavunmaya çalışıyor.', 'partying-face', C.pembe) },
  { ad: 'Aura doğum günü', ornek: ['Ozan'], make: () => puan('+1', 'YAŞ', 'aura aynı, karizma arttı: {ad}', C.mor, 'party-popper') },
  { ad: 'Doğum günü mesajları', ornek: ['İrem'], make: () => sohbet([['Bugün ne günü?', false], ['Bilmem, ne?', true], ['İyi ki doğdun {ad}!', false], ['Pasta nerede?', true]], C.mor, 'birthday-cake') },
  { ad: 'Yaş yırtığı', ornek: ['Kuzey'], make: () => yirtik('resmen açıklandı', '{AD} DOĞDU', 'herkes pastaya', C.turuncu) },
];

const JOBS: [string, string, string, string, [string, string][]][] = [
  ['Doktor', 'Doktor', 'health-worker', C.gok, [['SEVİYE', 'nöbet'], ['BÜYÜ', 'teşhis'], ['YAKIT', 'kahve']]],
  ['Hemşire', 'Hemşire', 'woman-health-worker', C.pembe, [['SEVİYE', 'melek'], ['BÜYÜ', 'şefkat'], ['YAKIT', 'çay']]],
  ['Öğretmen', 'Öğretmen', 'teacher', C.koyu, [['SEVİYE', 'usta'], ['BÜYÜ', 'sabır'], ['YAKIT', 'zil']]],
  ['Mühendis', 'Mühendis', 'construction-worker', C.turuncu, [['SEVİYE', 'v2.0'], ['BÜYÜ', 'çözüm'], ['ZAAF', 'toplantı']]],
  ['Aşçı', 'Aşçı', 'cook', C.kirmizi, [['SEVİYE', 'şef'], ['SİLAH', 'kepçe'], ['BÜYÜ', 'sos']]],
  ['Pilot', 'Pilot', 'pilot', C.mavi, [['SEVİYE', '10.000 m'], ['BÜYÜ', 'iniş'], ['EV', 'bulutlar']]],
  ['İtfaiyeci', 'İtfaiyeci', 'firefighter', C.bordo, [['SEVİYE', 'cesur'], ['EŞYA', 'hortum'], ['KORKU', 'yok']]],
  ['Çiftçi', 'Çiftçi', 'farmer', C.yesil, [['SEVİYE', 'bereket'], ['EŞYA', 'traktör'], ['ALARM', 'horoz']]],
];

export const ekler: Template[] = [
  ...group('Sevgili ve çift', 'sev2', sevgili),
  ...group('Fotoğraflı', 'ft2', fotografli),
  ...group('Doğum günü', 'dg2', kutlama),
  ...group('Meslekler', 'msk', JOBS.map(([ad, sinif, ikon, renk, stats]): Item => ({
    ad: `Karakter: ${ad.toLocaleLowerCase('tr-TR')}`, etiket: 'meslek karakter kartı oyun', ornek: ['Deniz'], make: () => karakter('{ad}', sinif, ikon, renk, stats),
  }))),
];

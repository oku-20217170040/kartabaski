import { CAGRILAR, HIKAYE, hikayeOrnegi, hikayeUrl } from '@/lib/paylasim/hikaye';
import { kisaMetin, telegramMetni, uzunMetin } from '@/lib/paylasim/metin';
import type { PaylasimUrun } from '@/lib/paylasim/types';
import { tiktokStoryUrl } from '@/lib/tiktok-utils';

const u: PaylasimUrun = {
  id: 'a', title: 'Sihirli Kupa', slug: 'sihirli-kupa', category: 'Sihirli Kupa', shortDesc: 'Sıcak <içecek> ile açılır.',
  deliveryDays: 3, createdAt: 1, images: ['karta-baski/urunler/x'], colors: [],
  price: 315, indirim: true,
};

it('uzun açıklamada güncel adet fiyatı, indirim notu, renk ve bağlantı vardır', () => {
  const s = uzunMetin(u, 'Siyah');
  expect(s).toContain('Siyah renk');
  expect(s).toContain('Adet fiyatı: 315 ₺');
  expect(s).toContain('Çoklu alımda adet fiyatı düşer.');
  expect(s).toContain('/urun/sihirli-kupa');
  // Adet basamağı ve yüzde yazılmaz
  expect(s).not.toMatch(/%|\d\+ adet/);
});
it('karışık paylaşımda stoktaki renkler yazılır, indirimsiz üründe not yoktur', () => {
  const v = { ...u, indirim: false, colors: [{ name: 'Siyah', images: [] }, { name: 'Mavi', images: [] }] };
  const s = uzunMetin(v, '');
  expect(s).toContain('Renkler: siyah, mavi');
  expect(s).not.toContain('Çoklu');
});
it('kısa metin sınırı aşmaz ve bağlantıyı korur', () => {
  const s = kisaMetin(u, '', 500);
  expect(s.length).toBeLessThanOrEqual(500);
  expect(s).toContain('/urun/sihirli-kupa');
});
it('Telegram metni HTML kaçışlı ve 1024 altındadır', () => {
  const s = telegramMetni(u, '');
  expect(s).not.toContain('<içecek>');
  expect(s.length).toBeLessThanOrEqual(1024);
});
it('hikâye görseli: 1080×1920, çağrı, fotoğraf, fiyat etiketi, ad ve site', () => {
  const url = hikayeUrl('demo', 'karta-baski/urunler/x', u, true);
  const text = decodeURIComponent(decodeURIComponent(url));
  expect(url).toContain('w_1080,h_1920');
  expect(url).toContain(`l_karta-baski:urunler:x/c_fill,g_auto,w_${HIKAYE.fotoEn},h_${HIKAYE.fotoBoy}`);
  const cagri = CAGRILAR.filter(([c]) => text.includes(c));
  expect(cagri).toHaveLength(1);
  // Çağrıya uyan baskılı örnek de görselde
  expect(url).toContain(`l_karta-baski:ornek-3b:sihirli-duz-${cagri[0][1]}/`);
  expect(text).toContain('Örnek baskı');
  expect(text).toContain('315 ₺');
  expect(text).toContain('Sihirli Kupa');
  expect(text).toContain('kartabaski.com');
  expect(url.endsWith('/karta-baski/urunler/x')).toBe(true);
  // Aynı fotoğraf her yerde aynı görseli verir (panel, yayın, TikTok aktarımı)
  expect(hikayeUrl('demo', 'karta-baski/urunler/x', u, true)).toBe(url);
});
it('köşedeki örnek fotoğraftaki ürünün modeli ve rengidir; hazır değilse gösterilmez', () => {
  const urun = { ...u, title: 'Porselen Kahve Fincanı', colors: [{ name: 'Kırmızı', images: ['karta-baski/urunler/k'] }] };
  expect(hikayeOrnegi('karta-baski/urunler/k', urun)).toMatchObject({ model: 'porselen', renk: 'Kırmızı' });
  expect(hikayeOrnegi('karta-baski/urunler/k', urun)!.kimlik).toContain('ornek-3b/porselen-kirmizi-');
  expect(hikayeOrnegi('karta-baski/urunler/x', urun)!.renk).toBe('');
  expect(hikayeOrnegi('karta-baski/urunler/x', { ...urun, title: 'Bilinmeyen Ürün' })).toBeNull();
  expect(hikayeUrl('demo', 'karta-baski/urunler/k', urun)).not.toContain('ornek-3b');
});
it('çağrılar farklı fotoğraflarda döner; fiyatı olmayanda etiket yoktur', () => {
  const urls = Array.from({ length: 30 }, (_, i) => hikayeUrl('demo', `karta-baski/urunler/foto${i}`, u));
  const gorulen = new Set(urls.map((x) => CAGRILAR.find(([c]) => decodeURIComponent(decodeURIComponent(x)).includes(c))));
  expect(gorulen.size).toBeGreaterThan(4);
  expect(hikayeUrl('demo', 'karta-baski/urunler/x', { ...u, price: 0 })).not.toContain('_68_bold');
});
it('TikTok hikâye adresi doğrulanmış önektedir', () => {
  expect(tiktokStoryUrl('https://www.kartabaski.com/', 'a', 'karta-baski/urunler/xyz'))
    .toBe('https://www.kartabaski.com/api/tiktok/media/hikaye/a/karta-baski~urunler~xyz.jpg');
});

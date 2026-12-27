import { HIKAYE, hikayeUrl, kisaMetin, telegramMetni, uzunMetin } from '@/lib/paylasim/metin';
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
it('hikâye adresi 1080×1920, ad, fiyat, indirim notu ve site katmanı içerir', () => {
  const url = hikayeUrl('demo', 'karta-baski/urunler/x', u);
  expect(url).toContain('w_1080,h_1920');
  expect(url).toContain('l_karta-baski:urunler:x/c_fit,w_1080,h_840');
  // Yazılar fotoğrafın üstüne binmez: ad fotoğrafın üstünde, fiyatlar altında
  expect(url).not.toMatch(/co_[^/]+\/fl_layer_apply,g_center/);
  const textY = Array.from(url.matchAll(/l_text:[^/]+\/fl_layer_apply,g_north,y_(\d+)/g), (m) => Number(m[1]));
  expect(textY).toHaveLength(4);
  expect(textY[0]).toBeLessThan(HIKAYE.fotoUst - 60);
  expect(Math.min(...textY.slice(1))).toBeGreaterThanOrEqual(HIKAYE.fotoUst + HIKAYE.fotoBoy);
  expect(Math.max(...textY)).toBeLessThanOrEqual(1700);
  expect(url.match(/l_text:/g)).toHaveLength(4);
  expect(url.endsWith('/karta-baski/urunler/x')).toBe(true);
  expect(decodeURIComponent(url)).toContain('Adet fiyatı: 315 ₺');
});
it('TikTok hikâye adresi doğrulanmış önektedir', () => {
  expect(tiktokStoryUrl('https://www.kartabaski.com/', 'a', 'karta-baski/urunler/xyz'))
    .toBe('https://www.kartabaski.com/api/tiktok/media/hikaye/a/karta-baski~urunler~xyz.jpg');
});

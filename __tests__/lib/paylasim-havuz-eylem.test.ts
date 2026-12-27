/** @jest-environment node */
// Havuza kayıt ve silme: dini açıklama, renk, yerine geçme ve müşteri videosunun dosyası.
jest.mock('server-only', () => ({}));
jest.mock('next/cache', () => ({ revalidateTag: jest.fn() }));
jest.mock('@/lib/require-admin', () => ({ requireAdmin: jest.fn().mockResolvedValue({ uid: 't' }) }));
jest.mock('@/lib/products-server', () => ({ getProductsServer: jest.fn(async () => [{ id: 'a', colors: [{ name: 'Sarı' }] }]) }));
jest.mock('@/lib/indirim-ayar', () => ({ readStandardTiers: jest.fn() }));
jest.mock('@/lib/paylasim/depo', () => ({ getHavuz: jest.fn(), getItem: jest.fn(), saveHavuz: jest.fn(), patchItem: jest.fn(), deleteItem: jest.fn(), deleteHavuz: jest.fn() }));
jest.mock('@/lib/paylasim/tur', () => ({ runPaylasimStep: jest.fn(), hemenYayinla: jest.fn(), urunSatiri: jest.fn(), urunleriOku: jest.fn() }));
jest.mock('@/lib/video-admin', () => ({ destroyVideo: jest.fn(async () => true), siparisDurmali: jest.fn() }));

import { havuzKaydetAction, havuzSilAction } from '@/lib/actions-paylasim';
import { getHavuz, getItem, saveHavuz, deleteHavuz } from '@/lib/paylasim/depo';
import { destroyVideo, siparisDurmali } from '@/lib/video-admin';

const video = { publicId: 'karta-baski/video/yeni', duration: 12, width: 1080, height: 1920, bytes: 1000 };
const girdi = { productId: 'a', sablonId: '', color: 'Yeşil', hook: 'Hayırlı cumalar', video };
const kayit = () => (saveHavuz as jest.Mock).mock.calls[0][0];
beforeEach(() => jest.clearAllMocks());

it('dini videoya ürün metni yazılmasın diye kendi açıklaması verilir; üründe olmayan renk tutulmaz', async () => {
  await expect(havuzKaydetAction({ ...girdi, dini: true })).resolves.toEqual({});
  expect(kayit().caption).toBe('Hayırlı cumalar\n\nkartabaski.com');
  expect(kayit().color).toBe('');
});
it('güncellemede eski açıklama ve sipariş bağı kalır, eski dosya silinir', async () => {
  (getHavuz as jest.Mock).mockResolvedValue({ id: 'h', createdAt: 1, caption: 'eski', order: 'o', video: { publicId: 'eski' } });
  await havuzKaydetAction({ ...girdi, degistir: 'h' });
  expect(siparisDurmali).toHaveBeenCalledWith('o');
  expect(kayit()).toMatchObject({ id: 'h', caption: 'eski', order: 'o' });
  expect(destroyVideo).toHaveBeenCalledWith('eski');
});
it('dosya silinemezse müşteri videosunun kaydı kalır', async () => {
  (getHavuz as jest.Mock).mockResolvedValue({ id: 'h', order: 'o', video: { publicId: 'x' } });
  (getItem as jest.Mock).mockResolvedValue(undefined);
  (destroyVideo as jest.Mock).mockResolvedValueOnce(false);
  expect((await havuzSilAction('h')).error).toContain('silinemedi');
  expect(deleteHavuz).not.toHaveBeenCalled();
});

/** @jest-environment node */
// Kayıtlı videoların silinmesi: siparişin fotoğrafı silinince videosu da gider; dosya silinemezse kayıt kalır.
const docs = new Map<string, Record<string, unknown>>();
const orders = new Map<string, Record<string, unknown>>();
const snap = (id: string) => ({ id, data: () => docs.get(id) });
jest.mock('server-only', () => ({}), { virtual: true });
jest.mock('@/lib/firebase-admin', () => ({
  adminDb: {
    collection: (name: string) => (name === 'siparis_talepleri' ? { doc: (id: string) => ({ get: async () => ({ exists: orders.has(id), data: () => orders.get(id) }) }) } : {
      doc: (id: string) => ({ get: async () => snap(id), set: async (d: Record<string, unknown>) => { docs.set(id, d); }, delete: async () => { docs.delete(id); } }),
      where: (key: string, _op: string, value: unknown) => ({ get: async () => ({ docs: Array.from(docs.keys()).filter((id) => docs.get(id)![key] === value).map(snap) }) }),
    }),
  },
}));
import { deleteOrderVideos, deleteVideo, saveVideo } from '@/lib/video-admin';

const order = 'a'.repeat(32);
const video = (n: number) => ({ publicId: `karta-baski/video/deneme${n}`, duration: 14, width: 1080, height: 1920, bytes: 1000 });
const answer = (result: string, ok = true) => { global.fetch = jest.fn(async () => ({ ok, json: async () => ({ result }) })) as unknown as typeof fetch; };

beforeEach(() => {
  docs.clear(); orders.clear(); orders.set(order, {});
  Object.assign(process.env, { NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME: 'x', CLOUDINARY_API_KEY: 'x', CLOUDINARY_API_SECRET: 'x' });
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

it('siparişin videoları silinir, ötekiler kalır', async () => {
  await saveVideo({ title: 'Sipariş', video: video(1), order });
  const other = await saveVideo({ title: 'Kendi', video: video(2) });
  answer('ok');
  await deleteOrderVideos(order);
  expect(Array.from(docs.keys())).toEqual([other.token]);
});
it('fotoğrafları silinmiş ya da olmayan siparişin videosu kaydedilmez', async () => {
  orders.set(order, { photosDeletedAt: 1 });
  await expect(saveVideo({ title: 'x', video: video(1), order })).rejects.toThrow('saklama süresi');
  orders.clear();
  await expect(saveVideo({ title: 'x', video: video(1), order })).rejects.toThrow('saklama süresi');
  expect(docs.size).toBe(0);
});
it('geçersiz sipariş anahtarı yazılmaz', async () => {
  expect((await saveVideo({ title: 'x', video: video(1), order: '../x' })).order).toBeUndefined();
});
it('dosya zaten yoksa kayıt silinir, silinemezse kalır', async () => {
  const { token } = await saveVideo({ title: 'x', video: video(1) });
  answer('error', false);
  await expect(deleteVideo(token)).rejects.toThrow('silinemedi');
  expect(docs.has(token)).toBe(true);
  answer('not found');
  await deleteVideo(token);
  expect(docs.has(token)).toBe(false);
});

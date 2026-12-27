/** @jest-environment node */
import { mkdtempSync, rmSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

let kota = false;
const kayit = (slug: string, active = true) => ({ id: slug, data: () => ({ title: slug, slug, active, category: 'Pro Kupa', priceMin: 300, priceMax: 300, images: [], createdAt: 1 }) });
let docs = [kayit('luks-kupa'), kayit('latte')];

jest.mock('server-only', () => ({}), { virtual: true });
jest.mock('@/lib/firebase-admin', () => {
  const get = (rows: () => unknown[]) => async () => {
    if (kota) throw new Error('8 RESOURCE_EXHAUSTED: Quota exceeded.');
    const list = rows(); return { empty: !list.length, docs: list };
  };
  return { adminDb: { collection: () => ({
    orderBy: () => ({ get: get(() => docs) }),
    where: (_f: string, _o: string, slug: string) => ({ limit: () => ({ get: get(() => docs.filter((d) => d.id === slug)) }) }),
  }) } };
});
// Gerçek önbellek gibi: hata saklanmaz, çağırana geçer.
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));

const eski = process.cwd();
let dir = '';
beforeEach(() => {
  jest.resetModules(); kota = false; docs = [kayit('luks-kupa'), kayit('latte')];
  dir = mkdtempSync(join(tmpdir(), 'urun-kopya-')); process.chdir(dir);
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => { process.chdir(eski); rmSync(dir, { recursive: true, force: true }); jest.restoreAllMocks(); });

const yukle = () => ({ ...require('@/lib/products-cache'), ...require('@/lib/products-server') }) as typeof import('@/lib/products-cache') & typeof import('@/lib/products-server');

describe('veritabanı kotası dolunca', () => {
  it('ürünler son iyi kopyadan gelir, 404 olmaz', async () => {
    const s = yukle();
    expect(await s.getCachedProducts()).toHaveLength(2);
    kota = true;
    expect((await s.getCachedProductBySlug('luks-kupa'))?.slug).toBe('luks-kupa');
    expect(await s.getCachedProducts()).toHaveLength(2);
    expect(await s.getProductsServer()).toHaveLength(2);
    expect(await s.getCachedProductBySlug('yok')).toBeNull();
  });

  it('kopya yoksa "ürün yok" demez, hata verir', async () => {
    const s = yukle(); kota = true;
    await expect(s.getCachedProductBySlug('luks-kupa')).rejects.toThrow('Quota');
    await expect(s.getCachedProducts()).rejects.toThrow('Quota');
    expect(await s.getProductsServer()).toEqual([]);
  });

  it('boş cevap iyi kopyayı ezmez', async () => {
    const s = yukle(); await s.getCachedProducts();
    docs = []; expect(await s.getCachedProducts()).toEqual([]);
    kota = true; expect(await s.getCachedProducts()).toHaveLength(2);
  });
});

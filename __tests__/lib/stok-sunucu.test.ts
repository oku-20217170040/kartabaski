/** @jest-environment node */
jest.mock('server-only', () => ({}), { virtual: true });
jest.mock('next/cache', () => ({ revalidateTag: jest.fn(), unstable_cache: (fn: unknown) => fn }));
jest.mock('@/lib/expenses', () => ({ saveExpense: jest.fn() }));
jest.mock('@/lib/notify', () => ({ telegramReady: async () => true, sendTelegramText: jest.fn(async () => true) }));
jest.mock('@/lib/products-server', () => ({ getProductsServer: async () => [{ id: 'latte', title: 'Latte Fincanı', colors: [{ name: 'Siyah' }] }] }));

// Bellekte küçük Firestore. Gerçeği gibi: işlem içinde yazıdan sonra okuma hatadır.
const store: Record<string, Record<string, Record<string, unknown>>> = {};
let auto = 0;
jest.mock('@/lib/firebase-admin', () => {
  const col = (name: string) => {
    store[name] ??= {};
    const snap = (rows: [string, Record<string, unknown>][]) => ({ docs: rows.map(([id, d]) => ({ id, data: () => structuredClone(d) })) });
    return {
      doc: (id = `x${++auto}`) => ({
        id,
        get: async () => ({ data: () => structuredClone(store[name][id]) }),
        set: async (d: Record<string, unknown>) => { store[name][id] = { ...store[name][id], ...structuredClone(d) }; },
        update: (d: Record<string, unknown>) => { store[name][id] = { ...store[name][id], ...structuredClone(d) }; },
      }),
      get: async () => snap(Object.entries(store[name])),
      where: (field: string, _op: string, values: unknown[]) => ({ get: async () => snap(Object.entries(store[name]).filter(([, d]) => values.includes(d[field]))) }),
    };
  };
  return {
    adminDb: {
      collection: col,
      runTransaction: async <T>(fn: (tx: unknown) => Promise<T>) => {
        let wrote = false;
        return fn({
          get: async (r: { get: () => unknown }) => { if (wrote) throw new Error('yazıdan sonra okuma'); return r.get(); },
          set: (r: { set: (d: unknown) => void }, d: unknown) => { wrote = true; void r.set(d); },
          update: (r: { update: (d: unknown) => void }, d: unknown) => { wrote = true; r.update(d); },
        });
      },
    },
  };
});

import { applyOrderStage, changeStock, readSoldOut, resyncOrder, setThreshold } from '@/lib/stok-sunucu';
import { sendTelegramText } from '@/lib/notify';
import { saveExpense } from '@/lib/expenses';

const siyah = () => (store.stok.latte as { renkler: Record<string, { adet: number }> }).renkler.Siyah.adet;
const order = (status: string) => { store.orders.is1 = { ...store.orders.is1, status }; };

beforeAll(() => {
  store.orders = { is1: { status: 'yeni', items: [{ productId: 'latte', color: 'Siyah', qty: 3 }, { title: 'elle iş', qty: 5 }] } };
});

it('giriş, baskıda bir kez düşme, geri alma ve tükenme', async () => {
  await changeStock({ productId: 'latte', color: 'Siyah', kind: 'say', qty: 2, by: 't' });
  // Elde 2, baskı bekleyen 3: sitede tükendi.
  expect(await readSoldOut()).toEqual({ latte: ['Siyah'] });

  await changeStock({ productId: 'latte', color: 'Siyah', kind: 'ekle', qty: 8, by: 't', amount: 400 });
  expect(saveExpense).toHaveBeenCalledWith(expect.objectContaining({ amountTRY: 400, category: 'Boş kupa / fincan' }));
  expect(await readSoldOut()).toEqual({});

  order('baski');
  await applyOrderStage('is1', 'yeni', 'baski');
  expect(siyah()).toBe(7);
  await applyOrderStage('is1', 'baski', 'paketleme');
  expect(siyah()).toBe(7);

  order('tasarim');
  await applyOrderStage('is1', 'paketleme', 'tasarim');
  expect(siyah()).toBe(10);
});

it('düşülmüş iş düzenlenince farkı uygular; elle yazılan renk eşleşir', async () => {
  store.orders.is2 = { status: 'baski', items: [{ productId: 'latte', color: 'siyah', qty: 2 }] };
  await applyOrderStage('is2', 'tasarim', 'baski');
  expect(siyah()).toBe(8);
  store.orders.is2.items = [{ productId: 'latte', color: 'Siyah', qty: 5 }];
  await resyncOrder('is2');
  expect(siyah()).toBe(5);
  store.orders.is2.items = [{ productId: 'latte', color: 'Siyah', qty: 1 }];
  await resyncOrder('is2');
  expect(siyah()).toBe(9);
  order('tasarim');
  store.orders.is2.status = 'tasarim';
  await applyOrderStage('is2', 'baski', 'tasarim');
  expect(siyah()).toBe(10);
  delete store.orders.is2;
});

it('sınıra inince bir kez bildirir', async () => {
  await setThreshold('latte', 'Siyah', 9);
  await changeStock({ productId: 'latte', color: 'Siyah', kind: 'azalt', qty: 1, by: 't' });
  expect(sendTelegramText).toHaveBeenCalledTimes(1);
  expect((sendTelegramText as jest.Mock).mock.calls[0][0]).toContain('Latte Fincanı (Siyah): 7 kaldı');
});

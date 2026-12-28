import { countFirestoreReads, createMeter } from '@/lib/okuma-sayaci';

describe('okuma sayacı', () => {
  it('koleksiyon bazında toplar, eşik dolunca yazar', () => {
    const lines: string[] = [];
    let t = 0;
    const m = createMeter((l) => lines.push(l), () => t);
    m.add('products', 23);
    m.add('stok', 0); // boş sorgu da 1 okuma
    expect(lines).toEqual([]);
    t = 10 * 60_000;
    m.add('posts', 115);
    expect(lines).toEqual(['[okuma] 10 dk: 139 (süreç toplamı 139) | posts 115, products 23, stok 1']);
    m.add('posts', 500);
    expect(lines[1]).toContain('500 (süreç toplamı 639) | posts 500');
    m.flush();
    expect(lines).toHaveLength(2);
  });

  it('zamanlayıcı süre dolmadan yazmaz; boşta geçen süre özete sayılmaz', () => {
    const lines: string[] = [];
    let t = 0;
    const m = createMeter((l) => lines.push(l), () => t);
    t = 60 * 60_000;
    m.add('products', 1);
    expect(lines).toEqual([]);
    t += 60_000;
    m.tick();
    expect(lines).toEqual([]);
    t += 9 * 60_000;
    m.tick();
    expect(lines).toEqual(['[okuma] 10 dk: 1 (süreç toplamı 1) | products 1']);
  });

  it('sorgu, belge ve işlem okumalarını sayar; sonucu değiştirmez, hatayı saymaz', async () => {
    const added: [string, number][] = [];
    class Query {
      _queryOptions = { collectionId: 'orders' };
      constructor(private fail = false) {}
      get() { return this.fail ? Promise.reject(new Error('kota')) : Promise.resolve({ size: 7 }); }
    }
    class Firestore { getAll(...refs: unknown[]) { return Promise.resolve(refs); } }
    class Transaction { get(_ref: unknown) { return Promise.resolve({ exists: true }); } }
    const sdk = { Query, Firestore, Transaction };
    const meter = { add: (n: string, r: number) => { added.push([n, r]); } };
    countFirestoreReads(sdk, meter);
    countFirestoreReads(sdk, meter); // ikinci kurulum çift saymaz

    await expect(new Query().get()).resolves.toEqual({ size: 7 });
    await expect(new Query(true).get()).rejects.toThrow('kota');
    const ref = { path: 'settings/hero', parent: { id: 'settings' } };
    await new Firestore().getAll(ref, ref);
    await new Transaction().get({ path: 'paylasim/a', parent: { id: 'paylasim' } });

    expect(added).toEqual([['orders', 7], ['settings', 1], ['settings', 1], ['paylasim', 1]]);
  });
});

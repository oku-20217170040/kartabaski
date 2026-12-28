// Firestore okumalarını koleksiyon bazında sayar ve sunucu günlüğüne özet yazar (`[okuma] ...`).
// Günlük kota dolduğunda hangi koleksiyonun tükettiği günlükten görülür. Kayıt yalnız ad ve sayı içerir.
// Sayılan: sunucudaki (Admin SDK) sorgu, belge, sayım ve işlem okumaları. Boş sorgu da 1 okumadır.

const EVERY_MS = 10 * 60_000;
const EVERY_READS = 500;

export function createMeter(print: (line: string) => void, now: () => number = Date.now) {
  let since = now();
  let pending = 0;
  let total = 0;
  let by: Record<string, number> = {};

  const flush = () => {
    if (!pending) return;
    const list = Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ');
    print(`[okuma] ${Math.max(1, Math.round((now() - since) / 60_000))} dk: ${pending} (süreç toplamı ${total}) | ${list}`);
    since = now();
    pending = 0;
    by = {};
  };

  /** Zamanlayıcı için: süre dolmadan yazmaz. */
  const tick = () => { if (now() - since >= EVERY_MS) flush(); };

  const add = (name: string, reads: number) => {
    // Boşta geçen süre sonraki özete sayılmaz.
    if (!pending) since = now();
    const n = Math.max(1, reads);
    by[name] = (by[name] ?? 0) + n;
    pending += n;
    total += n;
    if (pending >= EVERY_READS || now() - since >= EVERY_MS) flush();
  };

  return { add, flush, tick };
}

type Meter = Pick<ReturnType<typeof createMeter>, 'add'>;
type Target = { prototype: object };
type Describe = (self: any, args: any[], result: any) => [string, number][];

const nameOf = (x: any): string => x?._queryOptions?.collectionId ?? x?.parent?.id ?? x?._query?._queryOptions?.collectionId ?? 'diger';
const docs = (refs: any[]): [string, number][] => refs.filter((r) => r?.path).map((r) => [nameOf(r), 1]);

/** Yöntemi sarar: sonuç aynen döner, yalnız başarılı okuma sayılır. */
function wrap(target: Target | undefined, method: string, meter: Meter, describe: Describe) {
  const proto = target?.prototype as any;
  const original = proto?.[method];
  if (typeof original !== 'function' || original.sayiliyor) return;
  const wrapped = function (this: unknown, ...args: any[]) {
    const out = original.apply(this, args);
    out?.then?.((result: any) => {
      try {
        for (const [name, n] of describe(this, args, result)) meter.add(name, n);
      } catch { /* sayım okuma sonucunu etkilemez */ }
    }, () => {});
    return out;
  };
  wrapped.sayiliyor = true;
  proto[method] = wrapped;
}

/** Belge `get()` içeride `getAll` kullanır; ayrıca sarılmaz. */
export function countFirestoreReads(
  sdk: { Query?: Target; AggregateQuery?: Target; Firestore?: Target; Transaction?: Target },
  meter: Meter,
) {
  wrap(sdk.Query, 'get', meter, (self, _a, snap) => [[nameOf(self), snap.size]]);
  wrap(sdk.AggregateQuery, 'get', meter, (self) => [[nameOf(self), 1]]);
  wrap(sdk.Firestore, 'getAll', meter, (_s, args) => docs(args));
  wrap(sdk.Transaction, 'getAll', meter, (_s, args) => docs(args));
  wrap(sdk.Transaction, 'get', meter, (_s, args, res) => [[nameOf(args[0]), res?.size ?? 1]]);
}

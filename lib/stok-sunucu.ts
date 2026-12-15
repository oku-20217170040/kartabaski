import 'server-only';

import { revalidateTag, unstable_cache } from 'next/cache';
import { adminDb } from './firebase-admin';
import { saveExpense } from './expenses';
import { displayTitle } from './format';
import { sendTelegramText, telegramReady } from './notify';
import { getProductsServer } from './products-server';
import { getTitle } from './product-utils';
import { giftProductId } from './hediyelik';
import { giftsVisible, listGifts } from './hediyelik-sunucu';
import type { OrderStatus } from './orders-utils';
import {
  PENDING_STATUSES, applyChange, canonLines, colorKey, isLow, pendingUnits, rowKey, rowName, soldOutMap, stageEffect, stockLines,
  type SoldOut, type Stock, type StockChange, type StockLine, type StockRow,
} from './stok';

// Stok yalnız Admin SDK ile okunur/yazılır. STOK_DENEME=1 (yerel deneme): ayrı koleksiyon ve ayrı iş alanı
// kullanılır, Muhasebe'ye gider yazılmaz; canlı kayıtlar değişmez.

export const DENEME = process.env.STOK_DENEME === '1';
const stockCol = () => adminDb.collection(DENEME ? 'stok_deneme' : 'stok');
const moveCol = () => adminDb.collection(DENEME ? 'stok_deneme_hareket' : 'stok_hareket');
/** İş belgesinde o iş için stoktan düşülen kalemler. */
const FIELD = DENEME ? 'stokDusumDeneme' : 'stokDusum';

type Rows = Record<string, StockRow & { uyarildi?: boolean }>;
const rowsOf = (data: FirebaseFirestore.DocumentData | undefined): Rows => ({ ...((data?.renkler ?? {}) as Rows) });

export async function readStock(): Promise<Stock> {
  const snap = await stockCol().get();
  return Object.fromEntries(snap.docs.map((d) => [d.id, rowsOf(d.data())]));
}

/** Makine'de baskı bekleyen adetler. */
export async function readPending(stock?: Stock): Promise<Record<string, number>> {
  const [snap, rows] = await Promise.all([adminDb.collection('orders').where('status', 'in', PENDING_STATUSES).get(), stock ?? readStock()]);
  const items = snap.docs.map((d) => d.data()).filter((x) => !x[FIELD]).flatMap((x) => (Array.isArray(x.items) ? x.items : []));
  return pendingUnits([{ items: canonLines(stockLines(items), rows) }]);
}

/** Güncel tükenenler; sipariş denetimi bunu okur (önbelleksiz). */
export async function readSoldOut(): Promise<SoldOut> {
  const stock = await readStock();
  const pending = await readPending(stock);
  return soldOutMap(stock, pending);
}

const cached = unstable_cache(readSoldOut, ['stok-tukenen'], { tags: ['stok'], revalidate: 3600 });

/** Sayfalar için: okunamazsa her şey satışta sayılır. */
export const getSoldOut = (): Promise<SoldOut> => cached().catch(() => ({}));

export interface StockMove {
  id: string;
  productId: string;
  color: string;
  delta: number;
  adet: number;
  reason: StockChange | 'baski' | 'geri';
  by: string;
  ts: number;
}

export async function listMoves(max = 40): Promise<StockMove[]> {
  const snap = await moveCol().orderBy('ts', 'desc').limit(max).get();
  return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockMove, 'id'>) }));
}

const move = (tx: FirebaseFirestore.Transaction, data: Omit<StockMove, 'id' | 'ts'>) =>
  tx.set(moveCol().doc(), { ...data, ts: Date.now() });

/** Ürün adları (bildirim, bot ve panel için). */
export async function productNames(): Promise<{ id: string; title: string; colors: string[]; image?: string }[]> {
  // Bölüm kapalıyken hediyelikler gerçek panelde görünmez; yalnız denemedeki tarayıcıda.
  const [products, gifts] = await Promise.all([getProductsServer(), giftsVisible().then((v) => (v ? listGifts() : []))]);
  return [
    ...products.map((p) => ({ id: p.id, title: displayTitle(getTitle(p)), colors: (p.colors ?? []).map((c) => colorKey(c.name)), image: p.images?.[0] })),
    ...gifts.map((g) => ({ id: giftProductId(g.id), title: g.title, colors: [], image: g.images[0] })),
  ];
}

/** Sınıra inen satırları bir kez Telegram'a yazar; stok yükselince işaret kalkar. */
async function checkAlerts(): Promise<void> {
  const [snap, pending] = await Promise.all([stockCol().get(), readPending()]);
  const changed: { id: string; rows: Rows }[] = [];
  const fresh: { productId: string; color: string; left: number }[] = [];
  for (const d of snap.docs) {
    const rows = rowsOf(d.data());
    let dirty = false;
    for (const [color, row] of Object.entries(rows)) {
      const waiting = pending[rowKey(d.id, color)] ?? 0;
      const low = isLow(row, waiting);
      if (low === Boolean(row.uyarildi)) continue;
      if (low) fresh.push({ productId: d.id, color, left: row.adet - waiting });
      row.uyarildi = low;
      dirty = true;
    }
    if (dirty) changed.push({ id: d.id, rows });
  }
  if (!changed.length) return;
  if (fresh.length) {
    // Bildirim gidemezse işaret konmaz; sonraki değişiklikte yeniden denenir.
    if (!(await telegramReady())) return;
    const names = new Map((await productNames()).map((p) => [p.id, p.title]));
    const lines = fresh.map((f) => `${rowName({ ...f, title: names.get(f.productId) ?? 'Ürün' })}: ${f.left <= 0 ? 'tükendi' : `${f.left} kaldı`}`);
    if (!(await sendTelegramText(`Stok azaldı\n\n${lines.join('\n')}`))) return;
  }
  // Bildirim sürerken sayılar değişmiş olabilir: yalnız işaret yazılır, adet yeniden okunur.
  await Promise.all(changed.map((c) => adminDb.runTransaction(async (tx) => {
    const ref = stockCol().doc(c.id);
    const rows = rowsOf((await tx.get(ref)).data());
    for (const [color, row] of Object.entries(c.rows)) if (rows[color]) rows[color] = { ...rows[color], uyarildi: Boolean(row.uyarildi) };
    tx.set(ref, { renkler: rows });
  })));
}

/** Stok ya da baskı bekleyen iş değişti: site önbelleği tazelenir, uyarılar denetlenir. Hata fırlatmaz. */
export async function stockChanged(): Promise<void> {
  try { revalidateTag('stok'); } catch { /* istek bağlamı yok */ }
  try { await checkAlerts(); } catch (e) { console.warn('[stok] uyarı denetlenemedi', e); }
}

export interface ChangeInput {
  productId: string;
  color: string;
  kind: StockChange;
  qty: number;
  by: string;
  /** Alış tutarı (toplam ₺): yazılırsa Muhasebe'ye gider olarak işlenir. */
  amount?: number;
  /** Gider notunda görünen ad. */
  name?: string;
}

export async function changeStock(input: ChangeInput): Promise<{ adet: number; expenseFailed: boolean }> {
  let expenseFailed = false;
  const color = colorKey(input.color);
  const next = await adminDb.runTransaction(async (tx) => {
    const ref = stockCol().doc(input.productId);
    const rows = rowsOf((await tx.get(ref)).data());
    const before = rows[color]?.adet ?? 0;
    const adet = applyChange(before, input.kind, input.qty);
    rows[color] = { ...rows[color], adet };
    tx.set(ref, { renkler: rows });
    move(tx, { productId: input.productId, color, delta: adet - before, adet, reason: input.kind, by: input.by });
    return adet;
  });
  if (!DENEME && input.kind === 'ekle' && input.amount && input.amount > 0) {
    try {
      await saveExpense({
        date: Date.now(),
        category: 'Boş kupa / fincan',
        amountTRY: input.amount,
        note: `Stok girişi: ${input.qty} × ${input.name ?? 'kupa'}`,
      });
    } catch (e) {
      // Stok yazıldı: hata fırlatılırsa giriş ikinci kez yapılır.
      console.warn('[stok] gider yazılamadı', e);
      expenseFailed = true;
    }
  }
  await stockChanged();
  return { adet: next, expenseFailed };
}

/** Uyarı sınırı; `null` sınırı kaldırır. Sayımı girilmemiş satıra sınır konmaz. */
export async function setThreshold(productId: string, color: string, esik: number | null): Promise<void> {
  await adminDb.runTransaction(async (tx) => {
    const ref = stockCol().doc(productId);
    const rows = rowsOf((await tx.get(ref)).data());
    const row = rows[colorKey(color)];
    if (!row) throw new Error('Önce sayım girin.');
    if (esik === null) delete row.esik;
    else row.esik = esik;
    delete row.uyarildi;
    tx.set(ref, { renkler: rows });
  });
  await stockChanged();
}

/** Satırı takipten çıkarır: ürün yeniden "Stokta" görünür, siparişten düşülmez. */
export async function untrack(productId: string, color: string): Promise<void> {
  await adminDb.runTransaction(async (tx) => {
    const ref = stockCol().doc(productId);
    const rows = rowsOf((await tx.get(ref)).data());
    delete rows[colorKey(color)];
    tx.set(ref, { renkler: rows });
  });
  await stockChanged();
}

type Marker = { lines: StockLine[]; eski?: boolean };

/** İşlem içinde: satırları stoktan düşer (+1) ya da geri ekler (-1); gerçekte uygulananı döner. */
async function moveLines(tx: FirebaseFirestore.Transaction, changes: StockLine[]): Promise<StockLine[]> {
  const ids = Array.from(new Set(changes.map((l) => l.productId)));
  const docs = await Promise.all(ids.map((id) => tx.get(stockCol().doc(id))));
  const all = new Map(ids.map((id, i) => [id, rowsOf(docs[i].data())]));
  const applied: StockLine[] = [];
  for (const l of canonLines(changes, Object.fromEntries(Array.from(all)))) {
    const row = all.get(l.productId)![l.color];
    if (!row || !l.qty) continue; // takip edilmiyor
    const adet = applyChange(row.adet, l.qty > 0 ? 'azalt' : 'ekle', Math.abs(l.qty));
    const delta = adet - row.adet;
    row.adet = adet;
    applied.push({ ...l, qty: -delta });
    move(tx, { productId: l.productId, color: l.color, delta, adet, reason: l.qty > 0 ? 'baski' : 'geri', by: 'Makine' });
  }
  for (const [id, rows] of Array.from(all)) if (applied.some((a) => a.productId === id)) tx.set(stockCol().doc(id), { renkler: rows });
  return applied;
}

const itemsOf = (data: FirebaseFirestore.DocumentData) => stockLines(Array.isArray(data.items) ? data.items : []);

/** Makine aşaması değişti: gerekiyorsa stoktan düşer ya da geri ekler (iş başına bir kez). */
export async function applyOrderStage(orderId: string, prev: OrderStatus, next: OrderStatus): Promise<void> {
  const orderRef = adminDb.collection('orders').doc(orderId);
  await adminDb.runTransaction(async (tx) => {
    const data = (await tx.get(orderRef)).data();
    if (!data) return;
    const done = data[FIELD] as Marker | undefined;
    const effect = stageEffect(prev, next, Boolean(done));
    if (!effect) return;
    // Geri eklerken gerçekte düşülen kullanılır: stok şişmez.
    const applied = await moveLines(tx, effect === 'dus' ? itemsOf(data) : done!.lines.map((l) => ({ ...l, qty: -l.qty })));
    tx.update(orderRef, { [FIELD]: effect === 'dus' ? { lines: applied, at: Date.now() } : null });
  });
  await stockChanged();
}

/** Stoktan düşülmüş bir iş düzenlendiyse aradaki farkı uygular. */
export async function resyncOrder(orderId: string): Promise<void> {
  const orderRef = adminDb.collection('orders').doc(orderId);
  await adminDb.runTransaction(async (tx) => {
    const data = (await tx.get(orderRef)).data();
    const done = data?.[FIELD] as Marker | undefined;
    if (!data || !done || done.eski || data.status === 'iptal') return;
    const diff = new Map(itemsOf(data).map((l) => [rowKey(l.productId, l.color.toLocaleLowerCase('tr-TR')), l]));
    for (const l of done.lines) {
      const key = rowKey(l.productId, l.color.toLocaleLowerCase('tr-TR'));
      const cur = diff.get(key) ?? { ...l, qty: 0 };
      diff.set(key, { ...cur, qty: cur.qty - l.qty });
    }
    const changes = Array.from(diff.values()).filter((l) => l.qty !== 0);
    if (!changes.length) return;
    const applied = await moveLines(tx, changes);
    const lines = new Map(done.lines.map((l) => [rowKey(l.productId, l.color), l]));
    for (const a of applied) {
      const key = rowKey(a.productId, a.color);
      lines.set(key, { ...a, qty: (lines.get(key)?.qty ?? 0) + a.qty });
    }
    tx.update(orderRef, { [FIELD]: { ...done, lines: Array.from(lines.values()) } });
  });
}

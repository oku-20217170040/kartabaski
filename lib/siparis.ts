import 'server-only';

import { DEFAULT_FONT, Layer, layersText, printableLayers, wantsCut } from './tasarim/model';
import { isKnownFont } from './tasarim/yazi-tipleri';
import { randomBytes, randomInt } from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { getOrder } from './orders';
import type { Production } from './siparis-takip';
import { adminDb } from './firebase-admin';
import { deletePrivate, uploadPrivate, uploadPrivateFile } from './cloudinary-private';
import { DEFAULT_FREE_OVER, isFreeShipping, shippingFee } from './kargo';
import { ProductSchema } from './schemas';
import { displayTitle } from './format';
import { formatAddress } from './address';
import { cartTotal } from './cart';
import { priceLines, tiersFor } from './indirim';
import { readStandardTiers } from './indirim-ayar';
import { readFreeOver } from './kargo-ayar';
import { readGiftWrap } from './paket-ayar';
import { GIFT_ID_PREFIX, giftToProduct, isGiftId } from './hediyelik';
import { giftsVisible, readGifts, readGiftsOpen } from './hediyelik-sunucu';
import { readSoldOut } from './stok-sunucu';
import { colorSoldOut, productSoldOut, type SoldOut } from './stok';
import { getDeliveryDays, getActive, getPriceMin, getSlug, getTitle } from './product-utils';
import { looksLikeImage } from './image-sniff';
import type { ConfiguratorCup, ConfiguratorDesign, Product } from '@/types';
import { CUP_ID_PREFIX, cupToProduct, isCupId } from './configurator-lines';
import type { CartOverview, CartProductInfo } from './cart-types';
import { missingProductInfo } from './cart';
import {
  ImageKind, MAX_PDF_BYTES, MAX_PHOTO_BYTES, MAX_PROOF_IMAGES, ORDER_FOLDER, ORDER_TOKEN_RE, OrderInput, OrderLine, OrderRequest, OrderRequestSchema,
  PHOTO_TTL_MS, Proof, Shipping, UPLOAD_TTL_MS, appendImage, canAddImage, canReplyProof, makeOrderCode, orderImageIds, orderPdfIds, uploadsComplete,
} from './siparis-types';
import type { TalepStatus } from './talep-status';
import { deleteOrderVideos } from './video-admin';

// Firestore kuralları bu koleksiyona istemciden erişime izin vermez; yalnızca Admin SDK kullanır.
const COL = 'siparis_talepleri';

export class OrderError extends Error {
  constructor(message: string, readonly status = 400) { super(message); }
}

const ref = (token: string) => adminDb.collection(COL).doc(token);

/** Boş alanlar Firestore'a yazılmaz (undefined kabul edilmez). */
const compact = <T extends Record<string, unknown>>(o: T) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== ''));

function parse(token: string, data: unknown): OrderRequest | null {
  const r = OrderRequestSchema.safeParse({ ...(data as object), token });
  if (!r.success) {
    console.warn(`[siparis] Geçersiz sipariş belgesi (${token.slice(0, 6)})`);
    return null;
  }
  return r.data;
}

async function readProducts(ids: string[]): Promise<Product[]> {
  const all = Array.from(new Set(ids));
  const giftIds = all.filter(isGiftId);
  const gifts = giftIds.length
    ? await Promise.all([readGifts(giftIds.map((id) => id.slice(GIFT_ID_PREFIX.length))), giftsVisible()])
      .then(([list, visible]) => list.map((g) => giftToProduct(g, visible)))
    : [];
  const unique = all.filter((id) => !isGiftId(id));
  if (!unique.length) return gifts;
  const snaps = await adminDb.getAll(...unique.map((id) => (isCupId(id)
    ? adminDb.collection('configurator_cups').doc(id.slice(CUP_ID_PREFIX.length) || '-')
    : adminDb.collection('products').doc(id))));
  return [...gifts, ...snaps.flatMap((s, i) => {
    if (!s.exists) return [];
    if (isCupId(unique[i])) return [cupToProduct({ ...(s.data() as ConfiguratorCup), id: s.id })];
    const r = ProductSchema.safeParse({ id: s.id, ...s.data() });
    return r.success ? [r.data as unknown as Product] : [];
  })];
}

/** Seçilen hazır tasarımlar; ad ve görsel istemciden değil Firestore'dan alınır. */
async function readDesigns(ids: string[]): Promise<Map<string, { id: string; name: string; image?: string }>> {
  const unique = Array.from(new Set(ids));
  if (!unique.length) return new Map();
  const snaps = await adminDb.getAll(...unique.map((id) => adminDb.collection('configurator_designs').doc(id)));
  return new Map(snaps.flatMap((s) => {
    const d = s.data() as ConfiguratorDesign | undefined;
    if (!s.exists || !d?.active) return [];
    return [[s.id, { id: s.id, name: d.name, ...(d.imagePublicId ? { image: d.imagePublicId } : {}) }] as const];
  }));
}

/**
 * /sepet sayfası için: yalnızca sepetteki ürünlerin güncel bilgisi (az okuma).
 * Silinmiş ürün de "satışta değil" olarak döner; sepet onu işaretleyebilsin.
 */
export async function getCartProductInfo(ids: string[]): Promise<CartProductInfo[]> {
  const products = await readProducts(ids);
  const found = new Set(products.map((p) => p.id));
  const gone = Array.from(new Set(ids)).filter((id) => !found.has(id)).map(missingProductInfo);
  const standard = await readStandardTiers();
  const soldOut = await readSoldOut().catch(() => ({} as SoldOut));
  return [...gone, ...products.map((p) => ({
    id: p.id,
    slug: getSlug(p),
    title: displayTitle(getTitle(p)),
    unitPrice: getPriceMin(p) || 0,
    image: p.images?.[0] ?? null,
    category: p.category,
    active: getActive(p),
    colors: (p.colors ?? []).map((c) => c.name),
    soldOut: soldOut[p.id],
    discountTiers: tiersFor(p, standard),
    deliveryDays: getDeliveryDays(p),
  }))];
}

/**
 * Katmanlı tasarımda yazı özeti ve arka plan isteği istemciden değil katmanlardan üretilir;
 * listede olmayan yazı tipi düz yazıya döner. Firestore `undefined` kabul etmediği için boş alanlar atılır.
 */
function settleSide<T extends { layers?: Layer[]; text?: string; font?: unknown; placement?: unknown; removeBg?: boolean }>(side: T): T {
  if (!side.layers) return side;
  const layers = printableLayers(side.layers).map((l) => {
    const known = (l.kind === 'text' || l.kind === 'pattern') && !isKnownFont(l.font) ? { ...l, font: DEFAULT_FONT } : l;
    return Object.fromEntries(Object.entries(known).filter(([, v]) => v !== undefined)) as Layer;
  });
  return { ...side, layers, text: layersText(layers) || undefined, removeBg: wantsCut(layers) || undefined, font: undefined, placement: undefined };
}

/** Siparişi "yükleniyor" olarak açar. Ad ve fiyat Firestore'dan okunur. */
export async function createOrder(input: OrderInput): Promise<{ token: string }> {
  const products = new Map((await readProducts(input.items.map((i) => i.productId))).map((p) => [p.id, p]));
  const designs = await readDesigns(input.items.flatMap((i) => [i.readyId, i.back?.readyId].filter((x): x is string => Boolean(x))));
  const lines: Record<string, unknown>[] = [];
  // Stok okunamazsa sipariş engellenmez.
  const soldOut = await readSoldOut().catch(() => ({} as SoldOut));
  input.items.forEach(({ productId, readyId, back, ...line }) => {
    const p = products.get(productId);
    // Satır sessizce atlanmaz: müşteri neyin sipariş edildiğini bilmeli.
    if (!p || !getActive(p)) {
      throw new OrderError('Sepetinizdeki bir ürün artık satışta değil. İşaretlenen satırı çıkarıp tekrar deneyin.', 409);
    }
    const gone = soldOut[productId];
    if (colorSoldOut(gone, line.color) || productSoldOut((p.colors ?? []).map((c) => c.name), gone)) {
      throw new OrderError(`“${displayTitle(getTitle(p))}”${line.color ? ` (${line.color})` : ''} tükendi. Satırı sepetten çıkarıp başka bir renk ya da ürün seçin.`, 409);
    }
    const findReady = (id?: string) => {
      if (!id) return undefined;
      const found = designs.get(id);
      if (!found) throw new OrderError(`“${displayTitle(getTitle(p))}” için seçtiğiniz hazır tasarım artık yok. Satırı sepetten çıkarıp yeniden seçin.`);
      return found;
    };
    const { readyId: backReadyId, ...backSide } = back ?? { readyId: undefined };
    lines.push(compact({
      ...settleSide(line), ready: findReady(readyId), productId, slug: getSlug(p), title: displayTitle(getTitle(p)), unitPrice: getPriceMin(p) || 0, files: [], pdfs: [],
      back: back ? compact({ ...settleSide(backSide), ready: findReady(backReadyId), files: [] }) : undefined,
    }));
  });
  // Adet indirimi sunucuda hesaplanır; indirimli satır liste fiyatını da saklar.
  const standard = await readStandardTiers();
  const priced = priceLines(lines.map((l) => ({
    ...(l as unknown as OrderLine), discountTiers: tiersFor(products.get(l.productId as string)!, standard),
  }))).map(({ discountTiers: _tiers, listPrice, ...l }) => (listPrice > l.unitPrice ? { ...l, listPrice } : l));
  const total = cartTotal(priced);
  const qty = input.items.reduce((n, i) => n + i.qty, 0);
  // Ücretsiz kargo yalnız içinde hediyelik olan sepete işler; kupa tutarı da eşiğe sayılır.
  const freeShipping = input.items.some((i) => isGiftId(i.productId))
    && isFreeShipping(qty, total, await readFreeOver().catch(() => DEFAULT_FREE_OVER));
  // Bölüm kapalıyken hediyelikli sipariş yalnız denemeden gelebilir: panelde ayırt edilsin.
  const trial = input.items.some((i) => isGiftId(i.productId)) && !(await readGiftsOpen().catch(() => false));
  const token = randomBytes(16).toString('hex');
  const now = Date.now();
  const { items: _items, kvkk: _kvkk, website: _website, ...contact } = input;
  void _items; void _kvkk; void _website;
  if (contact.giftWrap && !(await readGiftWrap().catch(() => true))) delete contact.giftWrap;
  await ref(token).set({
    ...compact(contact),
    address: formatAddress(contact),
    code: makeOrderCode(randomInt),
    ...(trial ? { note: `DENEME SİPARİŞİ. ${contact.note ?? ''}`.trim() } : {}),
    items: priced,
    total,
    // 45 adetten fazlasında kargo WhatsApp'ta belirlenir: alan yazılmaz.
    ...(freeShipping ? { freeShipping: true } : ((fee) => (fee ? { shippingFee: fee } : {}))(shippingFee(qty))),
    status: 'yukleniyor', createdAt: now, updatedAt: now, kvkkAt: now,
  });
  return { token };
}

export async function getOrderRequest(token: string): Promise<OrderRequest | null> {
  if (!ORDER_TOKEN_RE.test(token)) return null;
  const snap = await ref(token).get();
  const order = snap.exists ? parse(token, snap.data()) : null;
  return order ? ensureCode(order) : null;
}

/** Kod sisteminden önce açılan siparişe ilk okumada kod verir (saklama süresini etkilemez). */
async function ensureCode(order: OrderRequest): Promise<OrderRequest> {
  if (order.code || order.status === 'yukleniyor') return order;
  const code = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref(order.token));
    const saved = snap.data()?.code as string | undefined;
    if (!snap.exists || saved) return saved;
    const made = makeOrderCode(randomInt);
    tx.update(ref(order.token), { code: made });
    return made;
  });
  return { ...order, code };
}

/** Müşterinin yazdığı sipariş kodu (biçimi önceden doğrulanmış olmalı). */
export async function findOrderByCode(code: string): Promise<OrderRequest | null> {
  const snap = await adminDb.collection(COL).where('code', '==', code).limit(1).get();
  const found = snap.docs[0];
  const order = found ? parse(found.id, found.data()) : null;
  return order && order.status !== 'yukleniyor' ? order : null;
}

/** Görsel olduğunu doğrulayıp kapalı depoya yükler. */
async function storeImage(file: Blob): Promise<string> {
  if (file.size > MAX_PHOTO_BYTES) throw new OrderError('Fotoğraf 8 MB’dan büyük olamaz.', 413);
  const bytes = Buffer.from(await file.arrayBuffer());
  if (!looksLikeImage(bytes.subarray(0, 16))) throw new OrderError('Yalnızca fotoğraf yükleyebilirsiniz.');
  const type = file.type.startsWith('image/') ? file.type : 'image/jpeg';
  return uploadPrivate(`data:${type};base64,${bytes.toString('base64')}`, ORDER_FOLDER);
}

/** PDF olduğunu doğrulayıp kapalı depoya ("raw") yükler. */
async function storePdf(file: Blob): Promise<string> {
  if (file.size > MAX_PDF_BYTES) throw new OrderError('PDF dosyası 10 MB’dan büyük olamaz.', 413);
  const head = Buffer.from(await file.slice(0, 5).arrayBuffer()).toString('latin1');
  if (head !== '%PDF-') throw new OrderError('Yalnızca PDF dosyası yükleyebilirsiniz.');
  return uploadPrivateFile(file, 'baski.pdf', ORDER_FOLDER);
}

/** Yükleme aşamasındaki siparişin bir satırına fotoğraf ya da önizleme ekler. */
export async function addOrderImage(token: string, line: number, kind: ImageKind, file: Blob): Promise<void> {
  const check = (o: OrderRequest | null) => {
    if (!o) throw new OrderError('Sipariş bulunamadı.', 404);
    if (o.status !== 'yukleniyor') throw new OrderError('Bu siparişe artık fotoğraf eklenemiyor.', 409);
    const item = o.items[line];
    if (!item) throw new OrderError('Sipariş satırı bulunamadı.', 404);
    if (!canAddImage(item, kind)) {
      throw new OrderError(kind === 'pdf' ? 'Bu satır için PDF sınırına ulaşıldı.' : 'Bu satır için fotoğraf sınırına ulaşıldı.', 409);
    }
  };
  check(await getOrderRequest(token));
  const pdf = kind === 'pdf';
  const id = pdf ? await storePdf(file) : await storeImage(file);

  try {
    await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref(token));
      const order = snap.exists ? parse(token, snap.data()) : null;
      check(order);
      const items = (snap.data()?.items ?? []) as Record<string, unknown>[];
      const item = appendImage(items[line], kind, id);
      tx.update(ref(token), { items: items.map((x, i) => (i === line ? item : x)), updatedAt: Date.now() });
    });
  } catch (error) {
    await deletePrivate([id], pdf ? 'raw' : 'image');
    throw error;
  }
}

/** Yükleme bitti: sipariş yöneticiye düşer. İlk kez tamamlanıyorsa true. */
export async function completeOrder(token: string): Promise<{ order: OrderRequest; first: boolean }> {
  const first = await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref(token));
    const order = snap.exists ? parse(token, snap.data()) : null;
    if (!order) throw new OrderError('Sipariş bulunamadı.', 404);
    if (order.status !== 'yukleniyor') return false;
    if (!order.items.every(uploadsComplete)) throw new OrderError('Fotoğrafların tamamı yüklenmedi. Tekrar deneyin.', 409);
    tx.update(ref(token), { status: 'yeni', updatedAt: Date.now() });
    return true;
  });
  const order = await getOrderRequest(token);
  if (!order) throw new OrderError('Sipariş bulunamadı.', 404);
  return { order, first };
}

export async function deleteOrderRequest(token: string): Promise<void> {
  const order = await getOrderRequest(token);
  if (!order) return;
  await deleteOrderVideos(token);
  await deletePrivate(orderImageIds(order));
  await deletePrivate(orderPdfIds(order), 'raw');
  await ref(token).delete();
}

// ── Yönetici ─────────────────────────────────────────────────────────────────

export async function listOrderRequests(): Promise<OrderRequest[]> {
  const snap = await adminDb.collection(COL).orderBy('createdAt', 'desc').limit(300).get();
  return Promise.all(snap.docs
    .map((d) => parse(d.id, d.data()))
    .filter((o): o is OrderRequest => o !== null && o.status !== 'yukleniyor')
    .map(ensureCode));
}

/** Video stüdyosundaki sipariş seçimi: `before` anından eski `count` sipariş (kota için küçük sayfalar). */
export async function listOrderPage(before: number | null, count = 18): Promise<{ orders: OrderRequest[]; next: number | null }> {
  const newest = adminDb.collection(COL).orderBy('createdAt', 'desc');
  const snap = await (before ? newest.startAfter(before) : newest).limit(count).get();
  const orders = snap.docs.map((d) => parse(d.id, d.data())).filter((o): o is OrderRequest => o !== null);
  const last = Number(snap.docs[snap.docs.length - 1]?.data().createdAt);
  return { orders: orders.filter((o) => o.status !== 'yukleniyor'), next: snap.size === count && last ? last : null };
}

export async function countNewOrderRequests(): Promise<number> {
  const snap = await adminDb.collection(COL).where('status', '==', 'yeni').count().get();
  return snap.data().count;
}

export async function getOrderRequestOverview(): Promise<CartOverview> {
  const since = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const col = adminDb.collection(COL);
  const [newCount, last30Snap, recentSnap] = await Promise.all([
    countNewOrderRequests(),
    col.where('createdAt', '>=', since).count().get(),
    col.orderBy('createdAt', 'desc').limit(10).get(),
  ]);
  const recent = recentSnap.docs
    .map((d) => parse(d.id, d.data()))
    .filter((o): o is OrderRequest => o !== null && o.status !== 'yukleniyor')
    .slice(0, 5)
    .map((o) => ({ id: o.token, name: o.name || undefined, total: o.total, itemCount: o.items.length, createdAt: o.createdAt, status: o.status }));
  return { newCount, last30: last30Snap.data().count, recent };
}

export async function setOrderAdmin(token: string, patch: { status?: TalepStatus; adminNote?: string; orderId?: string }): Promise<void> {
  const now = Date.now();
  // Fotoğraf saklama süresi siparişin kapandığı andan sayılır.
  const closing = patch.status === undefined ? undefined
    : patch.status === 'tamamlandi' || patch.status === 'iptal' ? now : FieldValue.delete();
  await ref(token).update(compactUpdate({ ...patch, closedAt: closing, updatedAt: now }));
}

/** Siparişin üretim hattındaki işi (aktarılmadıysa ya da silindiyse null). */
export async function getProduction(order: Pick<OrderRequest, 'orderId'>): Promise<Production | null> {
  if (!order.orderId) return null;
  const job = await getOrder(order.orderId);
  return job ? { status: job.status, stageAt: job.stageAt } : null;
}

// ── Baskı önizlemesi ve kargo ────────────────────────────────────────────────

/** Yeni önizleme gönderir; önceki tur geçmişe taşınır. */
export async function sendProof(token: string, files: Blob[], message?: string): Promise<Proof> {
  const open = (o: OrderRequest | null) => {
    if (!o || o.status === 'yukleniyor') throw new OrderError('Sipariş bulunamadı.', 404);
    if (o.status === 'tamamlandi' || o.status === 'iptal') throw new OrderError('Kapanmış siparişe önizleme gönderilemez.', 409);
  };
  open(await getOrderRequest(token));
  if (!files.length || files.length > MAX_PROOF_IMAGES) throw new OrderError(`1–${MAX_PROOF_IMAGES} görsel seçin.`);

  const images: string[] = [];
  try {
    for (const file of files) images.push(await storeImage(file));
    return await adminDb.runTransaction(async (tx) => {
      const snap = await tx.get(ref(token));
      const order = snap.exists ? parse(token, snap.data()) : null;
      open(order);
      const previous = order!.proof;
      const proof: Proof = {
        round: (previous?.round ?? 0) + 1,
        images,
        sentAt: Date.now(),
        state: 'bekliyor',
        ...(message ? { message } : {}),
      };
      tx.update(ref(token), {
        proof,
        proofHistory: [...(order!.proofHistory ?? []), ...(previous ? [previous] : [])],
        attention: false,
        updatedAt: proof.sentAt,
        ...(order!.status === 'yeni' ? { status: 'incelendi' } : {}),
      });
      return proof;
    });
  } catch (error) {
    await deletePrivate(images);
    throw error;
  }
}

/** Müşterinin onayı ya da düzeltme isteği. Tur numarası eski bir önizlemenin onaylanmasını engeller. */
export async function replyProof(
  token: string,
  round: number,
  decision: 'onaylandi' | 'duzeltme',
  reply?: string,
): Promise<{ order: OrderRequest; proof: Proof }> {
  if (!ORDER_TOKEN_RE.test(token)) throw new OrderError('Sipariş bulunamadı.', 404);
  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref(token));
    const order = snap.exists ? parse(token, snap.data()) : null;
    if (!order) throw new OrderError('Sipariş bulunamadı.', 404);
    if (!canReplyProof(order) || order.proof!.round !== round) {
      throw new OrderError('Bu önizleme artık geçerli değil. Sayfayı yenileyin.', 409);
    }
    const proof: Proof = { ...order.proof!, state: decision, repliedAt: Date.now(), ...(reply ? { reply } : {}) };
    tx.update(ref(token), { proof, attention: true, updatedAt: proof.repliedAt });
    return { order, proof };
  });
}

/** "Ben ilgileniyorum": ilk yazan sahiplenir; ilgilenen kişinin adı döner. */
export async function claimOrder(token: string, name: string): Promise<string> {
  return adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(ref(token));
    if (!snap.exists) throw new OrderError('Sipariş bulunamadı.', 404);
    const current = snap.data()?.claimedBy as string | undefined;
    if (current) return current;
    tx.update(ref(token), { claimedBy: name, updatedAt: Date.now() });
    return name;
  });
}

/** Henüz kapanmamış siparişler (bot listesi ve hatırlatmalar; yalnız açık kayıtlar okunur). */
export async function listOpenOrderRequests(): Promise<OrderRequest[]> {
  const snap = await adminDb.collection(COL).where('status', 'in', ['yeni', 'incelendi', 'siparis']).limit(100).get();
  const orders = snap.docs.map((d) => parse(d.id, d.data())).filter((o): o is OrderRequest => o !== null);
  return Promise.all(orders.map(ensureCode));
}

export async function markOrderSeen(token: string): Promise<void> {
  await ref(token).update({ attention: false });
}

export async function setShipping(token: string, shipping: Shipping | null): Promise<void> {
  await ref(token).update({ shipping: shipping ? compact(shipping) : FieldValue.delete(), updatedAt: Date.now() });
}

export async function countRepliedOrders(): Promise<number> {
  const snap = await adminDb.collection(COL).where('attention', '==', true).count().get();
  return snap.data().count;
}

/** Üretim hattında teslim/iptal edilen işlerin siparişi de kapanır (saklama süresi buradan başlar). */
export async function syncClosedOrders(limit = 100): Promise<{ closed: number }> {
  const snap = await adminDb.collection(COL).where('status', '==', 'siparis').limit(limit).get();
  let closed = 0;
  for (const d of snap.docs) {
    const production = await getProduction({ orderId: d.data().orderId });
    if (production?.status !== 'teslim' && production?.status !== 'iptal') continue;
    await setOrderAdmin(d.id, { status: production.status === 'teslim' ? 'tamamlandi' : 'iptal' });
    closed += 1;
  }
  return { closed };
}

const compactUpdate = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));

/** Zamanlanmış temizlik: yarım yüklemeler silinir; bitmiş siparişlerin fotoğrafları 30 gün sonra kaldırılır. */
export async function cleanupOrderRequests(limit = 20): Promise<{ abandoned: number; purged: number }> {
  const col = adminDb.collection(COL);
  const now = Date.now();
  // Tek alanlı sorgular: bileşik indeks gerektirmez.
  const [uploading, closed] = await Promise.all([
    col.where('status', '==', 'yukleniyor').limit(100).get(),
    col.where('status', 'in', ['tamamlandi', 'iptal']).limit(300).get(),
  ]);
  const abandoned = uploading.docs.filter((d) => d.data().createdAt < now - UPLOAD_TTL_MS).slice(0, limit);
  for (const d of abandoned) await deleteOrderRequest(d.id);

  const stale = closed.docs
    .filter((d) => !d.data().photosDeletedAt && (d.data().closedAt ?? d.data().updatedAt) < now - PHOTO_TTL_MS)
    .slice(0, limit);
  for (const d of stale) {
    const order = parse(d.id, d.data());
    if (!order) continue;
    // Videosu silinemeyen sipariş işaretlenmez, bir sonraki temizlikte yeniden denenir.
    try { await deleteOrderVideos(d.id); } catch (e) { console.warn('[siparis] video silinemedi', e); continue; }
    await deletePrivate(orderImageIds(order));
    await deletePrivate(orderPdfIds(order), 'raw');
    const items = (d.data().items as Record<string, unknown>[]).map(({ preview: _p, ...i }) => ({
      ...i, files: [], ...(i.pdfs ? { pdfs: [] } : {}), ...(i.back ? { back: { ...(i.back as object), files: [] } } : {}),
    }));
    const blank = (p: Proof) => ({ ...p, images: [] });
    await ref(d.id).update(compactUpdate({
      items,
      proof: order.proof ? blank(order.proof) : undefined,
      proofHistory: order.proofHistory?.map(blank),
      photosDeletedAt: now,
    }));
  }
  return { abandoned: abandoned.length, purged: stale.length };
}

import 'server-only';

import { createHash } from 'crypto';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from './firebase-admin';
import { OrderError, getOrderRequest } from './siparis';
import { ORDER_FOLDER, OrderRequest, orderNo } from './siparis-types';
import { MAX_PHOTO_BYTES } from './cart-schemas';
import { deletePrivate, uploadPrivate, uploadPrivateFile } from './cloudinary-private';
import { looksLikeImage } from './image-sniff';
import { pdfFacts } from './odeme-dekont';
import {
  BankAccount, MAX_PAYMENT_REPORTS, MAX_RECEIPT_BYTES, PaymentReport, ReceiptFacts, Verdict,
  amountLeft, checkReceipt, customerMessage, normalizeIban, verdictOf,
} from './odeme';

// Havale / EFT bildirimi. IBAN ve alıcı adı ortam değişkeninden okunur (depo herkese açık: koda yazılmaz).

const ORDERS = 'siparis_talepleri';
/** Dekont parmak izi ve işlem numarası → sipariş (aynı dekontun tekrar kullanımı). */
const RECEIPTS = 'odeme_dekontlari';

const orderRef = (token: string) => adminDb.collection(ORDERS).doc(token);

export function bankAccount(): BankAccount | null {
  const iban = normalizeIban(process.env.PAYMENT_IBAN ?? '');
  const name = (process.env.PAYMENT_NAME ?? '').trim();
  if (!/^TR\d{24}$/.test(iban) || !name) return null;
  return { iban, name, bank: (process.env.PAYMENT_BANK ?? '').trim() || undefined };
}

export const paymentOpen = (o: OrderRequest) => o.status !== 'yukleniyor' && o.status !== 'iptal' && !o.paidAt;

const receiptKey = (kind: 'h' | 'r', value: string) => `${kind}_${createHash('sha256').update(value).digest('hex').slice(0, 40)}`;

export interface PaymentResult {
  verdict: Verdict;
  tone: 'ok' | 'warn' | 'info';
  text: string;
  whatsapp?: boolean;
  order: OrderRequest;
  report: PaymentReport;
}

/** Müşterinin "Ödemeyi yaptım" bildirimi: dekontu okur, kontrol eder, saklar. */
export async function reportPayment(token: string, sender: string, file: Blob, now = Date.now()): Promise<PaymentResult> {
  const account = bankAccount();
  if (!account) throw new OrderError('Havale ile ödeme şu an kapalı. WhatsApp’tan bize yazın.', 503);
  const order = await getOrderRequest(token);
  if (!order || order.status === 'yukleniyor') throw new OrderError('Sipariş bulunamadı.', 404);
  if (!paymentOpen(order)) throw new OrderError(order.paidAt ? 'Bu siparişin ödemesi zaten onaylandı.' : 'Bu sipariş kapanmış.', 409);
  const expected = amountLeft(order);
  if (expected === null) throw new OrderError('Ödeme tutarı henüz belirlenmedi. WhatsApp’ta belirlendikten sonra ödeyebilirsiniz.', 409);
  if (expected <= 0) throw new OrderError('Bu sipariş için ödeme bildirimi zaten alındı. Onay bekleniyor.', 409);
  if ((order.payments?.length ?? 0) >= MAX_PAYMENT_REPORTS) throw new OrderError('Çok sayıda dekont yüklendi. WhatsApp’tan bize yazın.', 409);

  const bytes = Buffer.from(await file.arrayBuffer());
  const isPdf = bytes.subarray(0, 5).toString('latin1') === '%PDF-';
  if (!isPdf && !looksLikeImage(bytes.subarray(0, 16))) throw new OrderError('Dekontu PDF ya da fotoğraf olarak yükleyin.');
  if (bytes.length > (isPdf ? MAX_RECEIPT_BYTES : MAX_PHOTO_BYTES)) throw new OrderError('Dekont dosyası çok büyük.', 413);

  const hash = createHash('sha256').update(bytes).digest('hex');
  const facts: ReceiptFacts = isPdf ? await pdfFacts(bytes) : { kind: 'image', text: '', revisions: 0, signed: false };
  const code = orderNo(order);
  const check = checkReceipt({ facts, account, expected, orderAt: order.createdAt, code, now });

  const keys = [receiptKey('h', hash), ...(check.ref ? [receiptKey('r', check.ref)] : [])];
  const used = await adminDb.getAll(...keys.map((k) => adminDb.collection(RECEIPTS).doc(k)));
  if (used.some((d) => d.exists)) throw new DuplicateReceipt(order);

  const verdict = verdictOf(check);
  const fileId = isPdf
    ? await uploadPrivateFile(new Blob([bytes], { type: 'application/pdf' }), 'dekont.pdf', ORDER_FOLDER)
    : await uploadPrivate(`data:${file.type.startsWith('image/') ? file.type : 'image/jpeg'};base64,${bytes.toString('base64')}`, ORDER_FOLDER);
  const report: PaymentReport = { at: now, sender, file: fileId, fileKind: isPdf ? 'pdf' : 'image', hash, check, verdict };

  try {
    await adminDb.runTransaction(async (tx) => {
      const dupes = await tx.getAll(...keys.map((k) => adminDb.collection(RECEIPTS).doc(k)));
      if (dupes.some((d) => d.exists)) throw new DuplicateReceipt(order);
      const snap = await tx.get(orderRef(token));
      if (!snap.exists) throw new OrderError('Sipariş bulunamadı.', 404);
      if (snap.data()?.paidAt) throw new OrderError('Bu siparişin ödemesi zaten onaylandı.', 409);
      for (const k of keys) tx.set(adminDb.collection(RECEIPTS).doc(k), { token, at: now });
      tx.update(orderRef(token), { payments: FieldValue.arrayUnion(report), attention: true, updatedAt: now });
    });
  } catch (error) {
    await deletePrivate([fileId], isPdf ? 'raw' : 'image');
    throw error;
  }
  const saved = { ...order, payments: [...(order.payments ?? []), report] };
  return { verdict, ...customerMessage(check, verdict), order: saved, report };
}

export class DuplicateReceipt extends OrderError {
  constructor(readonly order: OrderRequest) { super('Bu dekont daha önce yüklenmiş. Yeni ödemenin dekontunu yükleyin.', 409); }
}

/** Yönetici (panel ya da Telegram) ödemeyi onaylar. Daha sonra banka bildirimi de bunu çağıracak. */
export async function confirmPayment(token: string, by: string): Promise<OrderRequest> {
  const now = Date.now();
  await adminDb.runTransaction(async (tx) => {
    const snap = await tx.get(orderRef(token));
    if (!snap.exists) throw new OrderError('Sipariş bulunamadı.', 404);
    if (snap.data()?.paidAt) return;
    tx.update(orderRef(token), { paidAt: now, paidBy: by.slice(0, 60), attention: false, updatedAt: now });
  });
  const order = await getOrderRequest(token);
  if (!order) throw new OrderError('Sipariş bulunamadı.', 404);
  return order;
}

export async function undoPayment(token: string): Promise<void> {
  await orderRef(token).update({ paidAt: FieldValue.delete(), paidBy: FieldValue.delete(), updatedAt: Date.now() });
}

/** 45 adetten fazlası ya da pazarlıkla değişen fiyat: yönetici tutarı girer (null: ürünler + kargo). */
export async function setPayDue(token: string, amount: number | null): Promise<void> {
  if (amount !== null && (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000)) throw new OrderError('Geçerli bir tutar girin.');
  await orderRef(token).update({ payDue: amount === null ? FieldValue.delete() : Math.round(amount * 100) / 100, updatedAt: Date.now() });
}

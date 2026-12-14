// Havale / EFT ödemesi: tutar, dekont kontrolü ve müşteriye gösterilen sonuç (saf, testli; istemci ve sunucu ortak).
// Dekont kontrolü bir ön elemedir: kaba sahteciliği ve yanlış tutarı yakalar, kesin doğrulama paranın hesaba düşmesidir.
import { z } from 'zod';

export const MAX_RECEIPT_BYTES = 10 * 1024 * 1024;
export const MAX_PAYMENT_REPORTS = 6;

export const ReceiptCheckSchema = z.object({
  /** Alıcı IBAN'ı bizim hesabımız mı? */
  iban: z.enum(['ok', 'farkli', 'yok']),
  /** Dekonttan okunan gönderilen tutar (₺). */
  amount: z.number().optional(),
  /** Okunan tutar ile beklenen kalan tutarın farkı (+ fazla, − eksik). */
  diff: z.number().optional(),
  amountState: z.enum(['tam', 'eksik', 'fazla', 'yok']),
  /** İşlem tarihi siparişten sonra mı? */
  date: z.enum(['ok', 'eski', 'yok']),
  /** Açıklamada sipariş kodu var mı? */
  code: z.boolean(),
  /** Dekontun işlem / sorgu numarası (tekrar kullanım kontrolü). */
  ref: z.string().optional(),
  /** Sahtecilik şüphesi işaretleri (kanıt değil). */
  signals: z.array(z.string()),
});
export type ReceiptCheck = z.infer<typeof ReceiptCheckSchema>;

export const VERDICTS = ['temiz', 'eksik', 'fazla', 'elle'] as const;
export type Verdict = (typeof VERDICTS)[number];

export const PaymentReportSchema = z.object({
  at: z.number(),
  sender: z.string(),
  file: z.string(),
  fileKind: z.enum(['pdf', 'image']),
  hash: z.string(),
  check: ReceiptCheckSchema,
  verdict: z.enum(VERDICTS),
});
export type PaymentReport = z.infer<typeof PaymentReportSchema>;

export const SenderSchema = z.string().trim().min(3, 'Gönderen adını yazın').max(80, 'Ad çok uzun');

export interface BankAccount { iban: string; name: string; bank?: string }

// ── Tutar ────────────────────────────────────────────────────────────────────

interface Payable {
  total: number;
  shippingFee?: number;
  freeShipping?: boolean;
  payDue?: number;
  payments?: PaymentReport[];
  paidAt?: number;
}

/** Ödenecek tutar: yöneticinin girdiği tutar, yoksa ürünler + kargo. 45 adetten fazlasında kargo belli değil: null. */
export function amountDue(o: Payable): number | null {
  if (o.payDue && o.payDue > 0) return o.payDue;
  if (o.total > 0 && (o.shippingFee || o.freeShipping)) return o.total + (o.shippingFee ?? 0);
  return null;
}

/** Bildirilen ödemelerin toplamı: yalnız bizim IBAN'a gittiği okunan dekontlar sayılır. */
export function amountReported(o: Pick<Payable, 'payments'>): number {
  return (o.payments ?? []).reduce((sum, p) => sum + (p.check.iban === 'ok' && p.check.amount ? p.check.amount : 0), 0);
}

/** Henüz ödenmemiş kısım (bildirilenler düşülür). */
export function amountLeft(o: Payable): number | null {
  const due = amountDue(o);
  return due === null ? null : Math.max(0, round2(due - amountReported(o)));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// ── Dekont metnini okuma ─────────────────────────────────────────────────────

export const normalizeIban = (s: string) => s.replace(/\s+/g, '').toUpperCase();

/** "TR12 0006 …" biçimli IBAN'lar; maskeli haneler (* ya da X) korunur. */
export function findIbans(text: string): string[] {
  const flat = text.toUpperCase().replace(/[\s-]+/g, '');
  return Array.from(new Set(flat.match(/TR[0-9*X•]{24}/g) ?? []));
}

/** Maskeli IBAN, açık hanelerinin hepsi tutuyorsa ve en az 10 hanesi açıksa bizimkidir. */
export function ibanMatches(found: string, ours: string): boolean {
  const target = normalizeIban(ours);
  if (found.length !== target.length) return false;
  let open = 0;
  for (let i = 0; i < found.length; i++) {
    if (/[*X•]/.test(found[i]) && i > 1) continue;
    if (found[i] !== target[i]) return false;
    open++;
  }
  return open >= 12;
}

export function checkIban(text: string, ours: string): ReceiptCheck['iban'] {
  const found = findIbans(text);
  if (!found.length) return 'yok';
  return found.some((f) => ibanMatches(f, ours)) ? 'ok' : 'farkli';
}

/** "1.234,56" / "1,234.56" / "250,00" → sayı. */
export function parseMoney(raw: string): number | null {
  const s = raw.replace(/\s/g, '');
  const m = /^(\d{1,3}(?:[.,]\d{3})*|\d+)[.,](\d{2})$/.exec(s);
  if (!m) return null;
  const n = Number(`${m[1].replace(/[.,]/g, '')}.${m[2]}`);
  return Number.isFinite(n) ? n : null;
}

const GOOD_LABEL = /(tutar|toplam|amount|miktar|g[öo]nderilen)/gi;
const BAD_LABEL = /(masraf|[üu]cret|komisyon|bsmv|bakiye|vergi|limit|kalan|faiz|kesinti)/gi;

const lastIndex = (re: RegExp, s: string) => {
  let at = -1;
  for (const m of Array.from(s.matchAll(re))) at = m.index ?? at;
  return at;
};

interface MoneyHit { value: number; label: 'good' | 'bad' | 'none' }

/** Dekonttaki para tutarları ve önlerindeki etiketin türü. */
export function findAmounts(text: string): MoneyHit[] {
  const hits: MoneyHit[] = [];
  const re = /(?<![\d.,])(\d{1,3}(?:[.,]\d{3})+|\d+)[.,]\d{2}(?!\d|[.,]\d)/g;
  for (const m of Array.from(text.matchAll(re))) {
    const value = parseMoney(m[0]);
    if (value === null || value <= 0) continue;
    const before = text.slice(Math.max(0, (m.index ?? 0) - 48), m.index);
    // Tarih ya da IBAN parçası değil: hemen önünde başka rakam/nokta yok (regex) ve "TR" ile başlamıyor.
    const good = lastIndex(GOOD_LABEL, before);
    const bad = lastIndex(BAD_LABEL, before);
    hits.push({ value, label: good < 0 && bad < 0 ? 'none' : good > bad ? 'good' : 'bad' });
  }
  return hits;
}

/** Gönderilen tutar: beklenen tutara eşit bir aday varsa o; yoksa "tutar" etiketli ilk aday. */
export function pickAmount(text: string, expected: number | null): number | undefined {
  const hits = findAmounts(text).filter((h) => h.label !== 'bad');
  if (!hits.length) return undefined;
  if (expected !== null) {
    const exact = hits.find((h) => Math.abs(h.value - expected) < 0.005);
    if (exact) return exact.value;
  }
  const labeled = hits.find((h) => h.label === 'good');
  if (labeled) return labeled.value;
  const distinct = Array.from(new Set(hits.map((h) => h.value)));
  return distinct.length === 1 ? distinct[0] : undefined;
}

/** Türkiye saatine göre günün başlangıcı (ms). */
const trDayStart = (ms: number) => {
  const tr = new Date(ms + 3 * 3600_000);
  return Date.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate()) - 3 * 3600_000;
};

/** Dekonttaki tarihler (gg.aa.yyyy, gg/aa/yyyy, yyyy-aa-gg) → Türkiye günü başlangıcı. */
export function findDates(text: string): number[] {
  const out: number[] = [];
  for (const m of Array.from(text.matchAll(/(?<!\d)(\d{1,2})[./-](\d{1,2})[./-](\d{4})(?!\d)/g))) {
    const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) out.push(Date.UTC(y, mo - 1, d) - 3 * 3600_000);
  }
  for (const m of Array.from(text.matchAll(/(?<!\d)(\d{4})-(\d{2})-(\d{2})(?!\d)/g))) {
    const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12) out.push(Date.UTC(y, mo - 1, d) - 3 * 3600_000);
  }
  return out;
}

export function checkDate(text: string, orderAt: number, now: number): ReceiptCheck['date'] {
  const dates = findDates(text).filter((d) => d <= now + 86_400_000);
  if (!dates.length) return 'yok';
  return dates.some((d) => d >= trDayStart(orderAt)) ? 'ok' : 'eski';
}

export const hasOrderCode = (text: string, code: string) => text.toUpperCase().replace(/[\s-]+/g, '').includes(code.toUpperCase());

/** İşlem / sorgu / referans numarası. */
export function findReference(text: string): string | undefined {
  const re = /(?:i̇şlem|işlem|islem|sorgu|referans|dekont|fi[şs]|transaction|reference)\s*(?:no|numaras[ıi]|numara|number|kodu)?\s*[.:#]?\s*([A-Z0-9][A-Z0-9-]{5,40})/gi;
  for (const m of Array.from(text.matchAll(re))) {
    const ref = m[1].toUpperCase();
    // "İşlem Tarihi" gibi yalnız harf olan kelime numara değildir; sonraki adaya bakılır.
    if (/\d/.test(ref) && !/^\d{1,2}[.]\d{1,2}/.test(ref)) return ref;
  }
  return undefined;
}

// ── Sahtecilik işaretleri ────────────────────────────────────────────────────

/** PDF'in iç bilgisi (sunucu çıkarır). */
export interface ReceiptFacts {
  kind: 'pdf' | 'image';
  text: string;
  producer?: string;
  creator?: string;
  createdAt?: number;
  modifiedAt?: number;
  /** "%%EOF" sayısı: 1'den fazlası sonradan eklenmiş kayıt demektir. */
  revisions: number;
  /** Dijital imza var mı (imza da ek kayıt üretir). */
  signed: boolean;
}

/** Bankalar dekontu kendi sisteminde üretir; düzenleme / tasarım programı izi şüphelidir. */
export const EDITOR_RE = /ilovepdf|smallpdf|sejda|pdfescape|photoshop|illustrator|canva|microsoft[^;]*word|\bword\b|libreoffice|openoffice|pdf-?xchange|nitro|inkscape|gimp|pdfelement|wondershare|acrobat\s+(pro|standard|dc)|pdf ?candy|pdf24|pdffiller|docfly|sodapdf|foxit\s*(phantom|editor)/i;

export function fraudSignals(f: ReceiptFacts): string[] {
  if (f.kind === 'image') return ['Ekran görüntüsü / fotoğraf: otomatik okunamaz'];
  const out: string[] = [];
  if (f.text.replace(/\s/g, '').length < 40) out.push('PDF’de okunabilir yazı yok (taranmış ya da görsel)');
  const tool = [f.producer, f.creator].filter(Boolean).join(' · ');
  if (tool && EDITOR_RE.test(tool)) out.push(`Düzenleme programı izi: ${tool.slice(0, 80)}`);
  if (f.revisions > (f.signed ? 2 : 1)) out.push('PDF oluşturulduktan sonra üzerine kayıt eklenmiş');
  if (f.createdAt && f.modifiedAt && f.modifiedAt - f.createdAt > 120_000) out.push('PDF oluşturulduktan sonra değiştirilmiş');
  return out;
}

// ── Karar ────────────────────────────────────────────────────────────────────

export interface CheckInput {
  facts: ReceiptFacts;
  account: BankAccount;
  /** Bu dekonttan önce kalan tutar. */
  expected: number;
  orderAt: number;
  code: string;
  now: number;
}

export function checkReceipt({ facts, account, expected, orderAt, code, now }: CheckInput): ReceiptCheck {
  const text = facts.text;
  const amount = facts.kind === 'pdf' ? pickAmount(text, expected) : undefined;
  const diff = amount === undefined ? undefined : round2(amount - expected);
  return {
    iban: facts.kind === 'pdf' ? checkIban(text, account.iban) : 'yok',
    ...(amount !== undefined ? { amount, diff } : {}),
    amountState: diff === undefined ? 'yok' : Math.abs(diff) < 0.005 ? 'tam' : diff < 0 ? 'eksik' : 'fazla',
    date: facts.kind === 'pdf' ? checkDate(text, orderAt, now) : 'yok',
    code: hasOrderCode(text, code),
    ...((ref) => (ref ? { ref } : {}))(facts.kind === 'pdf' ? findReference(text) : undefined),
    signals: fraudSignals(facts),
  };
}

/** Otomatik sonuç: yalnız her şey yerindeyken "temiz"; şüphe varsa ekip bakar. */
export function verdictOf(c: ReceiptCheck): Verdict {
  if (c.signals.length || c.iban !== 'ok' || c.date !== 'ok' || c.amountState === 'yok') return 'elle';
  return c.amountState === 'tam' ? 'temiz' : c.amountState;
}

/** Ekibin bakması gereken nedenler (Telegram ve panel). */
export function checkReasons(c: ReceiptCheck): string[] {
  return [
    c.iban === 'farkli' ? 'Alıcı IBAN bizim hesabımız değil' : c.iban === 'yok' ? 'Dekontta IBAN okunamadı' : '',
    c.amountState === 'yok' ? 'Tutar okunamadı' : c.amountState === 'eksik' ? `${money(-(c.diff ?? 0))} eksik` : c.amountState === 'fazla' ? `${money(c.diff ?? 0)} fazla` : '',
    c.date === 'eski' ? 'Dekont tarihi siparişten önce' : c.date === 'yok' ? 'Tarih okunamadı' : '',
    ...c.signals,
  ].filter(Boolean);
}

export const money = (n: number) => `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 2 }).format(n)}₺`;

/** Müşteriye gösterilen sonuç. Sahtecilik işaretleri müşteriye söylenmez. */
export function customerMessage(c: Pick<ReceiptCheck, 'iban' | 'amount' | 'diff' | 'date'>, verdict: Verdict): { tone: 'ok' | 'warn' | 'info'; text: string; whatsapp?: boolean } {
  if (verdict === 'temiz') return { tone: 'ok', text: 'Ödeme bildiriminiz alındı. Tutar hesabımıza geçince onaylıyoruz; bu sayfadan görebilirsiniz.' };
  if (verdict === 'eksik') {
    return { tone: 'warn', text: `Dekontta ${money(c.amount ?? 0)} görünüyor; ${money(-(c.diff ?? 0))} eksik gönderildi. Kalan ${money(-(c.diff ?? 0))} tutarı aynı IBAN’a gönderip yeni dekont yükleyin.` };
  }
  if (verdict === 'fazla') {
    return { tone: 'warn', text: `Dekontta ${money(c.amount ?? 0)} görünüyor; ${money(c.diff ?? 0)} fazla gönderildi. Fazla tutarı geri göndermemiz için WhatsApp’tan bize yazın.`, whatsapp: true };
  }
  if (c.iban === 'farkli') {
    return { tone: 'warn', text: 'Dekonttaki alıcı IBAN bizim hesabımızla eşleşmedi. IBAN’ı kontrol edin; yanlış hesaba gönderdiyseniz WhatsApp’tan bize yazın.', whatsapp: true };
  }
  return { tone: 'info', text: 'Dekontunuz alındı. Ekibimiz kontrol edip onaylayacak; bu sayfadan görebilirsiniz.' };
}

/** Telegram grubuna giden kısa bildirim (ad, telefon ve dekont gitmez). */
export function paymentNotice(code: string, r: Pick<PaymentReport, 'check' | 'verdict'>, left: number | null): string {
  const amount = r.check.amount !== undefined ? money(r.check.amount) : 'tutar okunamadı';
  const head = r.verdict === 'temiz' ? `${code} ödeme bildirdi, ${amount}` : `${code} ödeme bildirdi, ${amount} · ELLE KONTROL`;
  const lines = [
    head,
    ...(r.verdict === 'temiz' ? ['Dekont kontrolleri tamam. Para hesaba geçtiyse onaylayın.'] : checkReasons(r.check).map((x) => `• ${x}`)),
    r.check.code ? '' : '• Açıklamaya sipariş kodu yazılmamış',
    left !== null && left > 0 && r.verdict !== 'temiz' ? `Kalan: ${money(left)}` : '',
  ];
  return lines.filter(Boolean).join('\n');
}

/** Müşteri sayfasına giden ödeme özeti (dekont dosyası, gönderen ve işaretler yok). */
export function paymentView(o: Payable) {
  return {
    due: amountDue(o),
    left: amountLeft(o),
    paidAt: o.paidAt,
    reports: (o.payments ?? []).map((p) => ({ at: p.at, amount: p.check.amount, verdict: p.verdict, ...customerMessage(p.check, p.verdict) })),
  };
}
export type PaymentView = ReturnType<typeof paymentView>;

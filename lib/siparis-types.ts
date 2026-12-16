// Sipariş: müşteri ve yönetici tarafının ortak kuralları (server-only değil, testli).
import { z } from 'zod';
import { MAX_CART_ITEMS, MAX_LINE_PDFS, MAX_PDF_BYTES, MAX_PHOTO_BYTES, MAX_QTY, PHONE_RE } from './cart-schemas';
import { SITE_URL } from './site';
import { TALEP_STATUSES, type TalepStatus } from './talep-status';
import { SIDE_LABELS } from './design-sides';
import { POSTAL_RE } from './address';
import { LayerSchema, LayersSchema, MAX_SUMMARY } from './tasarim/model';
import { PaymentReportSchema, paymentView } from './odeme';

export const ORDER_FOLDER = 'karta-baski/siparisler';
export const MAX_LINE_PHOTOS = 8;
/** Dosya sınırları ortak: fotoğraf, PDF boyutu ve satır başına PDF sayısı. */
export { MAX_LINE_PDFS, MAX_PDF_BYTES, MAX_PHOTO_BYTES };
export const MAX_TEXT = 40;
export const MAX_PROOF_IMAGES = 4;
export const MAX_PROOF_TEXT = 500;
/** Yüklemesi yarım kalan siparişler bu süre sonunda silinir. */
export const UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
/** Tamamlanan / iptal edilen siparişlerin fotoğrafları bu süre sonunda silinir. */
export const PHOTO_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export const ORDER_TOKEN_RE = /^[a-f0-9]{32}$/;
export type OrderRequestStatus = 'yukleniyor' | TalepStatus;

const trimmed = (max: number) => z.string().trim().max(max);
const required = (min: number, max: number, message: string) => z.string({ message }).trim().min(min, message).max(max);

const phone = (message: string) => z.string({ message }).trim().max(20, message).regex(PHONE_RE, message);

/** Paketi siparişi verenden başkası alacaksa. */
const RecipientSchema = z.object({
  name: required(2, 80, 'Teslim alacak kişinin adını yazın'),
  phone: phone('Teslim alacak kişinin telefonunu yazın'),
});

const InvoiceSchema = z.object({
  company: required(2, 120, 'Firma ünvanını yazın'),
  taxOffice: required(2, 60, 'Vergi dairesini yazın'),
  // 10 hane vergi numarası; şahıs şirketlerinde 11 hane.
  taxNo: z.string({ message: 'Vergi numarası 10 ya da 11 haneli olmalı' }).trim().regex(/^\d{10,11}$/, 'Vergi numarası 10 ya da 11 haneli olmalı'),
});

/** İletişim ve teslimat alanları; form ve sunucu aynı kuralları kullanır. */
const contactShape = {
  name: required(2, 80, 'Ad soyad gerekli'),
  phone: phone('Geçerli bir telefon numarası girin'),
  city: required(2, 60, 'İl seçin'),
  district: required(2, 60, 'İlçe seçin'),
  neighborhood: required(2, 100, 'Mahalle ya da köy seçin'),
  street: required(2, 120, 'Cadde ya da sokak yazın'),
  buildingNo: required(1, 20, 'Bina numarasını yazın'),
  doorNo: trimmed(20).optional(),
  postalCode: z.string({ message: 'Posta kodu 5 haneli olmalı' }).trim().regex(POSTAL_RE, 'Posta kodu 5 haneli olmalı'),
  directions: trimmed(200).optional(),
  recipient: RecipientSchema.optional(),
  invoice: InvoiceSchema.optional(),
  note: trimmed(500).optional(),
  /** Pakete konacak kartın yazısı. */
  giftNote: trimmed(200).optional(),
  /** Ücretsiz hediye paketi; panelden kapalıysa sunucu yok sayar. */
  giftWrap: z.boolean().optional(),
};
const ContactSchema = z.object(contactShape);
export type ContactInput = z.input<typeof ContactSchema>;

export type ContactField =
  | 'name' | 'phone' | 'city' | 'district' | 'neighborhood' | 'street' | 'buildingNo' | 'doorNo' | 'postalCode' | 'directions' | 'note' | 'giftNote' | 'giftWrap'
  | 'recipientName' | 'recipientPhone' | 'company' | 'taxOffice' | 'taxNo';

/** Sepet sayfasındaki formun durumu. */
export const EMPTY_CONTACT = {
  name: '', phone: '', city: '', district: '', neighborhood: '', street: '', buildingNo: '', doorNo: '', postalCode: '', directions: '', note: '', giftNote: '', giftWrap: false,
  otherRecipient: false, recipientName: '', recipientPhone: '',
  corporate: false, company: '', taxOffice: '', taxNo: '',
  website: '', // honeypot
};
export type ContactForm = typeof EMPTY_CONTACT;

/** Formdan gönderilecek veri; seçilmeyen bölümler hiç gitmez. */
export function toContact(f: ContactForm): ContactInput {
  const optional = (v: string) => v.trim() || undefined;
  return {
    name: f.name.trim(), phone: f.phone.trim(), city: f.city.trim(), district: f.district.trim(), neighborhood: f.neighborhood.trim(),
    street: f.street.trim(), buildingNo: f.buildingNo.trim(), doorNo: optional(f.doorNo), postalCode: f.postalCode.trim(),
    directions: optional(f.directions), note: optional(f.note),
    giftNote: optional(f.giftNote), giftWrap: f.giftWrap || undefined,
    recipient: f.otherRecipient ? { name: f.recipientName.trim(), phone: f.recipientPhone.trim() } : undefined,
    invoice: f.corporate ? { company: f.company.trim(), taxOffice: f.taxOffice.trim(), taxNo: f.taxNo.trim() } : undefined,
  };
}

/** Alan adına göre ilk uyarı. */
export function contactErrors(contact: unknown): Partial<Record<ContactField, string>> {
  const result = ContactSchema.safeParse(contact);
  const errors: Partial<Record<ContactField, string>> = {};
  for (const issue of result.success ? [] : result.error.issues) {
    const [first, second] = issue.path.map(String);
    const field = (first === 'recipient' ? (second === 'phone' ? 'recipientPhone' : 'recipientName') : first === 'invoice' ? second : first) as ContactField;
    errors[field] ??= issue.message;
  }
  return errors;
}

export const PlacementSchema = z.object({
  x: z.number().min(-1).max(1),
  y: z.number().min(-1).max(1),
  scale: z.number().min(0.1).max(5),
  rotate: z.number().min(-180).max(180),
});

/** Bir baskı yüzünün biçim alanları. */
const SideStyle = {
  /** Katmanlı tasarımda sunucu bu özeti katmanlardan üretir. */
  text: trimmed(MAX_SUMMARY).optional(),
  font: z.enum(['duz', 'el']).optional(),
  placement: PlacementSchema.optional(),
  removeBg: z.boolean().optional(),
  layers: LayersSchema.optional(),
};
const LineDesign = { ...SideStyle, needsDesign: z.boolean().optional() };

const ReadyId = z.string().regex(/^[A-Za-z0-9_-]{1,60}$/).optional();
const PhotoCount = z.number().int().min(0).max(MAX_LINE_PHOTOS);

/** Fotoğraf katmanları yalnız o yüze eklenen fotoğrafları (-1: seçilen hazır deseni) gösterebilir. */
const photosExist = (s: { layers?: z.infer<typeof LayersSchema>; photoCount: number; readyId?: string }) =>
  (s.layers ?? []).every((l) => l.kind !== 'photo' || (l.n < 0 ? Boolean(s.readyId) : l.n < s.photoCount));

const OrderItemInput = z
  .object({
    productId: z.string().regex(/^[A-Za-z0-9_-]{1,60}$/, 'Geçersiz ürün'),
    qty: z.number().int().min(1).max(MAX_QTY),
    color: trimmed(60).optional(),
    note: trimmed(200).optional(),
    photoCount: PhotoCount,
    hasPreview: z.boolean(),
    readyId: ReadyId,
    pdfCount: z.number().int().min(0).max(MAX_LINE_PDFS).default(0),
    /** Düşük çözünürlüklü fotoğraflar tarayıcıda büyütülüp keskinleştirildi. */
    enhance: z.boolean().optional(),
    ...LineDesign,
    /** Varsa baskı iki yüzedir; yukarıdaki alanlar ön yüzdür. */
    back: z.object({ ...SideStyle, photoCount: PhotoCount, readyId: ReadyId }).optional(),
  })
  .refine((i) => i.photoCount + (i.back?.photoCount ?? 0) <= MAX_LINE_PHOTOS, {
    message: `Bir üründe en fazla ${MAX_LINE_PHOTOS} fotoğraf olabilir.`,
  })
  .refine((i) => photosExist(i) && (!i.back || photosExist(i.back)), {
    message: 'Tasarımdaki bir fotoğraf eksik. Satırı düzenleyip yeniden kaydedin.',
  });

// İstemci yalnız ürün kimliği, adet, renk ve tasarım gönderir; ad ve fiyat sunucuda okunur.
export const OrderInputSchema = z.object({
  items: z
    .array(OrderItemInput)
    .min(1, 'Sepet boş')
    .max(MAX_CART_ITEMS, `En fazla ${MAX_CART_ITEMS} satır`),
  ...contactShape,
  kvkk: z.literal(true, { message: 'Aydınlatma metnini onaylamanız gerekiyor' }),
  website: z.string().max(0, 'Sipariş gönderilemedi. Sayfayı yenileyip tekrar deneyin.').optional(), // honeypot
});
export type OrderInput = z.infer<typeof OrderInputSchema>;

/** Özel mesajı olmayan alanlarda İngilizce metin yerine bu döner. */
export const parseOrderInput = (data: unknown) =>
  OrderInputSchema.safeParse(data, { error: () => 'Sipariş bilgileri geçersiz. Sayfayı yenileyip tekrar deneyin.' });

/** Konfigüratördeki hazır tasarım (herkese açık görsel). */
const ReadySchema = z.object({ id: z.string(), name: z.string(), image: z.string().optional() });

/** Kayıtlı katmanlardan okunamayan atlanır; bozuk katman siparişi düşürmez. */
const StoredLayers = z
  .array(LayerSchema.nullable().catch(null))
  .transform((list) => list.filter((l): l is NonNullable<typeof l> => l !== null))
  .optional()
  .catch(undefined);

export const OrderLineSchema = z.object({
  productId: z.string(),
  slug: z.string(),
  title: z.string(),
  unitPrice: z.number().catch(0),
  /** Adet indirimi uygulandıysa indirimsiz adet fiyatı. */
  listPrice: z.number().optional().catch(undefined),
  qty: z.number().catch(1),
  color: z.string().optional(),
  note: z.string().optional(),
  ...LineDesign,
  layers: StoredLayers,
  photoCount: z.number().catch(0),
  hasPreview: z.boolean().catch(false),
  files: z.array(z.string()).catch([]),
  preview: z.string().optional(),
  pdfCount: z.number().catch(0),
  pdfs: z.array(z.string()).catch([]),
  enhance: z.boolean().optional(),
  ready: ReadySchema.optional(),
  back: z.object({
    ...SideStyle,
    layers: StoredLayers,
    photoCount: z.number().catch(0),
    files: z.array(z.string()).catch([]),
    ready: ReadySchema.optional(),
  }).optional(),
});
export type OrderLine = z.infer<typeof OrderLineSchema>;
export type ImageKind = 'photo' | 'back' | 'preview' | 'pdf';

/** İki yüzün bütün fotoğrafları (önce ön yüz). */
export const lineFiles = (l: Pick<OrderLine, 'files' | 'back'>) => [...l.files, ...(l.back?.files ?? [])];

export const uploadsComplete = (l: Pick<OrderLine, 'files' | 'photoCount' | 'back'> & Partial<Pick<OrderLine, 'pdfs' | 'pdfCount'>>) =>
  l.files.length >= l.photoCount && (!l.back || l.back.files.length >= l.back.photoCount)
  && (l.pdfs?.length ?? 0) >= (l.pdfCount ?? 0);

export function canAddImage(l: OrderLine, kind: ImageKind): boolean {
  if (kind === 'preview') return l.hasPreview && !l.preview;
  if (kind === 'pdf') return l.pdfs.length < l.pdfCount;
  if (kind === 'back') return Boolean(l.back && l.back.files.length < l.back.photoCount);
  return l.files.length < l.photoCount;
}

/** Ham satır kaydına yüklenen görseli ekler. */
export function appendImage(item: Record<string, unknown>, kind: ImageKind, id: string): Record<string, unknown> {
  if (kind === 'preview') return { ...item, preview: id };
  if (kind === 'photo') return { ...item, files: [...((item.files as string[]) ?? []), id] };
  if (kind === 'pdf') return { ...item, pdfs: [...((item.pdfs as string[]) ?? []), id] };
  const back = item.back as { files?: string[] };
  return { ...item, back: { ...back, files: [...(back.files ?? []), id] } };
}

/** Satırın baskı yüzleri; tek yüzlü baskıda ad boştur. */
export function lineSides(l: OrderLine) {
  const { text, font, placement, removeBg, layers, ready, files, back } = l;
  return [
    { label: back ? SIDE_LABELS.front : '', text, font, placement, removeBg, layers, ready, files },
    ...(back ? [{ ...back, label: SIDE_LABELS.back }] : []),
  ];
}

/** Üretim hattına giden satır notu. */
export function lineNote(l: OrderLine): string {
  const sides = lineSides(l).map((s) => {
    const parts = [s.ready ? `Hazır tasarım: ${s.ready.name}` : '', s.text ? `Yazı: ${s.text}` : ''].filter(Boolean).join(', ');
    if (!s.label) return parts;
    return `${s.label}: ${parts || `${s.files.length} fotoğraf`}`;
  });
  return [
    l.back ? 'İki yüze baskı' : '', ...sides,
    l.pdfs?.length ? `${l.pdfs.length} PDF baskı dosyası` : '',
    l.enhance ? 'Fotoğraf kalitesi artırıldı' : '',
    l.needsDesign ? 'Tasarım hazırlanacak' : '', l.note,
  ].filter(Boolean).join(' · ');
}

/** Yöneticinin gönderdiği baskı önizlemesi ve müşterinin cevabı. */
export const ProofSchema = z.object({
  round: z.number(),
  images: z.array(z.string()).catch([]),
  message: z.string().optional(),
  sentAt: z.number(),
  state: z.enum(['bekliyor', 'onaylandi', 'duzeltme']),
  reply: z.string().optional(),
  repliedAt: z.number().optional(),
});
export type Proof = z.infer<typeof ProofSchema>;

export const PROOF_LABELS: Record<Proof['state'], string> = {
  bekliyor: 'Onay bekliyor',
  onaylandi: 'Müşteri onayladı',
  duzeltme: 'Düzeltme istendi',
};

export const ProofReplySchema = z
  .object({
    round: z.number().int().min(1),
    decision: z.enum(['onaylandi', 'duzeltme']),
    reply: z.string().trim().max(MAX_PROOF_TEXT).optional(),
  })
  .refine((v) => v.decision === 'onaylandi' || Boolean(v.reply), { message: 'Neyi düzeltmemizi istediğinizi yazın.' });

export const ShippingSchema = z.object({
  carrier: trimmed(60).min(2, 'Kargo firmasını yazın'),
  trackingNo: trimmed(60).min(4, 'Takip numarasını yazın'),
  // Yalnız https: müşteri sayfasında bağlantı olarak gösterilir.
  url: trimmed(300).regex(/^https:\/\/[^\s]+$/, 'Bağlantı https:// ile başlamalı').optional(),
});
export type Shipping = z.infer<typeof ShippingSchema>;

export const OrderRequestSchema = z.object({
  token: z.string(),
  /** Müşterinin gördüğü sipariş kodu (KB…); eski kayıtta ilk okumada eklenir. */
  code: z.string().optional(),
  createdAt: z.number(),
  updatedAt: z.number(),
  status: z.enum(['yukleniyor', ...TALEP_STATUSES]),
  items: z.array(OrderLineSchema),
  total: z.number().catch(0),
  name: z.string().catch(''),
  phone: z.string().catch(''),
  city: z.string().optional(),
  district: z.string().optional(),
  /** Kargo etiketine yazılan tek satır adres (yeni siparişte parçalardan üretilir). */
  address: z.string().optional(),
  neighborhood: z.string().optional(),
  street: z.string().optional(),
  buildingNo: z.string().optional(),
  doorNo: z.string().optional(),
  postalCode: z.string().optional(),
  directions: z.string().optional(),
  recipient: z.object({ name: z.string(), phone: z.string() }).optional(),
  invoice: z.object({ company: z.string(), taxOffice: z.string(), taxNo: z.string() }).optional(),
  note: z.string().optional(),
  giftNote: z.string().optional(),
  giftWrap: z.boolean().optional(),
  adminNote: z.string().optional(),
  orderId: z.string().optional(),
  /** Telegram'da "Ben ilgileniyorum" diyen yönetici. */
  claimedBy: z.string().optional(),
  kvkkAt: z.number().optional(),
  photosDeletedAt: z.number().optional(),
  proof: ProofSchema.optional(),
  proofHistory: z.array(ProofSchema).optional(),
  /** Müşteri cevap verdi, yönetici henüz bakmadı. */
  attention: z.boolean().optional(),
  shipping: ShippingSchema.optional(),
  /** Sepette gösterilen kargo ücreti (₺); eski siparişte yok. */
  shippingFee: z.number().optional(),
  /** Eşiği geçtiği için kargo ücreti alınmadı. */
  freeShipping: z.boolean().optional(),
  closedAt: z.number().optional(),
  /** Yöneticinin girdiği ödenecek tutar (₺); yoksa ürünler + kargo. */
  payDue: z.number().optional(),
  /** Müşterinin havale/EFT bildirimleri (dekont + otomatik kontrol). */
  payments: z.array(PaymentReportSchema).optional(),
  paidAt: z.number().optional(),
  /** Ödemeyi onaylayan (yönetici adı ya da "banka"). */
  paidBy: z.string().optional(),
});
export type OrderRequest = z.infer<typeof OrderRequestSchema>;

export const orderImageIds = (o: Pick<OrderRequest, 'items' | 'proof' | 'proofHistory'> & Partial<Pick<OrderRequest, 'payments'>>): string[] => [
  ...o.items.flatMap((i) => [...lineFiles(i), ...(i.preview ? [i.preview] : [])]),
  ...[...(o.proofHistory ?? []), ...(o.proof ? [o.proof] : [])].flatMap((p) => p.images),
  ...(o.payments ?? []).filter((p) => p.fileKind === 'image' && p.file).map((p) => p.file),
];

/** Satırlara eklenen PDF baskı dosyaları (Cloudinary "raw"). */
export const orderPdfIds = (o: Pick<OrderRequest, 'items'> & Partial<Pick<OrderRequest, 'payments'>>): string[] => [
  ...o.items.flatMap((i) => i.pdfs ?? []),
  ...(o.payments ?? []).filter((p) => p.fileKind === 'pdf' && p.file).map((p) => p.file),
];

/** Sipariş açıkken (iptal/tamamlanmamış) bekleyen önizleme cevaplanabilir. */
export const canReplyProof = (o: Pick<OrderRequest, 'status' | 'proof'>) =>
  o.proof?.state === 'bekliyor' && o.status !== 'tamamlandi' && o.status !== 'iptal';

export const orderUrl = (token: string, base: string = SITE_URL) => `${base}/siparis/${token}`;

/** WhatsApp'a yalnızca sipariş bağlantısı gider. */
export const orderMessage = (token: string, base?: string) => `Siparişim: ${orderUrl(token, base)}`;

/* Okurken karışan 0/O ve 1/I/L kullanılmaz. 31^11 olasılık: kod tahmin edilemez. */
export const ORDER_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ORDER_CODE_RE = new RegExp(`^KB[${ORDER_CODE_ALPHABET}]{11}$`);

/** `pick(n)`: 0 ile n-1 arasında rastgele sayı. */
export const makeOrderCode = (pick: (max: number) => number) =>
  `KB${Array.from({ length: 11 }, () => ORDER_CODE_ALPHABET[pick(ORDER_CODE_ALPHABET.length)]).join('')}`;

/** Müşterinin yazdığı kodu düzeltir (boşluk, tire, küçük harf); geçersizse null. */
export function normalizeOrderCode(input: string): string | null {
  const code = input.replace(/[\s-]/g, '').toUpperCase();
  return ORDER_CODE_RE.test(code) ? code : null;
}

export const orderNo = (o: { token: string; code?: string }) => o.code ?? o.token.slice(0, 6).toUpperCase();

/** Yöneticinin müşteriye gönderdiği takip mesajı: özel bağlantı ve sipariş kodu. */
export const trackingMessage = (o: { token: string; code?: string; name?: string }, base?: string) =>
  `Merhaba${o.name ? ` ${o.name}` : ''}, siparişinizi bu bağlantıdan takip edebilirsiniz: ${orderUrl(o.token, base)}\nSipariş kodunuz: ${orderNo(o)}`;

export const orderImageUrl = (token: string, id: string, width?: 240 | 900) =>
  `/api/siparis/${token}/gorsel?id=${encodeURIComponent(id)}${width ? `&w=${width}` : '&indir=1'}`;

export const orderPdfUrl = (token: string, id: string) => `/api/siparis/${token}/belge?id=${encodeURIComponent(id)}`;

export function maskPhone(phone: string): string {
  const d = phone.replace(/\D/g, '');
  return d.length < 7 ? '***' : `${d.slice(0, 4)} *** ** ${d.slice(-2)}`;
}

/** "Ayşe Yılmaz" → "Ayşe Y." */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length < 2 ? parts[0] ?? '' : `${parts[0]} ${parts[parts.length - 1][0].toLocaleUpperCase('tr-TR')}.`;
}

/** Bağlantı başkasına iletilebilir: müşteri sayfasına iletişim bilgisi ve iç notlar maskeli gider. */
export function customerView(o: OrderRequest) {
  const {
    address: _a, neighborhood: _h, street: _s, buildingNo: _b, doorNo: _d, postalCode: _p, directions: _y, recipient: _r, invoice: _i,
    adminNote: _n, orderId: _o, attention: _t, claimedBy: _c, payments: _m, paidBy: _w, payDue: _u, ...rest
  } = o;
  void _a; void _h; void _s; void _b; void _d; void _p; void _y; void _r; void _i; void _n; void _o; void _t; void _c; void _m; void _w; void _u;
  return { ...rest, name: shortName(o.name), phone: maskPhone(o.phone), payment: paymentView(o) };
}
export type CustomerOrder = ReturnType<typeof customerView>;

/** Kargo etiketine yapıştırılacak metin: alıcı, telefon, adres ve tarif. */
export function shippingLabel(o: Pick<OrderRequest, 'name' | 'phone' | 'address' | 'directions' | 'recipient'>): string {
  const to = o.recipient ?? o;
  return [to.name, to.phone, o.address, o.directions ? `Tarif: ${o.directions}` : ''].filter(Boolean).join('\n');
}


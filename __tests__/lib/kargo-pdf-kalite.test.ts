import { shippingFee } from '@/lib/kargo';
import { enhanceTarget, isLowRes, unsharp } from '@/lib/foto-kalite';
import {
  OrderLineSchema, appendImage, canAddImage, lineNote, orderPdfIds, parseOrderInput, uploadsComplete,
} from '@/lib/siparis-types';
import { designFileIds, parseStoredCart, upsertLine } from '@/lib/cart';
import type { CartItem } from '@/lib/cart-types';

describe('kargo ücreti', () => {
  it('1–9 adet 89₺, 10–20 adet 120₺, 21–45 adet 190₺, üstü WhatsApp’ta', () => {
    expect(shippingFee(0)).toBe(0);
    expect(shippingFee(1)).toBe(89);
    expect(shippingFee(9)).toBe(89);
    expect(shippingFee(10)).toBe(120);
    expect(shippingFee(20)).toBe(120);
    expect(shippingFee(21)).toBe(190);
    expect(shippingFee(45)).toBe(190);
    expect(shippingFee(46)).toBeNull();
  });
});

describe('fotoğraf kalitesi', () => {
  it('küçük fotoğraf 3000 px uzun kenara (en çok 4 kat) büyütülür', () => {
    expect(isLowRes({ width: 1200, height: 900 })).toBe(true);
    expect(enhanceTarget({ width: 1500, height: 1000 })).toEqual({ width: 3000, height: 2000 });
    expect(enhanceTarget({ width: 400, height: 300 })).toEqual({ width: 1600, height: 1200 });
    expect(enhanceTarget({ width: 2400, height: 1600 })).toBeNull();
  });
  it('keskin maske düz alanı bozmaz, kenarı belirginleştirir', () => {
    const flat = new Uint8ClampedArray(3 * 3 * 4).fill(120);
    unsharp(flat, 3, 3);
    expect(Array.from(flat).every((v) => v === 120)).toBe(true);
    const edge = new Uint8ClampedArray(4 * 1 * 4);
    [100, 100, 200, 200].forEach((v, i) => edge.fill(v, i * 4, i * 4 + 3));
    unsharp(edge, 4, 1);
    expect(edge[4]).toBeLessThan(100);
    expect(edge[8]).toBeGreaterThan(200);
  });
});

const line = (extra: Record<string, unknown> = {}) => OrderLineSchema.parse({
  productId: 'p', slug: 's', title: 'Kupa', unitPrice: 100, qty: 1, photoCount: 0, hasPreview: false, files: [], ...extra,
});

describe('PDF baskı dosyası', () => {
  it('satır PDF sayısını bekler ve sınırı korur', () => {
    const l = line({ pdfCount: 1 });
    expect(uploadsComplete(l)).toBe(false);
    expect(canAddImage(l, 'pdf')).toBe(true);
    const done = line({ pdfCount: 1, pdfs: ['a.pdf'] });
    expect(uploadsComplete(done)).toBe(true);
    expect(canAddImage(done, 'pdf')).toBe(false);
    expect(appendImage({ files: [] }, 'pdf', 'x.pdf')).toEqual({ files: [], pdfs: ['x.pdf'] });
    expect(orderPdfIds({ items: [done, line()] })).toEqual(['a.pdf']);
    expect(lineNote(line({ pdfs: ['a.pdf'], enhance: true }))).toBe('1 PDF baskı dosyası · Fotoğraf kalitesi artırıldı');
  });
  it('eski satır (PDF alanı yok) tamamlanmış sayılır', () => {
    expect(uploadsComplete({ files: [], photoCount: 0 })).toBe(true);
  });
  it('siparişte satır başına en çok 2 PDF', () => {
    const base = { name: 'Ali Veli', phone: '0555 111 22 33', city: 'İzmir', district: 'Bornova', neighborhood: 'Kazımdirik Mahallesi', street: '372. Sokak', buildingNo: '12', postalCode: '35100', kvkk: true };
    const item = { productId: 'p1', qty: 1, photoCount: 0, hasPreview: false };
    const ok = parseOrderInput({ ...base, items: [{ ...item, pdfCount: 2 }] });
    const tooMany = parseOrderInput({ ...base, items: [{ ...item, pdfCount: 3 }] });
    expect(tooMany.success).toBe(false);
    expect(ok.success).toBe(true);
    if (ok.success) expect(ok.data.items[0].pdfCount).toBe(2);
  });
});

describe('sepette PDF', () => {
  const item: CartItem = {
    key: 'd:1', productId: 'p', slug: 's', title: 'Kupa', unitPrice: 0, image: null, category: '', qty: 1,
    design: { photos: ['f1'] }, pdfs: [{ id: 'pdf1', name: 'logo.pdf' }], enhance: false,
  };
  it('saklanır, dosya kimlikleri temizliğe katılır', () => {
    const back = parseStoredCart(JSON.stringify([item]));
    expect(back[0].pdfs).toEqual([{ id: 'pdf1', name: 'logo.pdf' }]);
    expect(back[0].enhance).toBe(false);
    expect(designFileIds(back)).toEqual(['f1', 'pdf1']);
  });
  it('tasarım yeniden kaydedilince PDF ve kalite tercihi kalır', () => {
    const { pdfs: _p, enhance: _e, ...fresh } = item;
    void _p; void _e;
    const [saved] = upsertLine([item], { ...fresh, design: { photos: ['f2'] } });
    expect(saved.pdfs).toEqual(item.pdfs);
    expect(saved.enhance).toBe(false);
    expect(saved.design?.photos).toEqual(['f2']);
  });
});

describe('PTT kargo takibi', () => {
  const { trackingUrl, normalizeTrackingNo, DEFAULT_CARRIER, PTT_TRACK_URL } = jest.requireActual('@/lib/kargo');
  it('PTT varsayılan; bağlantı yoksa ptt.gov.tr, yazılmışsa o', () => {
    expect(DEFAULT_CARRIER).toBe('PTT Kargo');
    expect(trackingUrl({ carrier: 'PTT Kargo' })).toBe(PTT_TRACK_URL);
    expect(trackingUrl({ carrier: 'ptt' })).toBe(PTT_TRACK_URL);
    expect(trackingUrl({ carrier: 'Aras', url: 'https://x.com/1' })).toBe('https://x.com/1');
    expect(trackingUrl({ carrier: 'Aras' })).toBeUndefined();
    expect(normalizeTrackingNo(' kp 0686 8194141 ')).toBe('KP06868194141');
  });
});

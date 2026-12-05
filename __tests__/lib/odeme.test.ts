import {
  ReceiptFacts, amountDue, amountLeft, checkDate, checkIban, checkReceipt, customerMessage, findAmounts, findReference,
  fraudSignals, hasOrderCode, ibanMatches, parseMoney, paymentNotice, paymentView, pickAmount, verdictOf,
} from '@/lib/odeme';
import { paymentLine } from '@/lib/bot-utils';
import { customerView, OrderRequestSchema } from '@/lib/siparis-types';

// Sahte (geçerli biçimde) test IBAN'ı: gerçek hesap değil.
const OURS = 'TR330006100519786457841326';
const OTHER = 'TR120001000000000000001234';
const account = { iban: OURS, name: 'Test Alıcı' };
const orderAt = Date.UTC(2026, 11, 5, 9, 0); // 5 Aralık 2026 12:00 TR
const now = orderAt + 3600_000;
const code = 'KBABCDEFGHJKM';

const receipt = (body: string, extra: Partial<ReceiptFacts> = {}): ReceiptFacts => ({
  kind: 'pdf', text: body, producer: 'iText 7', revisions: 1, signed: false, ...extra,
});
const bankText = (amount: string, iban = 'TR33 0006 1005 1978 6457 8413 26', date = '05.12.2026 14:20') =>
  `HAVALE / EFT DEKONTU İşlem Tarihi: ${date} Sorgu No: 2026120512345678 Gönderen: AYŞE YILMAZ TR12 **** **** **** **** 9876 ` +
  `Alıcı: TEST ALICI Alıcı IBAN: ${iban} Açıklama: ${code} siparis İşlem Tutarı: ${amount} TL Masraf: 6,50 TL BSMV: 0,33 TL`;

describe('tutar', () => {
  it('ürünler + kargo; yönetici tutarı önce gelir; 45+ adette belirsiz', () => {
    expect(amountDue({ total: 900, shippingFee: 89 })).toBe(989);
    expect(amountDue({ total: 900, shippingFee: 89, payDue: 1200 })).toBe(1200);
    expect(amountDue({ total: 9000 })).toBeNull();
    expect(amountDue({ total: 9000, payDue: 9300 })).toBe(9300);
  });

  it('kalan tutar: yalnız bizim IBAN’a giden dekontlar düşülür', () => {
    const report = (amount: number, iban: 'ok' | 'farkli') => ({
      at: 1, sender: 'x', file: 'f', fileKind: 'pdf' as const, hash: 'h', verdict: 'eksik' as const,
      check: { iban, amount, amountState: 'eksik' as const, date: 'ok' as const, code: true, signals: [] },
    });
    expect(amountLeft({ total: 900, shippingFee: 89, payments: [report(500, 'ok'), report(400, 'farkli')] })).toBe(489);
  });
});

describe('dekont metni', () => {
  it('para biçimleri', () => {
    expect(parseMoney('1.234,56')).toBe(1234.56);
    expect(parseMoney('1,234.56')).toBe(1234.56);
    expect(parseMoney('250,00')).toBe(250);
    expect(parseMoney('12.345.678,90')).toBe(12345678.9);
    expect(parseMoney('abc')).toBeNull();
  });

  it('tarih ve IBAN parçaları tutar sanılmaz', () => {
    const values = findAmounts('Tarih 05.12.2026 Tutar: 989,00 TL').map((h) => h.value);
    expect(values).toEqual([989]);
  });

  it('masraf ve BSMV değil gönderilen tutar seçilir', () => {
    expect(pickAmount(bankText('989,00'), 989)).toBe(989);
    expect(pickAmount(bankText('500,00'), 989)).toBe(500);
    expect(pickAmount('Masraf: 6,50 TL', 989)).toBeUndefined();
  });

  it('IBAN: tam, maskeli ve farklı', () => {
    expect(checkIban(bankText('1,00'), OURS)).toBe('ok');
    expect(checkIban(bankText('1,00', 'TR33 0006 1005 **** **** 8413 26'), OURS)).toBe('ok');
    expect(checkIban(bankText('1,00', OTHER), OURS)).toBe('farkli');
    expect(checkIban('IBAN yok', OURS)).toBe('yok');
    // Çok az hanesi açık maske bizim sayılmaz.
    expect(ibanMatches('TR33**********************', OURS)).toBe(false);
  });

  it('tarih: siparişle aynı gün geçerli, önceki gün eski', () => {
    expect(checkDate('05.12.2026', orderAt, now)).toBe('ok');
    expect(checkDate('04.12.2026', orderAt, now)).toBe('eski');
    expect(checkDate('2026-12-06', orderAt, now + 86_400_000)).toBe('ok');
    expect(checkDate('tarihsiz', orderAt, now)).toBe('yok');
  });

  it('sipariş kodu boşluklu yazılsa da bulunur; işlem numarası okunur', () => {
    expect(hasOrderCode('açıklama kb abcd efgh jkm', code)).toBe(true);
    expect(hasOrderCode('açıklama yok', code)).toBe(false);
    expect(findReference(bankText('1,00'))).toBe('2026120512345678');
    expect(findReference('İşlem açıklaması')).toBeUndefined();
    expect(findReference('HAVALE DEKONTU Islem Tarihi: 05.12.2026 Sorgu No: 2026120500000001')).toBe('2026120500000001');
  });
});

describe('sahtecilik işaretleri', () => {
  it('banka PDF’i temiz', () => {
    expect(fraudSignals(receipt(bankText('989,00')))).toEqual([]);
  });

  it('düzenleme programı, ek kayıt, sonradan değişiklik, yazısız PDF, fotoğraf', () => {
    expect(fraudSignals(receipt(bankText('1,00'), { producer: 'iLovePDF' }))[0]).toMatch(/Düzenleme/);
    expect(fraudSignals(receipt(bankText('1,00'), { revisions: 2 }))).toHaveLength(1);
    expect(fraudSignals(receipt(bankText('1,00'), { revisions: 2, signed: true }))).toEqual([]);
    expect(fraudSignals(receipt(bankText('1,00'), { createdAt: 1000, modifiedAt: 1000 + 600_000 }))).toHaveLength(1);
    expect(fraudSignals(receipt(''))[0]).toMatch(/okunabilir yazı yok/);
    expect(fraudSignals({ kind: 'image', text: '', revisions: 0, signed: false })[0]).toMatch(/Ekran görüntüsü/);
  });
});

describe('karar ve mesajlar', () => {
  const run = (facts: ReceiptFacts, expected = 989) => {
    const check = checkReceipt({ facts, account, expected, orderAt, code, now });
    return { check, verdict: verdictOf(check) };
  };

  it('her şey yerindeyse temiz', () => {
    const { check, verdict } = run(receipt(bankText('989,00')));
    expect(verdict).toBe('temiz');
    expect(check).toMatchObject({ iban: 'ok', amount: 989, amountState: 'tam', date: 'ok', code: true, ref: '2026120512345678' });
    expect(customerMessage(check, verdict).tone).toBe('ok');
  });

  it('eksik: kalan tutar söylenir', () => {
    const { check, verdict } = run(receipt(bankText('900,00')));
    expect(verdict).toBe('eksik');
    expect(customerMessage(check, verdict).text).toMatch(/89₺ eksik/);
  });

  it('fazla: WhatsApp’a yönlendirilir', () => {
    const { check, verdict } = run(receipt(bankText('1.000,00')));
    expect(verdict).toBe('fazla');
    const msg = customerMessage(check, verdict);
    expect(msg.text).toMatch(/11₺ fazla/);
    expect(msg.whatsapp).toBe(true);
  });

  it('başka IBAN, eski tarih, şüpheli PDF ve fotoğraf elle kontrole düşer; işaretler müşteriye söylenmez', () => {
    const other = run(receipt(bankText('989,00', OTHER)));
    expect(other.verdict).toBe('elle');
    expect(customerMessage(other.check, other.verdict).text).toMatch(/IBAN/);
    expect(run(receipt(bankText('989,00', undefined, '01.12.2026'))).verdict).toBe('elle');
    const edited = run(receipt(bankText('989,00'), { producer: 'Smallpdf' }));
    expect(edited.verdict).toBe('elle');
    expect(customerMessage(edited.check, edited.verdict).text).not.toMatch(/Smallpdf|sahte|düzen/i);
    expect(run({ kind: 'image', text: '', revisions: 0, signed: false }).verdict).toBe('elle');
  });

  it('Telegram bildirimi: kod, tutar, eksik kod uyarısı; ad yok', () => {
    const facts = receipt(bankText('900,00').replace(code, ''));
    const { check, verdict } = run(facts);
    const text = paymentNotice(code, { check, verdict }, 89);
    expect(text).toMatch(new RegExp(`^${code} ödeme bildirdi, 900₺ · ELLE KONTROL`));
    expect(text).toMatch(/sipariş kodu yazılmamış/);
    expect(text).toMatch(/Kalan: 89₺/);
    expect(text).not.toMatch(/AYŞE/i);
  });
});

describe('sipariş kaydı', () => {
  const base = {
    token: 'a'.repeat(32), createdAt: orderAt, updatedAt: orderAt, status: 'yeni', items: [], total: 900, shippingFee: 89,
    name: 'Ayşe Yılmaz', phone: '05551112233',
  };

  it('müşteri görünümüne dekont, gönderen ve işaretler gitmez', () => {
    const check = checkReceipt({ facts: receipt(bankText('989,00'), { producer: 'iLovePDF' }), account, expected: 989, orderAt, code, now });
    const order = OrderRequestSchema.parse({
      ...base, payments: [{ at: now, sender: 'Ayşe Yılmaz', file: 'karta/dekont', fileKind: 'pdf', hash: 'h', check, verdict: verdictOf(check) }],
    });
    const view = customerView(order);
    const json = JSON.stringify(view);
    expect(json).not.toMatch(/iLovePDF|karta\/dekont|"sender"/);
    expect(view.payment).toMatchObject({ due: 989, left: 0 });
    expect(paymentView(order).reports[0].verdict).toBe('elle');
  });

  it('bot kartındaki ödeme satırı', () => {
    expect(paymentLine({ total: 900, shippingFee: 89 })).toBe('Ödeme bekleniyor: 989₺');
    expect(paymentLine({ total: 9000 })).toBe('Ödeme: tutar belirlenmedi');
    expect(paymentLine({ total: 900, shippingFee: 89, paidAt: 1 })).toBe('Ödeme: onaylandı');
  });
});

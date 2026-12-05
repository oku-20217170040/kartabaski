'use client';

import { useState } from 'react';
import { confirmOrderPaymentAction, setOrderPayDueAction, undoOrderPaymentAction } from '@/lib/actions-siparis';
import { OrderRequest, orderImageUrl, orderPdfUrl } from '@/lib/siparis-types';
import { amountDue, amountLeft, amountReported, checkReasons, money } from '@/lib/odeme';
import { useToast, errorMessage } from '@/components/admin/Toast';

const VERDICT_LABEL = { temiz: 'Kontroller tamam', eksik: 'Eksik tutar', fazla: 'Fazla tutar', elle: 'Elle kontrol' } as const;
const when = (ms: number) => new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** Havale / EFT: ödenecek tutar, müşterinin dekontları, otomatik kontrol sonucu ve tek tuşla onay. */
export default function OdemePanel({ order, onChange }: { order: OrderRequest; onChange: (o: OrderRequest) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [due, setDue] = useState(order.payDue ? String(order.payDue) : '');
  const computed = amountDue({ ...order, payDue: undefined });
  const current = amountDue(order);
  const left = amountLeft(order);
  const reports = order.payments ?? [];

  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true);
    try { await job(); toast.success(done); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const saveDue = (value: number | null) => run(async () => {
    await setOrderPayDueAction(order.token, value);
    onChange({ ...order, payDue: value ?? undefined });
    if (value === null) setDue('');
  }, value === null ? 'Tutar sepet toplamına döndü.' : 'Ödenecek tutar kaydedildi.');

  const confirm = () => run(async () => onChange(await confirmOrderPaymentAction(order.token)), 'Ödeme onaylandı.');
  const undo = () => run(async () => {
    await undoOrderPaymentAction(order.token);
    onChange({ ...order, paidAt: undefined, paidBy: undefined });
  }, 'Ödeme onayı geri alındı.');

  return (
    <section className={`card sip-card sip-pay${order.paidAt ? ' is-paid' : reports.length ? ' is-reported' : ''}`} id="sip-odeme" aria-label="Ödeme">
      <div className="sip-pay-head">
        <h2 className="sip-h2">Ödeme (havale / EFT)</h2>
        <span className="sip-pay-state">
          {order.paidAt ? `Ödendi · ${when(order.paidAt)}${order.paidBy ? ` · ${order.paidBy}` : ''}` : reports.length ? 'Bildirildi, onay bekliyor' : 'Bekleniyor'}
        </span>
      </div>

      <dl className="sip-facts">
        <div><dt>Ödenecek</dt><dd>{current === null ? 'Belirlenmedi' : money(current)}</dd></div>
        {reports.length > 0 && <div><dt>Dekontlarda okunan</dt><dd>{money(amountReported(order))}</dd></div>}
        {left !== null && reports.length > 0 && <div><dt>Kalan</dt><dd>{money(left)}</dd></div>}
      </dl>

      <form className="sip-pay-due" onSubmit={(e) => { e.preventDefault(); const n = Number(due.replace(',', '.')); if (n > 0) saveDue(n); else toast.error('Geçerli bir tutar girin.'); }}>
        <label className="form-label" htmlFor="sip-odeme-tutar">
          Ödenecek tutarı değiştir {computed === null ? '(45 adetten fazla: kargo dahil tutarı girin)' : `(sepet + kargo: ${money(computed)})`}
        </label>
        <div className="sip-pay-due-row">
          <input id="sip-odeme-tutar" className="form-input" inputMode="decimal" placeholder="Örn. 2450" value={due} onChange={(e) => setDue(e.target.value)} disabled={busy} />
          <button type="submit" className="btn btn-secondary btn-sm" disabled={busy || !due}>Kaydet</button>
          {order.payDue ? <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={() => saveDue(null)}>Sıfırla</button> : null}
        </div>
      </form>

      {reports.length > 0 && (
        <ul className="sip-pay-reports">
          {reports.map((r) => {
            const reasons = [...checkReasons(r.check), ...(r.check.code ? [] : ['Açıklamada sipariş kodu yok'])];
            const href = r.fileKind === 'pdf' ? orderPdfUrl(order.token, r.file) : orderImageUrl(order.token, r.file);
            return (
              <li key={r.at} className={`is-${r.verdict}`}>
                <div className="sip-pay-report-head">
                  <b>{VERDICT_LABEL[r.verdict]}</b>
                  <span>{when(r.at)}</span>
                </div>
                <p>{r.sender} · {r.check.amount !== undefined ? money(r.check.amount) : 'tutar okunamadı'}{r.check.ref ? ` · İşlem no ${r.check.ref}` : ''}</p>
                {reasons.length > 0 && <ul className="sip-pay-reasons">{reasons.map((x) => <li key={x}>{x}</li>)}</ul>}
                {!order.photosDeletedAt && (
                  <a className="btn btn-secondary btn-sm" href={href} target="_blank" rel="noopener noreferrer">Dekontu aç</a>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="sip-actions">
        {order.paidAt
          ? <button type="button" className="btn btn-secondary btn-sm" onClick={undo} disabled={busy}>Onayı geri al</button>
          : <button type="button" className="btn btn-primary" onClick={confirm} disabled={busy}>Ödendi olarak onayla</button>}
      </div>
      {!order.paidAt && reports.length > 0 && <p className="adm-page-sub">Para hesaba geçtiyse onaylayın. Dekont kontrolü yalnız ön elemedir.</p>}
    </section>
  );
}

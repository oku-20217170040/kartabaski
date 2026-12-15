'use client';

import { FormEvent, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckIcon, CopyIcon, ReceiptArt, WhatsAppIcon } from '@/components/icons';
import { BankAccount, MAX_RECEIPT_BYTES, PaymentView, money } from '@/lib/odeme';

interface Props {
  giftOnly?: boolean;
  token: string;
  code: string;
  payment: PaymentView;
  bank: BankAccount | null;
  proofApproved: boolean;
  waHref: string;
}

interface Result { tone: 'ok' | 'warn' | 'info'; text: string; whatsapp?: boolean }

const groupIban = (iban: string) => iban.replace(/(.{4})/g, '$1 ').trim();
const plainAmount = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace('.', ','));
const when = (ms: number) => new Date(ms).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** Sipariş sayfasında havale / EFT ile ödeme: hesap bilgisi, kopyalama, "Ödemeyi yaptım" ve dekont. */
export default function OdemeKart({ token, code, payment, bank, proofApproved, waHref, giftOnly }: Props) {
  const router = useRouter();
  const [copied, setCopied] = useState('');
  const [open, setOpen] = useState(false);
  const [sender, setSender] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [view, setView] = useState(payment);

  if (view.paidAt) {
    return (
      <section className="ord-pay is-paid" aria-label="Ödeme">
        <div className="ord-pay-head">
          <ReceiptArt />
          <div>
            <h2 className="h3">Ödemeniz onaylandı</h2>
            <p>Teşekkür ederiz. Siparişiniz hazırlanıyor.</p>
          </div>
        </div>
      </section>
    );
  }
  if (!bank) return null;
  if (view.due === null) {
    return (
      <section className="ord-pay" aria-label="Ödeme">
        <div className="ord-pay-head">
          <ReceiptArt />
          <div>
            <h2 className="h3">Havale / EFT ile ödeme</h2>
            <p>Ödeme tutarı WhatsApp’ta belirlenince hesap bilgileri burada görünür.</p>
          </div>
        </div>
      </section>
    );
  }

  const left = view.left ?? view.due;
  const copy = (key: string, value: string) =>
    navigator.clipboard.writeText(value).then(() => {
      setCopied(key);
      window.setTimeout(() => setCopied((c) => (c === key ? '' : c)), 2000);
    }).catch(() => setCopied(''));

  const rows: { key: string; label: string; shown: string; value: string }[] = [
    { key: 'ad', label: 'Alıcı', shown: bank.name, value: bank.name },
    { key: 'iban', label: 'IBAN', shown: groupIban(bank.iban), value: bank.iban },
    ...(bank.bank ? [{ key: 'banka', label: 'Banka', shown: bank.bank, value: bank.bank }] : []),
    { key: 'tutar', label: left < view.due ? 'Kalan tutar' : 'Tutar', shown: money(left), value: plainAmount(left) },
    { key: 'kod', label: 'Açıklama', shown: code, value: code },
  ];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (sender.trim().length < 3) return setError('Gönderen adını yazın.');
    if (!file) return setError('Dekontu yükleyin.');
    if (file.size > MAX_RECEIPT_BYTES) return setError('Dekont dosyası 10 MB’dan büyük olamaz.');
    setBusy(true);
    try {
      const form = new FormData();
      form.set('sender', sender.trim());
      form.set('file', file);
      const res = await fetch(`/api/siparis/${token}/odeme`, { method: 'POST', body: form });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Gönderilemedi. Tekrar deneyin.');
      setResult({ tone: data.tone, text: data.text, whatsapp: data.whatsapp });
      setView(data.payment);
      setOpen(false);
      setFile(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gönderilemedi. Tekrar deneyin.');
    } finally {
      setBusy(false);
    }
  };

  const last = view.reports[view.reports.length - 1];
  const shown = result ?? (last ? { tone: last.tone, text: last.text, whatsapp: last.whatsapp } : null);

  return (
    <section className="ord-pay" id="odeme" aria-labelledby="ord-pay-title">
      <div className="ord-pay-head">
        <ReceiptArt />
        <div>
          <h2 className="h3" id="ord-pay-title">Havale / EFT ile ödeme</h2>
          <p>
            {proofApproved
              ? 'Önizlemeyi onayladınız; ödemeye geçebilirsiniz.'
              : giftOnly
              ? 'Şimdi ödeyebilirsiniz. Bu sayfa açık kalır.'
              : 'Şimdi ödeyebilir ya da tasarım önizlemesini onayladıktan sonra ödeyebilirsiniz. Bu sayfa açık kalır.'}
          </p>
        </div>
      </div>

      <dl className="ord-pay-rows">
        {rows.map((r) => (
          <div key={r.key} className={r.key === 'tutar' ? 'is-amount' : undefined}>
            <dt>{r.label}</dt>
            <dd>{r.shown}</dd>
            <button type="button" className="ord-copy" onClick={() => copy(r.key, r.value)} aria-label={`${r.label} kopyala`}>
              {copied === r.key ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
              <span>{copied === r.key ? 'Kopyalandı' : 'Kopyala'}</span>
            </button>
          </div>
        ))}
      </dl>
      <p className="ord-pay-note">Açıklamaya sipariş kodunuzu (<b>{code}</b>) yazın; ödemenizi böyle hızlı eşleştiririz.</p>

      {shown && (
        <div className={`ord-pay-result is-${shown.tone}`} role="status">
          <p>{shown.text}</p>
          {shown.whatsapp && (
            <a className="btn btn-secondary" href={waHref} target="_blank" rel="noopener noreferrer"><WhatsAppIcon /> WhatsApp’tan yazın</a>
          )}
        </div>
      )}

      {view.reports.length > 0 && (
        <ul className="ord-pay-log">
          {view.reports.map((r) => (
            <li key={r.at}>{when(r.at)} · {r.amount !== undefined ? money(r.amount) : 'dekont'} · {r.verdict === 'temiz' ? 'onay bekliyor' : r.verdict === 'elle' ? 'kontrol ediliyor' : r.verdict === 'eksik' ? 'eksik' : 'fazla'}</li>
          ))}
        </ul>
      )}

      {left > 0 && !open && (
        <div className="ord-actions">
          <button type="button" className="btn btn-primary" onClick={() => setOpen(true)}>
            {view.reports.length ? 'Yeni dekont yükle' : 'Ödemeyi yaptım'}
          </button>
        </div>
      )}

      {left > 0 && open && (
        <form className="ord-pay-form" onSubmit={submit} noValidate>
          <label htmlFor="ord-pay-sender">Gönderen adı soyadı</label>
          <input id="ord-pay-sender" value={sender} onChange={(e) => setSender(e.target.value)} autoComplete="name" maxLength={80} required />
          <label htmlFor="ord-pay-file">Dekont (PDF ya da fotoğraf)</label>
          <input id="ord-pay-file" type="file" accept="application/pdf,image/*" required onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <small>Bankanızın uygulamasından indirdiğiniz PDF dekont en hızlı onaylanır.</small>
          {error && <p className="ord-pay-error" role="alert">{error}</p>}
          <div className="ord-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'Gönderiliyor…' : 'Dekontu gönder'}</button>
            <button type="button" className="btn btn-secondary" onClick={() => setOpen(false)} disabled={busy}>Vazgeç</button>
          </div>
        </form>
      )}
    </section>
  );
}

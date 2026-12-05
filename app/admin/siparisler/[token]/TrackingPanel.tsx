'use client';

import { useEffect, useState } from 'react';
import { PROOF_ADD_EVENT } from '@/lib/onizleme-gorseli';
import { DEFAULT_CARRIER, isPtt, normalizeTrackingNo } from '@/lib/kargo';
import Link from 'next/link';
import { setOrderShippingAction } from '@/lib/actions-siparis';
import { ORDER_STATUS_LABELS, nextStatus } from '@/lib/orders-utils';
import type { Production } from '@/lib/siparis-takip';
import { sendProofRequest } from '@/lib/siparis-client';
import {
  MAX_PROOF_IMAGES, MAX_PROOF_TEXT, OrderRequest, PROOF_LABELS, ShippingSchema, orderImageUrl,
} from '@/lib/siparis-types';
import { notifyLink } from '../takip-linki';
import { useAdvance } from './useAdvance';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { useConfirm } from '@/components/admin/ConfirmDialog';
import { IconWhatsApp } from '@/components/admin/icons';

interface Props {
  order: OrderRequest;
  production: Production | null;
  onChange: (order: OrderRequest, production: Production | null) => void;
}

const when = (ts: number) => new Date(ts).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

export default function TrackingPanel({ order, production, onChange }: Props) {
  const toast = useToast();
  const { confirm, dialog } = useConfirm();
  const [busy, setBusy] = useState(false);
  const [picked, setPicked] = useState<File[]>([]);
  /** Baskı kartlarında "Önizleme görseli oluştur" ile eklenenler. */
  const [made, setMade] = useState<File[]>([]);
  const files = [...made, ...picked].slice(0, MAX_PROOF_IMAGES);
  const [message, setMessage] = useState('');
  const [picker, setPicker] = useState(0);
  const [ship, setShip] = useState({
    carrier: order.shipping?.carrier ?? DEFAULT_CARRIER,
    trackingNo: order.shipping?.trackingNo ?? '',
    url: order.shipping?.url ?? '',
  });
  useEffect(() => {
    const add = (e: Event) => {
      const file = (e as CustomEvent<File>).detail;
      if (!(file instanceof File)) return;
      setMade((list) => [...list.filter((f) => f.name !== file.name), file].slice(0, MAX_PROOF_IMAGES));
      toast.success('Görsel onaya eklendi. "Onaya gönder" ile müşteriye gider.');
    };
    window.addEventListener(PROOF_ADD_EVENT, add);
    return () => window.removeEventListener(PROOF_ADD_EVENT, add);
  }, [toast]);
  const closed = order.status === 'tamamlandi' || order.status === 'iptal';
  const proof = order.proof;
  const next = production ? nextStatus(production.status) : null;

  const run = async (job: () => Promise<void>, done: string) => {
    setBusy(true);
    try { await job(); toast.success(done); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const advance = useAdvance(order, production, confirm, (p) => onChange(order, p), setBusy);

  const submitProof = () =>
    run(async () => {
      const sent = await sendProofRequest(order.token, files, message.trim());
      onChange({
        ...order,
        proof: sent,
        proofHistory: [...(order.proofHistory ?? []), ...(proof ? [proof] : [])],
        status: order.status === 'yeni' ? 'incelendi' : order.status,
      }, production);
      setPicked([]);
      setMade([]);
      setMessage('');
      setPicker((n) => n + 1);
    }, 'Önizleme sipariş sayfasına eklendi. Müşteriye haber verin.');

  const saveShipping = () => {
    const data = { carrier: ship.carrier, trackingNo: normalizeTrackingNo(ship.trackingNo), url: ship.url.trim() || undefined };
    const parsed = ShippingSchema.safeParse(data);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message || 'Kargo bilgisi eksik'); return; }
    run(async () => {
      await setOrderShippingAction(order.token, parsed.data);
      onChange({ ...order, shipping: parsed.data }, production);
    }, 'Kargo bilgisi kaydedildi.');
  };

  const removeShipping = () =>
    run(async () => {
      await setOrderShippingAction(order.token, null);
      setShip({ carrier: DEFAULT_CARRIER, trackingNo: '', url: '' });
      onChange({ ...order, shipping: undefined }, production);
    }, 'Kargo bilgisi kaldırıldı.');

  return (
    <>
      <section className="card sip-card sip-track" id="sip-uretim" aria-labelledby="sip-uretim-baslik">
        <h2 id="sip-uretim-baslik" className="sip-h2">Üretim aşaması</h2>
        {production ? (
          <>
            <p className="sip-stage">{ORDER_STATUS_LABELS[production.status]}</p>
            <div className="sip-actions">
              {next && (
                <button type="button" className="btn btn-primary btn-sm" onClick={advance} disabled={busy}>
                  Sonraki aşama: {ORDER_STATUS_LABELS[next]}
                </button>
              )}
              <Link href="/admin/makine" className="btn btn-secondary btn-sm">Üretim hattı</Link>
            </div>
          </>
        ) : (
          <p className="adm-page-sub">
            {order.orderId ? 'Bağlı iş üretim hattında bulunamadı.' : 'Müşteri aşamaları görsün diye siparişi “Üretime aktar” ile üretim hattına alın.'}
          </p>
        )}
      </section>

      <section className="card sip-card sip-track" id="sip-onizleme" aria-labelledby="sip-onizleme-baslik">
        <h2 id="sip-onizleme-baslik" className="sip-h2">Baskı önizlemesi</h2>
        {proof && (
          <>
            <p className={`sip-proof-state is-${proof.state}`}>
              {PROOF_LABELS[proof.state]} · {proof.round}. tur · {when(proof.repliedAt ?? proof.sentAt)}
            </p>
            {proof.reply && <p className="sip-note"><b>Müşteri:</b> {proof.reply}</p>}
            <ul className="sip-files">
              {proof.images.map((id, i) => (
                <li key={id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={orderImageUrl(order.token, id, 240)} alt={`Gönderilen önizleme ${i + 1}`} />
                </li>
              ))}
            </ul>
            {proof.state === 'bekliyor' && (
              <a className="btn btn-secondary btn-sm sip-wa" href={notifyLink(order, 'baskı önizlemeniz hazır, onayınızı bekliyoruz:')} target="_blank" rel="noopener noreferrer">
                <IconWhatsApp size={16} /> Müşteriye haber ver
              </a>
            )}
          </>
        )}
        {!closed && (
          <>
            <label className="form-label" htmlFor="sip-proof-file">{proof ? 'Yeni hâlini gönder' : 'Önizleme görseli'} (en fazla {MAX_PROOF_IMAGES})</label>
            <input
              key={picker}
              id="sip-proof-file"
              className="form-input"
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setPicked(Array.from(e.target.files ?? []).slice(0, MAX_PROOF_IMAGES))}
            />
            {made.length > 0 && (
              <ul className="sip-proof-made">
                {made.map((f) => (
                  <li key={f.name}>
                    <span>{f.name}</span>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setMade((list) => list.filter((x) => x !== f))}>Çıkar</button>
                  </li>
                ))}
              </ul>
            )}
            <label className="form-label" htmlFor="sip-proof-note">Müşteriye not (isteğe bağlı)</label>
            <textarea id="sip-proof-note" className="form-textarea" rows={2} maxLength={MAX_PROOF_TEXT} value={message} onChange={(e) => setMessage(e.target.value)} />
            <div className="sip-actions">
              <button type="button" className="btn btn-primary btn-sm" onClick={submitProof} disabled={busy || files.length === 0}>
                {busy ? 'Gönderiliyor…' : 'Onaya gönder'}
              </button>
            </div>
          </>
        )}
      </section>

      <section className="card sip-card sip-track" id="sip-kargo" aria-labelledby="sip-kargo-baslik">
        <h2 id="sip-kargo-baslik" className="sip-h2">Kargo</h2>
        <label className="form-label" htmlFor="sip-firma">Firma</label>
        <input id="sip-firma" className="form-input" value={ship.carrier} maxLength={60} onChange={(e) => setShip({ ...ship, carrier: e.target.value })} />
        <label className="form-label" htmlFor="sip-takip">Takip numarası</label>
        <input id="sip-takip" className="form-input" value={ship.trackingNo} maxLength={60} onChange={(e) => setShip({ ...ship, trackingNo: e.target.value })} />
        <label className="form-label" htmlFor="sip-url">Takip bağlantısı (isteğe bağlı)</label>
        <input id="sip-url" className="form-input" type="url" placeholder={isPtt(ship.carrier) ? 'PTT için boş bırakın (ptt.gov.tr açılır)' : 'https://'} value={ship.url} maxLength={300} onChange={(e) => setShip({ ...ship, url: e.target.value })} />
        <div className="sip-actions">
          <button type="button" className="btn btn-primary btn-sm" onClick={saveShipping} disabled={busy}>Kargo bilgisini kaydet</button>
          {order.shipping && (
            <>
              <a className="btn btn-secondary btn-sm" href={notifyLink(order, `siparişiniz kargoda. ${order.shipping.carrier} takip no: ${order.shipping.trackingNo}. Takip bilgisi:`)} target="_blank" rel="noopener noreferrer">
                <IconWhatsApp size={16} /> Müşteriye haber ver
              </a>
              <button type="button" className="btn btn-secondary btn-sm" onClick={removeShipping} disabled={busy}>Kaldır</button>
            </>
          )}
        </div>
      </section>
      {dialog}
    </>
  );
}

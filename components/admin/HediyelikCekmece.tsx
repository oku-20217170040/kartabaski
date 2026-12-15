'use client';

import { useEffect, useRef } from 'react';
import { cloudinaryThumb } from '@/lib/format';
import { marginPercent, tl } from '@/lib/hediyelik-panel';

export interface GiftForm {
  id?: string; title: string; description: string; price: string; cost: string; images: string[];
  active: boolean; note: string; supplier: string; supplierUrl: string;
}

export const EMPTY_FORM: GiftForm = { id: undefined, title: '', description: '', price: '', cost: '', images: [], active: true, note: '', supplier: '', supplierUrl: '' };
const digits = (v: string) => v.replace(/\D/g, '').slice(0, 6);

/** Ürün formu: masaüstünde sağdan çekmece, telefonda alttan açılan sayfa. Kaydet düğmesi hep görünür. */
export default function HediyelikCekmece({ form, setForm, busy, dirty, onSave, onClose, onDelete, onImages }: {
  form: GiftForm; setForm: (f: GiftForm) => void; busy: boolean; dirty: boolean;
  onSave: () => void; onClose: () => void; onDelete?: () => void; onImages: (files: File[]) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = () => { if (!dirty || window.confirm('Kaydedilmemiş değişiklikler silinsin mi?')) onClose(); };
  const closeRef = useRef(close);
  closeRef.current = close;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') closeRef.current(); };
    document.addEventListener('keydown', key);
    panel.current?.focus();
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', key); opener?.focus?.(); };
  }, []);

  const margin = marginPercent(Number(form.price), Number(form.cost));
  const profit = Number(form.price) > 0 && Number(form.cost) > 0 ? Number(form.price) - Number(form.cost) : null;
  const set = (patch: Partial<GiftForm>) => setForm({ ...form, ...patch });

  return (
    <div className="hd-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="hd-sheet" role="dialog" aria-modal="true" aria-label={form.id ? 'Ürünü düzenle' : 'Yeni ürün'} ref={panel} tabIndex={-1}>
        <div className="hd-sheet-grip" aria-hidden="true" />
        <header className="hd-sheet-head">
          <h2>{form.id ? 'Ürünü düzenle' : 'Yeni ürün'}</h2>
          <button type="button" className="hd-x" onClick={close} aria-label="Kapat">×</button>
        </header>

        <div className="hd-sheet-body">
          <section className="hd-group">
            <h3>Fotoğraflar <small>ilki kapak olur, en fazla 8</small></h3>
            <ul className="hd-photos">
              {form.images.map((id, i) => (
                <li key={id}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cloudinaryThumb(id)} alt="" />
                  {i === 0 ? <span className="hd-cover">Kapak</span> : (
                    <button type="button" className="hd-mini" onClick={() => set({ images: [id, ...form.images.filter((x) => x !== id)] })}>Kapak yap</button>
                  )}
                  <button type="button" className="hd-rm" aria-label="Fotoğrafı kaldır" onClick={() => set({ images: form.images.filter((x) => x !== id) })}>×</button>
                </li>
              ))}
              {form.images.length < 8 && (
                <li>
                  <label className="hd-add">
                    <span aria-hidden="true">+</span>
                    <span>Fotoğraf ekle</span>
                    <input type="file" accept="image/*" multiple disabled={busy} onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; onImages(files); }} />
                  </label>
                </li>
              )}
            </ul>
          </section>

          <section className="hd-group">
            <h3>Müşterinin gördüğü</h3>
            <label className="hd-field"><span>Ürün adı</span>
              <input className="form-input" maxLength={100} value={form.title} onChange={(e) => set({ title: e.target.value })} />
            </label>
            <label className="hd-field"><span>Açıklama <small>pil, ölçü gibi bilgileri yazın</small></span>
              <textarea className="form-input" rows={4} maxLength={2000} value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </label>
            <label className="hd-field"><span>Satış fiyatı (₺)</span>
              <input className="form-input" inputMode="numeric" value={form.price} onChange={(e) => set({ price: digits(e.target.value) })} />
            </label>
          </section>

          <section className="hd-group hd-private">
            <h3>Yalnız siz görürsünüz</h3>
            <label className="hd-field"><span>Alış maliyeti (₺)</span>
              <input className="form-input" inputMode="numeric" value={form.cost} onChange={(e) => set({ cost: digits(e.target.value) })} />
            </label>
            <p className={margin !== null && margin < 30 ? 'hd-margin is-warn' : 'hd-margin'} aria-live="polite">
              {profit !== null && margin !== null ? <>Birimde kâr <b>{tl(profit)}</b> · kâr payı <b>%{margin}</b></> : 'Alış ve satış yazılınca kâr burada görünür.'}
            </p>
            <label className="hd-field"><span>Alındığı yer</span>
              <input className="form-input" maxLength={100} value={form.supplier} onChange={(e) => set({ supplier: e.target.value })} />
            </label>
            <label className="hd-field"><span>Satıcıdaki ürün bağlantısı</span>
              <input className="form-input" type="url" inputMode="url" maxLength={300} placeholder="https://" value={form.supplierUrl} onChange={(e) => set({ supplierUrl: e.target.value })} />
            </label>
            <label className="hd-field"><span>Tedarik notu <small>ürün kodu, alım şartı</small></span>
              <textarea className="form-input" rows={4} maxLength={1000} value={form.note} onChange={(e) => set({ note: e.target.value })} />
            </label>
          </section>

          <label className="hd-check">
            <input type="checkbox" checked={form.active} onChange={(e) => set({ active: e.target.checked })} />
            <span>Satışta <small>kapalıysa müşteri bu ürünü görmez</small></span>
          </label>
        </div>

        <footer className="hd-sheet-foot">
          {onDelete && <button type="button" className="hd-danger" onClick={onDelete} disabled={busy}>Sil</button>}
          <button type="button" className="btn btn-secondary" onClick={close} disabled={busy}>Vazgeç</button>
          <button type="button" className="btn btn-primary" onClick={onSave} disabled={busy}>{busy ? 'Bekleyin…' : 'Kaydet'}</button>
        </footer>
      </div>
    </div>
  );
}

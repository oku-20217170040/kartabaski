'use client';

import { useEffect, useState } from 'react';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { getFreeOverAction, saveFreeOverAction } from '@/lib/actions-indirim';
import { FREE_SHIPPING_MAX_QTY } from '@/lib/kargo';

/** Ücretsiz kargo eşiği; boş ya da 0 kapatır. */
export default function KargoEsigi() {
  const toast = useToast();
  const [value, setValue] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getFreeOverAction().then((n) => setValue(String(n))).catch((e) => toast.error(errorMessage(e)));
  }, [toast]);

  const save = async () => {
    setBusy(true);
    try {
      const { error } = await saveFreeOverAction(Number(value) || 0);
      if (error) throw new Error(error);
      toast.success(Number(value) ? 'Eşik kaydedildi; sitede geçerli.' : 'Ücretsiz kargo kapatıldı.');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card adm-card-pad adm-indirim-card">
      <h2 className="adm-card-title">Ücretsiz kargo</h2>
      <p className="adm-card-sub">
        İndirimli ürün toplamı bu tutara ulaşan 1–{FREE_SHIPPING_MAX_QTY} adetlik siparişte kargo ücreti alınmaz. 0 yazarsanız kapanır.
      </p>
      <label className="adm-sample">
        <span>Eşik (₺)</span>
        <input className="form-input" inputMode="numeric" value={value ?? ''} disabled={value === null} onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 7))} />
      </label>
      <button type="button" className="btn btn-primary" onClick={save} disabled={value === null || busy}>
        {busy ? 'Kaydediliyor…' : 'Eşiği kaydet'}
      </button>
    </div>
  );
}

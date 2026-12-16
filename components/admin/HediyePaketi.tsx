'use client';

import { useEffect, useState } from 'react';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { getGiftWrapAction, saveGiftWrapAction } from '@/lib/actions-indirim';

/** Sepette ücretsiz hediye paketi seçeneğini açar ya da kapatır. Hediye notu her zaman açıktır. */
export default function HediyePaketi() {
  const toast = useToast();
  const [open, setOpen] = useState<boolean | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getGiftWrapAction().then(setOpen).catch((e) => toast.error(errorMessage(e)));
  }, [toast]);

  const toggle = async () => {
    setBusy(true);
    try {
      await saveGiftWrapAction(!open);
      setOpen(!open);
      toast.success(open ? 'Hediye paketi seçeneği kapatıldı.' : 'Hediye paketi sepette görünüyor.');
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card adm-card-pad adm-indirim-card">
      <h2 className="adm-card-title">Hediye paketi</h2>
      <p className="adm-card-sub">
        Açarsanız sepette “Hediye paketi yapın (ücretsiz)” seçeneği çıkar. Paket malzemeniz hazır olunca açın.
        {open !== null && <> Şu an <b>{open ? 'açık' : 'kapalı'}</b>.</>}
      </p>
      <button type="button" className="btn btn-primary" onClick={toggle} disabled={open === null || busy}>
        {open ? 'Seçeneği kapat' : 'Seçeneği aç'}
      </button>
    </div>
  );
}

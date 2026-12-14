'use client';

import { useCallback, useEffect, useState } from 'react';
import { useToast, errorMessage } from '@/components/admin/Toast';
import { changeStockAction, getStockPageAction, setThresholdAction, untrackAction, type StockPage } from '@/lib/actions-stok';
import StokView, { type StockHandlers } from './StokView';

export default function Page() {
  const toast = useToast();
  const [data, setData] = useState<StockPage | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => getStockPageAction().then(setData).catch((e) => setError(errorMessage(e))), []);
  useEffect(() => { void load(); }, [load]);

  if (error) return <div className="adm-alert" role="alert">{error}</div>;
  if (!data) return <p>Yükleniyor…</p>;

  const run = async (task: () => Promise<unknown>) => {
    try {
      const result = await task();
      await load();
      if ((result as { expenseFailed?: boolean } | undefined)?.expenseFailed) {
        toast.error('Stok kaydedildi ama gider yazılamadı. Muhasebe’den elle ekleyin.');
      } else toast.success('Kaydedildi.');
    } catch (e) {
      toast.error(errorMessage(e));
      throw e;
    }
  };
  const handlers: StockHandlers = {
    change: (input) => run(() => changeStockAction(input)),
    threshold: (id, color, esik) => run(() => setThresholdAction(id, color, esik)),
    untrack: (id, color) => run(() => untrackAction(id, color)),
  };

  return <StokView data={data} handlers={handlers} />;
}

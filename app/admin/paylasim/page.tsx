'use client';

import { useCallback, useEffect, useState } from 'react';
import { getPaylasimPanelAction, type PanelData } from '@/lib/actions-paylasim';
import { useToast, errorMessage } from '@/components/admin/Toast';
import Ekran from '@/components/admin/paylasim/Ekran';
import type { Calistir } from '@/components/admin/paylasim/ortak';
import './paylasim.css';

export default function PaylasimPage() {
  const [data, setData] = useState<PanelData | null>(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const load = useCallback(() => getPaylasimPanelAction().then(setData).catch((e) => toast.error(errorMessage(e, 'Panel yüklenemedi'))), [toast]);
  useEffect(() => { void load(); }, [load]);

  const run: Calistir = async (job, ok) => {
    setBusy(true);
    try {
      const { error } = await job();
      if (error) toast.error(error); else toast.success(ok);
      await load();
    } catch (e) {
      toast.error(errorMessage(e, 'İşlem yapılamadı'));
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <p className="pl-bos">Yükleniyor…</p>;
  return <Ekran data={data} busy={busy} run={run} />;
}

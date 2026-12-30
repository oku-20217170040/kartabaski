'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { getPaylasimPanelAction, ornekYukleAction, type PanelData } from '@/lib/actions-paylasim';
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

  // Sıradaki hikâyelerin 3B örnek baskıları eksikse burada, tarayıcıda çizilip saklanır (biri bir kez denenir).
  const denenen = useRef(new Set<string>());
  const eksik = data?.eksikOrnekler;
  useEffect(() => {
    const sirada = (eksik ?? []).filter((o) => !denenen.current.has(o.kimlik));
    if (!sirada.length) return;
    sirada.forEach((o) => denenen.current.add(o.kimlik));
    void (async () => {
      // Biri hazırlanamazsa öbürleri yine denenir.
      let hata: unknown = null;
      let yuklenen = 0;
      for (const o of sirada) {
        try {
          const { sablonluKupaGorseli } = await import('@/components/mug3d/sablon-gorsel');
          const { error } = await ornekYukleAction(o.kimlik, await sablonluKupaGorseli(o, { w: 660, h: 600 }));
          if (error) throw new Error(error);
          yuklenen += 1;
        } catch (e) {
          hata = e;
        }
      }
      if (hata) toast.error(errorMessage(hata, 'Hikâyenin örnek baskısı hazırlanamadı'));
      if (yuklenen) await load();
    })();
  }, [eksik, load, toast]);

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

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
      try {
        const { sablonluKupaGorseli } = await import('@/components/mug3d/sablon-gorsel');
        for (const o of sirada) {
          const { error } = await ornekYukleAction(o.kimlik, await sablonluKupaGorseli(o, { w: 660, h: 600 }));
          if (error) throw new Error(error);
        }
        await load();
      } catch (e) {
        toast.error(errorMessage(e, 'Hikâyenin örnek baskısı hazırlanamadı'));
      }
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

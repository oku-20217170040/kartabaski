'use client';

import { useEffect, useState } from 'react';
import type { GiftSuggestion } from '@/lib/hediyelik';

let istek: Promise<GiftSuggestion[]> | null = null;

/** Satıştaki hediyelikler. Sayfa önbelleğini bozmamak için tarayıcıda, sayfada bir kez yüklenir. */
export function useHediyeler(): GiftSuggestion[] {
  const [gifts, setGifts] = useState<GiftSuggestion[]>([]);
  useEffect(() => {
    let acik = true;
    istek ??= fetch('/api/hediyelik/oneri')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d) => (d?.gifts ?? []) as GiftSuggestion[])
      .catch(() => { istek = null; return []; });
    void istek.then((g) => { if (acik) setGifts(g); });
    return () => { acik = false; };
  }, []);
  return gifts;
}

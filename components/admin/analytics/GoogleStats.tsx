'use client';

import { useCallback, useEffect, useState } from 'react';
import { getSearchDayAction, getSearchPerformanceAction } from '@/lib/actions-analytics';
import type { SearchDay, SearchPerformance } from '@/lib/search-console';
import GoogleView from './GoogleView';

// Google Search Console verisi: Google aramalarında nasıl göründüğümüz (2-3 gün gecikmeli).
export default function GoogleStats() {
  const [days, setDays] = useState<number>(28);
  const [data, setData] = useState<SearchPerformance | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notConnected, setNotConnected] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (d: number) => {
    setLoading(true);
    const r = await getSearchPerformanceAction(d).catch(() => ({ ok: false as const, error: 'Yüklenemedi' }));
    if (r.ok) { setData(r.data); setError(null); } else { setData(null); setError(r.error); setNotConnected(Boolean('notConnected' in r && r.notConnected)); }
    setLoading(false);
  }, []);
  useEffect(() => { load(days); }, [days, load]);

  const loadDay = useCallback(async (day: string): Promise<SearchDay | string> => {
    const r = await getSearchDayAction(day).catch(() => ({ ok: false as const, error: 'Yüklenemedi' }));
    return r.ok ? r.data : r.error;
  }, []);

  return <GoogleView data={data} days={days} onDays={setDays} onReload={() => load(days)} loading={loading} error={error} notConnected={notConnected} loadDay={loadDay} />;
}

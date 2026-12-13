'use client';

import { useCallback, useEffect, useState } from 'react';
import { getAnalyticsAction, getProductTitlesAction } from '@/lib/actions-analytics';
import type { DailyStats } from '@/lib/analytics-types';
import { errorMessage } from '@/components/admin/Toast';
import SiteView from './SiteView';

export default function SiteStats() {
  const [days, setDays] = useState<number>(30);
  const [raw, setRaw] = useState<DailyStats[]>([]);
  const [titles, setTitles] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => { getProductTitlesAction().then(setTitles).catch(() => {}); }, []);

  // 7 ve 30 günde önceki dönemle karşılaştırmak için iki kat gün okunur (90/365'te okuma kotası için okunmaz)
  const load = useCallback((d: number) => {
    setLoading(true);
    setError('');
    getAnalyticsAction(d <= 30 ? d * 2 : d)
      .then(setRaw)
      .catch((e) => setError(errorMessage(e, 'Veriler yüklenemedi.')))
      .finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(days); }, [days, load]);

  return <SiteView raw={raw} titles={titles} days={days} onDays={setDays} onReload={() => load(days)} loading={loading} error={error} />;
}

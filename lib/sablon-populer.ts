// Son otuz günde en çok seçilen ve sepete giden şablonlar (kişisel veri içermeyen günlük sayaçlardan).
import 'server-only';

import { unstable_cache } from 'next/cache';
import { readDailyStats } from './analytics-server';
import { sumDays } from './analytics-stats';
import { rankTemplates } from './sablon-sira';

// Firestore'u yormamak için altı saatte bir hesaplanır.
const read = unstable_cache(async () => rankTemplates(sumDays(await readDailyStats(30))), ['sablon-populer'], { revalidate: 6 * 3600 });

export const popularTemplates = () => read().catch((e): string[] => {
  console.error('[sablon-populer]', e);
  return [];
});

import { unstable_cache } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { readDailyStats } from '@/lib/analytics-server';
import { sanitizeKey } from '@/lib/analytics-utils';
import { isExcludedDevice } from '@/lib/admin-device';
import { touchViewer, viewerCount } from '@/lib/izleyici';
import { rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';

const SLUG = /^[a-z0-9-]{1,80}$/;
const ID = /^[a-z0-9]{8,40}$/;

/** Son 7 günün gerçek ürün sayfası açılışları. */
const weeklyViews = unstable_cache(async () => {
  const total: Record<string, number> = {};
  for (const day of await readDailyStats(7)) {
    for (const [key, n] of Object.entries(day.prod ?? {})) total[key] = (total[key] ?? 0) + n;
  }
  return total;
}, ['urun-ilgi'], { revalidate: 600 });

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'yok';
  if (!rateLimit(`izleyici:${ip}`, 60, 60 * 1000)) return new NextResponse(null, { status: 429 });
  const body = await req.json().catch(() => null) as { slug?: unknown; id?: unknown } | null;
  const slug = typeof body?.slug === 'string' && SLUG.test(body.slug) ? body.slug : null;
  const id = typeof body?.id === 'string' && ID.test(body.id) ? body.id : null;
  if (!slug || !id) return new NextResponse(null, { status: 400 });
  // Admin cihazı "şu an bakan" sayısına eklenmez
  const now = isExcludedDevice(req.cookies) ? viewerCount(slug) : touchViewer(slug, id);
  const week = await weeklyViews().then((t) => t[sanitizeKey(slug)] ?? 0).catch(() => 0);
  return NextResponse.json({ now, week });
}

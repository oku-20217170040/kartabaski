import { NextRequest, NextResponse } from 'next/server';
import { isTrialKey } from '@/lib/hediyelik-sunucu';
import { TRIAL_COOKIE, TRIAL_DAYS, TRIAL_MARK } from '@/lib/hediyelik-deneme';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

/** Gizli bağlantı: anahtar tutarsa bu tarayıcıya deneme izni verir. */
export async function GET(req: NextRequest, { params }: { params: { anahtar: string } }) {
  if (!(await isTrialKey(params.anahtar))) return new NextResponse('Bulunamadı', { status: 404 });
  // Sunucu vekil arkasında: req.url iç adresi gösterebilir.
  const base = process.env.NODE_ENV === 'production' ? SITE_URL : req.nextUrl.origin;
  const res = NextResponse.redirect(new URL('/deneme', base));
  const common = { path: '/', maxAge: TRIAL_DAYS * 86_400, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production' };
  res.cookies.set(TRIAL_COOKIE, params.anahtar, { ...common, httpOnly: true });
  res.cookies.set(TRIAL_MARK, '1', common);
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}

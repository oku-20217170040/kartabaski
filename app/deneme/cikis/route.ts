import { NextRequest, NextResponse } from 'next/server';
import { TRIAL_COOKIE, TRIAL_MARK } from '@/lib/hediyelik-deneme';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export function GET(req: NextRequest) {
  const res = NextResponse.redirect(new URL('/', process.env.NODE_ENV === 'production' ? SITE_URL : req.nextUrl.origin));
  res.cookies.delete(TRIAL_COOKIE);
  res.cookies.delete(TRIAL_MARK);
  return res;
}

import { NextRequest, NextResponse } from 'next/server';
import { getShare } from '@/lib/paylasim';
import { tooMany } from '../../siparis/respond';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const blocked = tooMany(req, 'paylas-oku', 120, 10 * 60 * 1000);
  if (blocked) return blocked;
  try {
    const share = await getShare(params.token);
    if (!share) return NextResponse.json({ error: 'Paylaşılan tasarım bulunamadı.' }, { status: 404 });
    return NextResponse.json(share, { headers: { 'Cache-Control': 'private, max-age=60', 'X-Robots-Tag': 'noindex' } });
  } catch (error) {
    console.error('[api/paylas/token]', error);
    return NextResponse.json({ error: 'Tasarım açılamadı.' }, { status: 500 });
  }
}

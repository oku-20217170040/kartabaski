import { NextRequest, NextResponse } from 'next/server';
import { sharePhotoId } from '@/lib/paylasim';
import { signedImageUrl } from '@/lib/cloudinary-private';
import { tooMany } from '../../../siparis/respond';

export const dynamic = 'force-dynamic';

/** Paylaşılan tasarımın n. fotoğrafını akıtır. */
export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const blocked = tooMany(req, 'paylas-foto', 300, 10 * 60 * 1000);
  if (blocked) return blocked;
  try {
    const id = await sharePhotoId(params.token, Number(req.nextUrl.searchParams.get('n')));
    if (!id) return NextResponse.json({ error: 'Fotoğraf bulunamadı.' }, { status: 404 });
    const upstream = await fetch(signedImageUrl(id), { cache: 'no-store' });
    const type = upstream.headers.get('content-type') ?? '';
    if (!upstream.ok || !type.startsWith('image/')) return NextResponse.json({ error: 'Fotoğraf alınamadı.' }, { status: 502 });
    return new NextResponse(upstream.body, {
      headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=300', 'X-Robots-Tag': 'noindex' },
    });
  } catch (error) {
    console.error('[api/paylas/foto]', error);
    return NextResponse.json({ error: 'Fotoğraf alınamadı.' }, { status: 500 });
  }
}

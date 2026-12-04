import { NextRequest, NextResponse } from 'next/server';
import { getOrderRequest } from '@/lib/siparis';
import { orderNo, orderPdfIds } from '@/lib/siparis-types';
import { privateDownloadUrl } from '@/lib/cloudinary-private';
import { failure, tooMany } from '../../respond';

export const dynamic = 'force-dynamic';

/** Müşterinin gönderdiği PDF baskı dosyasını, yalnız o siparişe aitse indirir. */
export async function GET(req: NextRequest, { params }: { params: { token: string } }) {
  const blocked = tooMany(req, 'siparis-belge', 120, 10 * 60 * 1000);
  if (blocked) return blocked;
  try {
    const id = req.nextUrl.searchParams.get('id') ?? '';
    const order = await getOrderRequest(params.token);
    const ids = order ? orderPdfIds(order) : [];
    const n = ids.indexOf(id);
    if (!order || n < 0) return NextResponse.json({ error: 'Dosya bulunamadı.' }, { status: 404 });
    const upstream = await fetch(privateDownloadUrl(id), { cache: 'no-store' });
    if (!upstream.ok) return NextResponse.json({ error: 'Dosya alınamadı.' }, { status: 502 });
    return new NextResponse(upstream.body, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="siparis-${orderNo(order)}-${n + 1}.pdf"`,
        'Cache-Control': 'private, no-store',
        'X-Robots-Tag': 'noindex',
      },
    });
  } catch (error) {
    return failure(error);
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { ShareError, createShare } from '@/lib/paylasim';
import { MAX_SHARE_PHOTOS } from '@/lib/paylasim-turleri';
import { MAX_PHOTO_BYTES } from '@/lib/siparis-types';
import { tooLarge, tooMany } from '../siparis/respond';

export const dynamic = 'force-dynamic';

/** Tasarımı paylaşılabilir hale getirir: alan "tasarim" (JSON) ve sırayla "foto" dosyaları. */
export async function POST(req: NextRequest) {
  const blocked = tooMany(req, 'paylas', 20, 10 * 60 * 1000) ?? tooLarge(req, MAX_SHARE_PHOTOS * MAX_PHOTO_BYTES + 512 * 1024);
  if (blocked) return blocked;
  try {
    const form = await req.formData().catch(() => null);
    const raw = form?.get('tasarim');
    if (typeof raw !== 'string' || raw.length > 400_000) return NextResponse.json({ error: 'Tasarım okunamadı.' }, { status: 400 });
    const files = (form?.getAll('foto') ?? []).flatMap((f) => (typeof f === "string" ? [] : [f as Blob]));
    if (files.length > MAX_SHARE_PHOTOS) return NextResponse.json({ error: 'En çok 8 fotoğraf paylaşılabilir.' }, { status: 400 });
    const token = await createShare(JSON.parse(raw), files);
    return NextResponse.json({ token });
  } catch (error) {
    if (error instanceof ShareError) return NextResponse.json({ error: error.message }, { status: error.status });
    if (error instanceof SyntaxError) return NextResponse.json({ error: 'Tasarım okunamadı.' }, { status: 400 });
    console.error('[api/paylas]', error);
    return NextResponse.json({ error: 'Paylaşılamadı. Lütfen tekrar deneyin.' }, { status: 500 });
  }
}

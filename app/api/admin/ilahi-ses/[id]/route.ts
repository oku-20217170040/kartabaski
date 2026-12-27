import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/require-admin';
import { FOLDER_ID_RE } from '@/lib/video/kurgu/muzik';
import { cutMp3 } from '@/lib/video/mp3-kes';

export const dynamic = 'force-dynamic';

const AUDIO_DIR = join(process.cwd(), 'data', 'ilahi-ses');

/** Yalnız yönetici oturumuna ilahi MP3 dosyasını verir (herkese açık değildir). `?bas=&sure=` ile yalnız o bölüm gider. */
export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: 'Oturumunuz sona ermiş, tekrar giriş yapın.' }, { status: 401 });
  }
  const id = params.id;
  // Klasöre sonradan eklenen dosyalar da açılır; ad kuralı klasörün dışına çıkmayı engeller.
  if (!FOLDER_ID_RE.test(id)) {
    return NextResponse.json({ error: 'İlahi bulunamadı.' }, { status: 404 });
  }
  try {
    const data = await readFile(join(AUDIO_DIR, `${id}.mp3`));
    const from = Number(req.nextUrl.searchParams.get('bas')); const seconds = Number(req.nextUrl.searchParams.get('sure'));
    const part = from >= 0 && seconds > 0 && seconds <= 120 ? cutMp3(data, from, seconds) : null;
    const body = part ? Buffer.from(part.bytes) : data;
    return new NextResponse(body, {
      headers: {
        ...(part ? { 'X-Ses-Bas': part.start.toFixed(4) } : {}),
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(body.byteLength),
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Ses dosyası bulunamadı.' }, { status: 404 });
  }
}

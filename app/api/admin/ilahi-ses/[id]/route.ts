import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/require-admin';
import { ILAHILER } from '@/lib/video/ilahiler';

export const dynamic = 'force-dynamic';

const VALID_IDS = new Set(ILAHILER.map((s) => s.id));
const AUDIO_DIR = join(process.cwd(), 'data', 'ilahi-ses');

/** Yalnız yönetici oturumuna ilahi MP3 dosyasını verir (herkese açık değildir). */
export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: 'Oturumunuz sona ermiş, tekrar giriş yapın.' }, { status: 401 });
  }
  const id = params.id;
  if (!VALID_IDS.has(id)) {
    return NextResponse.json({ error: 'İlahi bulunamadı.' }, { status: 404 });
  }
  try {
    const data = await readFile(join(AUDIO_DIR, `${id}.mp3`));
    return new NextResponse(data, {
      headers: {
        'Content-Type': 'audio/mpeg',
        'Content-Length': String(data.byteLength),
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return NextResponse.json({ error: 'Ses dosyası bulunamadı.' }, { status: 404 });
  }
}

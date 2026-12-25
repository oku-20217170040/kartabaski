import { NextRequest, NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/require-admin';
import { allowedHost, isSoundType, soundLink } from '@/lib/video/ses-baglanti';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 25 * 1024 * 1024;
const MAX_HOPS = 5;
const TIMEOUT = 25_000;
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** Yönetici stüdyosunda bağlantıyla müzik ekleme: dosyayı izinli siteden alıp tarayıcıya verir, saklamaz. */
export async function GET(req: NextRequest) {
  if (!(await getAdminSession())) return fail('Oturumunuz sona ermiş, tekrar giriş yapın.', 401);
  const link = soundLink(req.nextUrl.searchParams.get('url') ?? '');
  if (!link.ok) return fail(link.error);
  try {
    const signal = AbortSignal.timeout(TIMEOUT);
    let url = new URL(link.url);
    let res: Response | null = null;
    for (let hop = 0; hop < MAX_HOPS; hop += 1) {
      if (!allowedHost(url)) return fail('Bu bağlantı izin verilmeyen bir siteye gidiyor.');
      res = await fetch(url, { redirect: 'manual', signal, cache: 'no-store', headers: { 'User-Agent': 'Mozilla/5.0 (compatible; muzik-ekle)' } });
      const next = res.status >= 300 && res.status < 400 ? res.headers.get('location') : null;
      if (!next) break;
      await res.body?.cancel();
      url = new URL(next, url);
      res = null;
    }
    if (!res?.ok || !res.body) { await res?.body?.cancel(); return fail('Dosya alınamadı. Bağlantı herkese açık mı?', 502); }
    const type = res.headers.get('content-type');
    if (!isSoundType(type)) { await res.body.cancel(); return fail('Bu bağlantıda ses dosyası yok.', 415); }
    if (Number(res.headers.get('content-length') ?? 0) > MAX_BYTES) { await res.body.cancel(); return fail('Dosya 25 MB’dan küçük olmalı.', 413); }
    const parts: Uint8Array[] = []; let size = 0;
    const reader = res.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) { await reader.cancel(); return fail('Dosya 25 MB’dan küçük olmalı.', 413); }
      parts.push(value);
    }
    return new NextResponse(Buffer.concat(parts), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' } });
  } catch {
    return fail('Dosya zamanında alınamadı, tekrar deneyin.', 504);
  }
}

import { cloudinaryUrl } from '@/lib/format';
import { hikayeOrnegi, hikayeUrl } from '@/lib/paylasim/hikaye';
import { ornekVarMi } from '@/lib/paylasim/ornek';
import { urunSatiri } from '@/lib/paylasim/tur';
import { getCachedProducts } from '@/lib/products-cache';
import { getStandardTiers } from '@/lib/indirim-ayar';
import { parseMediaPath } from '@/lib/tiktok-utils';

/** Hikâye adresi sunucuda kurulur: yalnız ürünün kendi görseli, dışarıdan adres alınmaz. */
async function storySource(productId: string, imageId: string): Promise<string | null> {
  const p = (await getCachedProducts()).find((x) => x.id === productId && x.active !== false);
  if (!p) return null;
  const u = urunSatiri(p, await getStandardTiers());
  if (![...u.images, ...u.colors.flatMap((c) => c.images)].includes(imageId)) return null;
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dwulzfmlu';
  const ornek = hikayeOrnegi(imageId, u);
  return hikayeUrl(cloud, imageId, u, ornek ? await ornekVarMi(cloud, ornek.kimlik) : false);
}

// TikTok fotoğrafı doğrulanmış alan adı önekinden çeker (https://www.kartabaski.com/api/tiktok/media/):
// Cloudinary'deki ürün görselini JPEG olarak aktarır. Yalnızca karta-baski/urunler/ klasörü kabul edilir.
export const dynamic = 'force-dynamic';

export async function GET(_req: Request, { params }: { params: { path: string[] } }) {
  const path = params.path ?? [];
  const story = path[0] === 'hikaye' && path.length > 2;
  const id = parseMediaPath(story ? path.slice(2) : path);
  if (!id) return new Response('Not found', { status: 404 });
  const source = story ? await storySource(path[1], id) : cloudinaryUrl(id, 'f_jpg,q_auto,w_1080,c_limit');
  if (!source) return new Response('Not found', { status: 404 });
  const upstream = await fetch(source, { cache: 'no-store' }).catch(() => null);
  if (!upstream || !upstream.ok) return new Response('Not found', { status: 404 });
  return new Response(upstream.body, {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' },
  });
}

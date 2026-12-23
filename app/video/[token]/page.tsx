import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { videoPosterUrl } from '@/lib/social-video-utils';
import { getVideo } from '@/lib/video-admin';
import { savedVideoUrl } from '@/lib/video/kayitli';
import './video.css';

// Bağlantıyı bilen izler: arama motorlarına kapalı, önbelleğe alınmaz.
export const dynamic = 'force-dynamic';

// Üst bilgi ve sayfa aynı kaydı bir kez okur.
const find = cache(getVideo);

export async function generateMetadata({ params }: { params: { token: string } }): Promise<Metadata> {
  const found = await find(params.token).catch(() => null);
  const description = 'Kupanızın videosunu izleyin ve indirin.';
  return {
    title: 'Kupanızın videosu', description, robots: { index: false, follow: false },
    // WhatsApp önizlemesi
    ...(found ? { openGraph: { title: 'Kupanızın videosu', description, images: [videoPosterUrl(found.video.publicId, 0)] } } : {}),
  };
}

export default async function VideoPage({ params }: { params: { token: string } }) {
  const found = await find(params.token);
  if (!found) notFound();
  const url = savedVideoUrl(found);
  const { width, height } = found.video;
  return (
    <>
      <Navbar />
      <main id="icerik" className="vp">
        <h1>Kupanızın videosu</h1>
        <video src={url} poster={videoPosterUrl(found.video.publicId, 0)} controls playsInline preload="metadata" style={width && height ? { aspectRatio: `${width} / ${height}` } : undefined} />
        <div className="vp-actions">
          <a className="btn btn-primary" href={url.replace('/video/upload/', '/video/upload/fl_attachment/')} download>Videoyu indir</a>
          <Link className="btn btn-secondary" href="/">Siz de kupa tasarlayın</Link>
        </div>
      </main>
      <Footer />
    </>
  );
}

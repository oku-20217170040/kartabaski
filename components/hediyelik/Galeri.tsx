'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { cloudinaryThumb, cloudinaryUrl } from '@/lib/format';

/** Parmakla kaydırılan fotoğraflar; altta küçük resimler. */
export default function Galeri({ title, images }: { title: string; images: string[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const go = (i: number) => track.current?.scrollTo({ left: i * track.current.clientWidth, behavior: 'smooth' });
  return (
    <div className="hediye-galeri">
      <div ref={track} className="hediye-galeri-ray" onScroll={(e) => setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {images.map((id, i) => (
          <div key={id} className="product-card-media">
            <Image src={cloudinaryUrl(id, 'f_auto,q_auto,w_1200,c_limit')} alt={i ? `${title}, ${i + 1}. fotoğraf` : title} fill sizes="(max-width: 900px) 100vw, 620px" priority={i === 0} />
          </div>
        ))}
      </div>
      {images.length > 1 && (
        <div className="hediye-galeri-kucuk">
          {images.map((id, i) => (
            <button key={id} type="button" aria-label={`${i + 1}. fotoğraf`} aria-pressed={i === index} onClick={() => go(i)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cloudinaryThumb(id)} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

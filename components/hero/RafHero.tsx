'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { HeroKupa, heroField } from '@/lib/hero';
import KupaTuvali from './KupaTuvali';
import Siluet from './Siluet';
import { FotoPaneli, KupaKunyesi, YaziAlani, useHeroKupa } from './ortak';

/** Kaydırmalı raf: ortadaki kupa döner, kaydırınca sıradaki gelir; yazı ve fotoğraf üstünde kalır. */
export default function RafHero({ kupalar, start }: { kupalar: HeroKupa[]; start: number }) {
  const hero = useHeroKupa();
  const [active, setActive] = useState(start);
  const track = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const kupa = kupalar[active];
  const { field, onField } = heroField(hero.colorOf(kupa), active);

  const slides = () => Array.from(track.current?.children ?? []) as HTMLElement[];
  const go = (index: number, smooth = true) => {
    const next = Math.max(0, Math.min(kupalar.length - 1, index));
    const box = track.current;
    const el = slides()[next];
    if (!box || !el) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: smooth && !calm ? 'smooth' : 'auto' });
  };

  // Açılışta ve genişlik değişince (yan çevirme, sıfır genişlikte açılan sekme) seçili kupa ortada kalsın.
  const current = useRef(start);
  current.current = active;
  useEffect(() => {
    let width = 0;
    const watch = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === width) return;
      width = entry.contentRect.width;
      if (width) go(current.current, false);
    });
    watch.observe(track.current!);
    return () => watch.disconnect();
    // `go` yalnız başvuruları okur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Silüet şeridinde seçili kupa görünür kalsın (sayfayı kaydırmadan).
  useEffect(() => {
    const box = strip.current;
    const el = box?.children[active] as HTMLElement | undefined;
    if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [active]);

  const onScroll = () => {
    const box = track.current!;
    if (!box.clientWidth) return;
    const centre = box.scrollLeft + box.clientWidth / 2;
    let best = 0;
    let distance = Infinity;
    slides().forEach((el, i) => {
      const d = Math.abs(el.offsetLeft + el.offsetWidth / 2 - centre);
      if (d < distance) { distance = d; best = i; }
    });
    if (best === active) return;
    setActive(best);
    hero.setLoad(true);
    hero.count('cevir');
  };

  return (
    <section className="vitrin hro hro-raf" aria-labelledby="vitrin-baslik" style={{ ['--field' as string]: field, ['--on-field' as string]: onField }}>
      <div className="wrap hro-raf-ust">
        <h1 id="vitrin-baslik" className="hro-baslik">Kupanızı seçin, adınızı yazın</h1>
        <YaziAlani hero={hero} />
      </div>

      <div className="hro-raf-sahne">
        <button type="button" className="hro-ok is-geri" aria-label="Önceki kupa" onClick={() => go(active - 1)} disabled={active === 0}><ArrowRightIcon size={22} /></button>
        <div className="hro-ray" ref={track} onScroll={onScroll} onPointerDown={() => hero.setLoad(true)}>
          {kupalar.map((k, i) => (
            <div key={k.slug} className={`hro-kare${i === active ? ' is-orta' : ''}`} onClick={() => { if (i !== active) go(i); }}>
              {Math.abs(i - active) <= 2 && (
                <KupaTuvali model={k.model} color={hero.colorOf(k)} print={hero.print} live={i === active} hold={hero.typing || Boolean(hero.panel)} load={hero.load} />
              )}
            </div>
          ))}
        </div>
        <button type="button" className="hro-ok" aria-label="Sonraki kupa" onClick={() => go(active + 1)} disabled={active === kupalar.length - 1}><ArrowRightIcon size={22} /></button>
      </div>

      <div className="hro-serit" ref={strip} role="radiogroup" aria-label="Kupalar, küçükten büyüğe">
        {kupalar.map((k, i) => (
          <button key={k.slug} type="button" role="radio" aria-checked={i === active} aria-label={k.title} title={k.title} onClick={() => go(i)}>
            <Siluet model={k.model} scale={2.6} />
          </button>
        ))}
      </div>

      <div className="wrap">
        <KupaKunyesi hero={hero} kupa={kupa} field={field} />
      </div>
      <FotoPaneli hero={hero} kupa={kupa} field={field} onField={onField} />
    </section>
  );
}

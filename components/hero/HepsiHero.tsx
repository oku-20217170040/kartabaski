'use client';

import { useState } from 'react';
import { HeroKupa, heroField } from '@/lib/hero';
import KupaTuvali from './KupaTuvali';
import { FotoPaneli, KupaKunyesi, YaziAlani, useHeroKupa } from './ortak';

/** Tek isim, bütün kupalar: yazılan yazı hepsinde aynı anda belirir; dokunulan kupa sipariş edilir. */
export default function HepsiHero({ kupalar, start }: { kupalar: HeroKupa[]; start: number }) {
  const hero = useHeroKupa();
  const [chosen, setChosen] = useState(start);
  const kupa = kupalar[chosen];
  const { field, onField } = heroField(hero.colorOf(kupa), chosen);

  return (
    <section className="vitrin hro hro-hepsi" aria-labelledby="vitrin-baslik" style={{ ['--field' as string]: field, ['--on-field' as string]: onField }}>
      <div className="wrap hro-hepsi-grid">
        <div className="hro-hepsi-ust">
          <h1 id="vitrin-baslik" className="hro-baslik">Adınız her kupada</h1>
          <YaziAlani hero={hero} />
        </div>
        <div className="hro-duvar" role="radiogroup" aria-label="Kupalar">
          {kupalar.map((k, i) => (
            <button key={k.slug} type="button" role="radio" aria-checked={i === chosen} aria-label={`${k.title}, ${k.price}`} title={k.title} onClick={() => { setChosen(i); hero.setLoad(true); hero.count('cevir'); }}>
              <KupaTuvali model={k.model} color={hero.colorOf(k)} print={hero.print} load={hero.load} />
            </button>
          ))}
        </div>
        <KupaKunyesi hero={hero} kupa={kupa} field={field} />
      </div>
      <FotoPaneli hero={hero} kupa={kupa} field={field} onField={onField} />
    </section>
  );
}

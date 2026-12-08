'use client';

import { useState } from 'react';
import { HeroKupa, heroField } from '@/lib/hero';
import { MUG_MODELS, realFrameCm } from '@/lib/mug3d';
import { silhouette } from '@/lib/siluet';
import KupaTuvali from './KupaTuvali';
import { FotoPaneli, KupaKunyesi, YaziAlani, useHeroKupa } from './ortak';

/** Gerçek boy sırası: bütün kupalar aynı santimetre ölçeğinde; dokunulan öne çıkar. */
export default function BoyHero({ kupalar }: { kupalar: HeroKupa[] }) {
  const hero = useHeroKupa();
  const [chosen, setChosen] = useState<number | null>(null);
  const kupa = chosen === null ? null : kupalar[chosen];
  const { field, onField } = heroField(kupa ? hero.colorOf(kupa) : 'Mavi', chosen ?? 0);

  return (
    <section className="vitrin hro hro-boy" aria-labelledby="vitrin-baslik" style={{ ['--field' as string]: field, ['--on-field' as string]: onField }}>
      <div className="wrap hro-boy-ust">
        <h1 id="vitrin-baslik" className="hro-baslik">Hangi boy sizin?</h1>
        {!kupa && <p className="hro-alt-baslik">Kupalar gerçek oranlarıyla yan yana. Birine dokunun.</p>}
      </div>

      {kupa ? (
        <div className="wrap hro-one">
          <div className="hro-one-sahne">
            <KupaTuvali key={kupa.slug} model={kupa.model} color={hero.colorOf(kupa)} print={hero.print} live hold={hero.typing || Boolean(hero.panel)} load={hero.load} />
          </div>
          <div className="hro-one-form">
            <button type="button" className="vitrin-tool" onClick={() => setChosen(null)}>← Bütün boylar</button>
            <YaziAlani hero={hero} />
            <KupaKunyesi hero={hero} kupa={kupa} />
          </div>
        </div>
      ) : (
        <ul className="wrap hro-boylar">
          {kupalar.map((k, i) => {
            const size = MUG_MODELS[k.model].size;
            const width = silhouette(MUG_MODELS[k.model]).width + 1;
            return (
              <li key={k.slug} style={{ ['--en' as string]: width.toFixed(1), ['--kadraj' as string]: realFrameCm(MUG_MODELS[k.model]).toFixed(1) }}>
                <button type="button" onClick={() => { setChosen(i); hero.setLoad(true); hero.count('cevir'); }} aria-label={`${k.title}${size ? `, ${size.height} cm` : ''}, ${k.price}`} title={k.title}>
                  <KupaTuvali model={k.model} color={hero.colorOf(k)} print={hero.print} frame="real" load={hero.load} />
                  <small>{size ? `${size.height.toLocaleString('tr-TR')} cm` : ' '}</small>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {kupa && <FotoPaneli hero={hero} kupa={kupa} field={field} onField={onField} />}
    </section>
  );
}

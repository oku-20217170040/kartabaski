'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Side } from '@/lib/tasarim/belge';
import type { Assets } from '@/lib/tasarim/ciz';
import { sampleSources } from '@/lib/tasarim/sablon/ornek-foto';
import { TEMPLATES, TEMPLATE_GROUPS, Template, previewLayers, searchTemplates, templatesIn } from '@/lib/tasarim/sablonlar';
import { shapeUrl } from '@/lib/tasarim/susler';
import { useAssets } from '@/lib/tasarim/use-varliklar';
import type { PhotoSource } from '@/lib/tasarim/varliklar';
import Kucuk, { useThumbSources } from '../Kucuk';
import { IBack } from '../ikonlar';
import { useInView } from '../use-in-view';

const PAGE = 24;
const ROW = 8;

interface Thumb { side: Side; assets: Assets; typed: string; width: number; height: number; background: string }

/** Yalnız ekrandaki kartın tuvali vardır: yüzlerce şablon belleği ve işlemciyi yormaz. */
function Card({ template, side, assets, typed, width, height, background, onPick }: Thumb & { template: Template; onPick: (t: Template) => void }) {
  const [ref, seen] = useInView<HTMLButtonElement>(false);
  const layers = useMemo(() => (seen ? previewLayers(side.layers, template, typed) : []), [seen, side.layers, template, typed]);
  return (
    <button ref={ref} type="button" className="std-card" aria-label={template.ad} title={template.ad} onClick={() => onPick(template)}>
      {seen
        ? <Kucuk layers={layers} assets={assets} background={background} width={width} height={height} />
        : <span className="std-card-space" style={{ aspectRatio: `${width} / ${height}` }} />}
    </button>
  );
}

interface Props {
  side: Side;
  sources: PhotoSource[];
  sheet: { width: number; height: number };
  background: string;
  /** Müşterinin yazdığı isim; şablonlar bununla görünür. */
  name: string;
  onName: (value: string) => void;
  onPick: (template: Template) => void;
}

/** Şablon galerisi: ana görünümde her grubun şeridi; grup ya da arama seçilince ızgara. */
export default function SablonPaneli({ side, sources, sheet, background, name, onName, onPick }: Props) {
  const [group, setGroup] = useState('');
  const [query, setQuery] = useState('');
  const [count, setCount] = useState(PAGE);
  const [more, seenMore] = useInView<HTMLButtonElement>(false);
  const top = useRef<HTMLDivElement>(null);
  const groups = useRef<HTMLDivElement>(null);
  // Fare tekerleği grup şeridini yana kaydırır.
  useEffect(() => {
    const row = groups.current;
    if (!row) return;
    const wheel = (e: WheelEvent) => {
      const next = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, row.scrollLeft + e.deltaY));
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || next === row.scrollLeft) return;
      e.preventDefault();
      row.scrollLeft = next;
    };
    row.addEventListener('wheel', wheel, { passive: false });
    return () => row.removeEventListener('wheel', wheel);
  }, []);
  // Her tuş vuruşunda bütün küçük resimler yeniden çizilmesin.
  const [typed, setTyped] = useState(name);
  useEffect(() => {
    const timer = setTimeout(() => setTyped(name), 350);
    return () => clearTimeout(timer);
  }, [name]);

  const small = useThumbSources(sources);
  const all = [...small, ...sampleSources(side.photos.length)];
  // Kartlar çizerken gerekeni kendisi ister; ortak depo hazır olunca yeniden çizdirir.
  const { assets } = useAssets(undefined, all);
  const width = 240;
  const thumb: Thumb = { side, assets, typed, background, width, height: Math.round((width * sheet.height) / sheet.width) };

  const list = useMemo(() => {
    if (query.trim()) return searchTemplates(query);
    return group ? templatesIn(group) : null;
  }, [group, query]);

  useEffect(() => {
    setCount(PAGE);
    top.current?.scrollIntoView({ block: 'nearest' });
  }, [group, query]);
  useEffect(() => {
    groups.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [group]);
  useEffect(() => { if (seenMore) setCount((c) => c + PAGE); }, [seenMore]);

  return (
    <>
      <div className="std-find">
        <input
          type="search" className="std-input" value={query} autoComplete="off" aria-label="Şablon arayın"
          placeholder={`${TEMPLATES.length} şablonda ara`} onChange={(e) => { setQuery(e.target.value); setGroup(''); }}
        />
        <input
          className="std-input std-name" value={name} maxLength={40} autoComplete="off" aria-label="İsminiz (şablonlarda görünür)"
          placeholder="İsim: Elif & Can" onChange={(e) => onName(e.target.value)}
        />
        <div ref={groups} className="std-groups" role="group" aria-label="Şablon grubu">
          {group && (
            <button type="button" className="std-group" onClick={() => setGroup('')}><IBack size={28} />Hepsi</button>
          )}
          {TEMPLATE_GROUPS.map((g) => (
            <button key={g.ad} type="button" className="std-group" aria-pressed={group === g.ad} onClick={() => { setQuery(''); setGroup(group === g.ad ? '' : g.ad); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shapeUrl('fl', g.ikon)} alt="" width={28} height={28} loading="lazy" />
              {g.ad}
            </button>
          ))}
        </div>
      </div>
      <div ref={top} />
      {list ? (
        <>
          <h3 className="std-sub" role="status">{group || 'Arama'} <b>· {list.length} şablon</b></h3>
          {!list.length && <p className="std-empty">Bu aramayla şablon yok. Başka bir sözcük deneyin.</p>}
          <div className="std-cards">
            {list.slice(0, count).map((t) => <Card key={t.id} template={t} {...thumb} onPick={onPick} />)}
          </div>
          {count < list.length && (
            <button ref={more} type="button" className="std-more" onClick={() => setCount(count + PAGE)}>Daha fazla</button>
          )}
        </>
      ) : TEMPLATE_GROUPS.map((g) => {
        const items = templatesIn(g.ad);
        return (
          <section key={g.ad} className="std-shelf" aria-label={g.ad}>
            <div className="std-shelf-head">
              <h3>{g.ad}</h3>
              <button type="button" onClick={() => setGroup(g.ad)}>Tümü ({items.length})</button>
            </div>
            <div className="std-strip">
              {items.slice(0, ROW).map((t) => <Card key={t.id} template={t} {...thumb} onPick={onPick} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { READY_GROUP, ReadyTemplate, readyAsTemplate } from '@/lib/hazir-tasarim-turleri';
import type { Side } from '@/lib/tasarim/belge';
import type { Assets } from '@/lib/tasarim/ciz';
import { sampleSources } from '@/lib/tasarim/sablon/ornek-foto';
import { TEMPLATE_GROUPS, Template, groupSlug, previewLayers, searchTemplates, templateById, templatesIn } from '@/lib/tasarim/sablonlar';
import { shapeUrl } from '@/lib/tasarim/susler';
import { useAssets } from '@/lib/tasarim/use-varliklar';
import { plain } from '@/lib/tasarim/yazi-tipleri';
import type { PhotoSource } from '@/lib/tasarim/varliklar';
import Kucuk, { useThumbSources } from '../Kucuk';
import { IBack } from '../ikonlar';
import { useInView } from '../use-in-view';
import HazirKart from './HazirKart';

const PAGE = 24;
const ROW = 8;
/** Yönetim panelinden eklenenlerin grubu: görseller, şablonlar ve hazır fotoğraflar. */
const READY = READY_GROUP;
const KIND_TITLES: [ReadyTemplate['kind'], string][] = [['sablon', 'Şablonlar'], ['gorsel', 'Tasarımlar'], ['foto', 'Fotoğraflar']];
/** Son günlerde en çok seçilenler. */
const POPULAR = 'Popüler';
/** Bu sayıdan az veri varsa "Popüler" gösterilmez. */
const POPULAR_MIN = 6;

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
  designs: ReadyTemplate[];
  onDesign: (design: ReadyTemplate) => void;
  popular: string[];
  startGroup?: string;
}

/** Şablon galerisi: ana görünümde her grubun şeridi; grup ya da arama seçilince ızgara. */
export default function SablonPaneli({ side, sources, sheet, background, name, onName, onPick, designs, onDesign, popular, startGroup }: Props) {
  const [group, setGroup] = useState(() => TEMPLATE_GROUPS.find((g) => groupSlug(g.ad) === startGroup)?.ad ?? '');
  const liked = useMemo(() => popular.flatMap((id) => templateById(id) ?? []), [popular]);
  const inGroup = (name: string) => (name === POPULAR ? liked : templatesIn(name));
  const [query, setQuery] = useState('');
  /** Masaüstünde ilk iki sıra başlık görünür, kalanı düğmeyle açılır. */
  const [allGroups, setAllGroups] = useState(false);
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
    if (group === READY) return [];
    return group ? inGroup(group) : null;
    // `inGroup` yalnız `liked` değişince farklı sonuç verir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, query, liked]);
  /** Aramaya ya da gruba uyan hazır tasarımlar. */
  const ready = useMemo(() => {
    if (!query.trim()) return group === READY ? designs : [];
    const words = plain(query).split(/\s+/).filter(Boolean);
    return designs.filter((d) => words.every((w) => plain(`${d.name} ${d.category}`).includes(w)));
  }, [group, query, designs]);
  /** Yönetimden kaydedilen düzenler katalog şablonu gibi çizilir. */
  const layouts = useMemo(() => new Map(designs.filter((d) => d.kind === 'sablon').map((d) => [d.id, readyAsTemplate(d)])), [designs]);
  const card = (d: ReadyTemplate) => {
    const layout = layouts.get(d.id);
    return layout
      ? <Card key={d.id} template={layout} {...thumb} onPick={() => onDesign(d)} />
      : <HazirKart key={d.id} design={d} sheet={sheet} background={background} onPick={onDesign} />;
  };
  const chips = [
    ...(designs.length ? [{ ad: READY, ikon: 'framed-picture' }] : []),
    ...(liked.length >= POPULAR_MIN ? [{ ad: POPULAR, ikon: 'trophy' }] : []),
    ...TEMPLATE_GROUPS,
  ];

  const first = useRef(true);
  useEffect(() => {
    // Açılışta sayfa kaymasın; yalnız grup ya da arama değişince başa dönülür.
    if (first.current) { first.current = false; return; }
    setCount(PAGE);
    top.current?.scrollIntoView({ block: 'nearest' });
  }, [group, query]);
  useEffect(() => {
    if (!group) return;
    groups.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [group]);
  useEffect(() => { if (seenMore) setCount((c) => c + PAGE); }, [seenMore]);

  return (
    <>
      <div className="std-find">
        <input
          type="search" className="std-input" value={query} autoComplete="off" aria-label="Şablon arayın"
          placeholder="Şablon ara" onChange={(e) => { setQuery(e.target.value); setGroup(''); }}
        />
        <input
          className="std-input std-name" value={name} maxLength={40} autoComplete="off" aria-label="İsminiz (şablonlarda görünür)"
          placeholder="İsim: Elif & Can" onChange={(e) => onName(e.target.value)}
        />
        <div ref={groups} className={`std-groups${allGroups ? ' is-all' : ''}`} role="group" aria-label="Şablon grubu">
          {group && (
            <button type="button" className="std-group" onClick={() => setGroup('')}><IBack size={28} />Hepsi</button>
          )}
          {chips.map((g) => (
            <button key={g.ad} type="button" className="std-group" aria-pressed={group === g.ad} onClick={() => { setQuery(''); setGroup(group === g.ad ? '' : g.ad); }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={shapeUrl('fl', g.ikon)} alt="" width={28} height={28} loading="lazy" />
              {g.ad}
            </button>
          ))}
        </div>
        <button type="button" className="std-groups-more" aria-expanded={allGroups} onClick={() => setAllGroups(!allGroups)}>{allGroups ? 'Daha az başlık' : `Bütün başlıklar (${chips.length})`}</button>
      </div>
      <div ref={top} />
      {list ? (
        <>
          <h3 className="std-sub" role="status">{group || 'Arama'} <b>· {list.length + ready.length} şablon</b></h3>
          {!list.length && !ready.length && <p className="std-empty">Bu aramayla şablon yok. Başka bir sözcük deneyin.</p>}
          {group === READY ? KIND_TITLES.map(([kind, title]) => {
            const items = ready.filter((d) => d.kind === kind);
            if (!items.length) return null;
            const categories = Array.from(new Set(items.map((d) => d.category)));
            return (
              <section key={kind} className="std-shelf" aria-label={title}>
                <h4 className="std-sub">{title} <b>· {items.length}</b></h4>
                {categories.length > 1 ? categories.map((c) => (
                  <div key={c}>
                    <p className="std-empty">{c}</p>
                    <div className="std-cards">{items.filter((d) => d.category === c).map(card)}</div>
                  </div>
                )) : <div className="std-cards">{items.map(card)}</div>}
              </section>
            );
          }) : ready.length > 0 && <div className="std-cards">{ready.map(card)}</div>}
          <div className="std-cards">
            {list.slice(0, count).map((t) => <Card key={t.id} template={t} {...thumb} onPick={onPick} />)}
          </div>
          {count < list.length && (
            <button ref={more} type="button" className="std-more" onClick={() => setCount(count + PAGE)}>Daha fazla</button>
          )}
        </>
      ) : chips.map((g) => {
        const items = g.ad === READY ? [] : inGroup(g.ad);
        return (
          <section key={g.ad} className="std-shelf" aria-label={g.ad}>
            <div className="std-shelf-head">
              <h3>{g.ad}</h3>
              <button type="button" onClick={() => setGroup(g.ad)}>Tümü ({g.ad === READY ? designs.length : items.length})</button>
            </div>
            <div className="std-strip">
              {g.ad === READY
                ? designs.slice(0, ROW).map(card)
                : items.slice(0, ROW).map((t) => <Card key={t.id} template={t} {...thumb} onPick={onPick} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}

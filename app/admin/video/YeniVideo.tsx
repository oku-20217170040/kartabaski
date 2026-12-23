'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import VideoStudyosu from '@/components/video/VideoLazy';
import Mug3D from '@/components/mug3d/Mug3DLazy';
import { errorMessage } from '@/components/admin/Toast';
import { IconCamera, IconSearch, IconSparkles, IconUpload, IconVideo } from '@/components/admin/icons';
import { OrderDesign, VideoMug, VideoPageData, listOrderDesignsAction } from '@/lib/actions-video';
import { newId } from '@/lib/cart-files';
import type { SideId } from '@/lib/design-sides';
import { MAX_LINE_PHOTOS, lineFiles, orderImageUrl } from '@/lib/siparis-types';
import { cloudinaryThumb, displayTitle } from '@/lib/format';
import type { ReadyTemplate } from '@/lib/hazir-tasarim-turleri';
import { readyAsTemplate } from '@/lib/hazir-tasarim-turleri';
import { MUG_MODELS, mugModelFor, mugPalette, printSize, swatchColor } from '@/lib/mug3d';
import { INKS } from '@/lib/tasarim/palet';
import { Side, addPhotos, applyReady, emptySide, insertPhotoLayer, isEmptySide } from '@/lib/tasarim/belge';
import { photoLayer, textLayer } from '@/lib/tasarim/model';
import { useSide } from '@/lib/tasarim/use-yuz';
import { useOrderDesign } from '../siparisler/[token]/useOrderDesign';

const FIRST_DESIGNS = 11;
const low = (s: string) => s.toLocaleLowerCase('tr-TR');
const keyOf = (d: OrderDesign) => `${d.token}-${d.line}`;

/** Satırın küçük resmi: müşterinin önizlemesi, yoksa fotoğrafı, yoksa hazır desen. */
function thumbOf({ item, token, gone }: OrderDesign): string | null {
  const id = item.preview ?? lineFiles(item)[0];
  if (id && !gone) return orderImageUrl(token, id, 240);
  const ready = item.ready?.image ?? item.back?.ready?.image;
  return ready ? cloudinaryThumb(ready) : null;
}

export default function YeniVideo({ data, onSaved }: { data: VideoPageData; onSaved: () => void }) {
  const [from, setFrom] = useState<'siparis' | 'kendi'>('siparis');
  const [slug, setSlug] = useState((data.mugs.find((m) => m.model === 'latte') ?? data.mugs[0])?.slug ?? '');
  const [color, setColor] = useState('');
  const [view, setView] = useState<SideId>('front');
  const [changing, setChanging] = useState(false);
  const [open, setOpen] = useState<'oto' | 'elle' | null>(null);
  const top = useRef<HTMLElement>(null);

  const [chosen, setChosen] = useState<OrderDesign | null>(null);
  const order = useOrderDesign(chosen?.token ?? '', chosen?.item ?? null, true);

  const [side, setSide] = useState<Side>(emptySide);
  const [picked, setPicked] = useState('');
  const [all, setAll] = useState(false);

  // Siparişteki kupa artık satışta değilse kendi adıyla listeye katılır.
  const mugs = useMemo<VideoMug[]>(() => {
    if (!chosen || data.mugs.some((m) => m.slug === chosen.item.slug)) return data.mugs;
    const { item } = chosen;
    return [{ slug: item.slug, title: displayTitle(item.title), model: mugModelFor(item.title)!.id, colors: item.color ? [item.color] : [], image: '' }, ...data.mugs];
  }, [data.mugs, chosen]);
  const mug = mugs.find((m) => m.slug === slug) ?? mugs[0];
  const model = MUG_MODELS[mug?.model ?? 'luks'];
  const sheet = useMemo(() => printSize(model, 900), [model]);
  const own = useSide(side, sheet, model);
  const shown = !mug ? undefined : mug.colors.includes(color) || (from === 'siparis' && chosen && mug.slug === chosen.item.slug && color === chosen.item.color) ? color : mug.colors[0];
  const palette = useMemo(() => mugPalette(model, shown), [model, shown]);
  if (!mug) return <p>Satışta kupa bulunamadı.</p>;

  const isOrder = from === 'siparis';
  const has = isOrder ? Boolean(chosen) && order.has : !isEmptySide(side);
  const loading = isOrder ? Boolean(chosen) && order.loading : own.loading;
  const front = isOrder ? order.front : own.content;
  const back = isOrder && chosen ? order.back : null;

  const choose = (d: OrderDesign) => {
    setChosen(d); setSlug(d.item.slug); setColor(d.item.color ?? ''); setView('front');
    // Telefonda önizleme listenin üstünde açılır; seçimin sonucu görünsün.
    if (window.matchMedia('(max-width: 860px)').matches) requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }));
  };
  const pick = (d: ReadyTemplate) => {
    setPicked(d.id);
    const ready = { id: d.id, name: d.name, image: d.image };
    if (d.kind === 'sablon') setSide({ layers: readyAsTemplate(d).make({} as never) as Side['layers'], photos: [], ready: d.image ? ready : undefined });
    else setSide(applyReady(emptySide(), ready));
  };
  const upload = (files: FileList | null) => {
    const photos = Array.from(files ?? []).slice(0, MAX_LINE_PHOTOS).map((blob) => ({ uid: newId(), blob, url: URL.createObjectURL(blob) }));
    if (!photos.length) return;
    setPicked('foto');
    setSide(photos.length === 1 ? { photos, layers: insertPhotoLayer([], photoLayer(0)) } : addPhotos(emptySide(), photos, sheet));
  };
  const text = side.layers.find((l) => l.kind === 'text' && l.id === 'vs-yazi');
  const write = (value: string) => setSide((s) => {
    const rest = s.layers.filter((l) => l.id !== 'vs-yazi');
    const only = !rest.length;
    return { ...s, layers: value ? [...rest, textLayer({ id: 'vs-yazi', text: value, font: 'pacifico', color: INKS.find((i) => i.ad === 'Mavi')!.hex, s: only ? 0.34 : 0.2, y: only ? 0.5 : 0.86 })] : rest };
  });
  const hint = isOrder
    ? !chosen ? 'Listeden bir müşteri tasarımı seçin.' : loading ? (order.fromPdf ? 'PDF kupaya giydiriliyor…' : 'Tasarım yükleniyor…') : order.error || (has ? '' : 'Bu siparişte hazır tasarım yok; bir görsel seçin.')
    : has ? '' : 'Fotoğraf yükleyin, hazır bir tasarım seçin ya da yazı yazın.';

  return (
    <section ref={top} className={`card adm-card-pad vs-new has-savebar${isOrder && !chosen ? ' is-empty' : ''}`} aria-label="Yeni video">
      <div className="vs-pick">
        <div className="adm-seg" role="group" aria-label="Tasarımın kaynağı">
          <button type="button" aria-pressed={isOrder} onClick={() => setFrom('siparis')}>Müşteri tasarımları</button>
          <button type="button" aria-pressed={!isOrder} onClick={() => setFrom('kendi')}>Kendi tasarımım</button>
        </div>
        {isOrder ? <Siparisler selected={chosen} onPick={choose} /> : (
          <>
            <label className="form-group"><span className="form-label">Kupadaki yazı</span>
              <input className="form-input" maxLength={60} value={text?.kind === 'text' ? text.text : ''} placeholder="Ör. Zeynep" onChange={(e) => write(e.target.value)} />
            </label>
            <div className="vs-grid" role="group" aria-label="Tasarım">
              <label className={picked === 'foto' ? 'is-on' : undefined}>
                <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { upload(e.target.files); e.target.value = ''; }} />
                {picked === 'foto' && side.photos[0] ? <img src={side.photos[0].url} alt="" /> : <IconUpload size={28} />}
                <span>Fotoğraf yükle</span>
              </label>
              {(all ? data.designs : data.designs.slice(0, FIRST_DESIGNS)).map((d) => (
                <button key={d.id} type="button" aria-pressed={picked === d.id} onClick={() => pick(d)}>
                  {d.image ? <img src={cloudinaryThumb(d.image)} alt="" loading="lazy" /> : <IconSparkles size={28} />}
                  <span>{d.name}</span>
                </button>
              ))}
            </div>
            {!all && data.designs.length > FIRST_DESIGNS && <button type="button" className="btn btn-secondary" onClick={() => setAll(true)}>Bütün hazır tasarımlar ({data.designs.length})</button>}
            <p className="adm-card-sub">Daha ayrıntılı tasarım için <Link href={`/tasarla/${mug.slug}`} target="_blank">tasarım ekranını açın</Link>; oradaki Video düğmesi size bu stüdyoyu açar.</p>
          </>
        )}
      </div>

      <div className="vs-side">
        <div className="vs-preview">
          {open ? null : (
            <Mug3D
              compact model={model} colors={palette} label={mug.title}
              {...(has ? front : { text: '', font: 'duz' as const, photo: null })}
              back={has && back ? back : undefined} view={view} onView={has && back ? setView : undefined}
            />
          )}
        </div>
        {hint && <p className="vs-hint" role="status">{hint}</p>}
        {isOrder && chosen && order.canRetry && <button type="button" className="btn btn-secondary vs-file" onClick={order.retry}>Yeniden dene</button>}
        {isOrder && chosen && !loading && !has && (
          <label className="btn btn-secondary vs-file"><IconUpload size={18} /> Görsel seç
            <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void order.pick(e.target.files); e.target.value = ''; }} />
          </label>
        )}
        <div className="vs-mug">
          <b>{mug.title}</b>
          <button type="button" className="btn btn-secondary btn-sm" aria-expanded={changing} onClick={() => setChanging((v) => !v)}>{changing ? 'Kapat' : 'Kupayı değiştir'}</button>
        </div>
        {changing && (
          <div className="vs-grid is-mugs" role="group" aria-label="Kupa">
            {mugs.map((m) => (
              <button key={m.slug} type="button" aria-pressed={m.slug === mug.slug} onClick={() => { setSlug(m.slug); setChanging(false); }}>
                {m.image ? <img src={cloudinaryThumb(m.image)} alt="" loading="lazy" /> : <IconCamera size={28} />}
                <span>{m.title}</span>
              </button>
            ))}
          </div>
        )}
        {mug.colors.length > 1 && (
          <div className="vs-colors" role="group" aria-label="Renk">
            {mug.colors.map((c) => <button key={c} type="button" aria-label={c} title={c} aria-pressed={c === shown} onClick={() => setColor(c)}><i style={{ background: swatchColor(model, c) }} /></button>)}
          </div>
        )}
        <div className="vs-go adm-savebar is-pair">
          <button type="button" className="btn btn-primary" disabled={!has || loading} onClick={() => setOpen('oto')}><IconSparkles size={20} /> Oto video</button>
          <button type="button" className="btn btn-secondary" disabled={!has || loading} onClick={() => setOpen('elle')}><IconVideo size={20} /> Kendim yapayım</button>
        </div>
        {isOrder && chosen && <p className="adm-card-sub">Video bitince WhatsApp mesajı {chosen.name || 'müşteri'} için hazır gelir. <Link href={`/admin/siparisler/${chosen.token}`}>Siparişi aç</Link></p>}
      </div>

      {open && (
        <VideoStudyosu
          mod="yonetici" auto={open === 'oto'} title={mug.title} onSaved={onSaved} onClose={() => setOpen(null)}
          phone={isOrder ? chosen?.phone : undefined} order={isOrder ? chosen?.token : undefined}
          source={{ model, color: shown, colors: mug.colors, front, back }}
        />
      )}
    </section>
  );
}

/** Son siparişlerdeki tasarımlar: küçük resimle seçilir, eskiler istenince gelir. */
function Siparisler({ selected, onPick }: { selected: OrderDesign | null; onPick: (d: OrderDesign) => void }) {
  const [list, setList] = useState<OrderDesign[]>([]);
  const [next, setNext] = useState<number | null>(null);
  const [state, setState] = useState<'yukleniyor' | 'hazir' | 'hata'>('yukleniyor');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const load = async (before: number | null) => {
    setState('yukleniyor');
    try {
      const page = await listOrderDesignsAction(before);
      setList((old) => (before ? [...old, ...page.designs] : page.designs)); setNext(page.next); setState('hazir');
    } catch (e) { setError(errorMessage(e)); setState('hata'); }
  };
  useEffect(() => { void load(null); }, []);

  const words = low(query).split(/\s+/).filter(Boolean);
  const found = list.filter((d) => { const all = low(`${d.name} ${d.no} ${d.item.title} ${d.item.text ?? ''} ${d.item.back?.text ?? ''}`); return words.every((w) => all.includes(w)); });
  return (
    <>
      <label className="vs-search"><IconSearch size={20} /><span className="sr-only">Siparişlerde ara</span>
        <input className="form-input" type="search" value={query} placeholder="Müşteri, sipariş kodu ya da yazı" onChange={(e) => setQuery(e.target.value)} />
      </label>
      <div className="vs-grid is-orders" role="group" aria-label="Müşteri tasarımları">
        {found.map((d) => {
          const thumb = thumbOf(d);
          return (
            <button key={keyOf(d)} type="button" disabled={d.gone} aria-pressed={selected ? keyOf(selected) === keyOf(d) : false} onClick={() => onPick(d)}>
              {thumb ? <img src={thumb} alt="" loading="lazy" /> : <em>{d.item.text || (d.item.pdfs.length ? 'PDF' : 'Tasarım yok')}</em>}
              <span>{d.name || d.no}</span>
              <small>{d.gone ? 'Fotoğraf silindi' : `${d.item.qty} × ${displayTitle(d.item.title)}`}</small>
              <small>{new Date(d.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}</small>
            </button>
          );
        })}
      </div>
      {state === 'yukleniyor' && <p className="adm-card-sub">Siparişler yükleniyor…</p>}
      {state === 'hata' && <div className="adm-alert" role="alert">{error}</div>}
      {state === 'hazir' && !found.length && <p className="adm-card-sub">{query ? 'Yüklenen siparişlerde bulunamadı.' : 'Henüz sipariş yok.'}</p>}
      {(next || state === 'hata') && <button type="button" className="btn btn-secondary" disabled={state === 'yukleniyor'} onClick={() => void load(next)}>{state === 'hata' ? 'Yeniden dene' : 'Daha eski siparişler'}</button>}
    </>
  );
}

'use client';
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import VideoStudyosu from '@/components/video/VideoLazy';
import Masa from '@/components/video/kurgu/MasaLazy';
import { takeDesign } from '@/components/video/kurgu/tasarim-al';
import { saveProject } from '@/components/video/kurgu/depo';
import { projectFromPlan } from '@/lib/video/kurgu/cevir';
import { Project, emptyProject } from '@/lib/video/kurgu/proje';
import { mugClip } from '@/lib/video/kurgu/oto-kurgu';
import { PALETTES } from '@/lib/video/sablonlar';
import type { ToMasa } from '@/components/video/VideoStudyosu';
import Mug3D from '@/components/mug3d/Mug3DLazy';
import { errorMessage } from '@/components/admin/Toast';
import { IconCamera, IconSearch, IconSparkles, IconUpload, IconVideo } from '@/components/admin/icons';
import { OrderDesign, VideoMug, VideoPageData, listOrderDesignsAction } from '@/lib/actions-video';
import { newId } from '@/lib/cart-files';
import { SIDES, SIDE_LABELS, type SideId } from '@/lib/design-sides';
import { IClose, IFilm, IPencil, IUpload, IVideo, MugGlyph } from '@/components/tasarim/ikonlar';
import { Panel } from '@/components/tasarim/Studyo';
import { useMediaQuery } from '@/lib/use-media-query';
import { MAX_LINE_PHOTOS, lineFiles, orderImageUrl } from '@/lib/siparis-types';
import { isUsableImage } from '@/lib/siparis-client';
import { cloudinaryThumb, cloudinaryUrl, displayTitle } from '@/lib/format';
import type { ReadyTemplate } from '@/lib/hazir-tasarim-turleri';
import { readyAsTemplate } from '@/lib/hazir-tasarim-turleri';
import { MUG_MODELS, mugModelFor, mugPalette, printSize, swatchColor } from '@/lib/mug3d';
import { INKS } from '@/lib/tasarim/palet';
import { Side, addPhotos, applyReady, emptySide, insertPhotoLayer, isEmptySide } from '@/lib/tasarim/belge';
import { MAX_LAYER_TEXT, type TextLayer, photoLayer, textLayer } from '@/lib/tasarim/model';
import { type Template, applyTemplate } from '@/lib/tasarim/sablonlar';
import { useSide } from '@/lib/tasarim/use-yuz';
import { useOrderDesign } from '../siparisler/[token]/useOrderDesign';

/** Müşterinin tasarım ekranındaki galerinin aynısı; katalog yalnız açılınca iner. */
const SablonPaneli = dynamic(() => import('@/components/tasarim/panel/SablonPaneli'), { ssr: false, loading: () => <p className="adm-card-sub">Şablonlar yükleniyor…</p> });
/** Şablondan bağımsız, buradan yazılan yazı. */
const OWN_TEXT = 'vs-yazi';
const low = (s: string) => s.toLocaleLowerCase('tr-TR');
const keyOf = (d: OrderDesign) => `${d.token}-${d.line}`;

/** Satırın küçük resmi: müşterinin önizlemesi, yoksa fotoğrafı, yoksa hazır desen. */
function thumbOf({ item, token, gone }: OrderDesign): string | null {
  const id = item.preview ?? lineFiles(item)[0];
  if (id && !gone) return orderImageUrl(token, id, 240);
  const ready = item.ready?.image ?? item.back?.ready?.image;
  return ready ? cloudinaryThumb(ready) : null;
}

export default function YeniVideo({ data, onSaved, onDraft }: { data: VideoPageData; onSaved: () => void; onDraft: () => void }) {
  const [masa, setMasa] = useState<{ first: Project; start?: 'oto' } | null>(null);
  const [from, setFrom] = useState<'siparis' | 'kendi'>('siparis');
  const [slug, setSlug] = useState((data.mugs.find((m) => m.model === 'latte') ?? data.mugs[0])?.slug ?? '');
  const [color, setColor] = useState('');
  const [view, setView] = useState<SideId>('front');
  const [changing, setChanging] = useState(false);
  const [open, setOpen] = useState<'oto' | 'elle' | null>(null);
  /** Telefonda form yoktur: kendi tasarımı tasarım ekranında, sipariş tam ekran kupada hazırlanır. */
  const narrow = useMediaQuery('(max-width: 860px)');
  const [chosen, setChosen] = useState<OrderDesign | null>(null);
  /** Stüdyo ya da tam ekran kupa açıkken düzen değişmez: telefon yan çevrilince video baştan kurulurdu. */
  const layout = useRef(narrow);
  if (!open && !(layout.current && chosen)) layout.current = narrow;
  const phone = layout.current;

  const order = useOrderDesign(chosen?.token ?? '', chosen?.item ?? null, true);

  // Kendi tasarımı: iki yüz ayrı düzenlenir; önizlemede hangi yüz görünüyorsa o düzenlenir.
  const [sides, setSides] = useState<Record<SideId, Side>>(() => ({ front: emptySide(), back: emptySide() }));
  const [name, setName] = useState('');
  const [problem, setProblem] = useState('');
  const [adding, setAdding] = useState(false);
  const side = sides[view];
  const setSide = (next: Side | ((s: Side) => Side)) => setSides((all) => ({ ...all, [view]: typeof next === 'function' ? next(all[view]) : next }));

  // Siparişteki kupa artık satışta değilse kendi adıyla listeye katılır.
  const mugs = useMemo<VideoMug[]>(() => {
    if (!chosen || data.mugs.some((m) => m.slug === chosen.item.slug)) return data.mugs;
    const { item } = chosen;
    return [{ slug: item.slug, title: displayTitle(item.title), model: mugModelFor(item.title)!.id, colors: item.color ? [item.color] : [], image: '' }, ...data.mugs];
  }, [data.mugs, chosen]);
  const mug = mugs.find((m) => m.slug === slug) ?? mugs[0];
  const model = MUG_MODELS[mug?.model ?? 'luks'];
  const sheet = useMemo(() => printSize(model, 900), [model]);
  const ownFront = useSide(sides.front, sheet, model);
  const ownBack = useSide(sides.back, sheet, model);
  const shown = !mug ? undefined : mug.colors.includes(color) || (from === 'siparis' && chosen && mug.slug === chosen.item.slug && color === chosen.item.color) ? color : mug.colors[0];
  const palette = useMemo(() => mugPalette(model, shown), [model, shown]);
  if (!mug) return <p>Satışta kupa bulunamadı.</p>;

  const isOrder = phone === true || from === 'siparis';
  const has = isOrder ? Boolean(chosen) && order.has : !isEmptySide(sides.front) || !isEmptySide(sides.back);
  const loading = isOrder ? Boolean(chosen) && order.loading : adding || ownFront.loading || ownBack.loading;
  const missing = !isOrder && !loading && (ownFront.failed || ownBack.failed);
  const front = isOrder ? order.front : ownFront.content;
  const back = isOrder ? (chosen ? order.back : null) : isEmptySide(sides.back) ? null : ownBack.content;

  const choose = (d: OrderDesign) => {
    setChosen(d); setSlug(d.item.slug); setColor(d.item.color ?? ''); setView('front');
  };
  const pickTemplate = (t: Template, ready?: Side['ready']) => setSide((s) => ({ ...s, ready, ...applyTemplate(s.layers, t, s.photos.length, name) }));
  const room = MAX_LINE_PHOTOS - side.photos.length;
  const upload = async (picked: File[]) => {
    if (!picked.length) return;
    setProblem(''); setAdding(true);
    const usable = await Promise.all(picked.map((f) => isUsableImage(f).catch(() => false)));
    setAdding(false);
    const rejected = picked.filter((_, i) => !usable[i]).map((f) => f.name);
    const files = picked.filter((_, i) => usable[i]);
    if (rejected.length) setProblem(`Açılamayan dosya eklenmedi: ${rejected.join(', ')}. JPG veya PNG deneyin.`);
    else if (files.length > room) setProblem(`En fazla ${MAX_LINE_PHOTOS} fotoğraf eklenebilir.`);
    const photos = files.slice(0, Math.max(0, room)).map((blob) => ({ uid: newId(), blob, url: URL.createObjectURL(blob) }));
    if (!photos.length) return;
    setSide((s) => (photos.length === 1 && isEmptySide(s) && !s.slots?.length && !s.photos.length ? { ...s, photos, layers: insertPhotoLayer([], photoLayer(0)) } : addPhotos(s, photos, sheet)));
  };
  /** Hazır fotoğraf, tasarım ekranındaki gibi yüklenen fotoğraf sayılır: şablonun boş yerine girer. */
  const addReadyPhoto = async (d: ReadyTemplate) => {
    setProblem(''); setAdding(true);
    try {
      const res = await fetch(cloudinaryUrl(d.image, 'f_jpg,q_90,w_2400,c_limit'));
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      await upload([new File([blob], `${d.name || 'hazir-foto'}.jpg`, { type: blob.type || 'image/jpeg' })]);
    } catch { setProblem('Hazır fotoğraf eklenemedi. Bağlantınızı kontrol edip yeniden deneyin.'); } finally { setAdding(false); }
  };
  const pickDesign = (d: ReadyTemplate) => {
    const ready = { id: d.id, name: d.name, image: d.image };
    if (d.kind === 'sablon') pickTemplate(readyAsTemplate(d), d.image ? ready : undefined);
    else if (d.kind === 'foto') void addReadyPhoto(d);
    else setSide((s) => applyReady(s, ready));
  };
  const texts = side.layers.filter((l): l is TextLayer => l.kind === 'text');
  const free = texts.find((l) => l.id === OWN_TEXT);
  const write = (value: string) => setSide((s) => {
    if (s.layers.some((l) => l.id === OWN_TEXT)) return { ...s, layers: value ? s.layers.map((l) => (l.id === OWN_TEXT && l.kind === 'text' ? { ...l, text: value } : l)) : s.layers.filter((l) => l.id !== OWN_TEXT) };
    if (!value) return s;
    const only = !s.layers.length;
    return { ...s, layers: [...s.layers, textLayer({ id: OWN_TEXT, text: value, font: 'pacifico', color: INKS.find((i) => i.ad === 'Mavi')!.hex, s: only ? 0.34 : 0.2, y: only ? 0.5 : 0.86 })] };
  });
  const rewrite = (id: string, value: string) => setSide((s) => ({ ...s, layers: s.layers.map((l) => (l.id === id && l.kind === 'text' ? { ...l, text: value } : l)) }));
  const slots = side.slots?.length ?? 0;
  const hint = isOrder
    ? !chosen ? 'Listeden bir müşteri tasarımı seçin.' : loading ? (order.fromPdf ? 'PDF kupaya giydiriliyor…' : 'Tasarım yükleniyor…') : order.error || (has ? '' : 'Bu siparişte hazır tasarım yok; bir görsel seçin.')
    : loading ? 'Tasarım yükleniyor…' : has ? (slots ? 'Şablonda boş fotoğraf yeri var; fotoğraf eklemezseniz videoda boş kalır.' : isEmptySide(sides.front) ? 'Ön yüz boş: video boş kupayla başlar.' : '') : 'Şablon seçin, fotoğraf ekleyin ya da yazı yazın.';

  /** Tasarım kopyalanır, kupaya giyilmiş hâlde kurgu masasında açılır; `made` verilirse stüdyodaki kurgu da gelir. */
  const toMasa = async (made?: ToMasa) => {
    try {
      const color = made?.color ?? shown ?? '';
      const design = has ? await takeDesign(model, isOrder || !isEmptySide(sides.front) ? front : null, back, isOrder ? chosen?.no ?? 'Sipariş' : name || 'Tasarım') : null;
      const from1 = { slug: mug.slug, title: mug.title, color, design };
      if (made) setMasa({ first: projectFromPlan(made.plan, made.rhythm, from1, made.music) });
      else {
        const p = emptyProject('9:16', isOrder && chosen ? `${mug.title}, ${chosen.no}` : mug.title);
        setMasa({ start: 'oto', first: { ...p, designs: design ? { [design.id]: design.value } : {}, clips: [mugClip({ slug: mug.slug, color, design: design?.id ?? null }, { move: 'yarim', ground: 'isik', ...PALETTES[0] }, 3, '9:16')] } });
      }
      setOpen(null);
    } catch (e) { setProblem(errorMessage(e)); }
  };
  /** Stüdyodaki kurguyu bu cihazda taslak olarak saklar: havuzdaki video sonradan kurgu masasında açılır. */
  const taslak = async (made: ToMasa) => {
    const design = has ? await takeDesign(model, isOrder || !isEmptySide(sides.front) ? front : null, back, isOrder ? chosen?.no ?? 'Sipariş' : name || 'Tasarım') : null;
    const p = projectFromPlan(made.plan, made.rhythm, { slug: mug.slug, title: mug.title, color: made.color, design }, made.music);
    await saveProject(p);
    return p.id;
  };
  const studio = masa ? (
    <Masa {...masa} mugs={mugs} onSaved={onSaved} phone={isOrder ? chosen?.phone : undefined} order={isOrder ? chosen?.token : undefined} onClose={() => { setMasa(null); onDraft(); }} />
  ) : open && (
    <VideoStudyosu
      onEdit={(made) => void toMasa(made)}
      onTaslak={taslak}
      mod="yonetici" auto={open === 'oto'} title={mug.title} productId={mug.id} slug={mug.slug} onSaved={onSaved} onClose={() => setOpen(null)}
      phone={isOrder ? chosen?.phone : undefined} order={isOrder ? chosen?.token : undefined}
      source={{ model, color: shown, colors: mug.colors, front, back }}
    />
  );
  // Kupa listesi genişlik belli olmadan çizilmez: iki düzen birden kurulmasın.
  if (phone === null) return null;
  if (phone) {
    return (
      <section className="vs-phone" aria-label="Yeni video">
        <Link className="vs-start" href={`/tasarla/${data.mugs.some((m) => m.slug === mug.slug) ? mug.slug : data.mugs[0]?.slug ?? mug.slug}?video=1`}>
          <IPencil size={30} /> <span><b>Kendiniz tasarlayın</b><small>Şablon, yazı, fotoğraf ve süslerle; sonra tek dokunuşla video</small></span>
        </Link>
        <h2 className="adm-card-title">Müşteri tasarımından yapın</h2>
        <Siparisler selected={null} onPick={choose} />
        {chosen && (
          <TamEkran title={chosen.name || chosen.no} subtitle={mug.title} ready={has && !loading} onVideo={() => setOpen('oto')} onEdit={() => void toMasa()} onClose={() => setChosen(null)}
            panel={(
              <>
                {mug.colors.length > 1 && (
                  <div className="std-quick" role="group" aria-label="Kupa rengi">
                    {mug.colors.map((c) => <button key={c} type="button" aria-label={c} title={c} aria-pressed={c === shown} onClick={() => setColor(c)}><i style={{ background: swatchColor(model, c) }} /></button>)}
                  </div>
                )}
                <div className="std-mugs vs-mugs" role="group" aria-label="Kupa">
                  {mugs.map((m) => (
                    <button key={m.slug} type="button" aria-pressed={m.slug === mug.slug} onClick={() => setSlug(m.slug)}>
                      {m.image ? <img src={cloudinaryThumb(m.image)} alt="" loading="lazy" /> : <IconCamera size={28} />}
                      <span>{m.title}</span>
                    </button>
                  ))}
                </div>
                <Link className="std-chip vid-row" href={`/admin/siparisler/${chosen.token}`}>Siparişi aç</Link>
              </>
            )}
          >
            {!open && <Mug3D compact model={model} colors={palette} label={mug.title} {...(has ? front : { text: '', font: 'duz' as const, photo: null })} back={has && back ? back : undefined} view={view} onView={has && back ? setView : undefined} />}
            {hint && (
              <div className="vs-status" role="status">
                <p>{hint}</p>
                {order.canRetry && <button type="button" className="std-chip" onClick={order.retry}>Yeniden dene</button>}
                {!loading && !has && (
                  <label className="std-chip vs-file"><IUpload size={18} /> Görsel seç
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => { void order.pick(e.target.files); e.target.value = ''; }} />
                  </label>
                )}
              </div>
            )}
          </TamEkran>
        )}
        {studio}
      </section>
    );
  }

  return (
    <section className="card adm-card-pad vs-new" aria-label="Yeni video">
      <div className="vs-pick">
        <div className="adm-seg" role="group" aria-label="Tasarımın kaynağı">
          <button type="button" aria-pressed={isOrder} onClick={() => { setFrom('siparis'); setView('front'); }}>Müşteri tasarımları</button>
          <button type="button" aria-pressed={!isOrder} onClick={() => { setFrom('kendi'); setView('front'); }}>Kendi tasarımım</button>
        </div>
        {isOrder ? <Siparisler selected={chosen} onPick={choose} /> : (
          <>
            <div className="vs-faces" role="group" aria-label="Düzenlenen yüz">
              {SIDES.map((id) => (
                <button key={id} type="button" aria-pressed={view === id} onClick={() => setView(id)}>
                  <MugGlyph face={id} size={40} /> <span>{SIDE_LABELS[id]}<small>{isEmptySide(sides[id]) ? 'Boş' : 'Hazır'}</small></span>
                </button>
              ))}
            </div>
            <div className="vs-tools">
            <label className={`btn btn-secondary vs-file${room > 0 ? '' : ' is-off'}`}><IconUpload size={20} /> {slots ? `Fotoğraf ekleyin (${slots} boş yer)` : 'Fotoğraf ekleyin'}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={room <= 0} onChange={(e) => { void upload(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
            </label>
            {view === 'back' && !isEmptySide(sides.front) && (
              <button type="button" className="btn btn-secondary" onClick={() => setSide(sides.front)}>Ön yüzün aynısını koy</button>
            )}
            {!isEmptySide(side) && <button type="button" className="btn btn-secondary" onClick={() => setSide(emptySide())}>{view === 'back' ? 'Arka yüzü temizle' : 'Ön yüzü temizle'}</button>}
            </div>
            {problem && <p className="adm-alert" role="alert">{problem}</p>}
            {missing && (
              <p className="adm-alert" role="alert">Tasarımın bir parçası yüklenemedi; videoda eksik görünür. <button type="button" className="btn btn-secondary btn-sm" onClick={() => { ownFront.retry(); ownBack.retry(); }}>Yeniden dene</button></p>
            )}
            <div className="vs-texts">
              {texts.filter((l) => l.id !== OWN_TEXT).map((l, i) => (
                <label key={l.id}><span className="sr-only">{`Şablondaki ${i + 1}. yazı`}</span>
                  <textarea className="form-input" rows={Math.min(3, l.text.split('\n').length)} maxLength={MAX_LAYER_TEXT} value={l.text} onChange={(e) => rewrite(l.id, e.target.value)} />
                </label>
              ))}
              <label><span className="sr-only">Yeni yazı</span>
                <input className="form-input" maxLength={60} value={free?.text ?? ''} placeholder={texts.length ? 'Bir yazı daha ekleyin' : 'Yazı yazın, ör. Zeynep'} onChange={(e) => write(e.target.value)} />
              </label>
            </div>
            <div className="vs-templates">
              <SablonPaneli
                side={side} sources={(view === 'back' ? ownBack : ownFront).sources} sheet={sheet} background={palette.body}
                name={name} onName={setName} onPick={(t) => pickTemplate(t)} designs={data.designs} onDesign={pickDesign} popular={data.popular}
              />
            </div>
            <p className="adm-card-sub">Daha ayrıntılı tasarım için <Link href={`/tasarla/${mug.slug}?video=1`} target="_blank">tasarım ekranını açın</Link>; oradaki “Videoyu yap” düğmesi bu stüdyoyu açar.</p>
          </>
        )}
      </div>

      <div className="vs-side">
        <div className="vs-preview">
          {open ? null : (
            <Mug3D
              compact model={model} colors={palette} label={mug.title}
              {...(has ? front : { text: '', font: 'duz' as const, photo: null })}
              back={has && back ? back : isOrder ? undefined : ownBack.content} view={view} onView={!isOrder || (has && back) ? setView : undefined}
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
        <div className="vs-go adm-savebar">
          <button type="button" className="btn btn-primary" disabled={!has || loading} onClick={() => setOpen('oto')}><IconSparkles size={20} /> Oto video</button>
          <button type="button" className="btn btn-secondary" disabled={!has || loading} onClick={() => setOpen('elle')}><IconVideo size={20} /> Kendim yapayım</button>
          <button type="button" className="btn btn-secondary" disabled={!has || loading} onClick={() => void toMasa()}><IFilm size={20} /> Kurguda aç</button>
        </div>
        {isOrder && chosen && <p className="adm-card-sub">Video bitince WhatsApp mesajı {chosen.name || 'müşteri'} için hazır gelir. <Link href={`/admin/siparisler/${chosen.token}`}>Siparişi aç</Link></p>}
      </div>

      {studio}
    </section>
  );
}

/** Telefonda seçilen siparişin kupası: üstte "Videoyu yap", altta renk ve kupa. Geri tuşu listeye döner. */
function TamEkran({ title, subtitle, ready, onVideo, onEdit, onClose, panel, children }: { title: string; subtitle: string; ready: boolean; onVideo: () => void; onEdit: () => void; onClose: () => void; panel: React.ReactNode; children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [wide, setWide] = useState(true);
  useEffect(() => { const d = dialog.current; if (d && !d.open) d.showModal?.(); }, []);
  // Seçili kupa listenin gerisinde kalmasın.
  useEffect(() => { if (wide) dialog.current?.querySelector('.vs-mugs [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [wide]);
  return (
    <dialog ref={dialog} className="vid-dialog" aria-label={title} onClose={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className={`std vid${wide ? ' has-panel' : ''}`}>
        <header className="std-top">
          <button type="button" className="std-icon-btn" onClick={onClose} aria-label="Listeye dön" title="Listeye dön"><IClose /></button>
          <div className="std-title is-shown"><h1>{title}</h1><p>{subtitle}</p></div>
          <div className="std-top-actions"><button type="button" className="std-icon-btn" disabled={!ready} onClick={onEdit} aria-label="Kurguda aç" title="Kurguda aç"><IFilm /><span>Kurguda aç</span></button><button type="button" className="std-buy" disabled={!ready} onClick={onVideo}><IVideo size={20} /> <span>Videoyu yap</span></button></div>
        </header>
        <div className="std-work vs-stage">{children}{!wide && <button type="button" className="std-chip vs-change" onClick={() => setWide(true)}>Kupayı değiştir</button>}</div>
        {wide && <Panel title="Kupa ve renk" onClose={() => setWide(false)}>{panel}</Panel>}
      </div>
    </dialog>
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

'use client';
/* eslint-disable @next/next/no-img-element */

// 3B kupa klibinin ayarları: hareket, kupa ve renk, üstündeki tasarım, zemin. Örnekler seçili kupayla çizilir.
import { useState } from 'react';
import { IUpload } from '@/components/tasarim/ikonlar';
import { cloudinaryThumb } from '@/lib/format';
import { MUG_MODELS, swatchColor } from '@/lib/mug3d';
import { drawPrint } from '@/lib/mug-print';
import { BACKGROUNDS, BackgroundId, LIGHTS, MOVES, MOVE_IDS, PARTICLES, Plan } from '@/lib/video/model';
import { PALETTES } from '@/lib/video/sablonlar';
import type { Clip, Design, MugScene, Project } from '@/lib/video/kurgu/proje';
import type { Pulse } from '@/lib/video/kurgu/sesler';
import type { VideoMug } from '@/lib/actions-video';
import { Secenekler } from './paneller';
import type { Kit } from './uret';
import Resim from './Resim';

type Tab = 'hareket' | 'kupa' | 'tasarim' | 'zemin';
const entries = <T extends string>(o: Record<T, string>) => Object.entries(o) as [T, string][];
/** Yalnız kendi taslağında anlamlı olan zeminler. */
const HIDDEN = new Set<string>(['foto', 'ses', 'iz', 'tablo', 'ekolayzer']);
interface Props {
  p: Project; clip: Clip; mugs: VideoMug[]; kit: Kit; pulse: Pulse; version: number; w: number; h: number;
  onMug: (next: (m: MugScene) => MugScene, all: boolean, tag?: string) => void; onDesign: (value: Design, prints: { front?: Blob; back?: Blob }) => void; designUrl: (id: string) => string | null;
}
export default function Kupa({ p, clip, mugs, kit, pulse, version, w, h, onMug, onDesign, designUrl }: Props) {
  const [tab, setTab] = useState<Tab>('hareket'); const [all, setAll] = useState(true); const [text, setText] = useState('');
  const scene = clip.mug!; const { plan } = scene; const mug = mugs.find((m) => m.slug === scene.slug) ?? mugs[0]; const model = MUG_MODELS[mug.model];
  const k = 116 / Math.min(w, h); const [a, b] = [Math.round(w * k), Math.round(h * k)];
  const setPlan = (next: (q: Plan) => Plan, tag?: string) => onMug((m) => ({ ...m, plan: next(m.plan) }), false, tag);
  const sample = (next: (q: Plan) => Plan) => (c: HTMLCanvasElement) => {
    const own: Clip = { ...clip, in: 0, len: 2.4, total: 2.4, speed: 1, mug: { ...scene, plan: next(plan) } };
    kit.stage.still(c, { ...p, clips: [own], cover: null }, 1.35, kit.frames, pulse);
  };
  const move = plan.scenes[0].move; const stamp = `${version}-${scene.slug}-${scene.color}-${scene.design}`;
  const several = p.clips.filter((c) => c.mug).length > 1;
  const write = async () => {
    await document.fonts.load("820 48px 'Archivo Variable'", text).catch(() => undefined);
    const c = document.createElement('canvas'); c.width = 1200; c.height = 1200;
    drawPrint(c, { text, font: 'duz', photo: null });
    c.toBlob((blob) => { if (blob) onDesign({ ad: text.slice(0, 24) }, { front: blob }); }, 'image/png');
  };
  return (
    <>
      <div className="std-segment" role="group" aria-label="Kupa ayarları">
        {([['hareket', 'Hareket'], ['kupa', 'Kupa'], ['tasarim', 'Tasarım'], ['zemin', 'Zemin']] as const).map(([id, n]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)}>{n}</button>)}
      </div>
      {tab === 'hareket' && (
        <div className="kur-tiles">
          {MOVE_IDS.filter((id) => (mug.colors.length > 1 ? true : !['gecit', 'halka'].includes(id))).map((id) => (
            <button key={id} type="button" className="kur-tile" aria-pressed={move === id} onClick={() => setPlan((q) => ({ ...q, scenes: [{ ...q.scenes[0], move: id }] }))}>
              <Resim width={a} height={b} version={`${stamp}-${plan.background.kind}-${plan.background.a}`} draw={sample((q) => ({ ...q, scenes: [{ ...q.scenes[0], move: id }] }))} /><span>{MOVES[id]}</span>
            </button>
          ))}
        </div>
      )}
      {(tab === 'kupa' || tab === 'tasarim') && several && <label className="std-check"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />Videodaki bütün kupalara uygula</label>}
      {tab === 'kupa' && (
        <>
          {mug.colors.length > 1 && (
            <div className="std-swatches" role="group" aria-label="Kupa rengi">
              {mug.colors.map((c) => <button key={c} type="button" aria-pressed={c === scene.color} onClick={() => onMug((m) => ({ ...m, color: c }), all && several)}><i style={{ background: swatchColor(model, c) }} />{c}</button>)}
            </div>
          )}
          <div className="std-mugs" role="group" aria-label="Kupa">
            {mugs.map((m) => (
              <button key={m.slug} type="button" aria-pressed={m.slug === mug.slug} onClick={() => onMug((s) => ({ ...s, slug: m.slug, color: m.colors.includes(s.color) ? s.color : m.colors[0] ?? '' }), all && several)}>
                {m.image ? <img src={cloudinaryThumb(m.image)} alt="" loading="lazy" /> : <span />}<span>{m.title}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {tab === 'tasarim' && (
        <>
          <div className="std-photos kur-designs">
            <button type="button" className="kur-tile" aria-pressed={!scene.design} onClick={() => onMug((m) => ({ ...m, design: null }), all && several)}><i /><span>Baskısız</span></button>
            {Object.entries(p.designs).map(([id, d]) => <button key={id} type="button" className="kur-tile" aria-pressed={scene.design === id} onClick={() => onMug((m) => ({ ...m, design: id }), all && several)}>{designUrl(id) ? <img src={designUrl(id)!} alt="" /> : <i />}<span>{d.ad || 'Tasarım'}</span></button>)}
          </div>
          <label className="std-more vid-file kur-wide"><IUpload size={20} /> Kupaya görsel basın<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onDesign({ ad: f.name.replace(/\.[^.]+$/, '').slice(0, 24) }, { front: f }); }} /></label>
          <form className="vid-bag" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void write(); }}>
            <input className="std-input" value={text} maxLength={40} placeholder="Kupaya yazı, ör. Zeynep" aria-label="Kupaya basılacak yazı" onChange={(e) => setText(e.target.value)} />
            <button type="submit" className="std-more" disabled={!text.trim()}>Bas</button>
          </form>
          <p className="std-note">Müşteri tasarımını ve şablonlu tasarımı, Video Stüdyosu sayfasında seçip “Kurguda aç” ile getirebilirsiniz.</p>
        </>
      )}
      {tab === 'zemin' && (
        <>
          <div className="kur-pal" role="group" aria-label="Renkler">
            {PALETTES.map((c, i) => <button key={i} type="button" aria-label={`${i + 1}. renk takımı`} aria-pressed={plan.background.a === c.a && plan.accent === c.accent} onClick={() => setPlan((q) => ({ ...q, background: { ...q.background, a: c.a, b: c.b }, ink: c.ink, accent: c.accent }))}><i style={{ background: c.a }} /><i style={{ background: c.accent }} /></button>)}
          </div>
          <div className="kur-tiles">
            {entries(BACKGROUNDS).filter(([id]) => !HIDDEN.has(id)).sort(([x], [y]) => Number(x.startsWith('r-')) - Number(y.startsWith('r-'))).map(([id, name]) => (
              <button key={id} type="button" className="kur-tile" aria-pressed={plan.background.kind === id} onClick={() => setPlan((q) => ({ ...q, background: { ...q.background, kind: id as BackgroundId } }))}>
                <Resim width={a} height={b} version={`${stamp}-${plan.background.a}-${move}`} draw={sample((q) => ({ ...q, background: { ...q.background, kind: id as BackgroundId } }))} /><span>{name}</span>
              </button>
            ))}
          </div>
          <Secenekler label="Havada uçuşan" options={entries(PARTICLES)} value={plan.particles} onPick={(particles) => setPlan((q) => ({ ...q, particles }))} />
          <Secenekler label="Işık" options={entries(LIGHTS)} value={plan.light} onPick={(light) => setPlan((q) => ({ ...q, light }))} />
          <Secenekler label="Yazıya yer aç" options={[['', 'Yok'], ['ust', 'Üstte'], ['alt', 'Altta']] as const} value={(scene.room === 'ust' || scene.room === 'alt' ? scene.room : '') as '' | 'ust' | 'alt'} onPick={(r) => onMug((m) => ({ ...m, room: r || undefined }), false)} />
        </>
      )}
    </>
  );
}

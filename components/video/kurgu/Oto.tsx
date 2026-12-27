'use client';
/* eslint-disable @next/next/no-img-element */

// Otomatik kurma: kupayı, görselleri ve tarzı seçin; her basışta başka bir video çıkar. Bütün renkler için toplu da yapılır.
import { useState } from 'react';
import { IUpload, IWand } from '@/components/tasarim/ikonlar';
import { cloudinaryThumb } from '@/lib/format';
import { MUG_MODELS, swatchColor } from '@/lib/mug3d';
import { AUTO_STYLES, AutoMedia, AutoStyle } from '@/lib/video/kurgu/oto-kurgu';
import type { VideoMug } from '@/lib/actions-video';
import { photosFit } from './oto-yap';
import { Secenekler } from './paneller';
import { IDice } from './simge';

export interface AutoState { slug: string; mode: 'tek' | 'hepsi' | 'ayri'; picked: string[]; photos: boolean; media: AutoMedia[]; style: AutoStyle; seconds: number; music: 'baska' | 'simdiki' }
export const autoStart = (slug: string, color = ''): AutoState => ({ slug, mode: color ? 'tek' : 'hepsi', picked: color ? [color] : [], photos: true, media: [], style: 'karisik', seconds: 15, music: 'baska' });
interface Props { s: AutoState; onState: (s: AutoState) => void; mugs: VideoMug[]; busy: string; made: boolean; now: string | null; onMake: () => void; onBulk: () => void; onFiles: (files: File[]) => void }

export default function Oto({ s, onState, mugs, busy, made, now, onMake, onBulk, onFiles }: Props) {
  const mug = mugs.find((m) => m.slug === s.slug) ?? null; const model = mug && MUG_MODELS[mug.model]; const [changing, setChanging] = useState(false);
  const set = (next: Partial<AutoState>) => onState({ ...s, ...next });
  const bulk = s.mode === 'ayri' && mug; const count = s.picked.length || mug?.colors.length || 0;
  const color = (c: string) => set({ picked: s.mode === 'tek' ? [c] : s.picked.includes(c) ? s.picked.filter((x) => x !== c) : [...s.picked, c] });
  return (
    <>
      <div className="std-sticky">
        <button type="button" className="kur-go" disabled={Boolean(busy)} onClick={bulk ? onBulk : onMake}>{bulk ? <IWand size={22} /> : <IDice size={22} />} {busy || (bulk ? `${count} rengin videosunu hazırla` : made ? 'Başka bir tane yap' : 'Videoyu kur')}</button>
      </div>
      <div className="kur-mug">
        {mug?.image ? <img src={cloudinaryThumb(mug.image)} alt="" /> : <i />}<b>{mug?.title ?? 'Kupasız, yalnız görsellerim'}</b>
        <button type="button" className="std-more" aria-expanded={changing} onClick={() => setChanging((v) => !v)}>{changing ? 'Kapat' : 'Değiştir'}</button>
      </div>
      {changing && (
        <div className="std-mugs" role="group" aria-label="Kupa">
          <button type="button" aria-pressed={!mug} onClick={() => { set({ slug: '', picked: [], mode: 'tek' }); setChanging(false); }}><span /><span>Kupasız</span></button>
          {mugs.map((m) => <button key={m.slug} type="button" aria-pressed={m.slug === s.slug} onClick={() => { set({ slug: m.slug, picked: [], mode: m.colors.length > 1 ? 'hepsi' : 'tek' }); setChanging(false); }}>{m.image ? <img src={cloudinaryThumb(m.image)} alt="" loading="lazy" /> : <span />}<span>{m.title}</span></button>)}
        </div>
      )}
      {mug && mug.colors.length > 1 && (
        <>
          <Secenekler label="Renkler" options={[['tek', 'Tek renk'], ['hepsi', 'Hepsi tek videoda'], ['ayri', 'Her renge ayrı video']] as const} value={s.mode} onPick={(mode) => set({ mode, picked: mode === 'tek' ? [s.picked[0] ?? mug.colors[0]] : [] })} />
          <div className="std-swatches" role="group" aria-label={s.mode === 'tek' ? 'Kupa rengi' : 'Videoya girecek renkler'}>
            {mug.colors.map((c) => <button key={c} type="button" aria-pressed={s.picked.includes(c) || (s.mode !== 'tek' && !s.picked.length)} onClick={() => color(c)}><i style={{ background: swatchColor(model, c) }} />{c}</button>)}
          </div>
        </>
      )}
      <Secenekler label="Tarz" options={Object.entries(AUTO_STYLES) as [AutoStyle, string][]} value={s.style} onPick={(style) => set({ style })} />
      <Secenekler label="Süre" options={([10, 15, 20, 30, 45] as const).map((n) => [String(n), `${n} sn`] as const)} value={String(s.seconds)} onPick={(n) => set({ seconds: Number(n) })} />
      <Secenekler label="Müzik" options={[['baska', 'Her seferinde başka'], ...(now ? [['simdiki', `Şimdiki: ${now}`] as const] : [])] as [AutoState['music'], string][]} value={now ? s.music : 'baska'} onPick={(music) => set({ music })} />
      <div className="vid-field">
        <span className="std-sub">Görseller</span>
        {mug && Boolean(mug.images?.length) && s.mode !== 'ayri' && photosFit(mug, s.picked) && <label className="std-check"><input type="checkbox" checked={s.photos} onChange={(e) => set({ photos: e.target.checked })} />Sitedeki ürün fotoğraflarını da kat</label>}
        <label className="std-more vid-file kur-wide"><IUpload size={20} /> {s.media.length ? `${s.media.length} görsel eklendi, daha ekleyin` : 'Kendi fotoğraf ve videolarınız'}<input type="file" multiple accept="image/*,video/*" className="sr-only" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) onFiles(f); }} /></label>
        {s.media.length > 0 && <button type="button" className="std-more" onClick={() => set({ media: [] })}>Eklediklerimi çıkar</button>}
      </div>
    </>
  );
}

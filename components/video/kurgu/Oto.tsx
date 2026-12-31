'use client';
/* eslint-disable @next/next/no-img-element */

// Otomatik kurma: önce kupa üzerindeki baskıyı (yazı / görsel) hazırlayın, sonra tarzı seçip tek tuşla video kurun.
import Link from 'next/link';
import { useState } from 'react';
import { IClose, IPencil, IUpload, IWand } from '@/components/tasarim/ikonlar';
import { cloudinaryThumb } from '@/lib/format';
import { MUG_MODELS, swatchColor } from '@/lib/mug3d';
import { drawPrint } from '@/lib/mug-print';
import { textLayer } from '@/lib/tasarim/model';
import { INKS } from '@/lib/tasarim/palet';
import { addFontFaces } from '@/lib/tasarim/yazi-dosya';
import { AUTO_STYLES, AutoMedia, AutoStyle } from '@/lib/video/kurgu/oto-kurgu';
import type { Design } from '@/lib/video/kurgu/proje';
import type { VideoMug } from '@/lib/actions-video';
import { photosFit } from './oto-yap';
import { Secenekler } from './paneller';
import { IDice } from './simge';

const PRINT_FONTS = [
  ['duz', 'Düz', 700],
  ['pacifico', 'El yazısı', 400],
  ['anton', 'Kalın', 400],
  ['playfair-display', 'Klasik', 700],
  ['luckiest-guy', 'Eğlenceli', 400],
] as const;
type QuickFont = (typeof PRINT_FONTS)[number][0];

const QUICK_INKS = INKS.slice(0, 7);

async function renderTextBlob(text: string, font: QuickFont, color: string): Promise<Blob | undefined> {
  const clean = text.trim();
  if (!clean) return undefined;
  const entry = PRINT_FONTS.find((f) => f[0] === font);
  if (font !== 'duz' && entry) {
    await addFontFaces(font, entry[2], 'normal').catch(() => undefined);
    await document.fonts.load(`${entry[2]} 48px "kt-${font}"`, clean).catch(() => undefined);
  } else {
    await document.fonts.load("820 48px 'Archivo Variable'", clean).catch(() => undefined);
  }
  const c = document.createElement('canvas');
  c.width = 1200;
  c.height = 1200;
  const layer = textLayer({ text: clean, font: font === 'duz' ? 'archivo' : font, color, s: clean.length > 18 ? 0.24 : 0.34, y: 0.5 });
  drawPrint(c, { text: '', font: 'duz', photo: null, layers: [layer] });
  return new Promise((resolve) => c.toBlob((blob) => resolve(blob ?? undefined), 'image/png'));
}

export interface AutoState { slug: string; mode: 'tek' | 'hepsi' | 'ayri'; picked: string[]; photos: boolean; media: AutoMedia[]; style: AutoStyle; seconds: number; music: 'baska' | 'simdiki' }
export const autoStart = (slug: string, color = ''): AutoState => ({ slug, mode: color ? 'tek' : 'hepsi', picked: color ? [color] : [], photos: true, media: [], style: 'karisik', seconds: 15, music: 'baska' });

interface Props {
  s: AutoState; onState: (s: AutoState) => void; mugs: VideoMug[]; busy: string; made: boolean; now: string | null;
  design?: { id: string; ad: string; url: string | null } | null;
  onDesign: (value: Design, prints: { front?: Blob; back?: Blob }) => Promise<void>;
  onClearDesign: () => void;
  onMake: () => void; onBulk: () => void; onFiles: (files: File[]) => void;
}

export default function Oto({ s, onState, mugs, busy, made, now, design, onDesign, onClearDesign, onMake, onBulk, onFiles }: Props) {
  const mug = mugs.find((m) => m.slug === s.slug) ?? null; const model = mug && MUG_MODELS[mug.model]; const [changing, setChanging] = useState(false);
  const [frontText, setFrontText] = useState('');
  const [backText, setBackText] = useState('');
  const [showBack, setShowBack] = useState(false);
  const [font, setFont] = useState<QuickFont>('pacifico');
  const [ink, setInk] = useState(QUICK_INKS[0]?.hex ?? '#121214');
  const [appliedKey, setAppliedKey] = useState('');
  const [printing, setPrinting] = useState(false);

  const set = (next: Partial<AutoState>) => onState({ ...s, ...next });
  const bulk = s.mode === 'ayri' && mug; const count = s.picked.length || mug?.colors.length || 0;
  const color = (c: string) => set({ picked: s.mode === 'tek' ? [c] : s.picked.includes(c) ? s.picked.filter((x) => x !== c) : [...s.picked, c] });
  const draftKey = `${frontText.trim()}|${backText.trim()}|${font}|${ink}`;
  const hasUnsavedText = Boolean((frontText.trim() || backText.trim()) && draftKey !== appliedKey);

  const applyPrint = async () => {
    if (!frontText.trim() && !backText.trim()) return false;
    setPrinting(true);
    try {
      const [front, back] = await Promise.all([
        renderTextBlob(frontText, font, ink),
        renderTextBlob(backText, font, ink),
      ]);
      if (!front && !back) return false;
      const ad = (frontText.trim() || backText.trim()).slice(0, 24);
      await onDesign({ ad }, { front, back });
      setAppliedKey(draftKey);
      return true;
    } finally {
      setPrinting(false);
    }
  };

  const runMake = async () => {
    if (mug && hasUnsavedText) await applyPrint();
    if (bulk) onBulk(); else onMake();
  };

  return (
    <>
      <div className="std-sticky">
        <button type="button" className="kur-go" disabled={Boolean(busy) || printing} onClick={() => void runMake()}>
          {bulk ? <IWand size={22} /> : <IDice size={22} />} {printing ? 'Baskı hazırlanıyor…' : busy || (bulk ? `${count} rengin videosunu hazırla` : made ? 'Başka bir tane yap' : 'Videoyu kur')}
        </button>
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

      {mug && (
        <div className="kur-baski">
          <div className="kur-baski-ust">
            <span className="std-sub">Kupa üzerindeki baskı</span>
            {design && (
              <button type="button" className="kur-baski-temiz" onClick={() => { onClearDesign(); setAppliedKey(''); }}>
                <IClose size={14} /> Baskısız yap
              </button>
            )}
          </div>
          {design && (
            <div className="kur-baski-oniz">
              {design.url ? <img src={design.url} alt="" /> : <i />}
              <span><b>{design.ad || 'Tasarım'}</b><small>Kupaya giydirildi</small></span>
            </div>
          )}
          <div className="vid-bag">
            <input
              className="std-input"
              value={frontText}
              maxLength={48}
              placeholder="Kupaya yazılacak yazı (ör. Canım Annem)"
              aria-label="Kupa ön yüz yazısı"
              onChange={(e) => setFrontText(e.target.value)}
            />
            <button type="button" className="std-more is-main" disabled={(!frontText.trim() && !backText.trim()) || printing} onClick={() => void applyPrint()}>
              {printing ? '…' : 'Bas'}
            </button>
          </div>
          {showBack ? (
            <input
              className="std-input"
              value={backText}
              maxLength={48}
              placeholder="Arka yüz yazısı (isteğe bağlı)"
              aria-label="Kupa arka yüz yazısı"
              onChange={(e) => setBackText(e.target.value)}
            />
          ) : (
            <button type="button" className="kur-baski-ek" onClick={() => setShowBack(true)}>+ Arka yüze de yazı ekle</button>
          )}
          <div className="kur-baski-font" role="group" aria-label="Baskı yazı tipi">
            {PRINT_FONTS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={font === id} onClick={() => setFont(id)}>{label}</button>
            ))}
          </div>
          <div className="kur-baski-renk" role="group" aria-label="Baskı rengi">
            {QUICK_INKS.map((item) => (
              <button key={item.hex} type="button" aria-label={item.ad} title={item.ad} aria-pressed={ink === item.hex} onClick={() => setInk(item.hex)}>
                <i style={{ background: item.hex }} />
              </button>
            ))}
          </div>
          <div className="vid-pair">
            <label className="std-more vid-file">
              <IUpload size={18} /> Görsel bas
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onDesign({ ad: f.name.replace(/\.[^.]+$/, '').slice(0, 24) }, { front: f }); }} />
            </label>
            <Link className="std-more" href={`/tasarla/${mug.slug}?video=1`}>
              <IPencil size={18} /> Tam tasarımcı
            </Link>
          </div>
        </div>
      )}

      {mug && mug.colors.length > 1 && (
        <>
          <Secenekler label="Renkler" options={[['tek', 'Tek renk'], ['hepsi', 'Hepsi tek videoda'], ['ayri', 'Her renge ayrı']] as const} value={s.mode} onPick={(mode) => set({ mode, picked: mode === 'tek' ? [s.picked[0] ?? mug.colors[0]] : [] })} />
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

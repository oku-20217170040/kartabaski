'use client';

// Kurgu masasının araç panelleri: seçenekler hep örnek kareyle gösterilir.
import { useEffect, useMemo, useRef, useState } from 'react';
import { IPlus } from '@/components/tasarim/ikonlar';
import YaziTipiPaneli from '@/components/tasarim/panel/YaziTipiPaneli';
import { INKS } from '@/lib/tasarim/palet';
import { loadFont } from '@/lib/tasarim/yazi-tipleri';
import {
  EFFECTS, EFFECT_IDS, ENTERS, FILTERS, JOINS, JOIN_IDS, LEAVES, LOOPS, MOTIONS, TEXT_ONLY, TEXT_PRESETS, TEXT_STYLES, TextPreset,
} from '@/lib/video/kurgu/katalog';
import { Adjust, Clip, Layer, Look, Project, SPEEDS, TextProps, centre, makeText } from '@/lib/video/kurgu/proje';
import { inkOn } from '@/lib/video/kurgu/oto-kurgu';
import { SOUND_EFFECTS, SoundEffectId } from '@/lib/video/kurgu/sesler';
import { Slider } from '../paneller';
import { boxOf, drawLayer, forgetText } from './katman';
import type { Kit } from './uret';
import Resim from './Resim';

const entries = <T extends string, V>(o: Record<T, V>) => Object.entries(o) as [T, V][];
const percent = (v: number) => `%${Math.round(v * 100)}`;
const small = (w: number, h: number): [number, number] => { const k = 116 / Math.min(w, h); return [Math.round(w * k), Math.round(h * k)]; };

export function Secenekler<T extends string>({ label, options, value, onPick }: { label?: string; options: readonly (readonly [T, string])[]; value: T; onPick: (v: T) => void }) {
  return (
    <div className="vid-field">
      {label && <span className="std-sub">{label}</span>}
      <div className="std-chips" role="group" aria-label={label}>
        {options.map(([id, name]) => <button key={id} type="button" className="std-chip" aria-pressed={value === id} onClick={() => onPick(id)}>{name}</button>)}
      </div>
    </div>
  );
}

/** Hazır renkler ve serbest renk. */
export function Renkler({ label, value, onPick }: { label: string; value: string; onPick: (hex: string) => void }) {
  const list = useMemo(() => Array.from(new Set(['#FFFFFF', '#121214', '#FFC51B', '#CF3128', '#1D47C4', '#F5A9B8', ...INKS.map((i) => i.hex.toUpperCase())])).slice(0, 20), []);
  return (
    <div className="vid-field">
      <span className="std-sub">{label}</span>
      <div className="std-colors" role="group" aria-label={label}>
        {list.map((hex) => <button key={hex} type="button" className="std-color" aria-label={hex} aria-pressed={value.toUpperCase() === hex} onClick={() => onPick(hex)}><i style={{ background: hex }} /></button>)}
        <label className="std-color is-custom" title="Kendi renginiz"><IPlus /><input type="color" value={value} aria-label={`${label}: kendi renginiz`} onChange={(e) => onPick(e.target.value)} /></label>
      </div>
    </div>
  );
}

interface Shot { frame: HTMLCanvasElement | null; stamp: number }
/** Panel açıldığında ekrandaki klibin filtresiz karesi. */
export function useShot(make: (c: HTMLCanvasElement) => void, w: number, h: number, key: string): Shot {
  const [shot, setShot] = useState<Shot>({ frame: null, stamp: 0 }); const job = useRef(make); job.current = make;
  useEffect(() => {
    const t = window.setTimeout(() => { const [a, b] = small(w, h); const c = document.createElement('canvas'); c.width = a; c.height = b; job.current(c); setShot((s) => ({ frame: c, stamp: s.stamp + 1 })); }, 60);
    return () => window.clearTimeout(t);
  }, [w, h, key]);
  return shot;
}

function Karo({ on, name, onPick, children }: { on: boolean; name: string; onPick: () => void; children: React.ReactNode }) {
  return <button type="button" className="kur-tile" aria-pressed={on} onClick={onPick}>{children}<span>{name}</span></button>;
}
const Bekleyen = ({ w, h }: { w: number; h: number }) => <span className="kur-pic" style={{ aspectRatio: `${w} / ${h}` }} />;

interface LookProps { kit: Kit; shot: Shot; w: number; h: number; look: Look; onLook: (next: Partial<Look>, tag?: string) => void; onAll?: () => void }
export function FiltrePaneli({ kit, shot, w, h, look, onLook, onAll }: LookProps) {
  const [a, b] = small(w, h);
  return (
    <>
      {look.filter !== 'yok' && <Slider label="Güç" value={look.power} min={0.1} max={1} step={0.05} show={percent(look.power)} onChange={(power) => onLook({ power }, 'filtre-guc')} />}
      <div className="kur-tiles">
        {entries(FILTERS).map(([id, f]) => (
          <Karo key={id} on={look.filter === id} name={f.ad} onPick={() => onLook({ filter: id })}>
            {shot.frame ? <Resim width={a} height={b} version={shot.stamp} draw={(c) => kit.stage.sampleLook(c, shot.frame!, { ...look, adjust: { isik: 0, kontrast: 0, doygun: 0, sicak: 0, soluk: 0 }, effect: 'yok', filter: id, power: 1 })} /> : <Bekleyen w={a} h={b} />}
          </Karo>
        ))}
      </div>
      {onAll && <button type="button" className="std-more" onClick={onAll}>Bütün kliplere uygula</button>}
    </>
  );
}
export function EfektPaneli({ kit, shot, w, h, look, onLook, onAll }: LookProps) {
  const [a, b] = small(w, h);
  return (
    <>
      {look.effect !== 'yok' && <Slider label="Güç" value={look.effectPower} min={0.1} max={1} step={0.05} show={percent(look.effectPower)} onChange={(effectPower) => onLook({ effectPower }, 'efekt-guc')} />}
      <div className="kur-tiles">
        {EFFECT_IDS.map((id) => (
          <Karo key={id} on={look.effect === id} name={EFFECTS[id].ad} onPick={() => onLook({ effect: id })}>
            {shot.frame ? <Resim width={a} height={b} version={shot.stamp} draw={(c) => kit.stage.sampleLook(c, shot.frame!, { ...look, filter: 'yok', effect: id, effectPower: 0.9 }, 0.62)} /> : <Bekleyen w={a} h={b} />}
          </Karo>
        ))}
      </div>
      {onAll && <button type="button" className="std-more" onClick={onAll}>Bütün kliplere uygula</button>}
    </>
  );
}
const ADJUST: [keyof Adjust, string][] = [['isik', 'Parlaklık'], ['kontrast', 'Kontrast'], ['doygun', 'Renk canlılığı'], ['sicak', 'Sıcaklık'], ['soluk', 'Solukluk']];
export function AyarPaneli({ look, onLook }: Pick<LookProps, 'look' | 'onLook'>) {
  const set = (k: keyof Adjust, v: number) => onLook({ adjust: { ...look.adjust, [k]: Math.abs(v) < 0.04 ? 0 : v } }, `ayar-${k}`);
  return (
    <>
      {ADJUST.map(([k, name]) => <Slider key={k} label={name} value={look.adjust[k]} min={k === 'soluk' ? 0 : -1} max={1} step={0.02} show={String(Math.round(look.adjust[k] * 100))} onChange={(v) => set(k, v)} />)}
      <button type="button" className="std-more" onClick={() => onLook({ adjust: { isik: 0, kontrast: 0, doygun: 0, sicak: 0, soluk: 0 } })}>Sıfırla</button>
    </>
  );
}

export function GecisPaneli({ kit, a, b, w, h, clip, onJoin, onAll }: { kit: Kit; a: Shot; b: Shot; w: number; h: number; clip: Clip; onJoin: (j: Clip['join'], tag?: string) => void; onAll: (mode: 'ayni' | 'karisik') => void }) {
  const [x, y] = small(w, h);
  return (
    <>
      {clip.join.kind !== 'kesme' && <Slider label="Süre" value={clip.join.seconds} min={0.2} max={1.6} step={0.1} show={`${clip.join.seconds.toFixed(1).replace('.', ',')} sn`} onChange={(seconds) => onJoin({ ...clip.join, seconds }, 'gecis-sure')} />}
      <div className="vid-pair">
        <button type="button" className="std-more" onClick={() => onAll('ayni')}>Hepsine uygula</button>
        <button type="button" className="std-more" onClick={() => onAll('karisik')}>Hepsine karışık koy</button>
      </div>
      <div className="kur-tiles">
        {JOIN_IDS.map((id) => (
          <Karo key={id} on={clip.join.kind === id} name={JOINS[id]} onPick={() => onJoin({ ...clip.join, kind: id })}>
            {a.frame && b.frame ? <Resim width={x} height={y} version={`${a.stamp}-${b.stamp}`} draw={(c) => { if (id === 'kesme') { const g = c.getContext('2d')!; g.drawImage(a.frame!, 0, 0); g.drawImage(b.frame!, x / 2, 0, x / 2, y, x / 2, 0, x / 2, y); } else kit.stage.sampleJoin(c, a.frame!, b.frame!, id, 0.45); }} /> : <Bekleyen w={x} h={y} />}
          </Karo>
        ))}
      </div>
    </>
  );
}

export function HizPaneli({ clip, onSpeed }: { clip: Clip; onSpeed: (s: number) => void }) {
  return (
    <>
      <div className="std-choice is-three">{SPEEDS.map((s) => <button key={s} type="button" aria-pressed={clip.speed === s} onClick={() => onSpeed(s)}><b>{String(s).replace('.', ',')}x</b></button>)}</div>
      <p className="std-note">{clip.kind === 'video' ? 'Hız değişince videonun kendi sesi de incelir ya da kalınlaşır.' : 'Kupanın hareketi hızlanır ya da ağırlaşır.'}</p>
    </>
  );
}

export function HareketPaneli({ clip, onMotion }: { clip: Clip; onMotion: (m: string) => void }) {
  return <Secenekler label="Kamera" options={entries(MOTIONS)} value={clip.motion as keyof typeof MOTIONS} onPick={onMotion} />;
}

/** Kadraj: doldur, sığdır, büyüt, döndür, çevir. */
export function KadrajPaneli({ clip, back, onClip, onBack }: { clip: Clip; back: Project['back']; onClip: (c: Partial<Clip>, tag?: string) => void; onBack: (b: Project['back']) => void }) {
  const { place } = clip; const media = clip.kind === 'video' || clip.kind === 'foto';
  return (
    <>
      {media && <Secenekler options={[['doldur', 'Ekranı doldur'], ['sigdir', 'Tamamı görünsün']]} value={clip.fit} onPick={(fit) => onClip({ fit, place: centre({ flip: place.flip }) })} />}
      <Slider label="Yakınlık" value={place.scale} min={0.3} max={4} step={0.02} show={percent(place.scale)} onChange={(scale) => onClip({ place: { ...place, scale } }, 'kadraj')} />
      <div className="vid-pair">
        <button type="button" className="std-more" onClick={() => onClip({ place: { ...place, rot: place.rot + Math.PI / 2 } })}>Çeyrek döndür</button>
        <button type="button" className="std-more" onClick={() => onClip({ place: { ...place, flip: !place.flip } })}>Aynala</button>
        <button type="button" className="std-more" onClick={() => onClip({ place: centre() })}>Sıfırla</button>
      </div>
      <p className="std-note">Görüntüyü önizlemede parmağınızla da taşıyıp büyütebilirsiniz.</p>
      {media && <ZeminSec back={back} onBack={onBack} />}
    </>
  );
}
export function ZeminSec({ back, onBack }: { back: Project['back']; onBack: (b: Project['back']) => void }) {
  return (
    <>
      <Secenekler label="Boş kalan yer" options={[['bulanik', 'Görüntünün buğusu'], ['renk', 'Düz renk']]} value={back.kind} onPick={(kind) => onBack({ ...back, kind })} />
      {back.kind === 'renk' && <Renkler label="Renk" value={back.color} onPick={(color) => onBack({ ...back, color })} />}
    </>
  );
}

/** Yazının küçük resmi: gerçek çizimin aynısı. */
function YaziKaresi({ x, enter = 'yok', version }: { x: TextProps; enter?: string; version?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { let on = true; loadFont(x.font).then(() => { if (on) { forgetText(); setReady(true); } }, () => { if (on) setReady(true); }); return () => { on = false; }; }, [x.font]);
  return (
    <Resim width={200} height={112} className="is-yazi" version={`${ready}-${JSON.stringify(x)}-${version ?? ''}`} draw={(c) => {
      const ctx = c.getContext('2d')!; const l = makeText('', 0, 9, x, { enter, leave: 'yok' });
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, 200, 112);
      const b = boxOf(ctx, l, 600, 600, null); const k = Math.min(3.4, 176 / b.w, 84 / b.h);
      ctx.translate(100, 56); ctx.scale(k, k); ctx.translate(-300, -300);
      drawLayer({ ctx, W: 600, H: 600, t: 4, beat: 0, picture: null, still: true }, l);
    }} />
  );
}
export function YaziEkle({ onPick }: { onPick: (t: TextPreset) => void }) {
  return <div className="kur-tiles is-wide">{TEXT_PRESETS.map((t) => <button key={t.id} type="button" className="kur-tile is-yazi" aria-label={`${t.text} biçiminde yazı ekle`} onClick={() => onPick(t)}><YaziKaresi x={{ text: t.text, font: t.font, style: t.style, color: t.color, accent: t.accent, align: 'orta', size: 1 }} /></button>)}</div>;
}
type TextTab = 'yaz' | 'stil' | 'tip' | 'renk' | 'hareket';
export function YaziPaneli({ layer, tab, onTab, onText, onLayer, focus }: { layer: Layer; tab: TextTab; onTab: (t: TextTab) => void; onText: (x: Partial<TextProps>, tag?: string) => void; onLayer: (l: Partial<Layer>, tag?: string) => void; focus: boolean }) {
  const x = layer.text!; const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { if (focus && tab === 'yaz') { area.current?.focus(); area.current?.select(); } }, [focus, tab, layer.id]);
  return (
    <>
      <div className="std-segment" role="group" aria-label="Yazı ayarları">
        {([['yaz', 'Yaz'], ['stil', 'Stil'], ['tip', 'Tip'], ['renk', 'Renk'], ['hareket', 'Hareket']] as const).map(([id, n]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>{n}</button>)}
      </div>
      {tab === 'yaz' && (
        <>
          <textarea ref={area} className="std-input std-text" rows={2} maxLength={300} value={x.text} aria-label="Yazı" placeholder="Yazınızı yazın" onChange={(e) => onText({ text: e.target.value }, 'yazi-metin')} />
          <Slider label="Büyüklük" value={layer.place.scale} min={0.3} max={4} step={0.02} show={percent(layer.place.scale)} onChange={(scale) => onLayer({ place: { ...layer.place, scale } }, 'yazi-boy')} />
          <Secenekler options={[['sol', 'Sola'], ['orta', 'Ortala'], ['sag', 'Sağa']]} value={x.align} onPick={(align) => onText({ align })} />
        </>
      )}
      {tab === 'stil' && (
        <div className="kur-tiles is-wide">{Object.keys(TEXT_STYLES).map((id) => <Karo key={id} on={x.style === id} name={TEXT_STYLES[id].ad} onPick={() => onText({ style: id, ...(['kutu', 'yuvarlak'].includes(id) ? { color: inkOn(x.accent) } : id === 'beyazkutu' ? {} : TEXT_STYLES[x.style]?.box && x.color === '#121214' ? { color: '#FFFFFF' } : {}) })}><YaziKaresi x={{ ...x, text: x.text.split(/\s+/).slice(0, 2).join(' ').slice(0, 14) || 'Yazı', style: id, color: ['kutu', 'yuvarlak'].includes(id) ? inkOn(x.accent) : x.color, size: 1, align: 'orta' }} /></Karo>)}</div>
      )}
      {tab === 'tip' && <YaziTipiPaneli value={x.font} text={x.text} onPick={(font) => onText({ font })} />}
      {tab === 'renk' && (
        <>
          <Renkler label="Yazı" value={x.color} onPick={(color) => onText({ color })} />
          <Renkler label="İkinci renk (kutu, kenar, gölge)" value={x.accent} onPick={(accent) => onText({ accent })} />
          <Slider label="Görünürlük" value={layer.opacity} min={0.1} max={1} step={0.05} show={percent(layer.opacity)} onChange={(opacity) => onLayer({ opacity }, 'yazi-opak')} />
        </>
      )}
      {tab === 'hareket' && <AnimasyonPaneli layer={layer} onLayer={onLayer} />}
    </>
  );
}
export type { TextTab };

export function AnimasyonPaneli({ layer, onLayer }: { layer: Layer; onLayer: (l: Partial<Layer>) => void }) {
  return (
    <>
      <Secenekler label="Giriş" options={entries(ENTERS).filter(([id]) => layer.text || !TEXT_ONLY.has(id))} value={layer.enter as keyof typeof ENTERS} onPick={(enter) => onLayer({ enter })} />
      <Secenekler label="Süren hareket" options={entries(LOOPS)} value={layer.loop as keyof typeof LOOPS} onPick={(loop) => onLayer({ loop })} />
      <Secenekler label="Çıkış" options={entries(LEAVES)} value={layer.leave as keyof typeof LEAVES} onPick={(leave) => onLayer({ leave })} />
    </>
  );
}

export function EfektSesleri({ onPick, onPlay }: { onPick: (id: SoundEffectId) => void; onPlay: (id: SoundEffectId) => void }) {
  return (
    <>
      <div className="kur-fx">{entries(SOUND_EFFECTS).map(([id, s]) => <button key={id} type="button" onClick={() => { onPlay(id); onPick(id); }}>{s.ad}</button>)}</div>
      <p className="std-note">Dokunduğunuz ses, çizginin durduğu ana eklenir.</p>
    </>
  );
}

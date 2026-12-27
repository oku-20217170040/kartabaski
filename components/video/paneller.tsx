'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { FEATURED, fontInfo, fontSpec, loadFont } from '@/lib/tasarim/yazi-tipleri';
import {
  BACKGROUNDS, BackgroundId, isPhoto, CORNERS, LIGHTS, MAX_SCENES, MOVES, MOVE_IDS, MoveId, PARTICLES, ParticleId, Plan, RATIOS, RATIO_IDS,
  Scene, TEXT_ANIMS, TEXT_PLACES, TEXT_STYLES, TRANSITIONS, maxText, newSceneId,
} from '@/lib/video/model';
import { MUSIC_MOODS, MusicMood, Track } from '@/lib/video/muzikler';
import { PALETTES, TEMPLATES, TEMPLATE_GROUPS, TemplateGroup, VideoTemplate, inGroup } from '@/lib/video/sablonlar';
import { isRhythmPlan, soundName } from '@/lib/video/ritim-kurgu';
import { HOOKS, Hook, applyHook, hookOf } from '@/lib/video/hook';
import { Rhythm, beatAt, steadyRhythm } from '@/lib/video/ritim';
import {
  ICheck, IClose, ICopy, IDown, IFilm, IMusic, IPlus, ISave, IShuffle, ITrash, IUp, IWand,
} from '@/components/tasarim/ikonlar';
import { Cut, Engine, makeCut } from './motor';
import { Sound, peaks } from './ses';
import { drawBackground, drawParticles } from './zemin';
import { readyPhoto } from './resim';
import { videoFont } from './use-studyo';
import Kare from './Kare';
import BaglantiylaEkle from './BaglantiylaEkle';
import SesKaydi from './SesKaydi';
import Ilahiler from './Ilahiler';
import TrendMuzikler from './TrendMuzikler';
import { ILAHI_TEMPLATES, ilahiOf } from '@/lib/video/ilahiler';
import { TREND_KATEGORILER, TREND_TEMPLATES, TrendKategori, filterTrend, trendOf, trendPlan, trendPlanId } from '@/lib/video/trend-muzikler';

export type Change = (next: (p: Plan) => Plan, tag?: string) => void;
interface Base { plan: Plan; change: Change }

const entries = <T extends string>(o: Record<T, string>) => Object.entries(o) as [T, string][];

export function Segment<T extends string>({ label, options, value, onChange }: { label: string; options: Record<T, string>; value: T; onChange: (v: T) => void }) {
  return (
    <div className="vid-field">
      <span className="std-sub">{label}</span>
      <div className="std-chips" role="group" aria-label={label}>
        {entries(options).map(([id, name]) => (
          <button key={id} type="button" className="std-chip" aria-pressed={value === id} onClick={() => onChange(id)}>{name}</button>
        ))}
      </div>
    </div>
  );
}

export function Slider({ label, value, min, max, step, show, onChange }: { label: string; value: number; min: number; max: number; step: number; show: string; onChange: (v: number) => void }) {
  return (
    <label className="vid-slide">
      <span className="std-sub">{label} <b>{show}</b></span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  );
}

export function Check({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return <label className="std-check"><input type="checkbox" checked={value} onChange={(e) => onChange(e.target.checked)} />{label}</label>;
}

const percent = (v: number) => `%${Math.round(v * 100)}`;
export const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// ── Şablonlar ──────────────────────────────────────────────────────────────

interface TemplateProps extends Base {
  engine: Engine; version: number; own: VideoTemplate[];
  onPick: (t: VideoTemplate) => void; onSurprise: () => void; onAuto?: () => void; onRhythm: () => void; onSave?: () => void; onRemove?: (id: string) => void;
}

export function SablonPaneli({ plan, engine, version, own, onPick, onSurprise, onAuto, onRhythm, onSave, onRemove }: TemplateProps) {
  const { w, h } = RATIOS[plan.ratio];
  const width = 220; const height = Math.round((width * h) / w);
  const [group, setGroup] = useState<TemplateGroup | 'hepsi' | 'kendi' | 'trend' | 'ilahi'>('hepsi');
  const [trendKat, setTrendKat] = useState<TrendKategori>('hepsi');
  const list = useMemo<VideoTemplate[]>(() => {
    if (group === 'trend') {
      return trendKat === 'hepsi'
        ? TREND_TEMPLATES
        : filterTrend(trendKat).map((s) => ({ id: trendPlanId(s.id, s.stil), label: s.ad, plan: trendPlan(s) }));
    }
    if (group === 'ilahi') return ILAHI_TEMPLATES;
    return [...own, ...TEMPLATES].filter((t) => group === 'hepsi' || (group === 'kendi' ? t.own : inGroup(t.id, group)));
  }, [own, group, trendKat]);
  const cuts = useMemo(() => list.map((t) => {
    const p: Plan = { ...t.plan, ratio: plan.ratio, name: plan.name, watermark: { ...t.plan.watermark, on: false } };
    const cut = makeCut(p, null, videoFont(p.font));
    // Yazının ve kupanın birlikte göründüğü bir an.
    const slot = cut.slots.find((s) => s.index > 0 && s.scene.text) ?? cut.slots[0];
    return { t, cut, at: slot.from + (slot.to - slot.from) * 0.7 };
  }), [list, plan.ratio, plan.name]);
  return (
    <>
      <div className={`vid-pair${onAuto ? ' has-auto' : ''}`}>
        {onAuto && (
          <button type="button" className="btn btn-primary btn-block vid-auto" onClick={onAuto}>
            <IWand size={22} /> <span><b>Oto video</b><small>Hook, müzik ve renkleri tasarıma göre seçer. Her basışta yenisini kurar.</small></span>
          </button>
        )}
        <button type="button" className="std-more" onClick={onRhythm}><IMusic size={20} /> Sesten video</button>
        <button type="button" className="std-more" onClick={onSurprise}><IShuffle size={20} /> Sürpriz yap</button>
      </div>
      <div className="std-chips" role="group" aria-label="Şablon türü">
        {([['hepsi', 'Hepsi'], ...(own.length ? [['kendi', 'Kaydettiklerim'] as const] : []), ...(onSave ? [['trend', 'Trend Müzikler'] as const, ['ilahi', 'İlahiye göre'] as const] : []), ...entries(TEMPLATE_GROUPS)] as [typeof group, string][]).map(([id, name]) => (
          <button key={id} type="button" className="std-chip" aria-pressed={group === id} onClick={() => setGroup(id)}>{name}</button>
        ))}
      </div>
      {group === 'trend' && (
        <div className="std-chips" role="group" aria-label="Trend müzik kategorisi">
          {(entries(TREND_KATEGORILER) as [TrendKategori, string][]).map(([id, name]) => (
            <button key={id} type="button" className="std-chip" aria-pressed={trendKat === id} onClick={() => setTrendKat(id)}>{name}</button>
          ))}
        </div>
      )}
      <div className="vid-templates">
        {cuts.map(({ t, cut, at }) => {
          const tr = trendOf(t.plan);
          return (
            <div key={t.id} className="vid-template">
              <button type="button" aria-pressed={plan.template === t.id} onClick={() => onPick(t)}>
                <Kare engine={engine} cut={cut} at={at} width={width} height={height} version={version} />
                <b>{t.label}</b>
                {tr && <small>{tr.s.kim.split(',')[0]} · {tr.s.bpm} BPM</small>}
              </button>
              {t.own && onRemove && <button type="button" className="vid-remove" aria-label={`${t.label} şablonunu sil`} onClick={() => onRemove(t.id)}><ITrash size={18} /></button>}
            </div>
          );
        })}
      </div>
      {onSave && <button type="button" className="std-chip vid-row" onClick={onSave}><ISave size={20} /> Bu kurguyu şablon olarak kaydet</button>}
    </>
  );
}

// ── Hook ───────────────────────────────────────────────────────────────────

const HOOK_MOVES: MoveId[] = ['carpma', 'siluet', 'patlama', 'yagmur', 'firil', 'rampa', 'savrul', 'detay', 'dusus', 'tepeden', 'ucus', 'yuvarlan', 'belir', 'dolly'];

export function HookPaneli({ plan, change, engine, version, onPlay }: Base & { engine: Engine; version: number; onPlay: () => void }) {
  const now = hookOf(plan);
  const { w, h } = RATIOS[plan.ratio];
  const width = 220; const height = Math.round((width * h) / w);
  const { ratio, name, background, ink, accent, font, textStyle, textSize, light } = plan;
  const cuts = useMemo(() => {
    const base: Plan = { ...TEMPLATES[0].plan, ratio, name, background, ink, accent, font, textStyle, textSize, light, particles: 'yok', seconds: 5, sign: false, watermark: { on: false, place: 'alt' } };
    return HOOKS.map((hook) => ({ hook, cut: makeCut({ ...applyHook({ ...base, scenes: [] }, hook) }, steadyRhythm(5), videoFont(font)) }));
  }, [ratio, name, background, ink, accent, font, textStyle, textSize, light]);
  const set = (hook: Pick<Hook, 'move' | 'text'>, tag?: string) => change((p) => applyHook(p, hook), tag);
  return (
    <>
      <label className="vid-field"><span className="std-sub">İlk saniyede okunan yazı</span>
        <input className="std-input" value={now?.text ?? ''} maxLength={maxText(now?.text ?? '')} placeholder="Ör. Durun, buna bakın" onChange={(e) => set({ move: now?.move ?? 'carpma', text: e.target.value }, 'hook')} />
        <small className="std-note">Kısa tutun: 2–5 kelime, kaydıran parmağı durdurur.</small>
      </label>
      {now && (
        <Segment label="Açılış hareketi" options={Object.fromEntries(HOOK_MOVES.map((m) => [m, MOVES[m]])) as Record<MoveId, string>} value={now.move} onChange={(move) => { set({ move, text: now.text }); onPlay(); }} />
      )}
      <div className="vid-field"><span className="std-sub">Hazır hook’lar</span>
        <div className="vid-templates">
          {cuts.map(({ hook, cut }) => (
            <div key={hook.id} className="vid-template">
              <button type="button" aria-label={hook.text} aria-pressed={now?.text === hook.text && now.move === hook.move} onClick={() => { set(hook); onPlay(); }}>
                <Kare engine={engine} cut={cut} at={3.9} width={width} height={height} version={version} />
              </button>
            </div>
          ))}
        </div>
      </div>
      {now && plan.scenes.length > 1 && <button type="button" className="std-chip vid-row" onClick={() => change((p) => applyHook(p, null))}><ITrash size={20} /> Hook’suz başlat</button>}
    </>
  );
}

// ── Müzik ──────────────────────────────────────────────────────────────────

const BARS = 90;
function Dalga({ sound, start, seconds, onStart }: { sound: Sound; start: number; seconds: number; onStart: (s: number) => void }) {
  const total = sound.buffer.duration;
  const bars = useMemo(() => peaks(sound.rhythm, BARS), [sound]);
  const last = Math.max(0, total - seconds);
  const grab = useRef<number | null>(null);
  if (last < 0.5) return null;
  const at = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * total; };
  const move = (s: number) => onStart(Math.round(Math.min(last, Math.max(0, s)) * 10) / 10);
  return (
    <div className="vid-field">
      <span className="std-sub">Müziğin hangi yeri? <b>{clock(start)} – {clock(start + seconds)}</b></span>
      <div
        className="vid-wave"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          const x = at(e);
          grab.current = x >= start && x <= start + seconds ? x - start : seconds / 2;
          move(x - grab.current);
        }}
        onPointerMove={(e) => { if (grab.current !== null) move(at(e) - grab.current); }}
        onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
      >
        <svg viewBox={`0 0 ${BARS} 40`} preserveAspectRatio="none" aria-hidden="true">
          {bars.map((v, i) => {
            const s = (i / BARS) * total;
            return <rect key={i} className={s >= start && s <= start + seconds ? 'is-on' : undefined} x={i + 0.15} width={0.7} y={20 - 18 * v - 1} height={36 * v + 2} />;
          })}
        </svg>
        <i style={{ left: `${(start / total) * 100}%`, width: `${(seconds / total) * 100}%` }} />
      </div>
      <input className="sr-only" type="range" aria-label="Müziğin başlangıcı (saniye)" min={0} max={last} step={0.5} value={start} onChange={(e) => move(Number(e.target.value))} />
    </div>
  );
}

const LANES = ['Davul', 'Ezgi', 'Zil'];
/** Kupanın duyduğu vuruşlar: videodaki her hareketin karşılığı burada görünür. */
function Duyulan({ rhythm }: { rhythm: Rhythm }) {
  const lanes = useMemo(() => LANES.map((name, voice) => ({ name, hits: rhythm.hits.filter((h) => h.voice === voice && h.t < rhythm.seconds) })), [rhythm]);
  if (!rhythm.hits.length) return null;
  return (
    <div className="vid-field">
      <span className="std-sub">Kupanın duyduğu</span>
      <div className="vid-lanes">
        {lanes.map(({ name, hits }) => (
          <div key={name}>
            <b>{name}</b>
            <svg viewBox="0 0 100 10" preserveAspectRatio="none" role="img" aria-label={`${name}: ${hits.length} vuruş`}>
              {hits.map((h) => <rect key={h.t} x={(h.t / rhythm.seconds) * 100} y={10 - 10 * h.power} width={0.55} height={10 * h.power} />)}
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}

interface MusicProps extends Base {
  /** Videoya düşen bölümün ritmi. */
  rhythm: Rhythm; onRecorded: (f: File) => void; onRecording: (on: boolean) => void;
  tracks: Track[]; sound: Sound | null; loading: boolean; error: string; start: number;
  onFile: (f: File) => void; /** Bağlantıyla ekleme (yalnız yönetici). */ link?: boolean; adding: boolean; onRhythm: () => void; /** Eklenen müzikte video kendiliğinden yeniden kurulsun mu? */ follow: boolean; onFollow: (v: boolean) => void; onKeep?: () => void; keeping?: string; onRemove?: (id: string) => void;
  /** Yalnız yönetici: çok dinlenen ilahiler ve taslakları. */
  engine: Engine; version: number; onSong?: (t: VideoTemplate) => void;
}

export function MuzikPaneli({ rhythm, onRecorded, onRecording, plan, change, tracks, sound, loading, error, start, onFile, link, adding, onRhythm, follow, onFollow, onKeep, keeping, onRemove, engine, version, onSong }: MusicProps) {
  const now = tracks.find((t) => t.id === plan.music.id);
  const [mood, setMood] = useState<MusicMood | 'kendi' | 'hepsi' | 'trend' | 'ilahi'>(onSong && trendOf(plan) ? 'trend' : onSong && ilahiOf(plan) ? 'ilahi' : 'hepsi');
  const set = (patch: Partial<Plan['music']>, tag?: string) => change((p) => ({ ...p, music: { ...p.music, ...patch } }), tag);
  const own = tracks.some((t) => t.tur === 'kendi');
  const shown = tracks.filter((t) => t.tur !== 'ilahi' && (mood === 'hepsi' || t.tur === mood));
  const tabs = onSong && (
    <div className="vid-iki is-uc" role="group" aria-label="Müzik kaynağı">
      <button type="button" aria-pressed={mood === 'trend'} onClick={() => setMood('trend')}>Trend Müzikler</button>
      <button type="button" aria-pressed={mood === 'ilahi'} onClick={() => setMood('ilahi')}>İlahiler</button>
      <button type="button" aria-pressed={mood !== 'ilahi' && mood !== 'trend'} onClick={() => setMood((m) => (m === 'ilahi' || m === 'trend' ? 'hepsi' : m))}>Müzik ve sesim</button>
    </div>
  );
  if (mood === 'trend' && onSong) return <>{tabs}<TrendMuzikler plan={plan} engine={engine} version={version} adding={adding} onPick={onSong} onFile={onFile} />{error && <p className="std-error" role="alert">{error}</p>}</>;
  if (mood === 'ilahi' && onSong) return <>{tabs}<Ilahiler plan={plan} engine={engine} version={version} adding={adding} onPick={onSong} onFile={onFile} />{error && <p className="std-error" role="alert">{error}</p>}</>;
  return (
    <>
      {tabs}
      <button type="button" className="btn btn-primary btn-block vid-auto" disabled={!sound} onClick={onRhythm}>
        <IWand size={22} />
        <span>
          <b>{isRhythmPlan(plan) ? 'Aynı sesten yenisini türet' : 'Sesten video türet'}</b>
          <small>{sound ? `Duyulan: ${soundName(sound.rhythm)}${sound.rhythm.kind === 'muzik' ? `, dakikada ${Math.round(sound.rhythm.bpm)} vuruş` : ''}. Hareket, renk ve sahneler bu sesten çıkar.` : loading ? 'Ses dinleniyor…' : 'Önce bir ses ekleyin, kaydedin ya da müzik seçin.'}</small>
        </span>
      </button>
      <div className="vid-pair">
        {([['Ses ya da müzik ekle', 'audio/*', <IMusic key="m" size={20} />], ['Videodan ses al', 'video/*', <IFilm key="f" size={20} />]] as const).map(([label, accept, icon]) => (
          <label key={accept} className={`std-more vid-file${adding ? ' is-busy' : ''}`}>
            {icon} {adding ? 'Hazırlanıyor…' : label}
            <input type="file" className="sr-only" accept={accept} disabled={adding} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
          </label>
        ))}
        <SesKaydi busy={adding} onState={onRecording} onDone={onRecorded} />
      </div>
      <p className="std-note">
        Her ses olur: şarkı, sözünüz, bir kahkaha, kaşık sesi.{!link && <> Müziğiniz yoksa <a className="vid-link" href="https://mixkit.co/free-stock-music/" target="_blank" rel="noopener noreferrer">Mixkit’ten üyeliksiz indirin</a>, sonra buradan ekleyin.</>}
      </p>
      {link && <BaglantiylaEkle busy={adding} onFile={onFile} />}
      <Check label="Eklediğim sesten video kendiliğinden türesin" value={follow} onChange={onFollow} />
      {onKeep && <button type="button" className="std-chip vid-row" disabled={Boolean(keeping)} onClick={onKeep}><ISave size={20} /> {keeping || 'Müziği kitaplığa kaydet'}</button>}
      {error && <p className="std-error" role="alert">{error}</p>}
      {sound && <Dalga sound={sound} start={start} seconds={plan.seconds} onStart={(s) => set({ start: s }, 'baslangic')} />}
      {sound && <Duyulan rhythm={rhythm} />}
      <div className="std-chips" role="group" aria-label="Müzik türü">
        {([['hepsi', 'Hepsi'], ...(own ? [['kendi', 'Eklediklerim'] as const] : []), ...entries(MUSIC_MOODS)] as [typeof mood, string][]).map(([id, name]) => (
          <button key={id} type="button" className="std-chip" aria-pressed={mood === id} onClick={() => setMood(id)}>{name}</button>
        ))}
      </div>
      <ul className="vid-tracks">
        <li><button type="button" aria-pressed={!plan.music.id} onClick={() => set({ id: null, start: null })}><i><IClose size={20} /></i><b>Müziksiz</b></button></li>
        {shown.map((t) => (
          <li key={t.id}>
            <button type="button" aria-pressed={t.id === plan.music.id} data-mood={t.tur} onClick={() => set({ id: t.id, start: null })}>
              <i>{t.id === plan.music.id && !loading ? <ICheck size={20} /> : <IMusic size={20} />}</i>
              <b>{t.ad}</b>
              <small>{t.id === plan.music.id && loading ? 'Yükleniyor…' : `${t.tur === 'kendi' ? 'Sizin' : t.tur === 'ilahi' ? 'İlahi' : MUSIC_MOODS[t.tur]} · ${clock(t.sure)}`}</small>
            </button>
            {onRemove && t.id.startsWith('k-') && <button type="button" className="std-icon-btn" aria-label={`${t.ad} müziğini sil`} onClick={() => onRemove(t.id)}><ITrash size={20} /></button>}
          </li>
        ))}
      </ul>
      <Slider label="Müzik sesi" value={plan.music.volume} min={0} max={1} step={0.05} show={percent(plan.music.volume)} onChange={(volume) => set({ volume }, 'ses')} />
      <Slider label="Kupa müziğe ne kadar uysun?" value={plan.power} min={0} max={1} step={0.05} show={percent(plan.power)} onChange={(power) => change((p) => ({ ...p, power }), 'guc')} />
      <Check label="Sahne geçişlerine ses efekti" value={plan.music.sfx} onChange={(sfx) => set({ sfx })} />
      <p className="std-note">
        {now?.tur === 'kendi' || now?.tur === 'ilahi'
          ? 'Eklediğiniz müziği yalnız kullanma hakkınız varsa paylaşın; sosyal medya telifli müzikli videoları kapatabilir.'
          : 'Hazır müzikler kamu malı (CC0) ya da kendi üretimimizdir: sosyal medyada serbestçe kullanılır.'}
      </p>
    </>
  );
}

// ── Yazı ───────────────────────────────────────────────────────────────────

/** Art arda sahnelerde aynı kalan yazı tek kutuda düzenlenir. */
function textRuns(scenes: Scene[]) {
  const runs: { text: string; ids: string[] }[] = [];
  scenes.forEach((s, i) => {
    const prev = scenes[i - 1];
    if (prev && prev.text === s.text && prev.place === s.place) runs[runs.length - 1].ids.push(s.id);
    else runs.push({ text: s.text, ids: [s.id] });
  });
  return runs;
}

const FONT_CHOICES = ['duz', 'anton', 'bebas-neue', 'montserrat', 'baloo-2', 'luckiest-guy', 'bangers', 'pacifico', 'dancing-script', 'caveat-brush', 'righteous', 'alfa-slab-one', 'playfair-display', 'paytone-one', 'press-start-2p', 'great-vibes'];

function Tip({ id, on, onPick }: { id: string; on: boolean; onPick: () => void }) {
  const [ready, setReady] = useState(false);
  useEffect(() => { let alive = true; loadFont(id).then(() => { if (alive) setReady(true); }, () => undefined); return () => { alive = false; }; }, [id]);
  const spec = fontSpec(id);
  return (
    <button type="button" className="std-font" aria-pressed={on} aria-label={fontInfo(id).ad} onClick={onPick}>
      <span style={ready ? { fontFamily: spec.family, fontWeight: spec.weight, fontSize: 21 } : undefined}>Kahve</span>
    </button>
  );
}

export function RenkPaleti({ plan, change }: Base) {
  return (
    <div className="vid-field">
      <span className="std-sub">Renkler</span>
      <div className="vid-palettes" role="group" aria-label="Renk takımı">
        {PALETTES.map((p) => (
          <button
            key={p.a} type="button" aria-label={`Renk takımı ${p.a}`} aria-pressed={plan.background.a === p.a && plan.accent === p.accent}
            onClick={() => change((x) => ({ ...x, background: { ...x.background, a: p.a, b: p.b }, ink: p.ink, accent: p.accent }))}
            style={{ background: p.a }}
          ><i style={{ background: p.ink }} /><i style={{ background: p.accent }} /></button>
        ))}
      </div>
    </div>
  );
}

export function YaziPaneli({ plan, change, full }: Base & { full: boolean }) {
  // Kutular sahnelere göre sabittir: yazı silinince ya da komşusuyla aynı olunca kutu kaybolmaz, odak kaçmaz.
  const key = [plan.template, ...plan.scenes.map((s) => s.id)].join();
  const boxes = useRef<{ key: string; runs: ReturnType<typeof textRuns> }>({ key: '', runs: [] });
  if (boxes.current.key !== key) boxes.current = { key, runs: textRuns(plan.scenes) };
  const { runs } = boxes.current;
  const textOf = (id: string) => plan.scenes.find((s) => s.id === id)?.text ?? '';
  const opening = Boolean(hookOf(plan));
  const setText = (ids: string[], text: string) => change((p) => ({ ...p, scenes: p.scenes.map((s) => (ids.includes(s.id) ? { ...s, text } : s)) }), `yazi:${ids[0]}`);
  const fonts = FONT_CHOICES.includes(plan.font) ? FONT_CHOICES : [plan.font, ...FONT_CHOICES];
  const named = plan.scenes.some((s) => s.text.includes('{ad}'));
  return (
    <>
      <label className="vid-field"><span className="std-sub">İsim ya da başlık</span>
        <input className="std-input" value={plan.name} maxLength={40} placeholder="Ör. Zeynep" onChange={(e) => { const name = e.target.value; change((p) => ({ ...p, name }), 'ad'); }} />
        {!named && <small className="std-note">Bu kurguda isim geçmiyor. Bir yazının içine {'{ad}'} yazarsanız isim oraya gelir.</small>}
      </label>
      <div className="vid-field">
        <span className="std-sub">Videodaki yazılar</span>
        {runs.map((r, i) => (r.text || full || textOf(r.ids[0]) ? (
          <input key={r.ids[0]} className="std-input" value={textOf(r.ids[0])} maxLength={maxText(textOf(r.ids[0]))} aria-label={opening && !i ? 'Açılış yazısı' : `${i + 1}. yazı`} placeholder="Yazı yok" onChange={(e) => setText(r.ids, e.target.value)} />
        ) : null))}
        {named && <small className="std-note">{'{ad}'} yerine yukarıdaki isim gelir. Kutuyu boşaltırsanız yazı çıkmaz.</small>}
      </div>
      <RenkPaleti plan={plan} change={change} />
      <div className="vid-field">
        <span className="std-sub">Yazı tipi</span>
        <div className="std-fonts vid-fonts">{fonts.map((id) => <Tip key={id} id={id} on={plan.font === id} onPick={() => change((p) => ({ ...p, font: id }))} />)}</div>
        {full && (
          <select className="std-input" value={plan.font} aria-label="Diğer yazı tipleri" onChange={(e) => { const font = e.target.value; change((p) => ({ ...p, font })); }}>
            {Array.from(new Set([plan.font, ...FEATURED.map((f) => f.id)])).map((id) => <option key={id} value={id}>{fontInfo(id).ad}</option>)}
          </select>
        )}
      </div>
      <Segment label="Yazı biçimi" options={TEXT_STYLES} value={plan.textStyle} onChange={(textStyle) => change((p) => ({ ...p, textStyle }))} />
      <Slider label="Yazı boyu" value={plan.textSize} min={0.6} max={1.6} step={0.05} show={percent(plan.textSize)} onChange={(textSize) => change((p) => ({ ...p, textSize }), 'boy')} />
    </>
  );
}

// ── Boyut ──────────────────────────────────────────────────────────────────

export function BoyutPaneli({ plan, change, max }: Base & { max: number }) {
  return (
    <>
      <div className="vid-ratios" role="group" aria-label="Video boyutu">
        {RATIO_IDS.map((id) => {
          const r = RATIOS[id];
          return (
            <button key={id} type="button" aria-pressed={plan.ratio === id} onClick={() => change((p) => ({ ...p, ratio: id }))}>
              <span><i style={{ aspectRatio: `${r.w} / ${r.h}`, [r.w > r.h ? 'width' : 'height']: '100%' }} /></span>
              <b>{r.label}</b><small>{r.use}</small>
            </button>
          );
        })}
      </div>
      <Slider label="Süre" value={plan.seconds} min={6} max={max} step={1} show={`${plan.seconds} sn`} onChange={(seconds) => change((p) => ({ ...p, seconds }), 'sure')} />
    </>
  );
}

// ── Sahneler ───────────────────────────────────────────────────────────────

const MOVE_SECONDS = 3;
export function SahnePaneli({ plan, change, engine, version, selected, onSelect }: Base & { engine: Engine; version: number; selected: number; onSelect: (i: number) => void }) {
  const index = Math.min(selected, plan.scenes.length - 1);
  const scene = plan.scenes[index];
  const edit = (patch: Partial<Scene>, tag?: string) => change((p) => ({ ...p, scenes: p.scenes.map((s, i) => (i === index ? { ...s, ...patch } : s)) }), tag && `${tag}:${scene.id}`);
  const swap = (to: number) => { change((p) => { const s = [...p.scenes]; [s[index], s[to]] = [s[to], s[index]]; return { ...p, scenes: s }; }); onSelect(to); };
  const insert = (copy: boolean) => {
    const made: Scene = copy ? { ...scene, id: newSceneId(), hook: undefined } : { id: newSceneId(), move: 'donus', beats: 4, transition: 'silme', text: '', place: 'ust', anim: 'kelime' };
    change((p) => ({ ...p, scenes: [...p.scenes.slice(0, index + 1), made, ...p.scenes.slice(index + 1)] }));
    onSelect(index + 1);
  };
  const full = plan.scenes.length >= MAX_SCENES;
  const { a, b } = plan.background;
  const cuts = useMemo(() => {
    const base: Plan = { ...TEMPLATES[0].plan, seconds: MOVE_SECONDS, background: { kind: 'duz', a, b, swap: false }, particles: 'yok', light: 'studyo', power: 1, sign: false };
    return new Map(MOVE_IDS.map((move): [MoveId, Cut] => [move, makeCut({ ...base, scenes: [{ id: 's1', move, beats: 4, transition: 'kesme', text: '', place: 'ust', anim: 'kelime' }] }, steadyRhythm(MOVE_SECONDS), videoFont('duz'))]));
  }, [a, b]);
  // Çok kupalı hareketlerin küçük resimleri ürünün renkleriyle görünsün.
  const [colours, setColours] = useState(0);
  useEffect(() => {
    let alive = true;
    void engine.prepare({ scenes: [{ ...scene, move: 'kalabalik' }] }).then((added) => { if (alive && added) setColours((n) => n + 1); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engine, version]);
  return (
    <>
      <div className="vid-scenes" role="group" aria-label="Sahneler">
        {plan.scenes.map((s, i) => (
          <button key={s.id} type="button" aria-pressed={i === index} onClick={() => onSelect(i)}><b>{i + 1}</b><small>{MOVES[s.move]}</small></button>
        ))}
        <button type="button" className="is-add" disabled={full} onClick={() => insert(false)} aria-label="Sahne ekle"><IPlus size={22} /></button>
      </div>
      <div className="vid-actions">
        <button type="button" className="std-icon-btn is-boxed" disabled={index === 0} onClick={() => swap(index - 1)} aria-label="Sahneyi öne al" title="Öne al"><IUp size={20} /></button>
        <button type="button" className="std-icon-btn is-boxed" disabled={index === plan.scenes.length - 1} onClick={() => swap(index + 1)} aria-label="Sahneyi sona al" title="Sona al"><IDown size={20} /></button>
        <button type="button" className="std-icon-btn is-boxed" disabled={full} onClick={() => insert(true)} aria-label="Sahneyi çoğalt" title="Çoğalt"><ICopy size={20} /></button>
        <button type="button" className="std-icon-btn is-boxed" disabled={plan.scenes.length < 2} onClick={() => { change((p) => ({ ...p, scenes: p.scenes.filter((_, i) => i !== index) })); onSelect(Math.max(0, index - 1)); }} aria-label="Sahneyi sil" title="Sil"><ITrash size={20} /></button>
      </div>
      <div className="vid-field">
        <span className="std-sub">Hareket <b>{MOVES[scene.move]}</b></span>
        <div className="vid-moves" role="group" aria-label="Hareket">
          {MOVE_IDS.map((move) => (
            <button key={move} type="button" aria-pressed={scene.move === move} onClick={() => edit({ move })}>
              <Kare engine={engine} cut={cuts.get(move)!} at={MOVE_SECONDS * 0.52} width={144} height={144} bare version={version + colours} />
              <small>{MOVES[move]}</small>
            </button>
          ))}
        </div>
      </div>
      <Slider label="Sahnenin uzunluğu" value={scene.beats} min={1} max={16} step={1} show={`${scene.beats}`} onChange={(beats) => edit({ beats }, 'boy')} />
      {index > 0 && <Segment label="Bu sahneye geçiş" options={TRANSITIONS} value={scene.transition} onChange={(transition) => edit({ transition })} />}
      <label className="vid-field"><span className="std-sub">Sahnenin yazısı</span>
        <input className="std-input" value={scene.text} maxLength={maxText(scene.text)} placeholder="Yazı yok" onChange={(e) => edit({ text: e.target.value }, 'yazi')} />
      </label>
      {scene.text && (
        <>
          <Segment label="Yazının yeri" options={TEXT_PLACES} value={scene.place} onChange={(place) => edit({ place })} />
          <Segment label="Yazının gelişi" options={TEXT_ANIMS} value={scene.anim} onChange={(anim) => edit({ anim })} />
        </>
      )}
    </>
  );
}

// ── Zemin ve efektler ──────────────────────────────────────────────────────

const STILL = { rhythm: steadyRhythm(4), beat: beatAt(steadyRhythm(4), 1.1) };
function Desen({ plan, kind, particles }: { plan: Plan; kind: BackgroundId; particles?: ParticleId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { a, b } = plan.background;
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const p = { ctx, w: 144, h: 144, t: 1.3, ...STILL, seconds: 4, power: 0.7, a, b, accent: plan.accent };
    let alive = true;
    void readyPhoto(kind).then(() => { if (alive && isPhoto(kind)) drawBackground(kind, p, null); });
    drawBackground(kind, p, null);
    if (particles) { ctx.save(); ctx.translate(72, 72); ctx.scale(2, 2); ctx.translate(-72, -72); drawParticles(particles, p, false); ctx.restore(); }
    return () => { alive = false; };
  }, [a, b, plan.accent, kind, particles]);
  return <span className="vid-kare" style={{ aspectRatio: '1' }}><canvas ref={ref} width={144} height={144} /></span>;
}

export function ZeminPaneli({ plan, change }: Base) {
  const color = (label: string, value: string, set: (p: Plan, hex: string) => Plan) => (
    <label className="vid-color"><input type="color" value={value} onChange={(e) => { const hex = e.target.value.toUpperCase(); change((p) => set(p, hex), `renk:${label}`); }} />{label}</label>
  );
  return (
    <>
      <RenkPaleti plan={plan} change={change} />
      <div className="vid-colors">
        {color('Zemin', plan.background.a, (p, a) => ({ ...p, background: { ...p.background, a } }))}
        {color('Desen', plan.background.b, (p, b) => ({ ...p, background: { ...p.background, b } }))}
        {color('Yazı', plan.ink, (p, ink) => ({ ...p, ink }))}
        {color('Vurgu', plan.accent, (p, accent) => ({ ...p, accent }))}
      </div>
      <div className="vid-field"><span className="std-sub">Zemin</span>
        <div className="vid-moves" role="group" aria-label="Zemin">
          {entries(BACKGROUNDS).map(([kind, name]) => (
            <button key={kind} type="button" aria-pressed={plan.background.kind === kind} onClick={() => change((p) => ({ ...p, background: { ...p.background, kind }, scenes: p.scenes.map(({ zemin: _zemin, ...s }) => s) }))}><Desen plan={plan} kind={kind} /><small>{name}</small></button>
          ))}
        </div>
      </div>
      <Check label="Her sahnede renkler yer değiştirsin" value={plan.background.swap} onChange={(swap) => change((p) => ({ ...p, background: { ...p.background, swap } }))} />
      <div className="vid-field"><span className="std-sub">Uçuşanlar</span>
        <div className="vid-moves" role="group" aria-label="Uçuşanlar">
          {entries(PARTICLES).map(([id, name]) => (
            <button key={id} type="button" aria-pressed={plan.particles === id} onClick={() => change((p) => ({ ...p, particles: id }))}><Desen plan={plan} kind="duz" particles={id} /><small>{name}</small></button>
          ))}
        </div>
      </div>
    </>
  );
}

export function EfektPaneli({ plan, change }: Base) {
  const effect = (key: keyof Plan['effects'], label: string) => <Check label={label} value={plan.effects[key]} onChange={(v) => change((p) => ({ ...p, effects: { ...p.effects, [key]: v } }))} />;
  return (
    <>
      <Segment label="Işık" options={LIGHTS} value={plan.light} onChange={(light) => change((p) => ({ ...p, light }))} />
      <div className="vid-field">
        <span className="std-sub">Müzikle birlikte</span>
        {effect('zoom', 'Vuruşta yakınlaş')}
        {effect('shake', 'Vuruşta sars')}
        {effect('flash', 'Ölçü başında parla')}
      </div>
      <div className="vid-field"><span className="std-sub">Görüntü</span>{effect('vignette', 'Kenarları karart')}</div>
      <Slider label="Müziğe tepki" value={plan.power} min={0} max={1} step={0.05} show={percent(plan.power)} onChange={(power) => change((p) => ({ ...p, power }), 'guc')} />
      <Filigran plan={plan} change={change} />
    </>
  );
}

export function Filigran({ plan, change }: Base) {
  return (
    <div className="vid-field">
      <Check label="KAR-TA kapanış imzası" value={plan.sign} onChange={(sign) => change((p) => ({ ...p, sign }))} />
      <Check label="kartabaski.com filigranı" value={plan.watermark.on} onChange={(on) => change((p) => ({ ...p, watermark: { ...p.watermark, on } }))} />
      {plan.watermark.on && <Segment label="Filigranın yeri" options={CORNERS} value={plan.watermark.place} onChange={(place) => change((p) => ({ ...p, watermark: { ...p.watermark, place } }))} />}
    </div>
  );
}

export function KupaPaneli({ swatches, color, onColor }: { swatches: { name: string; hex: string }[]; color: string; onColor: (c: string) => void }) {
  return (
    <div className="std-swatches" role="group" aria-label="Kupa rengi">
      {swatches.map((s) => (
        <button key={s.name} type="button" aria-pressed={s.name === color} onClick={() => onColor(s.name)}><i style={{ background: s.hex }} />{s.name}</button>
      ))}
    </div>
  );
}


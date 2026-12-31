'use client';
/* eslint-disable @next/next/no-img-element */

// Kurgu masası: üstte önizleme, ortada zaman çizelgesi, altta seçilen öğeye göre değişen araçlar.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IBack, IBolt, IBehind, IClose, ICopy, ICrop, IDownload, IEffect, IFilter, IFont, IFront, IMic, IMug, IMusic, IPalette, IPause, IPlay, IPlus, IRatio, IRedo, ISave,
  ISound, ISticker, ISwap, ITemplates, IText, ITrash, IUndo, IUpload, IWand, IZoomIn, IZoomOut,
} from '@/components/tasarim/ikonlar';
import { Panel } from '@/components/tasarim/Studyo';
import SusPaneli from '@/components/tasarim/panel/SusPaneli';
import { cloudinaryThumb, displayTitle } from '@/lib/format';
import { isUsableImage } from '@/lib/siparis-client';
import { useMediaQuery } from '@/lib/use-media-query';
import { VideoMug, addTrackAction, getVideoLibraryAction, listFolderSongsAction } from '@/lib/actions-video';
import type { OwnTrack } from '@/lib/video/kayitli';
import { RATIOS, RATIO_IDS, Ratio } from '@/lib/video/model';
import { bestStart, loopRhythm, sliceRhythm } from '@/lib/video/ritim';
import { PALETTES } from '@/lib/video/sablonlar';
import { projectFromPlan } from '@/lib/video/kurgu/cevir';
import { JOIN_IDS } from '@/lib/video/kurgu/katalog';
import { FolderSong, Song, songList } from '@/lib/video/kurgu/muzik';
import { AutoMedia, mugClip, signClip } from '@/lib/video/kurgu/oto-kurgu';
import {
  Clip, Cover, Layer, Look, MAX_SECONDS, Project, centre, clipAt, duplicate, emptyProject, fitToBeats, followMusic, insertClips, isEmpty, lengthOf, makeClip, makeLayer, makeSound, makeText,
  moveClip, newId, patchClip, patchLayer, patchSound, plainLook, removeItem, setSpeed, slotNear, splitAt, startsOf,
} from '@/lib/video/kurgu/proje';
import { SOUND_EFFECTS, SoundEffectId, effectTrack, mainMusic } from '@/lib/video/kurgu/sesler';
import { Slider, clock } from '../paneller';
import { MAX_TRACK_BYTES, MAX_VIDEO_BYTES } from '../ses';
import SesKaydi from '../SesKaydi';
import { uploadTrack } from '../muzik-yukle';
import Cikti from './Cikti';
import Cizelge from './Cizelge';
import Kupa from './Kupa';
import Muzik from './Muzik';
import Oto, { AutoState, autoStart } from './Oto';
import Sablonlar, { Draft } from './Sablonlar';
import Sahne from './Sahne';
import { frameSize } from './cizim';
import { getMedia, putMedia, saveProject, saveThumb } from './depo';
import { isImage, isVideo, probeVideo } from './kaynak';
import { AutoWish, makeAuto, makeBulk, sitePhoto } from './oto-yap';
import {
  AnimasyonPaneli, AyarPaneli, EfektPaneli, EfektSesleri, FiltrePaneli, GecisPaneli, HareketPaneli, HizPaneli, KadrajPaneli, Renkler, Secenekler, TextTab, YaziEkle, YaziPaneli, ZeminSec, useShot,
} from './paneller';
import { IAdjust, ICover, IDice, IJoin, IMotion, IOverlay, IReplace, ISpeed, ISplit, IVolume } from './simge';
import { makeCover } from './uret';
import { useKit, usePlayer, useProject } from './use-masa';
import { useThumbs } from './use-kucuk';
import '@/components/tasarim/studyo.css';
import '../video.css';
import './kurgu.css';
import { useGeriKapat } from '@/lib/geri';
import type { HavuzBilgi } from '../HavuzaEkle';

export type PanelId = 'ekle' | 'oto' | 'sablon' | 'muzik' | 'yaziekle' | 'yazi' | 'sus' | 'sesefekt' | 'kayit' | 'boyut' | 'kapak' | 'kapakyazi' | 'kupa' | 'hiz' | 'ses' | 'kadraj' | 'hareket' | 'filtre' | 'ayar' | 'efekt' | 'gecis' | 'animasyon' | 'renk';
const TITLES: Record<PanelId, string> = {
  ekle: 'Ekle', oto: 'Otomatik kur', sablon: 'Şablonlar', muzik: 'Müzik', yaziekle: 'Yazı ekle', yazi: 'Yazı', sus: 'Çıkartma', sesefekt: 'Ses efektleri', kayit: 'Ses kaydı', boyut: 'Boyut ve ad', kapak: 'Kapak', kapakyazi: 'Kapaktaki yazı',
  kupa: 'Kupa', hiz: 'Hız', ses: 'Ses', kadraj: 'Kadraj', hareket: 'Kamera hareketi', filtre: 'Filtre', ayar: 'Renk ayarı', efekt: 'Efekt', gecis: 'Geçiş', animasyon: 'Hareket', renk: 'Renk ve görünürlük',
};
/** Seçili öğe olmadan da açık kalan paneller. */
const FREE = new Set<PanelId>(['ekle', 'oto', 'sablon', 'muzik', 'yaziekle', 'sus', 'sesefekt', 'kayit', 'boyut', 'kapak', 'kapakyazi']);
interface Tool { id: string; label: string; icon: React.ReactNode; run?: () => void; /** Dosya seçtiren araç. */ file?: { accept: string; multiple?: boolean; take: (f: File[]) => void }; danger?: boolean; off?: boolean; on?: boolean }

export interface MasaProps { first: Project; mugs: VideoMug[]; /** Açılışta duran panel; `oto` videoyu hemen kurar. */ start?: PanelId; onClose: () => void; onSaved?: () => void; phone?: string; order?: string; /** Havuzdaki bir videoyu düzenlerken. */ havuz?: HavuzBilgi; /** Panelden ayrı denemelerde listeler dışarıdan verilir. */ lists?: { own: OwnTrack[]; folder: FolderSong[] } }

export default function Masa(props: MasaProps) {
  const [now, setNow] = useState({ first: props.first, start: props.start });
  const mugs = useMemo(() => props.mugs.map((m) => ({ ...m, title: displayTitle(m.title) })), [props.mugs]);
  return <Ekran key={now.first.id} {...props} {...now} mugs={mugs} onOpen={(first) => setNow({ first, start: undefined })} />;
}

function Ekran({ first, mugs, start, onClose, onSaved, onOpen, phone, order: gelen, havuz, lists }: MasaProps & { onOpen: (p: Project) => void }) {
  const order = gelen ?? first.order;
  const [ilk] = useState(() => (order && !first.order ? { ...first, order } : first));
  const { project: p, change: commit, undo, redo, canUndo, canRedo } = useProject(ilk);
  const live = useRef(p); live.current = p;
  const change = useCallback<typeof commit>((next, tag) => commit((q) => followMusic(q, next(q)), tag), [commit]);
  const desktop = useMediaQuery('(min-width: 900px)');
  const [sel, setSel] = useState<string | null>(null);
  const [panel, setPanel] = useState<PanelId | null>(start ?? null);
  const [tab, setTab] = useState<TextTab>('yaz');
  const [pps, setPps] = useState(44);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [out, setOut] = useState<Project[] | null>(null);
  const [fresh, setFresh] = useState(false);

  const [own, setOwn] = useState<OwnTrack[]>(lists?.own ?? []); const [folder, setFolder] = useState<FolderSong[]>(lists?.folder ?? []); const [listing, setListing] = useState(!lists);
  useEffect(() => {
    if (lists) return;
    void Promise.allSettled([getVideoLibraryAction().then((l) => setOwn(l.muzikler)), listFolderSongsAction().then(setFolder)]).then((r) => { setListing(false); if (r.some((x) => x.status === 'rejected')) setNotice('Müzik listesinin bir bölümü yüklenemedi.'); });
  }, [lists]);
  const songs = useMemo(() => songList(own, folder), [own, folder]);

  const { kit, version } = useKit(mugs, songs);
  const inCover = panel === 'kapak' || panel === 'kapakyazi';
  const canvas = useRef<HTMLCanvasElement>(null);
  const layers = inCover ? p.cover?.layers ?? [] : p.layers;
  const layer = layers.find((l) => l.id === sel) ?? null; const clip = inCover ? null : p.clips.find((c) => c.id === sel) ?? null; const sound = inCover ? null : p.sounds.find((s) => s.id === sel) ?? null;
  const player = usePlayer(p, kit, version, canvas, layer || panel === 'kadraj' ? sel : null, inCover);
  const { play, stop, seek, time, playing, total } = player;
  const thumbs = useThumbs(p, kit, player.pulse, version, playing || Boolean(out));
  const { width, height } = frameSize(p, desktop ? 640 : 480);
  const starts = useMemo(() => startsOf(p.clips), [p.clips]);

  useEffect(() => { if (!notice) return; const t = setTimeout(() => setNotice(''), Math.max(4500, notice.length * 75)); return () => clearTimeout(t); }, [notice]);
  useEffect(() => { if (kit?.stage.slow) setNotice('Tarayıcınızın grafik hızlandırması kapalı: önizleme takılır, indirme uzun sürer.'); }, [kit]);
  useEffect(() => { if (player.failed.length) setNotice(`Ses yüklenemedi: ${player.failed.join(', ')}`); }, [player.failed]);
  // Silinen ya da geri alınan öğenin seçimi ve paneli kapanır.
  useEffect(() => { if (sel && !layer && !clip && !sound) setSel(null); }, [sel, layer, clip, sound]);
  useEffect(() => { if (panel && !sel && !FREE.has(panel)) setPanel(null); if (panel === 'kapakyazi' && !sel) setPanel('kapak'); }, [panel, sel]);

  // Taslak cihazda kendiliğinden saklanır.
  const saved = useRef(ilk);
  const keep = useCallback(async () => {
    const q = live.current;
    if (q === saved.current || (isEmpty(q) && isEmpty(first))) return;
    saved.current = q;
    try {
      await saveProject(q);
      const c = canvas.current; if (!c || !c.width) return;
      const s = document.createElement('canvas'); s.width = 180; s.height = Math.round((180 * c.height) / c.width); s.getContext('2d')!.drawImage(c, 0, 0, s.width, s.height);
      await saveThumb(q.id, s.toDataURL('image/jpeg', 0.75));
    } catch (e) { console.error('[kurgu] kayıt', e); setNotice('Taslak saklanamadı: cihazda yer kalmamış olabilir.'); }
  }, [first]);
  useEffect(() => { const t = setTimeout(() => void keep(), 900); return () => clearTimeout(t); }, [p, keep]);
  useEffect(() => { const f = () => { if (document.hidden) void keep(); }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, [keep]);

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialog.current; if (d && !d.open) d.showModal(); document.documentElement.style.overflow = 'hidden'; return () => { document.documentElement.style.overflow = ''; }; }, []);
  const close = async () => { stop(); await keep(); onClose(); };
  useGeriKapat(() => void close());
  useGeriKapat(() => { setPanel(null); if (inCover) setSel(null); }, panel !== null);

  const run = async (label: string, job: () => Promise<void>) => {
    setBusy(label);
    try { await job(); } catch (e) { console.error('[kurgu]', e); setNotice(e instanceof Error && e.message ? e.message : 'İşlem tamamlanamadı. Yeniden deneyin.'); } finally { setBusy(''); }
  };

  /* ── Dosyalar ── */
  const take = useCallback(async (f: File): Promise<AutoMedia> => {
    if (isVideo(f)) {
      if (f.size > MAX_VIDEO_BYTES) throw new Error(`“${f.name}” çok büyük; en fazla ${Math.round(MAX_VIDEO_BYTES / 1048576)} MB olabilir.`);
      const { total: seconds } = await probeVideo(f);
      return { id: await putMedia(f), kind: 'video', name: f.name, total: seconds };
    }
    if (!isImage(f) || !(await isUsableImage(f))) throw new Error(`“${f.name}” açılamadı. Fotoğraf için JPG ya da PNG, video için MP4 deneyin.`);
    return { id: await putMedia(f), kind: 'foto', name: f.name, total: 3 };
  }, []);
  const takeAll = async (files: File[]) => {
    const list: AutoMedia[] = []; let bad = '';
    for (const f of files) { try { list.push(await take(f)); } catch (e) { bad = e instanceof Error ? e.message : `“${f.name}” açılamadı.`; } }
    if (bad) setNotice(bad);
    return list;
  };
  const toClip = (m: AutoMedia): Clip => makeClip({ kind: m.kind, media: m.id, name: m.name, total: m.total, fit: m.whole ? 'sigdir' : 'doldur', len: m.kind === 'video' ? Math.min(m.total, MAX_SECONDS) : 3, motion: m.kind === 'foto' ? 'yaklas' : 'sabit' });
  const addClips = (clips: Clip[], end = false) => {
    if (!clips.length) return;
    change((q) => insertClips(q, clips, end ? q.clips.length : slotNear(q, time())));
    setSel(clips[clips.length - 1].id);
  };
  const addFiles = (files: File[]) => run('Ekleniyor…', async () => {
    const songsIn = files.filter((f) => f.type.startsWith('audio/')); const rest = files.filter((f) => !songsIn.includes(f));
    addClips((await takeAll(rest)).map(toClip));
    for (const f of songsIn) await addSoundFile(f);
    if (!desktop) setPanel(null);
  });
  const addOverlay = (files: File[]) => run('Ekleniyor…', async () => {
    const made = (await takeAll(files)).map((m) => makeLayer({ kind: m.kind, media: m.id, at: spot(), len: Math.min(m.kind === 'video' ? m.total : 3, Math.max(1, total - spot())), ...(m.kind === 'video' ? { total: m.total, in: 0, speed: 1, volume: 0 } : {}) }));
    if (!made.length) return;
    change((q) => ({ ...q, layers: [...q.layers, ...made] })); setSel(made[made.length - 1].id); if (!desktop) setPanel(null);
  });
  const replace = (files: File[]) => run('Değiştiriliyor…', async () => {
    const [m] = await takeAll(files.slice(0, 1));
    if (!m || !sel) return;
    if (clip) change((q) => patchClip(q, clip.id, { kind: m.kind, media: m.id, name: m.name, in: 0, total: m.total, len: m.kind === 'video' ? Math.min(clip.len, m.total / clip.speed) : clip.len }));
    else if (layer) change((q) => patchLayer(q, layer.id, { kind: m.kind, media: m.id, in: 0, total: m.total, speed: 1, len: m.kind === 'video' ? Math.min(layer.len, m.total) : layer.len }));
  });
  /** Yeni katmanın başladığı an: videonun en sonunda değil, görünecek bir yerde. */
  const spot = () => Math.max(0, Math.min(time(), total - 0.8));

  /* ── Ses ── */
  const music = mainMusic(p);
  const putMusic = (track: string, name: string, seconds: number, from: number) => change((q) => {
    const had = mainMusic(q); const end = lengthOf(q);
    const inn = Math.min(from, Math.max(0, seconds - 1));
    if (had) return patchSound(q, had.id, { track, name, total: seconds, in: inn, len: Math.min(seconds - inn, Math.max(had.len, q.clips.length ? end - had.at : had.len)) });
    const s = makeSound({ track, name, at: 0, in: inn, len: Math.min(seconds - inn, isEmpty(q) ? 30 : end), total: seconds, fadeOut: 1 });
    return { ...q, sounds: [...q.sounds, s] };
  });
  const pickSong = (s: Song, layered = false) => run(`${s.ad} hazırlanıyor…`, async () => {
    if (!kit) return;
    const { rhythm, buffer } = await kit.sounds.song(s.id); const from = s.start ?? bestStart(rhythm, total);
    if (layered) { const at = spot(); const add = makeSound({ track: s.id, name: s.ad, at, in: from, len: Math.min(buffer.duration - from, Math.max(1, total - at)), total: buffer.duration, volume: 0.6, fadeIn: 0.4 }); change((q) => ({ ...q, sounds: [...q.sounds, add] })); setSel(add.id); return; }
    putMusic(s.id, s.ad, buffer.duration, from);
    void play(0);
  });
  const addSoundFile = async (f: File, recorded = false) => {
    if (!kit) return;
    const file = recorded ? new File([f], `kayit-${Date.now()}.${f.type.includes('mp4') ? 'm4a' : 'webm'}`, { type: f.type }) : f;
    const track = `medya:${await putMedia(file)}`; const { buffer, rhythm } = await kit.sounds.song(track);
    if (!recorded) { putMusic(track, f.name.replace(/\.[^.]+$/, ''), buffer.duration, bestStart(rhythm, total)); return; }
    const at = p.clips.length ? spot() : 0; const s = makeSound({ kind: 'kayit', track, name: 'Ses kaydı', at, len: buffer.duration, total: buffer.duration, volume: 1, fadeOut: 0.1 });
    change((q) => ({ ...q, sounds: [...q.sounds, s] })); setSel(s.id);
  };
  const addEffect = (id: SoundEffectId) => { const { ad, sure } = SOUND_EFFECTS[id]; const s = makeSound({ kind: 'efekt', track: effectTrack(id), name: ad, at: Math.min(time(), Math.max(0, total - 0.2)), len: sure, total: sure, volume: 0.8, fadeOut: 0.05 }); change((q) => ({ ...q, sounds: [...q.sounds, s] })); };
  const hear = useRef<AudioContext | null>(null);
  useEffect(() => () => { void hear.current?.close().catch(() => undefined); }, []);
  const listen = (id: SoundEffectId) => { if (!kit) return; hear.current ??= new AudioContext(); const a = hear.current; void a.resume(); void kit.sounds.effect(id).then((b) => { const n = a.createBufferSource(); n.buffer = b; n.connect(a.destination); n.start(); }); };
  const fit = () => {
    if (!player.pulse.real) { setNotice('Önce bir müzik ekleyin; müzik hazırlanıyorsa birkaç saniye bekleyin.'); return; }
    change((q) => fitToBeats(q, player.pulse.beats, player.pulse.bars)); setNotice('Kesimler müziğin vuruşlarına oturdu.'); void play(0);
  };
  const keepSong = () => run('Kitaplığa ekleniyor…', async () => {
    if (!sound) return;
    const file = await getMedia(sound.track.slice(6)); if (!file) throw new Error('Bu ses bu cihazda bulunamadı.');
    if (file.size > MAX_TRACK_BYTES) throw new Error(`Müzik en fazla ${Math.round(MAX_TRACK_BYTES / 1048576)} MB olabilir.`);
    const r = await uploadTrack(file, { id: '', ad: sound.name, tur: 'kendi', sure: sound.total, url: '' }, (n) => setBusy(`Kitaplığa ekleniyor %${n}`)) as Awaited<ReturnType<typeof addTrackAction>>;
    setOwn(r.library.muzikler); setNotice('Müzik kitaplığınıza eklendi; her videoda kullanabilirsiniz.');
  });

  /* ── Katman ve klip değişiklikleri ── */
  const editLayer = useCallback((id: string, next: Partial<Layer>, tag?: string) => change((q) => (inCover && q.cover ? { ...q, cover: { ...q.cover, layers: q.cover.layers.map((l) => (l.id === id ? { ...l, ...next } : l)) } } : patchLayer(q, id, next)), tag), [change, inCover]);
  const editClip = (next: Partial<Clip>, tag?: string) => { if (clip) change((q) => patchClip(q, clip.id, next), tag); };
  const editLook = (next: Partial<Look>, tag?: string) => { if (clip) change((q) => patchClip(q, clip.id, (c) => ({ look: { ...c.look, ...next } })), tag); else if (layer) change((q) => patchLayer(q, layer.id, (l) => ({ look: { ...(l.look ?? plainLook()), ...next } })), tag); };
  const remove = (id: string) => { change((q) => (inCover && q.cover ? { ...q, cover: { ...q.cover, layers: q.cover.layers.filter((l) => l.id !== id) } } : removeItem(q, id))); setSel(null); };
  const double = () => { if (!sel) return; const r = duplicate(p, sel); change(() => r.project); setSel(r.id); };
  const split = () => {
    const next = splitAt(p, time(), sel);
    if (next === p) { setNotice('Bölmek için çizgiyi öğenin ortasına getirin.'); return; }
    change(() => next);
  };
  const addText = (l: Layer) => {
    if (inCover) change((q) => ({ ...q, cover: q.cover && { ...q.cover, layers: [...q.cover.layers, { ...l, at: 0, len: 9 }] } })); else change((q) => ({ ...q, layers: [...q.layers, l] }));
    setSel(l.id); setTab('yaz'); setFresh(true); setPanel(inCover ? 'kapakyazi' : 'yazi');
  };
  const newText = (text: string, props: Parameters<typeof makeText>[3] = {}, over: Partial<Layer> = {}) => addText(makeText(text, spot(), Math.min(3, Math.max(1, total - spot())), props, over));
  const select = (id: string | null) => {
    setSel(id); setFresh(false);
    if (!id) return;
    const c = p.clips.findIndex((x) => x.id === id); const at = c >= 0 ? starts[c] : p.layers.find((l) => l.id === id)?.at;
    const len = c >= 0 ? p.clips[c].len : p.layers.find((l) => l.id === id)?.len ?? 0;
    // Seçilen öğe önizlemede görünsün.
    if (at !== undefined && !playing && (time() < at || time() >= at + len)) seek(at + Math.min(0.4, len / 2));
    if (panel && !(c >= 0 && ['filtre', 'ayar', 'efekt', 'kadraj', 'hiz'].includes(panel))) setPanel(null);
  };
  const open = (id: PanelId) => { stop(); setFresh(false); setPanel((now) => (now === id ? null : id)); };
  /** Filtre ve efekt seçim istemez: ekrandaki klibe uygulanır. */
  const onScreen = (id: PanelId) => { const hit = clipAt(p, time()); if (!hit || hit.clip.kind === 'imza') { setNotice('Önce bir video, fotoğraf ya da kupa ekleyin.'); return; } stop(); setSel(hit.clip.id); setPanel(id); };
  const openCover = () => { stop(); setSel(null); if (!p.cover) change((q) => ({ ...q, cover: { t: time(), layers: [], first: true } })); setPanel('kapak'); };
  const editCover = (next: Partial<Cover>, tag?: string) => change((q) => ({ ...q, cover: q.cover && { ...q.cover, ...next } }), tag);

  /* ── Kupa ── */
  const design = Object.entries(p.designs)[0]; const mugOf = (slug?: string) => mugs.find((m) => m.slug === slug) ?? mugs[0];
  const lastMug = [...p.clips].reverse().find((c) => c.mug)?.mug;
  const addMug = (m: VideoMug) => {
    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)]; const moves = ['yarim', 'kapak', 'salinim', 'havada', 'dolly', 'donus'] as const;
    addClips([mugClip({ slug: m.slug, color: m.colors[0] ?? '', design: lastMug?.design ?? design?.[0] ?? null }, { move: moves[p.clips.length % moves.length], ground: 'isik', ...palette }, 3, p.ratio, { name: m.title })]);
    setPanel('kupa');
  };
  const [urls, setUrls] = useState<Record<string, string>>({}); const made = useRef<string[]>([]);
  useEffect(() => {
    Object.entries(p.designs).forEach(([id, d]) => { const f = d.front ?? d.back; if (!f || urls[id] || made.current.includes(id)) return; made.current.push(id); void getMedia(f).then((file) => { if (file) setUrls((u) => ({ ...u, [id]: URL.createObjectURL(file) })); }); });
  }, [p.designs, urls]);
  const giveDesign = (value: { ad: string }, prints: { front?: Blob; back?: Blob }) => run('Tasarım hazırlanıyor…', async () => {
    const put = async (b?: Blob) => (b ? putMedia(new File([b], 'tasarim.png', { type: b.type || 'image/png' })) : undefined);
    if (prints.front instanceof File && !(await isUsableImage(prints.front))) throw new Error('Bu görsel açılamadı. JPG ya da PNG deneyin.');
    const id = newId('t'); const next = { ...value, front: await put(prints.front), back: await put(prints.back) };
    const updated = { ...live.current, designs: { ...live.current.designs, [id]: next }, clips: live.current.clips.map((c) => (c.mug ? { ...c, mug: { ...c.mug, design: id } } : c)) };
    live.current = updated;
    change(() => updated);
  });
  const clearDesign = () => {
    const updated = { ...live.current, clips: live.current.clips.map((c) => (c.mug ? { ...c, mug: { ...c.mug, design: null } } : c)) };
    live.current = updated;
    change(() => updated);
  };

  /* ── Otomatik kurma ve şablon ── */
  const [auto, setAuto] = useState<AutoState>(() => (lastMug ? autoStart(lastMug.slug, start === 'oto' ? lastMug.color : '') : autoStart((mugs.find((m) => m.model === 'latte') ?? mugs[0])?.slug ?? '')));
  const wish = (): AutoWish => {
    const q = live.current;
    const last = [...q.clips].reverse().find((c) => c.mug)?.mug;
    const firstDesign = Object.entries(q.designs)[0];
    const m = mugs.find((x) => x.slug === auto.slug) ?? null; const id = last?.design ?? firstDesign?.[0]; const value = id ? q.designs[id] : null;
    return { mug: m, colors: auto.picked, media: auto.media, photos: auto.photos, design: id && value ? { id, value } : null, song: auto.music === 'simdiki' && music ? songs.find((s) => s.id === music.track) ?? null : null, style: auto.style, seconds: auto.seconds, ratio: q.ratio };
  };
  const [built, setBuilt] = useState(false);
  const makeOne = () => run('Kuruluyor…', async () => {
    if (!kit) return;
    const next = await makeAuto(wish(), songs, kit.sounds);
    setSel(null); change((q) => ({ ...next, id: q.id, name: q.name || next.name, mark: q.mark, designs: { ...q.designs, ...next.designs } })); setBuilt(true);
    setTimeout(() => void play(0), 60);
  });
  const makeMany = () => run('Hazırlanıyor…', async () => { if (!kit) return; stop(); const list = await makeBulk(wish(), songs, kit.sounds); setOut(list.map((x) => ({ ...x, mark: p.mark }))); });
  // Otomatik açılışta ilk video, müzik listesi gelince kendiliğinden kurulur.
  const first1 = useRef(start === 'oto');
  useEffect(() => { if (first1.current && kit && !listing) { first1.current = false; void makeOne(); } });
  const pickTemplate = (d: Draft) => run('Şablon açılıyor…', async () => {
    if (!kit) return;
    const plan = { ...d.plan(), ratio: p.ratio }; const id = d.sarki && songs.some((s) => s.id === `ilahi-ses-${d.sarki}`) ? `ilahi-ses-${d.sarki}` : plan.music.id; const song = songs.find((s) => s.id === id);
    let from = 0; let rhythm = null; let seconds = 0;
    if (song) { try { const s = await kit.sounds.song(song.id); seconds = s.buffer.duration; from = Math.min(plan.music.start || (song.start ?? bestStart(s.rhythm, plan.seconds)), Math.max(0, seconds - 2)); rhythm = sliceRhythm(loopRhythm(s.rhythm, from + plan.seconds), from, plan.seconds); } catch { setNotice('Şablonun müziği yüklenemedi; başka bir müzik seçebilirsiniz.'); } }
    const next = projectFromPlan({ ...plan, music: { ...plan.music, id: rhythm ? id : null } }, rhythm, source, rhythm && song ? { name: song.ad, total: seconds, start: from } : null);
    setSel(null); change((q) => ({ ...next, id: q.id, name: q.name || d.label, designs: { ...q.designs, ...next.designs } })); if (!desktop) setPanel(null);
    setTimeout(() => void play(0), 60);
  });
  const source = (() => { const m = mugOf(lastMug?.slug ?? auto.slug); const id = lastMug?.design ?? design?.[0]; return { slug: m.slug, title: m.title, color: lastMug?.color ?? m.colors[0] ?? '', design: id && p.designs[id] ? { id, value: p.designs[id] } : null }; })();

  /* ── Klavye ── */
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  keys.current = (e) => {
    const el = e.target as HTMLElement;
    if (out || el.closest('input:not([type="range"]):not([type="checkbox"]), textarea, select')) return;
    const cmd = e.ctrlKey || e.metaKey; const k = e.key.toLowerCase();
    if (cmd && k === 'z') { e.preventDefault(); if (e.shiftKey) redo(); else undo(); } else if (cmd && k === 'y') { e.preventDefault(); redo(); } else if (cmd && k === 'd' && sel) { e.preventDefault(); double(); } else if (cmd) return;
    else if (e.key === ' ') { if (el.closest('button') && !el.closest('.kur-time')) return; e.preventDefault(); if (playing) stop(); else void play(); } else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) { e.preventDefault(); remove(sel); } else if (k === 's' && !inCover) split();
    else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && (el as HTMLInputElement).type !== 'range') { e.preventDefault(); stop(); seek(time() + (e.key === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / 30)); }
  };
  useEffect(() => { const f = (e: KeyboardEvent) => keys.current(e); window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); }, []);

  /* ── Örnek kareler ── */
  const shoot = (c: Clip | undefined) => (cv: HTMLCanvasElement) => { if (kit && c) kit.stage.still(cv, { ...p, clips: [{ ...c, look: plainLook(), motion: 'sabit' }], cover: null }, c.len * 0.5, kit.frames, player.pulse); };
  const index = clip ? p.clips.indexOf(clip) : -1;
  const looking = panel === 'filtre' || panel === 'efekt' || panel === 'gecis';
  const shot = useShot(shoot(looking ? clip ?? undefined : undefined), width, height, `${looking}-${sel}-${version}-${clip?.media}-${clip?.mug?.color}`);
  const shotBefore = useShot(shoot(panel === 'gecis' && index > 0 ? p.clips[index - 1] : undefined), width, height, `${panel === 'gecis'}-${sel}-${version}`);

  /* ── Araçlar ── */
  const both = { accept: 'image/*,video/*', multiple: true };
  const act = (id: PanelId, label: string, icon: React.ReactNode): Tool => ({ id, label, icon, on: panel === id, run: () => open(id) });
  const common: Tool[] = [{ id: 'cogalt', label: 'Çoğalt', icon: <ICopy />, run: double }, { id: 'sil', label: 'Sil', icon: <ITrash />, danger: true, run: () => sel && remove(sel) }];
  const cutTool: Tool = { id: 'bol', label: 'Böl', icon: <ISplit />, run: split };
  const media = clip?.kind === 'video' || clip?.kind === 'foto';
  const tools: Tool[] = inCover ? [] : clip ? [
    ...(clip.kind === 'imza' ? [] : [cutTool]),
    ...(clip.mug ? [act('kupa', 'Kupa', <IMug />)] : []),
    ...(clip.kind === 'imza' ? [] : [act('hiz', 'Hız', <ISpeed />)]),
    ...(clip.kind === 'video' ? [act('ses', 'Ses', <IVolume />)] : []),
    ...(clip.kind === 'imza' ? [] : [act('kadraj', 'Kadraj', <ICrop />)]),
    ...(media ? [act('hareket', 'Kamera', <IMotion />), { id: 'degistir', label: 'Değiştir', icon: <IReplace />, file: { accept: both.accept, take: replace } }] : []),
    ...(clip.kind === 'imza' ? [] : [act('filtre', 'Filtre', <IFilter />), act('ayar', 'Renk', <IAdjust />), act('efekt', 'Efekt', <IEffect />)]),
    ...(index > 0 ? [act('gecis', 'Geçiş', <IJoin />)] : []),
    { id: 'sola', label: 'Sola al', icon: <IBack />, off: index <= 0, run: () => change((q) => moveClip(q, clip.id, index - 1)) },
    { id: 'saga', label: 'Sağa al', icon: <span className="kur-flip"><IBack /></span>, off: index >= p.clips.length - 1, run: () => change((q) => moveClip(q, clip.id, index + 1)) },
    ...common,
  ] : layer ? [
    ...(layer.text ? [{ id: 'yaz', label: 'Yaz', icon: <IText />, on: panel === 'yazi' && tab === 'yaz', run: () => { stop(); setTab('yaz'); setFresh(true); setPanel('yazi'); } }, { id: 'stil', label: 'Stil', icon: <IFont />, on: panel === 'yazi' && tab !== 'yaz', run: () => { stop(); setTab('stil'); setPanel('yazi'); } }] as Tool[] : []),
    act('animasyon', 'Hareket', <IMotion />), cutTool,
    ...(layer.kind === 'video' ? [act('ses', 'Ses', <IVolume />)] : []),
    ...(layer.media ? [act('filtre', 'Filtre', <IFilter />), { id: 'degistir', label: 'Değiştir', icon: <IReplace />, file: { accept: both.accept, take: replace } }] : []),
    act('renk', layer.sticker?.set === 'kt' ? 'Renk' : 'Görünürlük', <IPalette />),
    { id: 'one', label: 'Öne al', icon: <IFront />, run: () => change((q) => ({ ...q, layers: [...q.layers.filter((l) => l.id !== layer.id), layer] })) },
    { id: 'arka', label: 'Arkaya al', icon: <IBehind />, run: () => change((q) => ({ ...q, layers: [layer, ...q.layers.filter((l) => l.id !== layer.id)] })) },
    ...common,
  ] : sound ? [
    act('ses', 'Ses', <IVolume />), cutTool,
    ...(sound.kind === 'muzik' ? [act('muzik', 'Değiştir', <ISwap />), { id: 'uydur', label: 'Müziğe uydur', icon: <IBolt />, run: fit }] : []),
    ...(sound.kind === 'muzik' && sound.track.startsWith('medya:') ? [{ id: 'kitaplik', label: 'Kitaplığa ekle', icon: <ISave />, off: Boolean(busy), run: () => void keepSong() }] : []),
    ...common,
  ] : [
    act('ekle', 'Ekle', <IPlus />), act('oto', 'Oto kur', <IWand />), act('sablon', 'Şablon', <ITemplates />), act('muzik', 'Müzik', <IMusic />), act('yaziekle', 'Yazı', <IText />), act('sus', 'Çıkartma', <ISticker />),
    { id: 'ust', label: 'Üste görsel', icon: <IOverlay />, file: { ...both, take: addOverlay } },
    { id: 'filtre', label: 'Filtre', icon: <IFilter />, run: () => onScreen('filtre') }, { id: 'efekt', label: 'Efekt', icon: <IEffect />, run: () => onScreen('efekt') },
    act('sesefekt', 'Ses efekti', <ISound />), act('kayit', 'Ses kaydı', <IMic />), { id: 'kapak', label: 'Kapak', icon: <ICover />, run: openCover }, act('boyut', 'Boyut', <IRatio />),
  ];

  const allLooks = (keysOf: (keyof Look)[]) => { if (!clip) return; const part = Object.fromEntries(keysOf.map((k) => [k, clip.look[k]])); change((q) => ({ ...q, clips: q.clips.map((c) => (c.kind === 'imza' ? c : { ...c, look: { ...c.look, ...part } })) })); setNotice('Bütün kliplere uygulandı.'); };
  const look = clip?.look ?? layer?.look ?? plainLook();
  const body = !kit ? <p className="std-note">Hazırlanıyor…</p> : panel && ({
    ekle: () => <EklePaneli mugs={mugs} busy={Boolean(busy)} start={lastMug?.slug ?? auto.slug} onFiles={(f) => void addFiles(f)} onMug={addMug} onPhoto={(img, m) => void run('Fotoğraf iniyor…', async () => { addClips([toClip(await sitePhoto(img, m.title))]); })} onSign={() => addClips([signClip()], true)} hasSign={p.clips.some((c) => c.kind === 'imza')} />,
    oto: () => {
      const activeId = lastMug?.design ?? design?.[0] ?? null;
      const activeDesign = activeId && p.designs[activeId] ? { id: activeId, ad: p.designs[activeId].ad, url: urls[activeId] ?? null } : null;
      return <Oto s={auto} onState={setAuto} mugs={mugs} busy={busy || (listing ? 'Müzikler yükleniyor…' : '')} made={built} now={music && songs.some((s) => s.id === music.track) ? music.name : null} design={activeDesign} onDesign={giveDesign} onClearDesign={clearDesign} onMake={() => void makeOne()} onBulk={() => void makeMany()} onFiles={(f) => void run('Ekleniyor…', async () => { const m = await takeAll(f); setAuto((a) => ({ ...a, media: [...a.media, ...m] })); })} />;
    },
    sablon: () => <Sablonlar kit={kit} source={source} pulse={player.pulse} ratio={p.ratio} version={version} busy={Boolean(busy)} onPick={(d) => void pickTemplate(d)} />,
    muzik: () => <Muzik songs={songs} loading={listing} now={music ? { id: music.track, name: music.name } : null} busy={Boolean(busy)} onPick={(s) => void pickSong(s)} onLayer={(s) => void pickSong(s, true)} onFit={fit} onRemove={() => { if (music) remove(music.id); }} onFile={(f, r) => void run('Ses hazırlanıyor…', () => addSoundFile(f, r))} onListen={stop} />,
    yaziekle: () => <><button type="button" className="std-more" onClick={() => newText('Yazınız')}><IText size={20} /> Düz yazı ekle</button><YaziEkle onPick={(t) => newText(t.text, { font: t.font, style: t.style, color: t.color, accent: t.accent, size: t.size ?? 1 }, { enter: t.enter, loop: t.loop ?? 'yok' })} /></>,
    yazi: () => layer?.text && <YaziPaneli layer={layer} tab={tab} onTab={setTab} focus={fresh} onText={(x, tag) => editLayer(layer.id, { text: { ...layer.text!, ...x } }, tag)} onLayer={(x, tag) => { editLayer(layer.id, x, tag); if (x.enter || x.loop) void play(Math.max(0, layer.at - 0.1)); if (x.leave) void play(Math.max(0, layer.at + layer.len - 1)); }} />,
    sus: () => <SusPaneli onPick={(set, name) => { const l = makeLayer({ kind: 'cikartma', at: spot(), len: Math.min(3, Math.max(1, total - spot())), enter: 'buyu', sticker: { set, name, color: '#FFFFFF' } }); change((q) => ({ ...q, layers: [...q.layers, l] })); setSel(l.id); if (!desktop) setPanel(null); }} />,
    sesefekt: () => <EfektSesleri onPick={addEffect} onPlay={listen} />,
    kayit: () => <><p className="std-note">Kayıt, çizginin durduğu ana eklenir; müzik konuşma boyunca kendiliğinden kısılır.</p><div className="vid-pair"><SesKaydi busy={Boolean(busy)} max={180} finish="Bitir" onState={(on) => { if (on) stop(); }} onDone={(f) => void run('Ses hazırlanıyor…', async () => { await addSoundFile(f, true); setPanel(null); })} /></div></>,
    boyut: () => (
      <>
        <label className="vid-field"><span className="std-sub">Videonun adı</span><input className="std-input" value={p.name} maxLength={80} placeholder="Ör. Latte tanıtımı" onChange={(e) => { const name = e.target.value; change((q) => ({ ...q, name }), 'ad'); }} /></label>
        <div className="vid-ratios" role="group" aria-label="Boyut">{RATIO_IDS.map((r: Ratio) => <button key={r} type="button" aria-pressed={p.ratio === r} onClick={() => change((q) => ({ ...q, ratio: r, clips: q.clips.map((c) => (c.mug ? { ...c, mug: { ...c.mug, plan: { ...c.mug.plan, ratio: r } } } : c)) }))}><i style={{ aspectRatio: `${RATIOS[r].w} / ${RATIOS[r].h}` }} /><b>{RATIOS[r].label}</b><small>{RATIOS[r].use}</small></button>)}</div>
        <ZeminSec back={p.back} onBack={(back) => change((q) => ({ ...q, back }), 'zemin')} />
        <label className="std-check"><input type="checkbox" checked={p.mark} onChange={(e) => { const mark = e.target.checked; change((q) => ({ ...q, mark })); }} />Köşede kartabaski.com yazsın</label>
      </>
    ),
    kapak: () => p.cover && (
      <>
        {p.cover.media ? <button type="button" className="std-more" onClick={() => editCover({ media: undefined })}>Videodan kare seç</button> : <Slider label="Videodaki kare" value={p.cover.t} min={0} max={Math.max(0.1, total - 0.05)} step={0.05} show={clock(p.cover.t)} onChange={(t) => editCover({ t }, 'kapak-kare')} />}
        <div className="vid-pair">
          <label className="std-more vid-file"><IUpload size={20} /> Görsel seç<input type="file" accept="image/*" className="sr-only" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; void run('Ekleniyor…', async () => { const [m] = await takeAll(f); if (m?.kind === 'foto') editCover({ media: m.id }); }); }} /></label>
          <button type="button" className="std-more" onClick={() => newText('Kapak yazısı', { size: 1.3 })}><IText size={20} /> Yazı ekle</button>
        </div>
        <YaziEkle onPick={(t) => newText(t.text, { font: t.font, style: t.style, color: t.color, accent: t.accent, size: t.size ?? 1 })} />
        <label className="std-check"><input type="checkbox" checked={p.cover.first} onChange={(e) => editCover({ first: e.target.checked })} />Kapak videonun ilk karesi olsun</label>
        <div className="vid-pair">
          <button type="button" className="std-more is-main" disabled={Boolean(busy)} onClick={() => void run('Kapak hazırlanıyor…', async () => { const url = URL.createObjectURL(await makeCover(p, kit)); const a = document.createElement('a'); a.href = url; a.download = 'kapak.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 30000); })}><IDownload size={20} /> Kapağı indir</button>
          <button type="button" className="std-more" onClick={() => { change((q) => ({ ...q, cover: null })); setPanel(null); }}>Kapağı kaldır</button>
        </div>
      </>
    ),
    kapakyazi: () => layer?.text && <YaziPaneli layer={layer} tab={tab === 'hareket' ? 'yaz' : tab} onTab={setTab} focus={fresh} onText={(x, tag) => editLayer(layer.id, { text: { ...layer.text!, ...x } }, tag)} onLayer={(x, tag) => editLayer(layer.id, x, tag)} />,
    kupa: () => clip?.mug && <Kupa p={p} clip={clip} mugs={mugs} kit={kit} pulse={player.pulse} version={version} w={width} h={height} designUrl={(id) => urls[id] ?? null} onDesign={(v, x) => void giveDesign(v, x)} onMug={(next, all, tag) => change((q) => ({ ...q, clips: q.clips.map((c) => (c.mug && (all || c.id === clip.id) ? { ...c, mug: next(c.mug) } : c)) }), tag)} />,
    hiz: () => clip && <HizPaneli clip={clip} onSpeed={(s) => change((q) => setSpeed(q, clip.id, s))} />,
    ses: () => {
      if (sound) return (
        <>
          <Slider label="Ses" value={sound.volume} min={0} max={1.5} step={0.05} show={`%${Math.round(sound.volume * 100)}`} onChange={(volume) => change((q) => patchSound(q, sound.id, { volume }), 'ses')} />
          {sound.kind === 'muzik' && sound.total - sound.len > 1 && <Slider label="Şarkının neresinden" value={sound.in} min={0} max={sound.total - sound.len} step={0.1} show={clock(sound.in)} onChange={(v) => change((q) => patchSound(q, sound.id, { in: v }), 'ses-yer')} />}
          <Slider label="Yavaş açılsın" value={sound.fadeIn} min={0} max={5} step={0.1} show={`${sound.fadeIn.toFixed(1).replace('.', ',')} sn`} onChange={(fadeIn) => change((q) => patchSound(q, sound.id, { fadeIn }), 'ses-ac')} />
          <Slider label="Yavaş kısılsın" value={sound.fadeOut} min={0} max={5} step={0.1} show={`${sound.fadeOut.toFixed(1).replace('.', ',')} sn`} onChange={(fadeOut) => change((q) => patchSound(q, sound.id, { fadeOut }), 'ses-kis')} />
        </>
      );
      const volume = clip?.volume ?? layer?.volume ?? 0; const set = (v: number) => (clip ? editClip({ volume: v }, 'ses') : layer && editLayer(layer.id, { volume: v }, 'ses'));
      return <><Slider label="Videonun kendi sesi" value={volume} min={0} max={1.5} step={0.05} show={`%${Math.round(volume * 100)}`} onChange={set} /><button type="button" className="std-more" onClick={() => set(volume ? 0 : 1)}>{volume ? 'Sesi kapat' : 'Sesi aç'}</button>{clip && <button type="button" className="std-more" onClick={() => change((q) => ({ ...q, clips: q.clips.map((c) => ({ ...c, volume })) }))}>Bütün videolara uygula</button>}</>;
    },
    kadraj: () => clip && <KadrajPaneli clip={clip} back={p.back} onClip={editClip} onBack={(back) => change((q) => ({ ...q, back }), 'zemin')} />,
    hareket: () => clip && <HareketPaneli clip={clip} onMotion={(motion) => { editClip({ motion }); void play(starts[index]); }} />,
    filtre: () => <FiltrePaneli kit={kit} shot={layer ? { frame: null, stamp: 0 } : shot} w={width} h={height} look={look} onLook={editLook} onAll={clip && p.clips.length > 1 ? () => allLooks(['filter', 'power']) : undefined} />,
    ayar: () => <AyarPaneli look={look} onLook={editLook} />,
    efekt: () => <EfektPaneli kit={kit} shot={shot} w={width} h={height} look={look} onLook={(x, tag) => { editLook(x, tag); if (x.effect && x.effect !== 'yok' && clip) void play(starts[index]); }} onAll={p.clips.length > 1 ? () => allLooks(['effect', 'effectPower']) : undefined} />,
    gecis: () => clip && index > 0 && <GecisPaneli kit={kit} a={shotBefore} b={shot} w={width} h={height} clip={clip} onJoin={(join, tag) => { editClip({ join }, tag); if (!tag) void play(Math.max(0, starts[index] - 0.9)); }} onAll={(mode) => { const pool = JOIN_IDS.filter((j) => j !== 'kesme').sort(() => Math.random() - 0.5); change((q) => ({ ...q, clips: q.clips.map((c, i) => (i ? { ...c, join: mode === 'ayni' ? clip.join : { kind: pool[i % pool.length], seconds: 0.5 } } : c)) })); setNotice('Bütün geçişlere uygulandı.'); }} />,
    animasyon: () => layer && <AnimasyonPaneli layer={layer} onLayer={(x) => { editLayer(layer.id, x); void play(x.leave ? Math.max(0, layer.at + layer.len - 1) : Math.max(0, layer.at - 0.1)); }} />,
    renk: () => layer && (
      <>
        {layer.sticker?.set === 'kt' && <Renkler label="Renk" value={layer.sticker.color} onPick={(color) => editLayer(layer.id, { sticker: { ...layer.sticker!, color } }, 'sus-renk')} />}
        <Slider label="Görünürlük" value={layer.opacity} min={0.1} max={1} step={0.05} show={`%${Math.round(layer.opacity * 100)}`} onChange={(opacity) => editLayer(layer.id, { opacity }, 'opak')} />
        <button type="button" className="std-more" onClick={() => editLayer(layer.id, { place: { ...layer.place, flip: !layer.place.flip } })}>Aynala</button>
        <button type="button" className="std-more" onClick={() => editLayer(layer.id, { place: centre() })}>Ortaya al, boyutu sıfırla</button>
      </>
    ),
  } as Record<PanelId, () => React.ReactNode>)[panel]();

  const label = useRef<HTMLSpanElement>(null);
  useEffect(() => player.listen((t) => { if (label.current) label.current.textContent = `${clock(t)} / ${clock(total)}`; }), [player.listen, total]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (label.current) label.current.textContent = `${clock(time())} / ${clock(total)}`; }, [total, time]);
  const blank = isEmpty(p) && !inCover;
  return (
    <dialog ref={dialog} className="vid-dialog kur-dialog" aria-label="Kurgu masası" onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); if (panel) setPanel(null); else if (sel) setSel(null); else void close(); }}>
      <div className={`std vid kur${panel ? ' has-panel' : ''}${inCover ? ' in-cover' : ''}`}>
        <header className="std-top">
          <button type="button" className="std-icon-btn" onClick={() => void close()} aria-label="Taslağı saklayıp kapat" title="Taslağı saklayıp kapat"><IClose /></button>
          <div className="std-title is-shown"><h1>{p.name || 'Yeni video'}</h1><p>{busy || 'Taslak bu cihazda saklanır'}</p></div>
          <div className="std-top-actions">
            <button type="button" className="std-icon-btn" onClick={undo} disabled={!canUndo} aria-label="Geri al" title="Geri al"><IUndo /><span>Geri al</span></button>
            <button type="button" className="std-icon-btn" onClick={redo} disabled={!canRedo} aria-label="Yinele" title="Yinele"><IRedo /><span>Yinele</span></button>
            <button type="button" className="std-buy" disabled={!kit || blank || Boolean(busy)} onClick={() => { stop(); setOut([p]); }}><IDownload size={20} /> <span>Bitir</span></button>
          </div>
        </header>

        <div className="kur-work">
          <Sahne canvas={canvas} kit={kit} p={p} layers={layers} width={width} height={height} version={version} sel={layer} clip={clip && clip.kind !== 'imza' ? clip : null} playing={playing} at={() => (inCover ? 0 : time())}
            onPick={(id) => { setSel(id); setFresh(false); if (panel && !['kapak', 'yazi', 'animasyon', 'renk'].includes(panel)) setPanel(null); if (inCover) setPanel(id ? 'kapakyazi' : 'kapak'); }} onRemove={remove} onEdit={(id) => { setSel(id); setTab('yaz'); setFresh(true); setPanel(inCover ? 'kapakyazi' : 'yazi'); }}
            onPlace={(id, place, tag) => (p.clips.some((c) => c.id === id) ? change((q) => patchClip(q, id, { place }), tag) : editLayer(id, { place }, tag))} onTap={() => { if (!inCover && !blank) void play(); }}>
            {playing && <button type="button" className="kur-cover-tap" onClick={stop} aria-label="Durdur" />}
            {kit?.stage.error && <p className="vid-wait">{kit.stage.error}</p>}
            {kit && !blank && !playing && !inCover && !kit.stage.ready(p, time()) && <span className="vid-wait">Kupa hazırlanıyor…</span>}
            {player.waiting && <span className="vid-wait is-ses">Hazırlanıyor…</span>}
            {blank && !panel && (
              <div className="kur-start">
                <button type="button" onClick={() => setPanel('oto')}><IWand size={30} /><b>Otomatik kur</b></button>
                <button type="button" onClick={() => setPanel('sablon')}><ITemplates size={30} /><b>Şablondan başla</b></button>
                <button type="button" onClick={() => setPanel('ekle')}><IPlus size={30} /><b>Görsel ya da kupa ekle</b></button>
              </div>
            )}
          </Sahne>
          <div className="vid-bar kur-bar">
            <button type="button" className="std-icon-btn" onClick={() => (playing ? stop() : void play())} disabled={!kit || blank || inCover} aria-label={playing ? 'Durdur' : 'Oynat'}>{playing ? <IPause /> : <IPlay />}</button>
            <span ref={label} className="vid-time" />
            {panel === 'oto' && !desktop && built && <button type="button" className="std-chip" disabled={Boolean(busy)} onClick={() => void makeOne()}><IDice size={20} /> Başka</button>}
            {!inCover && <span className="kur-zoom"><button type="button" className="std-icon-btn" onClick={() => setPps((n) => Math.max(12, n / 1.4))} aria-label="Çizelgeyi küçült"><IZoomOut /></button><button type="button" className="std-icon-btn" onClick={() => setPps((n) => Math.min(240, n * 1.4))} aria-label="Çizelgeyi büyüt"><IZoomIn /></button></span>}
          </div>
        </div>

        {panel && <Panel title={TITLES[panel]} onBack={panel === 'kapakyazi' ? () => setSel(null) : undefined} onClose={() => { setPanel(null); if (inCover) setSel(null); }}>{body || <p className="std-note">Önce çizelgeden bir öğe seçin.</p>}</Panel>}

        {!inCover && <Cizelge p={p} change={change} player={player} pps={pps} onPps={setPps} sel={sel} onSel={select} thumbs={thumbs} rhythmOf={(t) => kit?.sounds.rhythmOf(t) ?? null} onJoin={(id) => { stop(); setSel(id); setPanel('gecis'); const i = p.clips.findIndex((c) => c.id === id); seek(starts[i] + 0.01); }} onAdd={() => open('ekle')} />}
        {!inCover && (
          <nav className="kur-tools" aria-label={sel ? 'Seçili öğenin araçları' : 'Araçlar'}>
            {sel && <button type="button" className="std-tool kur-back" onClick={() => { setSel(null); if (panel && !FREE.has(panel)) setPanel(null); }} aria-label="Seçimi bırak"><IBack /></button>}
            <div>
              {tools.map((t) => (t.file ? (
                <label key={t.id} className="std-tool vid-file">{t.icon}<span>{t.label}</span><input type="file" accept={t.file.accept} multiple={t.file.multiple} className="sr-only" onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) t.file!.take(f); }} /></label>
              ) : <button key={t.id} type="button" className={`std-tool${t.danger ? ' is-danger' : ''}`} aria-pressed={t.on ?? false} disabled={t.off} onClick={t.run}>{t.icon}<span>{t.label}</span></button>))}
            </div>
          </nav>
        )}
        {(notice || (busy && !desktop)) && <div className="std-toasts"><p className="std-toast" role="status">{notice || busy}{notice && <button type="button" className="std-icon-btn" onClick={() => setNotice('')} aria-label="Kapat"><IClose size={18} /></button>}</p></div>}
      </div>
      {out && kit && <Cikti list={out} kit={kit} famous={out.some((x) => x.sounds.some((s) => songs.find((g) => g.id === s.track)?.telif))} phone={phone} order={order} havuz={havuz} onSaved={onSaved} onClose={() => setOut(null)} onOpen={(x) => void keep().then(() => saveProject(x)).then(() => onOpen(x))} />}
    </dialog>
  );
}

/** Videoya girecek her şey: telefondaki dosyalar, 3B kupalar, sitedeki ürün fotoğrafları ve imza. */
function EklePaneli({ mugs, busy, start, onFiles, onMug, onPhoto, onSign, hasSign }: { mugs: VideoMug[]; busy: boolean; start: string; onFiles: (f: File[]) => void; onMug: (m: VideoMug) => void; onPhoto: (image: string, m: VideoMug) => void; onSign: () => void; hasSign: boolean }) {
  const [kind, setKind] = useState<'kupa' | 'foto'>('kupa'); const [slug, setSlug] = useState(start); const mug = mugs.find((m) => m.slug === slug) ?? mugs[0];
  return (
    <>
      <label className={`kur-go vid-file${busy ? ' is-busy' : ''}`}><IUpload size={22} /> Telefondan video, fotoğraf ya da ses<input type="file" multiple accept="image/*,video/*,audio/*" className="sr-only" disabled={busy} onChange={(e) => { const f = Array.from(e.target.files ?? []); e.target.value = ''; if (f.length) onFiles(f); }} /></label>
      <Secenekler options={[['kupa', '3B kupa sahnesi'], ['foto', 'Ürün fotoğrafları']] as const} value={kind} onPick={setKind} />
      {kind === 'kupa' ? (
        <div className="std-mugs" role="group" aria-label="3B kupa ekle">{mugs.map((m) => <button key={m.slug} type="button" onClick={() => onMug(m)}>{m.image ? <img src={cloudinaryThumb(m.image)} alt="" loading="lazy" /> : <span />}<span>{m.title}</span></button>)}</div>
      ) : (
        <>
          <select className="std-input" value={mug.slug} aria-label="Ürün" onChange={(e) => setSlug(e.target.value)}>{mugs.map((m) => <option key={m.slug} value={m.slug}>{m.title}</option>)}</select>
          <div className="kur-tiles">{(mug.images ?? []).map((img, i) => <button key={img} type="button" className="kur-tile" disabled={busy} onClick={() => onPhoto(img, mug)} aria-label={`${mug.title}, ${i + 1}. fotoğraf`}><span className="kur-pic" style={{ aspectRatio: '1' }}><img src={cloudinaryThumb(img)} alt="" loading="lazy" /></span></button>)}</div>
          {!mug.images?.length && <p className="std-empty">Bu ürünün fotoğrafı yok.</p>}
        </>
      )}
      {!hasSign && <button type="button" className="std-more" onClick={onSign}>Sona KAR-TA imzası ekle</button>}
    </>
  );
}

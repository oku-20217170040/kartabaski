'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import '@/components/tasarim/studyo.css';
import './video.css';
import {
  IBolt, IClose, IDots, IDownload, IEffect, IFilm, IMoon, IMug, IMusic, IPalette, IPause, IPlay, IRatio, IRedo, ISave, IStory, ITemplates, IText, IUndo,
} from '@/components/tasarim/ikonlar';
import { Menu, MenuItem, Panel } from '@/components/tasarim/Studyo';
import { useMediaQuery } from '@/lib/use-media-query';
import { swatchColor } from '@/lib/mug3d';
import { MOVES, Plan, RATIOS, sceneText } from '@/lib/video/model';
import { TRACKS, Track } from '@/lib/video/muzikler';
import { TEMPLATES, VideoTemplate, applyTemplate, surprise } from '@/lib/video/sablonlar';
import { AutoInput, autoPlan, nameIn, vividColor } from '@/lib/video/oto';
import { isDini, sozCaption, sozIn } from '@/lib/video/dini';
import { ilahiOf } from '@/lib/video/ilahiler';
import { trendCaption, trendOf } from '@/lib/video/trend-muzikler';
import { SITE_URL } from '@/lib/site';
import { isSign } from '@/lib/video/imza';
import { fitSeconds, isRhythmPlan, rhythmPlan, seeded } from '@/lib/video/ritim-kurgu';
import { LOCAL_TRACK, VideoLibrary, isLocalTrack, trackUrl } from '@/lib/video/kayitli';
import { addVideoTemplateAction, getVideoLibraryAction, removeTrackAction, removeVideoTemplateAction } from '@/lib/actions-video';
import { createVideoUploadAction } from '@/lib/actions-social-broadcast';
import { havuzKaydetAction } from '@/lib/actions-paylasim';
import { uploadVideoFile } from '@/app/admin/sosyal-medya/paylas/video-yukle';
import { recordVideo } from './kayit';
import { MAX_TRACK_BYTES, MAX_VIDEO_BYTES, isVideoFile } from './ses';
import type { Cut, MugSource } from './motor';
import { mixFor, readyFont, useCut, useEngine, useMusic, usePlan, usePlayer } from './use-studyo';
import { BoyutPaneli, EfektPaneli, HookPaneli, KupaPaneli, MuzikPaneli, SablonPaneli, SahnePaneli, YaziPaneli, ZeminPaneli, clock } from './paneller';
import Indir from './Indir';
import type { HavuzBilgi } from './HavuzaEkle';
import Akis from './Akis';
import { SarkiNotu } from './Ilahiler';
import { TrendSarkiNotu } from './TrendMuzikler';
import { ALL_SARKI_TRACKS, hikayeCaption, hikayeOf, sarkiTrackOf } from '@/lib/video/hikayeler';
import { TREND_TRACKS } from '@/lib/video/trend-muzikler';
import { uploadTrack } from './muzik-yukle';
import { useGeriKapat } from '@/lib/geri';

const HikayePaneli = dynamic(() => import('./HikayePaneli'), { ssr: false });
const HikayeSarkisi = dynamic(() => import('./HikayePaneli').then((m) => m.HikayeSarkisi), { ssr: false });
const DiniPaneli = dynamic(() => import('./DiniPaneli'), { ssr: false });
const YoneticiPaylas = dynamic(() => import('./YoneticiPaylas'), { ssr: false });

type Tab = 'sablon' | 'hikaye' | 'dini' | 'hook' | 'sahne' | 'muzik' | 'yazi' | 'zemin' | 'efekt' | 'kupa' | 'boyut' | 'daha';
const TITLES: Record<Tab, string> = { sablon: 'Hazır taslaklar', hikaye: 'Hikâyeler', dini: 'Dini içerik', hook: 'Hook: ilk 2 saniye', sahne: 'Sahneler', muzik: 'Müzik ve ses', yazi: 'Yazılar', zemin: 'Görünüm', efekt: 'Işık ve efektler', kupa: 'Kupa rengi', boyut: 'Boyut ve süre', daha: 'Daha fazla ayar' };
/** Yöneticide görünen beş araç; ötekiler "Daha fazla" altındadır. */
const MAIN: Tab[] = ['sablon', 'hikaye', 'yazi', 'muzik', 'zemin'];

/** Baskının baskın canlı rengi; tuval okunamazsa null. */
function dominant(sheet: HTMLCanvasElement | null): string | null {
  if (!sheet) return null;
  const c = document.createElement('canvas');
  c.width = 96; c.height = 72;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  try { ctx.drawImage(sheet, 0, 0, 96, 72); return vividColor(ctx.getImageData(0, 0, 96, 72).data); } catch { return null; }
}

/** Tasarımdaki yazılar ve fotoğraf: isim ve oto mod buradan okur. */
function contentOf(source: MugSource) {
  const sides = [source.front, source.back].filter((c): c is NonNullable<typeof c> => Boolean(c));
  const layers = sides.flatMap((c) => c.layers ?? []);
  return {
    texts: [...sides.map((c) => c.text), ...layers.flatMap((l) => (l.kind === 'text' ? [l.text] : []))].filter(Boolean),
    hasPhoto: sides.some((c) => c.photo) || layers.some((l) => l.kind === 'photo'),
  };
}

export interface StudioProps {
  /** `musteri`: sade ekran, filigran her zaman vardır. `yonetici`: bütün ayarlar. */
  mod: 'musteri' | 'yonetici';
  source: MugSource;
  /** Kupanın adı; dosya adında ve paylaşımda geçer. */
  title: string;
  /** Paylaşım havuzuna doğrudan eklemek için ürün kimliği ve slug'ı (isteğe bağlı). */
  productId?: string;
  slug?: string;
  /** Siparişten açıldıysa müşterinin telefonu (WhatsApp'a hazır mesaj). */
  phone?: string;
  /** Siparişten açıldıysa siparişin anahtarı: fotoğraflarla birlikte video da silinir. */
  order?: string;
  /** Video panele kaydedilince. */
  onSaved?: () => void;
  /** Oto modla açılır: kurgu tasarıma göre hazır gelir. */
  auto?: boolean;
  onClose: () => void;
  /** Kurguyu ayrıntılı düzenleme masasında açar (yalnız yönetici). */
  onEdit?: (made: ToMasa) => void;
  /** Kayıtlı kurguyla açar (havuzdaki videoyu düzenlerken). */
  initial?: Plan;
  /** Paylaşım havuzundan açıldıysa güncellenecek video. */
  havuz?: HavuzBilgi;
  /** Bu kurguyu cihazda taslak olarak saklar; havuzdaki video sonradan bununla açılır. */
  onTaslak?: (made: ToMasa) => Promise<string>;
}
export interface ToMasa { plan: Plan; color: string; rhythm: Cut['rhythm'] | null; music: { name: string; total: number; start: number } | null }

/** Müziğe göre kurguyu belirleyen seçimler. */
const rhythmKey = (p: { music: Pick<Plan['music'], 'id' | 'start'>; seconds: number }) => `${p.music.id}|${p.music.start}|${p.seconds}`;

export default function VideoStudyosu({ mod, source: opened, title, productId, slug, phone, order, auto, onSaved, onClose, onEdit, initial, havuz, onTaslak }: StudioProps) {
  const admin = mod === 'yonetici';
  // Alttaki ekran yeniden çizilse de video açıldığı andaki tasarımla sürer.
  const [first] = useState(opened);
  const [color, setColor] = useState(first.color ?? '');
  const source = useMemo(() => ({ ...first, color }), [first, color]);
  const { plan: saved, change, undo, redo, hold, peek, settle, back, canUndo, canRedo } = usePlan(() => initial ?? { ...applyTemplate(TEMPLATES[0], null), name: nameIn(contentOf(first).texts) });
  // Müşterinin videosunda filigran ve imza kapatılamaz; dini görünümde melodili imza hiç yoktur.
  const plan = useMemo<Plan>(() => (admin ? saved : { ...saved, sign: saved.hikaye ? !hikayeOf(saved)?.agir : !isDini(saved), watermark: { ...saved.watermark, on: true } }), [admin, saved]);

  const [library, setLibrary] = useState<VideoLibrary>({ muzikler: [], sablonlar: [] });
  const planRef = useRef(plan);
  planRef.current = plan;
  /** Cihazdan eklenen son sesler, yenisi başta. */
  const [locals, setLocals] = useState<{ file: File; track: Track; recorded: boolean }[]>([]);
  const local = locals.find((l) => l.track.id === plan.music.id);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(''), Math.max(5000, notice.length * 75));
    return () => clearTimeout(t);
  }, [notice]);
  useEffect(() => {
    if (admin) getVideoLibraryAction().then(setLibrary, () => setNotice('Kayıtlı müzik ve şablonlarınız yüklenemedi.'));
  }, [admin]);
  const tracks = useMemo<Track[]>(() => [
    ...locals.map((l) => l.track),
    ...library.muzikler.map((t): Track => ({ id: t.id, ad: t.ad, tur: 'kendi', sure: t.sure, url: trackUrl(t.publicId) })),
    ...(admin ? [...ALL_SARKI_TRACKS, ...TREND_TRACKS] : []),
    ...TRACKS,
  ], [admin, locals, library.muzikler]);
  const own = useMemo<VideoTemplate[]>(() => library.sablonlar.map((t) => ({ ...t, own: true, plan: { ...t.plan, template: t.id } })), [library.sablonlar]);

  const { engine, ready, version, error: engineError } = useEngine(source, plan);
  useEffect(() => { if (engine?.slow) setNotice('Tarayıcınızın grafik hızlandırması kapalı: önizleme takılır, indirme uzun sürer. Chrome’da Ayarlar, Sistem bölümünden açabilirsiniz.'); }, [engine]);
  const desktop = useMediaQuery('(min-width: 900px)');
  // Telefonda yönetici önce hazır videolar arasında kaydırarak seçer; masaüstünde de "Akış" düğmesiyle açabilir.
  const [choosing, setChoosing] = useState(admin && !initial);
  const [manualFeed, setManualFeed] = useState(false);
  const feed = choosing && (desktop === false || manualFeed);
  const [ahead, setAhead] = useState<Plan[]>([]);
  const [poolBusy, setPoolBusy] = useState('');
  const [poolDone, setPoolDone] = useState<Set<string>>(() => new Set());
  const poolAbort = useRef<AbortController | null>(null);
  useEffect(() => () => poolAbort.current?.abort(), []);
  const music = useMusic(plan, tracks, feed, feed ? ahead : undefined);
  const { cut, start, fontTick } = useCut(plan, music.sound);

  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const head = useRef<HTMLElement>(null);
  const { w, h } = RATIOS[plan.ratio];
  const side = desktop ? 640 : 480;
  const k = side / Math.min(w, h);
  const width = Math.round(w * k); const height = Math.round(h * k);

  const draw = useCallback((t: number) => {
    if (!engine || !canvas.current) return;
    engine.render(canvas.current, cut, t);
    if (range.current) range.current.value = String(t);
    if (label.current) label.current.textContent = `${clock(t)} / ${clock(cut.plan.seconds)}`;
    if (head.current) head.current.style.left = `${(t / cut.plan.seconds) * 100}%`;
  }, [engine, cut]);
  const player = usePlayer({ cut, sound: music.sound, start, draw, ready, loading: music.loading });
  const { play, restart, pause, seek, playing } = player;
  const [scene, setScene] = useState(0);

  const musicOf = useCallback((id: string | null) => { const mood = TRACKS.find((t) => t.id === id)?.tur; return TRACKS.filter((t) => t.tur === mood).map((t) => t.id); }, []);
  // Bekleyen kurgu istendiği müziğe bağlıdır; araya geri al ya da şablon girerse düşer. `join`: isteği doğuran müzik değişikliğiyle tek adım olur.
  const [waiting, setWaiting] = useState<{ key: string; join: boolean; fit?: boolean } | null>(null);
  const edit = useCallback((next: (p: Plan) => Plan, tag?: string) => { setWaiting((w) => w && { ...w, join: false }); change(next, tag); }, [change]);
  const makeAuto = useCallback(() => {
    setWaiting(null);
    const input: AutoInput = { ...contentOf(first), color: dominant(engine?.sheet() ?? null) };
    change((p) => autoPlan(input, p, musicOf));
  }, [first, engine, change, musicOf]);

  // Müziğe göre kurma: parça hazır olunca sahneler ondan çıkarılır. Müzik, yeri ya da süre değişirse kurgu da yenilenir.
  /** Her sesin kaçıncı denemesinde kalındı. */
  const attempts = useRef(new Map<number, number>());
  /** Ses eklenmeden önceki süre ve geçiş sesi: başka bir ses gelince oradan ölçülür. */
  const before = useRef<{ seconds: number; sfx: boolean; to: number } | null>(null);
  const makeRhythm = useCallback((join = false, fit = false, again = false) => {
    // Ayet, sesin ritmine göre bölünmez ve sarsılmaz: dini kurguda yalnız ses değişir.
    if (isDini(planRef.current)) { setNotice(`${planRef.current.hikaye ? 'Hikâyede' : 'Dini videoda'} sahneler olduğu gibi kaldı, yalnız ses değişti.`); return; }
    if (!music.sound) return;
    const { rhythm } = music.sound; const input = { color: dominant(engine?.sheet() ?? null), colors: first.colors?.length ?? 0 };
    // Aynı ses aynı sırayla aynı videoları verir: ilk deneme hep o sesin kendi videosudur.
    const n = fit ? 0 : (attempts.current.get(rhythm.key) ?? 0) + (again ? 1 : 0);
    attempts.current.set(rhythm.key, n);
    const p = planRef.current; const was = isRhythmPlan(p) ? before.current : null;
    const seconds = was && was.to === p.seconds ? was.seconds : p.seconds;
    const sfx = p.music.sfx || Boolean(was?.sfx);
    const base: Plan = { ...p, seconds: fit ? fitSeconds(rhythm, seconds, 30) : p.seconds, music: { ...p.music, sfx } };
    before.current = { seconds, sfx, to: base.seconds };
    const next = rhythmPlan(base, rhythm, input, seeded(rhythm.key, n));
    change(() => next, '', join);
    setScene(0); restart();
  }, [music.sound, engine, first, change, restart]);
  const follow = useCallback((next: (p: Plan) => Plan, tag?: string) => {
    const after = next(plan);
    if (isRhythmPlan(plan) && rhythmKey(after) !== rhythmKey(plan)) setWaiting(after.music.id ? { key: rhythmKey(after), join: true } : null);
    else setWaiting((w) => w && { ...w, join: false });
    change(next, tag);
  }, [plan, change]);
  useEffect(() => {
    if (!waiting) return;
    if (waiting.key !== rhythmKey(plan)) { setWaiting(null); return; }
    if (!music.sound) return;
    // Sürgü çekilirken her adımda yeniden kurulmaz.
    const t = window.setTimeout(() => { setWaiting(null); makeRhythm(waiting.join, waiting.fit); }, 350);
    return () => window.clearTimeout(t);
  }, [waiting, music.sound, makeRhythm, plan]);
  const askRhythm = () => {
    if (isDini(plan)) { setTab('muzik'); setNotice(plan.hikaye ? 'Hikâyenin sahneleri sese göre değişmez. Sesini buradan seçebilirsiniz.' : 'Dini videonun sahneleri sese göre değişmez. Sesini buradan seçebilirsiniz.'); return; }
    if (!plan.music.id) { setTab('muzik'); setNotice('Önce bir ses ekleyin, kaydedin ya da müzik seçin.'); return; }
    if (music.sound) { setWaiting(null); makeRhythm(false, false, isRhythmPlan(plan)); } else setWaiting({ key: rhythmKey(plan), join: false });
  };

  // İlk açılışta kendiliğinden oynar.
  const begun = useRef(false);
  const planned = useRef(false);
  // Telefonda oto videolar akışın ilk kareleridir.
  useEffect(() => { if (auto && ready && desktop && !planned.current) { planned.current = true; makeAuto(); } }, [auto, ready, desktop, makeAuto]);
  useEffect(() => { if (ready && !begun.current) { begun.current = true; restart(); } }, [ready, restart]);
  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal?.();
  }, []);

  const [tab, setTab] = useState<Tab | null>(admin ? null : 'sablon');
  const [making, setMaking] = useState(false);
  const [used, setUsed] = useState(false);
  /** Oto videolar stüdyo açık kaldıkça aynı kalır. */
  const [seed] = useState(() => Date.now());
  const autoOf = useCallback((n: number, now: Plan) => autoPlan({ ...contentOf(first), color: dominant(engine?.sheet() ?? null) }, now, musicOf, seeded(seed, n)), [first, engine, musicOf, seed]);
  const showDraft = (next: Plan, coming: Plan[]) => { setWaiting(null); planned.current = true; begun.current = true; peek(next); setAhead(coming); setScene(0); restart(); };
  const openFeed = () => {
    if (adding) { setNotice('Sesiniz hazırlanıyor, birazdan yeniden deneyin.'); return; }
    hold(); setTab(null); setManualFeed(true); setChoosing(true);
  };
  const leaveFeed = useCallback((same = false) => { if (same) back(); else settle(); setManualFeed(false); setChoosing(false); setUsed(true); }, [back, settle]);
  // İlk açılışta masaüstünde doğrudan düzenleyici açılır; kullanıcı "Akış"a bastıysa açık kalır.
  useEffect(() => { if (choosing && desktop && !manualFeed) leaveFeed(); }, [choosing, desktop, manualFeed, leaveFeed]);

  const sendToPool = async (key: string) => {
    if (!engine || poolBusy) return;
    if (order && !window.confirm('Bu bir müşterinin tasarımı. Sosyal medya paylaşım havuzuna eklemek için izin aldınız mı?')) return;
    pause();
    const ac = new AbortController();
    poolAbort.current = ac;
    setPoolBusy('Hazırlanıyor…');
    try {
      await Promise.all([engine.prepare(plan), readyFont(plan)]);
      if (ac.signal.aborted) return;
      const audio = await mixFor(cut, music.sound, start);
      const rec = await recordVideo({
        engine, cut, audio, quality: 'yuksek', signal: ac.signal,
        onProgress: (part) => setPoolBusy(`Çiziliyor %${Math.round(part * 100)}`),
      });
      if (ac.signal.aborted) return;
      const webm = rec.type === 'video/webm';
      const file = new File([rec.blob], `akis.${webm ? 'webm' : 'mp4'}`, { type: rec.type });
      const uploaded = await uploadVideoFile(await createVideoUploadAction(), file, (pct) => setPoolBusy(`Yükleniyor %${pct}`));
      if (ac.signal.aborted) return;
      const firstSlot = cut.slots[0];
      const coverAt = firstSlot ? firstSlot.from + (firstSlot.to - firstSlot.from) * 0.7 : 0;
      const hookText = plan.scenes[0]?.hook ? sceneText(plan.scenes[0], plan.name).trim() : title;
      const res = await havuzKaydetAction({
        productId: productId ?? '',
        slug: slug ?? '',
        title,
        sablonId: plan.template || 'studyo',
        color,
        hook: hookText || title,
        video: { ...uploaded, coverAt },
      });
      if (res.error) throw new Error(res.error);
      setPoolDone((prev) => new Set(prev).add(key));
      setNotice('Video Paylaşım Paneli havuzuna eklendi.');
    } catch (e) {
      if (ac.signal.aborted) setNotice('Havuza ekleme iptal edildi.');
      else setNotice(e instanceof Error && e.message ? e.message : 'Havuza eklenemedi.');
    } finally {
      poolAbort.current = null;
      setPoolBusy('');
    }
  };
  const dirty = feed ? used : canUndo;
  const close = () => { if (!dirty || window.confirm('Video stüdyosundan çıkılsın mı? Yaptığınız kurgu silinir.')) onClose(); };
  useGeriKapat(close);

  const pickTemplate = (t: VideoTemplate) => { setWaiting(null); change((p) => applyTemplate(t, p, isLocalTrack(p.music.id))); setScene(0); restart(); };
  const pickScene = (i: number) => { setScene(i); const s = cut.slots[Math.min(i, cut.slots.length - 1)]; if (s) seek(s.from + 0.01); };

  const soz = sozIn(plan);
  const song = ilahiOf(plan);
  const trend = trendOf(plan);
  const hikaye = hikayeOf(plan);
  const [recording, setRecording] = useState(false);
  const added = useRef(0);
  const [adding, setAdding] = useState(false);
  const [keeping, setKeeping] = useState('');
  /** Eklenen dosyada video kendiliğinden müziğe göre kurulsun mu? */
  const [byMusic, setByMusic] = useState(true);
  const addFile = async (file: File, recorded = false) => {
    setNotice('');
    const film = !recorded && isVideoFile(file);
    if (file.size > (film ? MAX_VIDEO_BYTES : MAX_TRACK_BYTES)) { setNotice(film ? 'Video dosyası 300 MB’dan küçük olmalı.' : 'Müzik dosyası 25 MB’dan küçük olmalı.'); return; }
    setAdding(true);
    try {
      added.current += 1;
      const id = `${LOCAL_TRACK}-${added.current}`;
      const sure = await music.addFile(id, file, recorded);
      const track: Track = { id, ad: recorded ? (added.current > 1 ? `Ses kaydım ${added.current}` : 'Ses kaydım') : file.name.replace(/\.[^.]+$/, '').slice(0, 60) || 'Müziğim', tur: 'kendi', sure, url: '' };
      setLocals((l) => [{ file, track, recorded }, ...l].slice(0, 3));
      change((p) => ({ ...p, music: { ...p.music, id, start: null } }));
      if (byMusic && !isDini(planRef.current) && !planRef.current.trend) {
        setWaiting({ key: rhythmKey({ music: { id, start: null }, seconds: planRef.current.seconds }), join: true, fit: true });
        setNotice('Video sesinizden türüyor. Önceki haline Geri al ile dönebilirsiniz.');
      } else if (planRef.current.trend) {
        setNotice('Ses trend kurgusuna eklendi. Sahneler şarkının temposunda korundu.');
      }
    } catch (e) {
      setNotice(e instanceof Error && /^(Ses en|Bu ses|Bu videoda)/.test(e.message) ? e.message : 'Bu dosya açılamadı. MP3, M4A, WAV ya da MP4 deneyin.');
    } finally { setAdding(false); }
  };
  const run = async (job: () => Promise<void>, fallback: string) => {
    setNotice('');
    try { await job(); } catch (e) { setNotice(e instanceof Error && e.message ? e.message : fallback); }
  };
  const keepTrack = () => run(async () => {
    if (!local) return;
    setKeeping('Kaydediliyor…');
    try {
      const { id, library: next } = await uploadTrack(local.file, local.track, (p) => setKeeping(`Kaydediliyor… %${p}`));
      setLibrary(next);
      change((p) => (p.music.id === local.track.id ? { ...p, music: { ...p.music, id } } : p));
      setLocals((l) => l.filter((o) => o !== local));
    } finally { setKeeping(''); }
  }, 'Müzik kaydedilemedi.');
  const saveTemplate = () => {
    const name = window.prompt('Şablonun adı:', '')?.trim();
    if (!name) return;
    // Yalnız bu cihazda olan müzik şablona yazılmaz.
    const clean: Plan = isLocalTrack(plan.music.id) ? { ...plan, music: { ...plan.music, id: null, start: null } } : plan;
    void run(async () => { setLibrary(await addVideoTemplateAction({ label: name.slice(0, 40), plan: clean })); setNotice(`"${name}" şablonlara eklendi.`); }, 'Şablon kaydedilemedi.');
  };

  const made = (): ToMasa => {
    const t = tracks.find((x) => x.id === plan.music.id);
    return { plan, color, rhythm: cut.rhythm, music: t && !local && music.sound && !music.sound.part ? { name: t.ad, total: music.sound.buffer.duration, start } : null };
  };
  const havuzBilgi = (): HavuzBilgi => {
    const t = tracks.find((x) => x.id === plan.music.id);
    const ilk = plan.scenes[0];
    return {
      urun: havuz?.urun ?? title, color, dini: isDini(plan), sablonId: havuz?.sablonId, degistir: havuz?.degistir, onDone: havuz?.onDone,
      hook: ilk?.hook ? sceneText(ilk, plan.name).trim() : '',
      muzik: t ? { id: local ? 'cihaz' : t.id, ad: t.ad } : null,
      tarif: async () => {
        // Cihazdan eklenen ses sunucuda yoktur: tarif onu taşımaz.
        const temiz: Plan = isLocalTrack(plan.music.id) ? { ...plan, music: { ...plan.music, id: null, start: null } } : plan;
        if (havuz?.sablonId) return { tur: 'sablon', sablonId: havuz.sablonId, isim: havuz.isim ?? '', tek: havuz.tek, plan: temiz };
        return onTaslak ? { tur: 'kurgu', projeId: await onTaslak(made()) } : null;
      },
    };
  };

  const menu: MenuItem<Tab>[] = [
    { id: 'sablon', label: admin ? 'Taslaklar' : 'Şablonlar', icon: <ITemplates /> },
    { id: 'hikaye', label: 'Hikâyeler', icon: <IStory /> },
    ...(admin ? [{ id: 'dini' as const, label: 'Ayet, dua', icon: <IMoon /> }, { id: 'hook' as const, label: 'Hook', icon: <IBolt /> }, { id: 'sahne' as const, label: 'Sahneler', icon: <IFilm /> }] : []),
    { id: 'muzik', label: 'Müzik', icon: <IMusic /> },
    { id: 'yazi', label: 'Yazı', icon: <IText /> },
    ...(admin ? [
      { id: 'zemin' as const, label: 'Görünüm', icon: <IPalette /> },
      { id: 'efekt' as const, label: 'Efekt', icon: <IEffect /> },
      ...((first.colors?.length ?? 0) > 1 ? [{ id: 'kupa' as const, label: 'Kupa', icon: <IMug /> }] : []),
    ] : []),
    { id: 'boyut', label: 'Boyut', icon: <IRatio /> },
  ];
  // Yöneticinin on aracından dördü hep görünür, kalanı büyük kutularla "Daha fazla" içinde.
  const compact = admin; const small = desktop === false;
  const rest = menu.filter((m) => !MAIN.includes(m.id));
  const rail = compact ? [...MAIN.map((id) => menu.find((m) => m.id === id)!), { id: 'daha' as const, label: 'Daha fazla', icon: <IDots /> }] : menu;
  const shown = tab === 'daha' && !compact ? 'sablon' : tab ?? (desktop ? 'sablon' : null);
  const inRest = compact && shown !== null && shown !== 'daha' && !MAIN.includes(shown);

  const panel = engine && ready && shown ? {
    sablon: () => (
      <SablonPaneli
        plan={plan} change={edit} engine={engine} version={version} own={own} onPick={pickTemplate}
        onSurprise={() => { setWaiting(null); change((p) => surprise(p, musicOf)); setScene(0); restart(); }}
        onRhythm={askRhythm}
        onAuto={admin ? () => { makeAuto(); setScene(0); restart(); } : undefined}
        onSave={admin ? saveTemplate : undefined}
        onRemove={admin ? (id) => { if (window.confirm('Bu şablon silinsin mi?')) void run(async () => setLibrary(await removeVideoTemplateAction(id)), 'Şablon silinemedi.'); } : undefined}
      />
    ),
    hikaye: () => <HikayePaneli plan={plan} change={edit} engine={engine} version={version} admin={admin} onPlay={() => { setWaiting(null); setScene(0); restart(); }} />,
    dini: () => <DiniPaneli plan={plan} change={edit} engine={engine} version={version} onPlay={() => { setWaiting(null); setScene(0); restart(); }} />,
    hook: () => <HookPaneli plan={plan} change={edit} engine={engine} version={version} onPlay={() => void play(0)} />,
    sahne: () => <SahnePaneli plan={plan} change={edit} engine={engine} version={version} selected={scene} onSelect={pickScene} />,
    muzik: () => (
      <MuzikPaneli
        rhythm={cut.rhythm} onRecorded={(f) => void addFile(f, true)} onRecording={(on) => { setRecording(on); if (on) pause(); }}
        plan={plan} change={follow} tracks={tracks} onRhythm={askRhythm} follow={byMusic} onFollow={setByMusic} sound={music.sound?.part ? null : music.sound} loading={music.loading || Boolean(music.sound?.part)} error={music.error} start={start}
        onFile={(f) => void addFile(f)} link={admin} adding={adding} engine={engine} version={version} onSong={admin ? pickTemplate : undefined} onKeep={admin && local && !local.recorded && local.file.size <= MAX_TRACK_BYTES ? () => void keepTrack() : undefined} keeping={keeping}
        onRemove={admin ? (id) => { if (window.confirm('Bu müzik kitaplıktan silinsin mi? Onu kullanan kayıtlı şablonlar müziksiz kalır.')) void run(async () => setLibrary(await removeTrackAction(id)), 'Müzik silinemedi.'); } : undefined}
      />
    ),
    yazi: () => <YaziPaneli plan={plan} change={edit} full={admin} />,
    zemin: () => <ZeminPaneli plan={plan} change={edit} />,
    efekt: () => <EfektPaneli plan={plan} change={edit} />,
    kupa: () => <KupaPaneli swatches={(first.colors ?? []).map((name) => ({ name, hex: swatchColor(first.model, name) }))} color={color} onColor={setColor} />,
    daha: () => (
      <>
        <div className="vid-more">
          {rest.map((m) => <button key={m.id} type="button" onClick={() => setTab(m.id)}>{m.icon}<b>{m.label}</b></button>)}
        </div>
        <button type="button" className="std-more" onClick={saveTemplate}><ISave size={20} /> Bu videoyu taslak olarak kaydet</button>
      </>
    ),
    boyut: () => <BoyutPaneli plan={plan} change={follow} max={admin ? 60 : 30} />,
  }[shown]() : null;

  const toast = notice && (<div className="std-toasts"><p className="std-toast" role="status">{notice}<button type="button" className="std-icon-btn" onClick={() => setNotice('')} aria-label="Kapat"><IClose size={18} /></button></p></div>);
  const screen = engineError ? <p className="std-error" role="alert">{engineError}</p> : (
    <button type="button" className="vid-screen" style={{ ['--oran' as string]: w / h }} onClick={() => { if (player.muted) { player.unmute(); return; } if (playing) pause(); else void play(); }} aria-label={player.muted ? 'Sesi aç' : playing ? 'Durdur' : 'Oynat'}>
      <canvas ref={canvas} width={width} height={height} />
      {!ready && <span className="vid-wait">Kupa hazırlanıyor…</span>}
      {ready && player.waiting && <span className="vid-wait is-ses">Ses hazırlanıyor…</span>}
      {ready && !player.waiting && player.muted && Boolean(plan.music.id) && <span className="vid-wait is-dokun">Ses için dokunun</span>}
      {ready && !playing && <span className="vid-play"><IPlay size={34} /></span>}
    </button>
  );

  return (
    <dialog ref={dialog} className="vid-dialog" aria-label="Video stüdyosu" onCancel={(e) => { e.preventDefault(); if (!making) close(); }} onClose={(e) => { if (e.target !== e.currentTarget) return; if (!e.currentTarget.open) e.currentTarget.showModal?.(); if (making) setMaking(false); else close(); }}>
      {feed ? (
        <>
          <Akis
            engine={engine} version={version} ready={ready} plan={plan} edited={used} own={own} auto={autoOf} live={screen} onShow={showDraft}
            onUse={(same) => { setTab(null); leaveFeed(same); }} onClose={close}
            onPool={admin ? (key) => void sendToPool(key) : undefined}
            poolBusy={poolBusy}
            poolDone={poolDone}
            onCancelPool={() => poolAbort.current?.abort()}
          />
          {engineError ? <p className="vid-sec-hata" role="alert">{engineError}</p> : toast}
        </>
      ) : (<>
      {/* Kayıt sürerken başka düğmeye basmak kaydı yarıda bırakmasın ya da müziği kayda karıştırmasın. */}
      <div onClickCapture={(e) => { if (recording && !(e.target as Element).closest('.vid-mic')) { e.preventDefault(); e.stopPropagation(); setNotice('Ses kaydı sürüyor. Önce kaydı bitirin.'); } }} className={`std vid${admin ? ' is-admin' : ''}${shown ? ' has-panel' : ''}`}>
        <header className="std-top">
          <button type="button" className="std-icon-btn" onClick={close} aria-label="Kapat" title="Kapat"><IClose /></button>
          <div className="std-title is-shown"><h1>Video</h1><p>{title}</p></div>
          <div className="std-top-actions">
            {admin && desktop && <button type="button" className="std-icon-btn" onClick={openFeed} aria-label="Taslak akışı" title="Kaydırılabilir taslak akışı"><ITemplates /><span>Akış</span></button>}
            <button type="button" className="std-icon-btn" onClick={() => { setWaiting(null); undo(); }} disabled={!canUndo} aria-label="Geri al" title="Geri al"><IUndo /><span>Geri al</span></button>
            <button type="button" className="std-icon-btn" onClick={() => { setWaiting(null); redo(); }} disabled={!canRedo} aria-label="Yinele" title="Yinele"><IRedo /><span>Yinele</span></button>
            {admin && onEdit && <button type="button" className="std-icon-btn" disabled={!ready || music.loading} onClick={() => { pause(); onEdit(made()); }} aria-label="Ayrıntılı kurgula" title="Ayrıntılı kurgula"><IFilm /><span>Kurgula</span></button>}
            <button type="button" className="std-buy" disabled={!ready || music.loading} onClick={() => { pause(); setMaking(true); }}><IDownload size={20} /> <span>{admin ? 'İndir, paylaş' : 'Videoyu indir'}</span></button>
          </div>
        </header>

        <Menu items={rail} active={inRest ? 'daha' : shown} onPick={(id) => { if (id === 'sablon' && admin && small) openFeed(); else setTab((now) => (now === id && !desktop ? null : id)); }} label="Video araçları" />
        {shown && <Panel title={shown === 'sablon' && !admin ? 'Hazır lansmanlar' : TITLES[shown]} onBack={inRest ? () => setTab('daha') : undefined} onClose={() => setTab(null)}>{panel ?? <p className="std-note">Kupa hazırlanıyor…</p>}</Panel>}

        <div className="std-work vid-work" data-font={fontTick}>
          <div className="vid-stage">
            {screen}
          </div>
          <div className="vid-bar">
            <button type="button" className="std-icon-btn" onClick={() => (playing ? pause() : void play())} disabled={!ready} aria-label={playing ? 'Durdur' : 'Oynat'}>{playing ? <IPause /> : <IPlay />}</button>
            <input ref={range} type="range" min={0} max={plan.seconds} step={0.05} defaultValue={0} aria-label="Videonun yeri" onChange={(e) => seek(Number(e.target.value))} />
            <span ref={label} className="vid-time">0:00 / {clock(plan.seconds)}</span>
          </div>
          {admin && (!small || shown === null || shown === 'sahne') && (
            <div className="vid-strip" role="group" aria-label="Zaman çizelgesi">
              {cut.slots.map((s) => (
                <button key={s.scene.id} type="button" style={{ flexGrow: s.to - s.from }} aria-pressed={(shown === 'sahne' && s.index === scene) || (shown === 'hook' && Boolean(s.scene.hook))} title={MOVES[s.scene.move]} onClick={() => {
                  // İmza sahne değildir: ayarı Efekt panelindedir.
                  if (isSign(s.scene)) { setTab('efekt'); seek(s.from + 0.01); } else { setTab(s.scene.hook ? 'hook' : 'sahne'); pickScene(s.index); }
                }}>{isSign(s.scene) ? 'İmza' : sceneText(s.scene, plan.name).trim() || (s.scene.hook ? 'Hook' : `Sahne ${s.index + 1}`)}</button>
              ))}
              {cut.rhythm.bars.map((b, i) => (b < plan.seconds ? <u key={i} style={{ left: `${(b / plan.seconds) * 100}%` }} aria-hidden="true" /> : null))}
              <i ref={head} aria-hidden="true" />
            </div>
          )}
          {toast}
        </div>
      </div>
      </>)}
      {making && engine && (
        <Indir
          engine={engine} cut={cut} title={title} admin={admin} change={change} plan={plan}
          audio={async () => { await Promise.all([engine.prepare(plan), readyFont(plan)]); return mixFor(cut, music.sound, start); }} warning={music.error} onClose={() => setMaking(false)}
          extra={admin ? (r) => <>{song && !plan.music.id && <SarkiNotu song={song.s} />}{trend && !plan.music.id && <TrendSarkiNotu song={trend.s} />}{hikaye && <HikayeSarkisi h={hikaye} hasTrack={Boolean(sarkiTrackOf(hikaye.sarki))} />}<YoneticiPaylas recording={r} title={[title, plan.name].filter(Boolean).join(' · ')} caption={hikaye ? hikayeCaption(hikaye, SITE_URL) : trend ? trendCaption(trend.s, SITE_URL) : soz ? sozCaption(soz, SITE_URL) : undefined} phone={phone} order={order} onSaved={onSaved} havuz={havuzBilgi()} /></> : undefined}
        />
      )}
    </dialog>
  );
}

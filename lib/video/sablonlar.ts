// Hazır lansmanlar: her biri baştan sona kurulu bir kurgudur (sahneler, müzik, renk, yazı). Yılbaşı içeriği yoktur.
import type {
  BackgroundId, LightId, MoveId, ParticleId, Plan, Ratio, Scene, TextAnimId, TextPlace, TextStyleId, TransitionId,
} from './model';
import { newSceneId } from './model';
import { hookScene } from './hook';
import { SIGN_COLORS } from './imza';

type Row = [move: MoveId, beats: number, transition?: TransitionId, text?: string, place?: TextPlace, anim?: TextAnimId];
export interface Look {
  background: Plan['background']; ink: string; accent: string; particles: ParticleId; light: LightId;
}
interface Recipe extends Partial<Pick<Plan, 'textStyle' | 'textSize' | 'power'>> {
  id: string; label: string; seconds: number;
  /** İlk iki saniye: hareket ve iri yazı. */
  hook?: [move: MoveId, text: string]; sign?: boolean;
  music: string; font: string;
  bg: [BackgroundId, string, string, boolean?]; ink: string; accent: string;
  particles?: ParticleId; light?: LightId; fx?: string; sfx?: boolean; rows: Row[];
}

/** `fx`: z yakınlaşma, s sarsıntı, f flaş, k kenar karartma. */
const LIST: Recipe[] = [
  {
    // Markanın kendi görünüşü: imzayla aynı renkler ve yazı. Kararsız kalınca kullanılacak şablon budur.
    id: 'kar-ta', hook: ['carpma', 'Durun, buna bakın'], label: 'KAR-TA Stili', seconds: 14, music: 'love-love-love', font: 'duz', bg: ['serit', SIGN_COLORS.field, '#2B58DA'], ink: SIGN_COLORS.ink, accent: SIGN_COLORS.sun, fx: 'z', sfx: true, power: 0.8,
    rows: [['adim', 5, 'silme', '{ad}', 'ust'], ['detay', 3, 'silme'], ['dans', 5, 'silme', 'Hayal edin, biz basalım', 'ust'], ['donus', 4, 'zoom']],
  },
  {
    id: 'buyuk-lansman', hook: ['siluet', 'Bir şey geliyor'], label: 'Büyük Lansman', seconds: 16, music: 'we-used-to-dance', font: 'anton', bg: ['isik', '#0E1230', '#1D47C4'], ink: '#FFFFFF', accent: '#FFC51B', light: 'gece', fx: 'zk', sfx: true,
    rows: [['detay', 4, 'kesme', 'Hazır mısınız?', 'ust', 'daktilo'], ['firil', 4, 'flas', 'YENİ', 'arka', 'buyu'], ['adim', 4, 'silme', '{ad}', 'ust', 'zipla'], ['kesit', 4, 'zoom', '{ad}', 'ust'], ['kapak', 6, 'daire', 'Şimdi sizin sıranız', 'ust', 'kelime']],
  },
  {
    id: 'ritim-dansi', hook: ['carpma', 'Sesi açın!'], label: 'Ritim Dansı', seconds: 14, music: 'love-love-love', font: 'baloo-2', bg: ['ekolayzer', '#FFC51B', '#F26A1B'], ink: '#121214', accent: '#1D47C4', fx: 'z', power: 1, textStyle: 'golge',
    rows: [['yukselis', 3, 'kesme', 'Müzik başlasın!', 'ust', 'zipla'], ['dans', 6, 'kesme', '{ad}', 'ust', 'zipla'], ['zipla', 5, 'kaydir', '{ad}', 'ust', 'zipla'], ['adim', 4, 'kaydir'], ['nabiz', 4, 'zoom', 'Kahve hazır!', 'ust', 'zipla']],
  },
  {
    id: 'sade-studyo', hook: ['detay', 'Yakından bakın'], label: 'Sade Stüdyo', seconds: 14, music: 'city-lights', font: 'duz', bg: ['duz', '#EFEFEC', '#DEDED9'], ink: '#121214', accent: '#1D47C4', power: 0.35, textSize: 0.85,
    rows: [['tepeden', 5, 'kesme'], ['salinim', 5, 'kesme', '{ad}', 'ust', 'kay'], ['detay', 5, 'kesme'], ['kapak', 6, 'kesme', 'Size özel', 'alt', 'kay']],
  },
  {
    id: 'dogum-gunu', hook: ['patlama', 'Bugün kimin günü?'], label: 'Doğum Günü', seconds: 15, music: 'swingin-richards', font: 'luckiest-guy', bg: ['gunes', '#F5A9B8', '#F9C4CF'], ink: '#1B2257', accent: '#FFC51B', particles: 'balon', fx: 'z', textStyle: 'golge',
    rows: [['dusus', 4, 'kesme', 'İyi ki doğdun', 'ust', 'zipla'], ['dans', 5, 'daire', 'İyi ki doğdun {ad}!', 'ust', 'zipla'], ['yarim', 6, 'silme'], ['zipla', 5, 'daire', 'Nice mutlu yaşlara', 'ust', 'zipla']],
  },
  {
    id: 'sevgiliye', hook: ['siluet', 'Söyleyemedim, bastırdım'], label: 'Sevgiliye', seconds: 16, music: 'spring-at-last', font: 'pacifico', bg: ['bokeh', '#7A1330', '#E5384F'], ink: '#FFFFFF', accent: '#F5A9B8', particles: 'kalp', light: 'sicak', power: 0.5,
    rows: [['belir', 6, 'kesme', 'Sana bir şey hazırladım', 'ust', 'kay'], ['salinim', 5, 'karart', '{ad}', 'ust', 'buyu'], ['detay', 4, 'karart'], ['kapak', 6, 'karart', 'İyi ki varsın', 'ust', 'kay']],
  },
  {
    id: 'renk-gecidi', hook: ['patlama', 'Siz hangi renksiniz?'], label: 'Renk Geçidi', seconds: 15, music: 'retro-synths', font: 'duz', bg: ['serit', '#1D47C4', '#2B58DA', true], ink: '#FFFFFF', accent: '#FFC51B', fx: 'z', sfx: true,
    rows: [['ucus', 3, 'kesme', 'Hangi renk?', 'ust'], ['gecit', 7, 'silme', 'Hangi renk?', 'ust'], ['halka', 6, 'silme', 'Hepsi sizin için', 'ust'], ['kalabalik', 5, 'silme']],
  },
  {
    id: 'hizli-kesim', hook: ['carpma', 'GÖZÜNÜZÜ KIRPMAYIN'], label: 'Hızlı Kesim', seconds: 12, music: 'never-giving-up', font: 'bebas-neue', bg: ['duz', '#CF3128', '#121214', true], ink: '#FFFFFF', accent: '#FFC51B', fx: 'zsf', power: 0.9, sfx: true,
    rows: [['kesit', 2, 'kesme', 'BAK', 'arka', 'buyu'], ['firil', 2, 'kesme', 'BİR', 'arka', 'buyu'], ['detay', 2, 'kesme', 'DAHA', 'arka', 'buyu'], ['yuvarlan', 2, 'flas', 'BAK', 'arka', 'buyu'], ['kesit', 4, 'flas'], ['adim', 3, 'zoom', '{ad}', 'ust'], ['kapak', 4, 'flas', '{ad}', 'ust']],
  },
  {
    id: 'seksenler', hook: ['siluet', 'Seksenlerden geldi'], label: 'Seksenler', seconds: 15, music: 'day-dreams', font: 'righteous', bg: ['izgara', '#1C1040', '#E83E8C'], ink: '#FFFFFF', accent: '#F26A1B', light: 'gece', fx: 'zk',
    rows: [['havada', 5, 'kesme', 'Bir kahve klasiği', 'ust', 'buyu'], ['donus', 5, 'zoom'], ['dolly', 4, 'zoom', '{ad}', 'ust', 'buyu'], ['nabiz', 5, 'zoom', '{ad}', 'ust', 'buyu']],
  },
  {
    id: 'surpriz', hook: ['carpma', 'Sakın geçmeyin'], label: 'Sürpriz', seconds: 14, music: 'ragtime-getdown', font: 'bangers', bg: ['nokta', '#5B2A86', '#7A3FB0'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'z', sfx: true,
    rows: [['belir', 6, 'kesme', 'Ne olabilir?', 'ust', 'daktilo'], ['zipla', 4, 'flas', 'Sürpriz!', 'ust', 'zipla'], ['yuvarlan', 3, 'daire'], ['dans', 5, 'daire', '{ad}', 'ust', 'zipla']],
  },
  {
    id: 'kahve-molasi', hook: ['carpma', 'Kahve içmeden konuşmayın'], label: 'Kahve Molası', seconds: 15, music: 'unwind', font: 'caveat-brush', bg: ['dalga', '#D9A36A', '#7B4A2B'], ink: '#2E170D', accent: '#FFFFFF', particles: 'cekirdek', light: 'sicak', power: 0.5,
    rows: [['tepeden', 5, 'kesme', 'Mola vakti', 'ust', 'kay'], ['salinim', 5, 'daire', '{ad}', 'ust', 'kay'], ['detay', 4, 'daire'], ['nabiz', 5, 'daire', 'Afiyet olsun', 'ust', 'kay']],
  },
  {
    id: 'anneme', hook: ['siluet', 'Hakkı ödenmez ama...'], label: 'Anneme', seconds: 15, music: 'drifting-piano', font: 'dancing-script', bg: ['bokeh', '#F7D9DF', '#E79AAC'], ink: '#6B1F38', accent: '#FFFFFF', particles: 'kalp', light: 'sicak', power: 0.3,
    rows: [['kapak', 5, 'kesme', 'Canım annem', 'ust', 'kay'], ['yarim', 6, 'karart', '{ad}', 'ust', 'kay'], ['detay', 4, 'karart'], ['havada', 5, 'karart', 'Her yudumda sevgiyle', 'ust', 'kay']],
  },
  {
    id: 'babama', hook: ['carpma', 'Babalar bunu saklar'], label: 'Babama', seconds: 15, music: 'dancing', font: 'alfa-slab-one', bg: ['serit', '#17493C', '#1D5A4A'], ink: '#FFFFFF', accent: '#FFC51B', light: 'sicak',
    rows: [['yukselis', 4, 'kesme', 'Kahraman babam', 'ust', 'buyu'], ['adim', 5, 'silme', '{ad}', 'ust'], ['yarim', 5, 'silme'], ['kapak', 5, 'silme', 'En iyi kahve senin', 'ust']],
  },
  {
    id: 'kurumsal', hook: ['patlama', 'Logonuz her masada'], label: 'Kurumsal', seconds: 16, music: 'good-vibes', font: 'montserrat', bg: ['isik', '#1B2257', '#33408F'], ink: '#FFFFFF', accent: '#55AE58', power: 0.45, textSize: 0.9,
    rows: [['dolly', 5, 'kesme', 'Markanız kahve molasında', 'ust', 'kay'], ['ikili', 5, 'silme', '{ad}', 'ust', 'kay'], ['kalabalik', 5, 'silme', 'Ekibinize toplu baskı', 'ust', 'kay'], ['kapak', 5, 'silme', 'Teklif isteyin', 'ust', 'kay']],
  },
  {
    id: 'taraftar', hook: ['carpma', 'MAÇA HAZIR MISINIZ?'], label: 'Tribün', seconds: 13, music: 'make-funk', font: 'anton', bg: ['gunes', '#8E1B22', '#121214'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'zs', power: 0.9,
    rows: [['ucus', 3, 'kesme', 'HAYDİ', 'arka', 'buyu'], ['zipla', 5, 'flas', '{ad}', 'ust', 'zipla'], ['kesit', 4, 'silme', '{ad}', 'ust', 'zipla'], ['dans', 5, 'silme', 'Maç günü kupası', 'ust', 'zipla']],
  },
  {
    id: 'kis', hook: ['savrul', 'Elleriniz mi üşüdü?'], label: 'Kış', seconds: 15, music: 'first-snow', font: 'grandstander', bg: ['dalga', '#2E5E8C', '#DCEBF5'], ink: '#FFFFFF', accent: '#CF3128', particles: 'kar', power: 0.4,
    rows: [['havada', 5, 'kesme', 'Dışarısı soğuk', 'ust', 'kay'], ['salinim', 5, 'daire', 'Kahve sıcak', 'ust', 'kay'], ['detay', 4, 'daire'], ['kapak', 5, 'daire', '{ad}', 'ust', 'kay']],
  },
  {
    id: 'mezuniyet', hook: ['patlama', 'Kepler havaya!'], label: 'Mezuniyet', seconds: 14, music: 'love-love-love', font: 'paytone-one', bg: ['gunes', '#1B2257', '#26307A'], ink: '#FFFFFF', accent: '#FFC51B', particles: 'konfeti', fx: 'z',
    rows: [['yukselis', 4, 'kesme', 'Başardın!', 'ust', 'zipla'], ['donus', 5, 'flas', '{ad}', 'ust', 'zipla'], ['zipla', 4, 'silme'], ['kapak', 5, 'silme', 'Yolun açık olsun', 'ust', 'zipla']],
  },
  {
    id: 'atari', hook: ['firil', 'Yeni oyuncu geldi'], label: 'Atari', seconds: 13, music: 'sunny-afternoon', font: 'press-start-2p', bg: ['kare', '#55AE58', '#4A9E4D'], ink: '#121214', accent: '#FFFFFF', particles: 'yildiz', textSize: 0.75, textStyle: 'kutu',
    rows: [['yukselis', 3, 'kesme', 'Oyun başladı', 'ust', 'daktilo'], ['adim', 5, 'kaydir', '{ad}', 'ust', 'daktilo'], ['zipla', 5, 'kaydir', '{ad}', 'ust', 'daktilo'], ['kule', 5, 'kaydir', 'Yeni seviye', 'ust', 'daktilo']],
  },
  {
    id: 'sonsuz-donus', sign: false, label: 'Sonsuz Dönüş', seconds: 8, music: 'dancing', font: 'duz', bg: ['halka', '#F26A1B', '#F58540'], ink: '#FFFFFF', accent: '#121214', power: 0.6,
    rows: [['donus', 8, 'kesme', '{ad}', 'ust', 'sabit']],
  },
];

export interface VideoTemplate { id: string; label: string; plan: Plan; /** Yöneticinin kaydettiği. */ own?: boolean }

const scene = ([move, beats, transition = 'kesme', text = '', place = 'ust', anim = 'kelime']: Row, i: number): Scene => ({ id: `s${i + 1}`, move, beats, transition, text, place, anim });

export const TEMPLATES: VideoTemplate[] = LIST.map((r) => ({
  id: r.id,
  label: r.label,
  plan: {
    v: 1, template: r.id, ratio: '9:16', seconds: r.seconds, name: '', sign: r.sign ?? true,
    scenes: [...(r.hook ? [hookScene(r.hook[0], r.hook[1], 'buyu', 'hook')] : []), ...r.rows.map(scene)],
    background: { kind: r.bg[0], a: r.bg[1], b: r.bg[2], swap: Boolean(r.bg[3]) },
    ink: r.ink, accent: r.accent, font: r.font, textStyle: r.textStyle ?? 'duz', textSize: r.textSize ?? 1,
    particles: r.particles ?? 'yok', light: r.light ?? 'studyo',
    effects: { zoom: Boolean(r.fx?.includes('z')), shake: Boolean(r.fx?.includes('s')), flash: Boolean(r.fx?.includes('f')), vignette: Boolean(r.fx?.includes('k')) },
    power: r.power ?? 0.7,
    music: { id: r.music, start: null, volume: 1, sfx: Boolean(r.sfx) },
    watermark: { on: true, place: 'alt' },
  },
}));

/** Şablona geçerken kullanıcının kendi seçimleri (ad, boyut, filigran, istenirse müzik) korunur. */
export function applyTemplate(t: VideoTemplate, now: Plan | null, keepMusic = false): Plan {
  const plan: Plan = { ...t.plan, scenes: t.plan.scenes.map((s) => ({ ...s, id: newSceneId() })) };
  if (!now) return plan;
  // İmzayı kullanıcı kapattıysa kapalı kalır; şablonun kendisi imzasızsa sonrakine taşınmaz.
  const turnedOff = !now.sign && TEMPLATES.find((x) => x.id === now.template)?.plan.sign !== false;
  return { ...plan, name: now.name, ratio: now.ratio, watermark: now.watermark, sign: plan.sign && !turnedOff, music: keepMusic ? now.music : plan.music };
}

/** Tek dokunuşla zemin, yazı ve vurgu rengi. */
export const PALETTES: { a: string; b: string; ink: string; accent: string }[] = [
  { a: '#1D47C4', b: '#2B58DA', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#FFC51B', b: '#F2B300', ink: '#121214', accent: '#CF3128' },
  { a: '#CF3128', b: '#B3261E', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#1B2257', b: '#26307A', ink: '#FFFFFF', accent: '#F26A1B' },
  { a: '#17493C', b: '#1D5A4A', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#F5A9B8', b: '#F9C4CF', ink: '#1B2257', accent: '#CF3128' },
  { a: '#F26A1B', b: '#F58540', ink: '#FFFFFF', accent: '#1B2257' },
  { a: '#55AE58', b: '#4A9E4D', ink: '#121214', accent: '#FFFFFF' },
  { a: '#121214', b: '#34343B', ink: '#FFFFFF', accent: '#F26A1B' },
  { a: '#EFEFEC', b: '#DEDED9', ink: '#121214', accent: '#1D47C4' },
  { a: '#FFFFFF', b: '#EFEFEC', ink: '#121214', accent: '#CF3128' },
  { a: '#5B2A86', b: '#7A3FB0', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#7B4A2B', b: '#9A6238', ink: '#FFFFFF', accent: '#FFC51B' },
  { a: '#9ED0E6', b: '#B9DFF0', ink: '#1B2257', accent: '#CF3128' },
];

export const pick = <T,>(list: T[], random: () => number): T => list[Math.floor(random() * list.length) % list.length];

/** "Sürpriz yap": başka bir şablon, yarı yarıya başka renkler ve aynı türden başka bir müzik. */
export function surprise(now: Plan, musicOf: (id: string | null) => string[], random: () => number = Math.random): Plan {
  const plan = applyTemplate(pick(TEMPLATES.filter((t) => t.id !== now.template), random), now);
  if (random() < 0.5) {
    const p = pick(PALETTES, random);
    plan.background = { ...plan.background, a: p.a, b: p.b };
    plan.ink = p.ink; plan.accent = p.accent;
  }
  const music = musicOf(plan.music.id);
  if (music.length && random() < 0.5) plan.music = { ...plan.music, id: pick(music, random) };
  return plan;
}

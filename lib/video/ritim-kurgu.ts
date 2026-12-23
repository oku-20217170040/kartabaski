// "Müziğe göre kur": videonun sahnelerini parçanın kendisinden çıkarır (saf, testli).
// Sakin yerde kupa süzülür, müzik yükselince hızlanır, patladığı anda sahne de patlar; her kesim bir vuruşa oturur.
import type { BackgroundId, MoveId, ParticleId, Plan, Scene, TextAnimId, TransitionId } from './model';
import { MAX_SCENES, newSceneId } from './model';
import { ENV_RATE, Rhythm, bestStart, loopRhythm, sliceRhythm } from './ritim';
import { HOOK_SECONDS, timeline } from './zaman';
import { hookOf, hookScene } from './hook';
import { PALETTES, pick, signOff } from './sablonlar';
import { paletteFor } from './oto';

/** Ritimle kurulan videonun şablon kimliği: müzik değişince kurgu da yenilenir. */
export const RHYTHM_TEMPLATE = 'ritim';
export const isRhythmPlan = (p: Pick<Plan, 'template'>) => p.template === RHYTHM_TEMPLATE;

export const MOODS = { sakin: 'Sakin', akici: 'Akıcı', hareketli: 'Hareketli', coskulu: 'Coşkulu' } as const;
export type Mood = keyof typeof MOODS;
/** Bir ölçünün gücü: 0 sakin, 1 orta, 2 güçlü. */
export type Level = 0 | 1 | 2;
export interface Section { from: number; to: number; level: Level; /** Müziğin birden yükseldiği yer. */ drop: boolean }

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mean = (r: Rhythm, from: number, to: number) => {
  const a = Math.min(r.energy.length - 1, Math.max(0, Math.round(from * ENV_RATE)));
  const b = Math.min(r.energy.length, Math.max(a + 1, Math.round(to * ENV_RATE)));
  let s = 0;
  for (let i = a; i < b; i += 1) s += r.energy[i];
  return s / (b - a);
};

/** Vuruş anları aralarındaki sessizlikten ne kadar ayrılıyor: davullu parçada yüksek, yaylılarda sıfıra yakın. */
export function punch(r: Rhythm): number {
  let s = 0; let n = 0;
  r.beats.forEach((b, i) => {
    const next = r.beats[i + 1];
    if (next === undefined || next > r.seconds) return;
    s += mean(r, b, b + 0.12) - mean(r, b + (next - b) * 0.55, b + (next - b) * 0.8); n += 1;
  });
  return n ? s / n : 0;
}

export function moodOf(r: Rhythm): Mood {
  const score = 0.45 * clamp((r.bpm - 68) / 62) + 0.3 * mean(r, 0, r.seconds) + 1.1 * clamp(punch(r), 0, 0.35);
  return score < 0.34 ? 'sakin' : score < 0.5 ? 'akici' : score < 0.66 ? 'hareketli' : 'coskulu';
}

/** Kesilebilecek yerler: ölçü başları, uzun ölçüde ortası. */
function cutPoints(r: Rhythm): { at: number; bar: boolean }[] {
  const bars = new Set(r.bars.map((b) => b.toFixed(3)));
  let since = 0;
  return r.beats.flatMap((b) => {
    const bar = bars.has(b.toFixed(3));
    since = bar ? 0 : since + 1;
    return bar || since === 2 ? [{ at: b, bar }] : [];
  });
}

const TARGET: Record<Mood, [number, number, number]> = { sakin: [4.6, 3.8, 3], akici: [4, 3.1, 2.4], hareketli: [3.4, 2.4, 1.8], coskulu: [3, 2, 1.4] };

/** Videoyu müziğin bölümlerine ayırır; `from`–`to` hook ile imza arasıdır. */
export function sections(r: Rhythm, from: number, to: number, mood: Mood = moodOf(r)): Section[] {
  const points = cutPoints(r).filter((p) => p.at > from + 0.35 && p.at < to - 0.35);
  // Seviye parçanın kendi içinde ölçülür: kısık kaydedilmiş şarkının da yükselişi vardır.
  const step = 60 / r.bpm; const windows: number[] = [];
  for (let t = from; t < to; t += step * 2) windows.push(mean(r, t, Math.min(to, t + step * 2)));
  const sorted = [...windows].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.1)] ?? 0; const high = sorted[Math.floor(sorted.length * 0.9)] ?? 1;
  const flat = high - low < 0.14;
  const base: Level = mood === 'sakin' ? 0 : mood === 'coskulu' ? 2 : 1;
  const levelAt = (t: number, len: number): Level => {
    if (flat) return base;
    const k = clamp((mean(r, t, t + len) - low) / (high - low));
    const level = k < 0.34 ? 0 : k < 0.7 ? 1 : 2;
    // Sakin parçanın en güçlü yeri bile koşturmaz, coşkulu parçanın sakin yeri kısa sürer.
    return (mood === 'sakin' ? Math.min(1, level) : level) as Level;
  };
  const jump = (t: number) => mean(r, t, t + step * 2) - mean(r, Math.max(0, t - step * 2), t);

  for (let slow = 1; ; slow *= 1.18) {
    const out: Section[] = [];
    let t = from;
    while (t < to - 0.01) {
      const level = levelAt(t, step * 4);
      const want = t + TARGET[mood][level] * slow;
      const next = points.filter((p) => p.at > t + 0.7);
      // Müzik birden değişiyorsa sahne orada kesilir; değilse hedef uzunluğa en yakın yerde.
      const change = next.find((p) => p.at < want + 0.2 && Math.abs(jump(p.at)) > Math.max(0.2, (high - low) * 0.45));
      const cut = change ?? next.sort((a, b) => Math.abs(a.at - want) + (a.bar ? 0 : 0.35) - Math.abs(b.at - want) - (b.bar ? 0 : 0.35))[0];
      const end = !cut || to - cut.at < 0.9 ? to : cut.at;
      const last = out[out.length - 1];
      out.push({ from: t, to: end, level, drop: level === 2 && jump(t) > Math.max(0.16, (high - low) * 0.4) && last?.level !== undefined });
      t = end;
    }
    if (out.length < MAX_SCENES || slow > 40) return out;
  }
}

const MOVES_FOR: Record<Level | 'drop', MoveId[]> = {
  0: ['salinim', 'havada', 'detay', 'kapak', 'tepeden', 'dolly', 'yarim', 'yorunge', 'rampa', 'sarkac'],
  1: ['adim', 'donus', 'yukselis', 'savrul', 'nabiz', 'rampa', 'yorunge', 'basamak', 'ikili', 'gecit', 'sarkac', 'belir'],
  2: ['dans', 'zipla', 'kesit', 'basamak', 'ayna', 'dalgalan', 'kalabalik', 'adim', 'halka', 'sarmal', 'yagmur'],
  drop: ['patlama', 'carpma', 'firil', 'yuvarlan', 'yagmur'],
};
/** Bitmesi zaman isteyen hareketler kısa sahneye konmaz. */
const LEAST: Partial<Record<MoveId, number>> = { gecit: 2.6, halka: 2.2, sarmal: 2, yarim: 2.4, donus: 2, belir: 2.2, tepeden: 1.8, rampa: 1.8, dalgalan: 2, kalabalik: 1.5 };
const CUTS: Record<Level | 'drop', TransitionId[]> = { 0: ['karart', 'daire', 'kesme'], 1: ['silme', 'daire', 'kaydir', 'kesme'], 2: ['kesme', 'zoom', 'kaydir', 'kesme'], drop: ['flas'] };
const ANIMS: Record<Mood, TextAnimId[]> = { sakin: ['kay', 'sabit'], akici: ['kay', 'kelime'], hareketli: ['kelime', 'zipla'], coskulu: ['zipla', 'buyu'] };
const GROUNDS: Record<Mood, BackgroundId[]> = { sakin: ['bokeh', 'dalga', 'isik', 'film'], akici: ['dalga', 'isik', 'spot', 'serit'], hareketli: ['serit', 'halka', 'nokta', 'ekolayzer', 'spot'], coskulu: ['ekolayzer', 'gunes', 'patlak', 'uzay', 'halka', 'spot'] };
const DUST: Record<Mood, ParticleId[]> = { sakin: ['sim', 'yok', 'sim'], akici: ['yok', 'sim'], hareketli: ['yok', 'yildiz', 'konfeti'], coskulu: ['konfeti', 'yildiz', 'yok'] };
const OPENING: Record<Mood, MoveId[]> = { sakin: ['siluet', 'detay'], akici: ['siluet', 'savrul'], hareketli: ['carpma', 'firil'], coskulu: ['carpma', 'patlama', 'yagmur'] };

export interface RhythmInput {
  /** Tasarımın baskın rengi (yoksa null). */
  color: string | null;
  /** Ürünün renk sayısı: tek renkli kupada renk geçidi yapılmaz. */
  colors?: number;
}

/**
 * Bütün kurguyu parçaya göre kurar. Adı, boyutu, süreyi, filigranı, müziği, yazı tipini ve yazıları korur;
 * hareketler, kesimler, zemin ve efektler müzikten gelir. Her çağrı aynı ritimde başka bir deneme verir.
 */
export function rhythmPlan(current: Plan, whole: Rhythm, input: RhythmInput, random: () => number = Math.random): Plan {
  const now = { ...current, sign: !signOff(current) };
  const { seconds } = now;
  const last = Math.max(0, whole.seconds - seconds);
  const start = Math.min(last, now.music.start ?? bestStart(whole, seconds));
  const r = sliceRhythm(loopRhythm(whole, start + seconds), start, seconds);
  const mood = moodOf(r);
  const opening = hookOf(now);
  const hook = hookScene(pick(OPENING[mood], random), opening?.text || 'Sesi açın', mood === 'sakin' ? 'kay' : 'buyu');

  // Hook ve imzanın sınırlarını zaman çizelgesi koyar: aynı kural burada da çalıştırılır.
  const probe = { id: 'x', move: 'donus', beats: 8, transition: 'kesme', text: '', place: 'ust', anim: 'kelime' } as Scene;
  const slots = timeline({ scenes: [hook, probe], seconds, sign: now.sign }, r);
  const from = slots[1].from; const to = now.sign ? slots[2].from : seconds;
  const parts = sections(r, from, to, mood);

  const beat = 60 / r.bpm;
  // Hook'un payı sabittir; ilk sahne, hook'un kaydığı kadar düzeltilir ki kalan kesimler tam yerine otursun.
  const nominal = Math.min(HOOK_SECONDS, (now.sign ? to : seconds) * 0.28);
  const used: MoveId[] = [hook.move];
  const single = (input.colors ?? 2) < 2;
  const lines = Array.from(new Set(now.scenes.filter((s) => !s.hook && s.text).map((s) => s.text)));
  const words = spreadText(parts, lines);
  const scenes = parts.map((s, i): Scene => {
    const kind = s.drop ? 'drop' : s.level;
    const len = s.to - s.from;
    const fits = MOVES_FOR[kind].filter((m) => len >= (LEAST[m] ?? 0) && !(single && m === 'gecit'));
    const fresh = fits.filter((m) => !used.slice(-Math.max(3, fits.length - 2)).includes(m));
    // Son sahnede kupa düzgün görünür.
    const move = i === parts.length - 1 && !s.drop ? pick<MoveId>(mood === 'coskulu' ? ['dans', 'nabiz'] : ['kapak', 'salinim'], random) : pick<MoveId>(fresh.length ? fresh : fits.length ? fits : ['kapak'], random);
    used.push(move);
    const share = (i ? len : s.to - nominal) / beat;
    return { id: newSceneId(), move, beats: Math.min(16, Math.max(1, share)), transition: i ? pick(CUTS[kind], random) : s.drop ? 'flas' : 'kesme', text: words[i], place: 'ust', anim: pick(ANIMS[mood], random) };
  });

  const p = input.color ? paletteFor(input.color) : pick(PALETTES, random);
  const loud = mood === 'coskulu' || mood === 'hareketli';
  return {
    ...now, template: RHYTHM_TEMPLATE, scenes: [hook, ...scenes],
    background: { kind: pick(GROUNDS[mood], random), a: p.a, b: p.b, swap: mood === 'coskulu' && random() < 0.4 },
    ink: p.ink, accent: p.accent, particles: pick(DUST[mood], random),
    light: mood === 'sakin' ? 'sicak' : 'studyo',
    effects: { zoom: loud, shake: mood === 'coskulu', flash: mood === 'coskulu', vignette: mood === 'sakin' },
    power: { sakin: 0.4, akici: 0.6, hareketli: 0.85, coskulu: 1 }[mood],
  };
}

/** Yazılar sırayla dağıtılır; kısa sahnede yarım kalmasın diye gerekirse iki sahne sürer. */
function spreadText(parts: Section[], lines: string[]): string[] {
  const out = parts.map(() => '');
  if (!lines.length) return out;
  const groups: number[][] = [];
  parts.forEach((s, i) => {
    const g = groups[groups.length - 1];
    if (g && g.reduce((n, k) => n + parts[k].to - parts[k].from, 0) < 1.9) g.push(i); else groups.push([i]);
  });
  // Az yazı varsa aralarda kupa tek başına görünür; son yazı hep sondadır.
  const shown = groups.length >= lines.length ? lines : [...lines.slice(0, groups.length - 1), lines[lines.length - 1]];
  shown.forEach((text, k) => {
    const g = shown.length === 1 ? 0 : Math.round((k * (groups.length - 1)) / (shown.length - 1));
    groups[g].forEach((i) => { out[i] = text; });
  });
  return out;
}

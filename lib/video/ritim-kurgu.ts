// Sesten video: sahneler, hareketler, renkler ve zemin sesin kendisinden türer (saf, testli). Aynı ses aynı videoyu verir;
// her yeni deneme aynı sesin başka bir yorumudur. Müzik, konuşma, gülme, ortam sesi, tek bir alkış: hepsinin kendi dili vardır.
// Sakin yerde kupa süzülür, müzik yükselince hızlanır, patladığı anda sahne de patlar; her kesim bir vuruşa oturur.
import type { BackgroundId, MoveId, ParticleId, Plan, Scene, TextAnimId, TransitionId } from './model';
import { MAX_SCENES, newSceneId } from './model';
import { ENV_RATE, Rhythm, SoundKind, bestStart, isFree, loopRhythm, sliceRhythm } from './ritim';
import { SIGN_SECONDS } from './imza';
import { hookSeconds, timeline } from './zaman';
import { HOOKS, hookOf, hookScene } from './hook';
import { TEMPLATES, pick, signOff } from './sablonlar';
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

/** Panelde sesin adı. */
export const KINDS: Record<SoundKind, string> = { muzik: 'müzik', melodi: 'serbest ezgi', konusma: 'konuşma ya da kesik ses', ortam: 'süren ses', efekt: 'kısa ses' };
export const soundName = (r: Rhythm) => (r.kind === 'muzik' ? `${MOODS[moodOf(r)]} müzik` : `${KINDS[r.kind].charAt(0).toLocaleUpperCase('tr-TR')}${KINDS[r.kind].slice(1)}`);

export function moodOf(r: Rhythm): Mood {
  if (r.kind === 'ortam') return 'sakin';
  if (r.kind === 'konusma') return 'akici';
  if (r.kind === 'efekt') return 'hareketli';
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
  0: ['sutun', 'plak', 'salinim', 'havada', 'detay', 'kapak', 'tepeden', 'dolly', 'yarim', 'yorunge', 'rampa', 'sarkac'],
  1: ['orkestra', 'sutun', 'davul', 'plak', 'adim', 'donus', 'yukselis', 'savrul', 'nabiz', 'rampa', 'yorunge', 'basamak', 'ikili', 'gecit', 'sarkac', 'belir'],
  2: ['davul', 'orkestra', 'yanki', 'plak', 'sutun', 'dans', 'zipla', 'kesit', 'basamak', 'ayna', 'dalgalan', 'kalabalik', 'adim', 'halka', 'sarmal', 'yagmur'],
  drop: ['patlama', 'carpma', 'firil', 'yuvarlan', 'yagmur', 'orkestra'],
};
/** Bitmesi zaman isteyen hareketler kısa sahneye konmaz. */
const LEAST: Partial<Record<MoveId, number>> = { gecit: 2.6, halka: 2.2, sarmal: 2, yarim: 2.4, donus: 2, belir: 2.2, tepeden: 1.8, rampa: 1.8, dalgalan: 2, kalabalik: 1.5, orkestra: 1.6, sutun: 1.8 };
const CUTS: Record<Level | 'drop', TransitionId[]> = { 0: ['karart', 'daire', 'kesme'], 1: ['silme', 'daire', 'kaydir', 'kesme'], 2: ['kesme', 'zoom', 'kaydir', 'kesme'], drop: ['flas'] };
const ANIMS: Record<Mood, TextAnimId[]> = { sakin: ['kay', 'ses'], akici: ['ses', 'kelime'], hareketli: ['ses', 'zipla'], coskulu: ['ses', 'zipla', 'buyu'] };
const GROUNDS: Record<Mood, BackgroundId[]> = { sakin: ['iz', 'ses', 'bokeh', 'dalga'], akici: ['iz', 'ses', 'sok', 'tablo'], hareketli: ['sok', 'tablo', 'pist', 'ekolayzer', 'ses', 'iz'], coskulu: ['pist', 'sok', 'ekolayzer', 'tablo', 'iz', 'ses'] };
const DUST: Record<Mood, ParticleId[]> = { sakin: ['nota', 'sim'], akici: ['nota', 'yok'], hareketli: ['kivilcim', 'nota', 'yok'], coskulu: ['kivilcim', 'konfeti', 'kivilcim'] };
const OPENING: Record<Mood, MoveId[]> = { sakin: ['siluet', 'detay'], akici: ['siluet', 'savrul'], hareketli: ['carpma', 'firil'], coskulu: ['carpma', 'patlama', 'yagmur'] };

/** Müzik olmayan seslerin kendi dili. */
interface Style { moves: MoveId[]; opening: MoveId[]; grounds: BackgroundId[]; dust: ParticleId[]; anims: TextAnimId[]; says: string[]; power: number }
const STYLE: Partial<Record<SoundKind, Style>> = {
  melodi: { moves: ['orkestra', 'sutun', 'plak', 'sarkac', 'havada', 'yorunge', 'halka', 'sarmal', 'donus'], opening: ['siluet', 'savrul'], grounds: ['iz', 'ses', 'dalga', 'bokeh'], dust: ['nota', 'nota', 'sim'], anims: ['ses', 'kay'], says: ['Bu ezgi sizin', 'Kulak verin'], power: 0.9 },
  konusma: { moves: ['konusan', 'konusan', 'yanki', 'davul', 'detay', 'yorunge', 'salinim', 'dolly', 'sutun'], opening: ['detay', 'siluet', 'dolly'], grounds: ['ses', 'iz', 'sok', 'tablo'], dust: ['yok', 'yok', 'kivilcim'], anims: ['ses', 'daktilo', 'kelime'], says: ['Bu kupa konuşuyor', 'Bir sözüm var', 'Sesi açın, dinleyin'], power: 1 },
  ortam: { moves: ['havada', 'yorunge', 'sarkac', 'dolly', 'detay', 'salinim', 'halka', 'tepeden'], opening: ['siluet', 'detay'], grounds: ['ses', 'dalga', 'bokeh', 'iz'], dust: ['sim', 'yok'], anims: ['kay', 'sabit'], says: ['Bir dakika durun', 'Kulak verin'], power: 0.8 },
  efekt: { moves: ['davul', 'yanki', 'kesit', 'basamak', 'zipla', 'sutun', 'dalgalan', 'ayna'], opening: ['carpma', 'patlama', 'firil'], grounds: ['sok', 'tablo', 'pist', 'patlak'], dust: ['kivilcim', 'konfeti'], anims: ['zipla', 'ses', 'buyu'], says: ['Bunu duydunuz mu?', 'O ses neydi?'], power: 1 },
};
const SAYS: Record<Mood, string[]> = { sakin: ['Kulak verin', 'Bir nefeslik şarkı'], akici: ['Sesi açın', 'Bu ezgi sizin'], hareketli: ['Sesi açın', 'Ritmi kupa tutuyor'], coskulu: ['Sesi sonuna kadar açın', 'Kupa ritmi yakaladı', 'Bas geliyor, tutunun'] };
/** Kullanıcının kendi yazmadığı açılışlar: sese uygun olanla değişebilir. */
const STOCK = new Set([...HOOKS.map((h) => h.text), ...TEMPLATES.flatMap((t) => t.plan.scenes.filter((s) => s.hook).map((s) => s.text)), ...Object.values(STYLE).flatMap((s) => s.says), ...Object.values(SAYS).flat()]);

/** Tohumlu rastgelelik: aynı sesin aynı denemesi hep aynı videodur. */
export function seeded(key: number, attempt: number): () => number {
  let s = (key ^ Math.imul(attempt + 1, 0x9e3779b1)) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function hslHex(h: number, s: number, l: number): string {
  const f = (n: number) => { const k = (n + h / 30) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return `#${[f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')}`.toUpperCase();
}
/** WCAG bağıl parlaklığı. */
const shine = (hex: string) => [0.2126, 0.7152, 0.0722].reduce((sum, k, i) => { const c = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255; return sum + k * (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); }, 0);

/** Sesin rengi: pes ses mor ve mavi, tiz ses sarı ve turuncu; güçlü ses doygun, sakin ses yumuşaktır. */
export function soundPalette(r: Rhythm, mood: Mood, random: () => number) {
  const loud = mood === 'coskulu' || mood === 'hareketli';
  let hue = (262 + r.tone * 210 + (r.key % 70) - 35 + random() * 80 - 40 + 360) % 360;
  // Koyu sarı ve zeytin kirli görünür: turuncuya ya da yeşile kayar.
  if (hue > 40 && hue < 105) hue = hue < 72 ? 22 : 145;
  const bright = !loud && r.kind !== 'ortam' && random() < 0.4;
  const s = loud ? 0.72 : 0.46;
  let l = bright ? 0.78 : loud ? 0.34 : 0.24;
  let a = hslHex(hue, s, l);
  // Yazı her renkte okunur: koyu zemin yeterince koyu, açık zemin yeterince açıktır.
  while (bright ? shine(a) < 0.45 : shine(a) > 0.13) { l += bright ? 0.02 : -0.02; a = hslHex(hue, s, l); }
  const b = hslHex((hue + (hue > 15 && hue < 45 ? 345 : 18)) % 360, s, bright ? l - 0.1 : l + 0.12);
  const far = (hue + 150 + random() * 60) % 360;
  let k = bright ? 0.42 : 0.6; let accent = hslHex(far, 0.86, k);
  while (bright ? shine(accent) > 0.12 : shine(accent) < 0.4) { k += bright ? -0.02 : 0.02; accent = hslHex(far, 0.86, k); }
  return { a, b, ink: bright ? '#121214' : '#FFFFFF', accent };
}

/** Sese yakışan süre: kısa kayıt ve söz baştan sona duyulur, uzun parçada seçili süre kalır. */
export function fitSeconds(r: Rhythm, now: number, max: number): number {
  if (r.seconds < 5) return Math.min(max, Math.max(8, Math.min(12, Math.ceil(r.seconds * 3))));
  if (r.kind === 'muzik') return r.seconds >= now ? now : Math.max(6, Math.floor(r.seconds));
  return r.seconds <= max ? Math.min(max, Math.ceil(r.seconds + SIGN_SECONDS)) : Math.max(now, Math.min(max, 20));
}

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
  const style = STYLE[r.kind];
  const said = hookOf(now)?.text;
  const text = !said || STOCK.has(said) ? pick(style?.says ?? SAYS[mood], random) : said;
  const hook = hookScene(pick(style?.opening ?? OPENING[mood], random), text, mood === 'sakin' ? 'kay' : 'buyu');

  // Hook ve imzanın sınırlarını zaman çizelgesi koyar: aynı kural burada da çalıştırılır.
  const probe = { id: 'x', move: 'donus', beats: 8, transition: 'kesme', text: '', place: 'ust', anim: 'kelime' } as Scene;
  const slots = timeline({ scenes: [hook, probe], seconds, sign: now.sign }, r);
  const from = slots[1].from; const to = now.sign ? slots[2].from : seconds;
  const parts = sections(r, from, to, mood);

  const beat = 60 / r.bpm;
  // Hook'un payı yazısının uzunluğundan gelir; ilk sahne, hook'un kaydığı kadar düzeltilir ki kalan kesimler tam yerine otursun.
  const nominal = Math.min(hookSeconds(hook.text), (now.sign ? to : seconds) * 0.28);
  const used: MoveId[] = [hook.move];
  const single = (input.colors ?? 2) < 2;
  const lines = Array.from(new Set(now.scenes.filter((s) => !s.hook && s.text).map((s) => s.text)));
  const words = spreadText(parts, lines);
  const scenes = parts.map((s, i): Scene => {
    const kind = s.drop ? 'drop' : s.level;
    const len = s.to - s.from;
    const list = style && !s.drop ? style.moves : MOVES_FOR[kind];
    const fits = list.filter((m) => len >= (LEAST[m] ?? 0) && !(single && m === 'gecit'));
    const fresh = fits.filter((m) => !used.slice(-Math.max(3, fits.length - 2)).includes(m));
    // Son sahnede kupa düzgün görünür.
    const move = i === parts.length - 1 && !s.drop ? pick<MoveId>(r.kind === 'konusma' ? ['konusan'] : mood === 'coskulu' ? ['dans', 'davul'] : r.kind === 'efekt' ? ['davul', 'nabiz'] : ['kapak', 'salinim', 'plak'], random) : pick<MoveId>(fresh.length ? fresh : fits.length ? fits : ['kapak'], random);
    used.push(move);
    const share = (i ? len : s.to - nominal) / beat;
    return { id: newSceneId(), move, beats: Math.min(16, Math.max(1, share)), transition: i ? pick(CUTS[kind], random) : s.drop ? 'flas' : 'kesme', text: words[i], place: 'ust', anim: pick(style?.anims ?? ANIMS[mood], random) };
  });

  // Renk çoğu denemede sesten, arada bir tasarımın kendi renginden gelir.
  const p = input.color && random() < 0.25 ? paletteFor(input.color) : soundPalette(r, mood, random);
  const ground = pick(style?.grounds ?? GROUNDS[mood], random);
  const loud = mood === 'coskulu' || mood === 'hareketli';
  return {
    ...now, soz: undefined, template: RHYTHM_TEMPLATE, scenes: [hook, ...scenes],
    background: { kind: ground, a: p.a, b: p.b, swap: mood === 'coskulu' && ground !== 'tablo' && random() < 0.4 },
    ink: p.ink, accent: p.accent, particles: pick(style?.dust ?? DUST[mood], random),
    light: mood === 'sakin' ? 'sicak' : 'studyo',
    effects: { zoom: loud, shake: mood === 'coskulu', flash: mood === 'coskulu', vignette: mood === 'sakin' },
    music: isFree(r) ? { ...now.music, sfx: false } : now.music,
    power: style?.power ?? { sakin: 0.75, akici: 0.85, hareketli: 1, coskulu: 1 }[mood],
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

import { MOVE_IDS, PlanSchema, RATIO_IDS, RATIOS } from '@/lib/video/model';
import { BANDS, ENV_RATE, Rhythm, analyze, beatAt, bigHits, flow, loopRhythm, sliceRhythm, steadyRhythm } from '@/lib/video/ritim';
import { fitSeconds, rhythmPlan, seeded, soundPalette } from '@/lib/video/ritim-kurgu';
import { leap, poseOf, spring } from '@/lib/video/hareket';
import { conduct } from '@/lib/video/orkestra';
import { TEMPLATES } from '@/lib/video/sablonlar';
import { hookOf } from '@/lib/video/hook';
import { timeline } from '@/lib/video/zaman';

const RATE = 12000;
let seed = 1;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
const make = (seconds: number, f: (t: number) => number) => Float32Array.from({ length: Math.round(RATE * seconds) }, (_, i) => f(i / RATE));
const kick = (t: number) => (t < 0 || t > 0.4 ? 0 : Math.sin(2 * Math.PI * (55 * t + 8 * (1 - Math.exp(-t * 30)))) * Math.exp(-t * 12));
const snare = (t: number) => (t < 0 || t > 0.3 ? 0 : rnd() * Math.exp(-t * 25) * 0.5);
const KICKS = [0, 0.9, 1.2];
/** 100 vuruşluk, davulu vuruşun arasına da düşen (senkoplu) parça. */
const drums = analyze(make(24, (t) => { const b = t % 2.4; return KICKS.reduce((n, k) => n + kick(b - k), 0) + snare(b - 0.6) + snare(b - 1.8); }), RATE);
const syllables = [0.3, 0.52, 0.8, 0.97, 1.3, 2.6, 2.78, 3.1, 3.3, 5.4, 5.62, 5.9, 6.3, 6.45, 8.1, 8.4, 8.55];
const speech = analyze(make(10, (t) => syllables.reduce((n, a) => n + (t > a && t < a + 0.16 ? Math.sin(t * 2 * Math.PI * 240) * Math.sin((Math.PI * (t - a)) / 0.16) : 0), 0) * 0.3), RATE);
const hum = analyze(make(12, () => rnd() * 0.1), RATE);
const clap = analyze(make(1.6, (t) => (t < 0.2 ? 0 : rnd() * Math.exp(-(t - 0.2) * 40))), RATE);
const sounds: [string, Rhythm][] = [['davul', drums], ['konuşma', speech], ['uğultu', hum], ['alkış', clap]];
const plan = TEMPLATES[0].plan;
const near = (list: number[], t: number) => Math.min(...list.map((x) => Math.abs(x - t)));

describe('sesi dinleme', () => {
  it('davulun gerçek vuruşlarını, tempo ızgarasında olmasalar da 25 ms içinde bulur', () => {
    const bass = drums.hits.filter((h) => h.voice === 0 && h.power > 0.3).map((h) => h.t);
    for (let bar = 0; bar < 9; bar += 1) for (const k of KICKS) expect(near(bass, bar * 2.4 + k)).toBeLessThan(0.025);
    // Trampet davul sayılmaz.
    expect(near(bass, 0.6)).toBeGreaterThan(0.2);
    expect(drums.hits.filter((h) => h.voice === 2 && h.power > 0.9).every((h) => near([0.6, 1.8], h.t % 2.4) < 0.03)).toBe(true);
  });
  it('sesin türünü ayırır', () => { expect(sounds.map(([, r]) => r.kind)).toEqual(['muzik', 'konusma', 'ortam', 'efekt']); });
  it('konuşmada vuruş uydurmaz: her güçlü vuruş bir hecededir', () => {
    speech.hits.forEach((h) => expect(near(syllables, h.t)).toBeLessThan(0.2));
    expect(syllables.filter((s) => near(speech.hits.map((h) => h.t), s) < 0.06).length).toBeGreaterThan(syllables.length * 0.7);
  });
  it('kısık kayıt da aynı duyulur', () => {
    const quiet = analyze(make(10, (t) => syllables.reduce((n, a) => n + (t > a && t < a + 0.16 ? Math.sin(t * 2 * Math.PI * 240) * Math.sin((Math.PI * (t - a)) / 0.16) : 0), 0) * 0.01), RATE);
    expect(quiet.hits.length).toBe(speech.hits.length);
  });
  it('sessiz ve çok kısa dosyada bozulmaz', () => {
    expect(analyze(new Float32Array(RATE * 5), RATE).level).toBe(0);
    for (const n of [0, 10, 900, 3000]) expect(Number.isFinite(analyze(make(n / RATE, rnd), RATE).bpm)).toBe(true);
  });
  it('tekrarlanan ve kesilen seste vuruşlar yerinde kalır', () => {
    const r = sliceRhythm(loopRhythm(clap, 10), 0, 10);
    expect(r.hits.filter((h) => h.voice === 1).map((h) => Math.round((h.t % 1.6) * 10))).toEqual([2, 2, 2, 2, 2, 2, 2].slice(0, r.hits.filter((h) => h.voice === 1).length));
    expect(r.bands).toHaveLength(BANDS);
    r.bands.forEach((b) => expect(b).toHaveLength(r.energy.length));
  });
});

describe('orkestra', () => {
  it('kupa tam vuruşta yere değer ve ezilir', () => {
    const hit = drums.hits.filter((h) => h.voice === 0 && h.power > 0.6 && h.t > 3)[0].t;
    expect(leap(beatAt(drums, hit - 0.2).bass)).toBeGreaterThan(0.2);
    expect(leap(beatAt(drums, hit - 0.004).bass)).toBeLessThan(0.08);
    expect(spring(beatAt(drums, hit + 0.005).bass)).toBeGreaterThan(0.5);
    const at = (t: number) => { const beat = beatAt(drums, t); return conduct(poseOf('davul', ctx(beat, 0.5, 1.2)), beat, 1, 'davul').actors[0]; };
    expect(at(hit + 0.005).sy).toBeLessThan(0.9);
    expect(at(hit - 0.15).y).toBeGreaterThan(at(hit).y + 0.1);
  });
  it('ses susunca saat yavaşlar, uçlarda sahneyle buluşur', () => {
    expect(flow(speech, 0, 10, 0)).toBe(0);
    expect(flow(speech, 0, 10, 10)).toBeCloseTo(1, 5);
    expect(flow(speech, 0, 10, 5.3) - flow(speech, 0, 10, 3.8)).toBeLessThan(0.6 * (flow(speech, 0, 10, 6.6) - flow(speech, 0, 10, 5.4)) * (1.5 / 1.2));
    expect(beatAt(speech, 4.5).quiet).toBeGreaterThan(0.8);
  });
  it('sık seste de kupa bir karede sıçramaz, pist saniyede üçten çok parlamaz', () => {
    const fast = analyze(make(12, (t) => { const b = t % 0.125; return Math.sin(2 * Math.PI * 440 * t) * Math.exp(-b * 30) * 0.5 + kick(t % 0.5); }), RATE);
    for (const r of [drums, speech, clap, fast]) {
      for (const move of ['plak', 'orkestra', 'yanki', 'konusan', 'davul'] as const) {
        let last: number | null = null; let max = 0;
        for (let t = 0.5; t < Math.min(8, r.seconds); t += 1 / 60) { const beat = beatAt(r, t); const v = poseOf(move, { ...ctx(beat, 0.5, t), at: (dt) => beatAt(r, Math.max(0, t + dt)) }).actors[0].turn; if (last !== null) max = Math.max(max, Math.abs(v - last)); last = v; }
        expect((max * 180) / Math.PI).toBeLessThan(13);
      }
      const big = Array.from(bigHits(r)).map((i) => r.hits[i].t);
      big.forEach((t) => expect(big.filter((x) => x >= t && x < t + 1).length).toBeLessThanOrEqual(3));
    }
    expect(fast.hits.length).toBeGreaterThan(60);
  });
  it('gücü sıfırken hiçbir şeye dokunmaz', () => { const b = beatAt(drums, 1.2); const f = poseOf('kapak', ctx(b, 0.5, 1)); expect(conduct(f, b, 0, 'kapak')).toBe(f); });
  it('her seste her hareket sonlu ve makul kalır', () => {
    for (const [, r] of sounds) for (const move of MOVE_IDS) for (const ratio of RATIO_IDS) for (let i = 0; i <= 24; i += 1) {
      const sec = (i / 24) * 2.4; const beat = beatAt(r, sec);
      const f = conduct(poseOf(move, { ...ctx(beat, i / 24, sec), aspect: RATIOS[ratio].w / RATIOS[ratio].h, at: (dt) => beatAt(r, Math.max(0, sec + dt)) }), beat, 1, move);
      expect([...f.actors.flatMap((a) => Object.values(a)), ...Object.values(f.camera)].every((v) => Number.isFinite(v))).toBe(true);
      f.actors.forEach((a) => { expect(a.sy ?? 1).toBeGreaterThan(0.6); expect(a.sy ?? 1).toBeLessThan(1.5); });
      expect(f.camera.zoom).toBeGreaterThan(0);
    }
  });
  const ctx = (beat: ReturnType<typeof beatAt>, p: number, sec: number) => ({ p, sec, len: 2.4, beat, count: beat.index, power: 1, back: false, mugs: 6, aspect: 9 / 16, half: 0.85, height: 1.2 });
});

describe('sesten video', () => {
  const luma = (hex: string) => [1, 3, 5].reduce((n, i, k) => n + (parseInt(hex.slice(i, i + 2), 16) / 255) * [0.299, 0.587, 0.114][k], 0);
  it.each(sounds)('%s: her deneme geçerli, aynı ses ve deneme aynı videoyu verir', (_, r) => {
    const input = { color: null, colors: 4 };
    const strip = (p: typeof plan) => JSON.stringify({ ...p, scenes: p.scenes.map((s) => ({ ...s, id: '' })) });
    const seen = new Set<string>();
    for (let n = 0; n < 12; n += 1) {
      const seconds = fitSeconds(r, 15, 30);
      const one = rhythmPlan({ ...plan, seconds }, r, input, seeded(r.key, n));
      expect(PlanSchema.safeParse(one).error).toBeUndefined();
      expect(strip(one)).toBe(strip(rhythmPlan({ ...plan, seconds }, r, input, seeded(r.key, n))));
      expect(Math.abs(luma(one.ink) - luma(one.background.a))).toBeGreaterThan(0.3);
      expect(timeline(one, sliceRhythm(loopRhythm(r, seconds), 0, seconds)).length).toBeGreaterThan(2);
      seen.add(strip(one));
    }
    expect(seen.size).toBeGreaterThan(10);
  });
  it('başka ses başka video verir, sese uygun söz seçilir ama kullanıcının sözü kalır', () => {
    const of = (r: Rhythm, p = plan) => rhythmPlan(p, r, { color: null, colors: 4 }, seeded(r.key, 0));
    expect(new Set(sounds.map(([, r]) => r.key)).size).toBe(4);
    expect(of(speech).scenes.some((s) => s.move === 'konusan')).toBe(true);
    expect(hookOf(of(speech))!.text).not.toBe(hookOf(plan)!.text);
    const mine = { ...plan, scenes: plan.scenes.map((s) => (s.hook ? { ...s, text: 'Benim sözüm' } : s)) };
    expect(hookOf(of(speech, mine))!.text).toBe('Benim sözüm');
  });
  it('söz bitmeden video bitmez, uzun şarkıda süre korunur', () => {
    expect(fitSeconds(speech, 15, 30)).toBeGreaterThanOrEqual(12);
    expect(fitSeconds({ ...drums, seconds: 200 }, 15, 30)).toBe(15);
    expect(fitSeconds(clap, 15, 30)).toBeLessThanOrEqual(12);
  });
  it('pes ve tiz sesin rengi ayrıdır', () => {
    const p = (tone: number) => soundPalette({ ...steadyRhythm(4), tone }, 'coskulu', () => 0.5).a;
    expect(p(0)).not.toBe(p(1));
  });
  it('müziksiz ritim de canlıdır', () => { const r = steadyRhythm(6); expect(r.hits.length).toBeGreaterThan(20); expect(r.energy).toHaveLength(6 * ENV_RATE + 1); });
});

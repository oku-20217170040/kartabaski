import { MAX_SCENES, PlanSchema } from '@/lib/video/model';
import { ENV_RATE, Rhythm, bestStart, loopRhythm, sliceRhythm, steadyRhythm } from '@/lib/video/ritim';
import { isRhythmPlan, moodOf, rhythmPlan, sections } from '@/lib/video/ritim-kurgu';
import { TEMPLATES, applyTemplate } from '@/lib/video/sablonlar';
import { hookOf } from '@/lib/video/hook';
import { isSign } from '@/lib/video/imza';
import { timeline } from '@/lib/video/zaman';

/** `level(t)` gücünde, vuruşta `hit` kadar sıçrayan parça. */
function song(bpm: number, seconds: number, level: (t: number) => number, hit: number): Rhythm {
  const r = steadyRhythm(seconds, bpm); const step = 60 / bpm;
  return { ...r, energy: r.energy.map((_, i) => { const t = i / ENV_RATE; return Math.min(1, level(t) + hit * Math.exp(-((t % step) / step) * 6)); }) };
}
const calm = song(70, 60, () => 0.3, 0.02);
const club = song(128, 60, () => 0.6, 0.4);
const rising = song(116, 40, (t) => (t % 20 < 9 ? 0.15 : 0.75), 0.2);
let seed = 1;
const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** Açılış sözünü kullanıcının yazdığı kurgu. */
const plan = { ...TEMPLATES[0].plan, scenes: TEMPLATES[0].plan.scenes.map((s) => (s.hook ? { ...s, text: 'Benim sözüm' } : s)) };

describe('müziğe göre kurma', () => {
  it('parçanın havasını ayırır', () => { expect(moodOf(calm)).toBe('sakin'); expect(moodOf(club)).toBe('coskulu'); });
  it('sakin parçada sahneler uzun, coşkuluda kısa', () => {
    const avg = (r: Rhythm) => { const s = sections(r, 2, 20); return 18 / s.length; };
    expect(avg(calm)).toBeGreaterThan(avg(club) * 1.6);
  });
  it('müziğin yükseldiği anda sahne kesilir ve patlar', () => {
    const s = sections(rising, 2, 18);
    const drop = s.find((x) => x.drop);
    expect(drop).toBeDefined();
    expect(Math.abs(drop!.from - 9)).toBeLessThan(60 / 116 + 0.05);
  });
  it('her parçada, sürede ve denemede geçerli; kesimler vuruşa oturur', () => {
    for (const r of [calm, club, rising, steadyRhythm(3), song(174, 25, () => 0.02, 0), song(60, 8, (t) => t / 8, 0.1)]) for (const seconds of [5, 8, 15, 30, 60]) for (const sign of [true, false]) for (let k = 0; k < 4; k += 1) {
      const next = rhythmPlan({ ...plan, seconds, sign }, r, { color: k % 2 ? '#1040D0' : null, colors: k }, random);
      expect(PlanSchema.safeParse(next).error).toBeUndefined();
      expect(isRhythmPlan(next)).toBe(true);
      expect(next.scenes.length).toBeLessThanOrEqual(MAX_SCENES);
      expect(hookOf(next)!.text).toBe(hookOf(plan)!.text);
      expect(next).toMatchObject({ seconds, sign, music: plan.music, font: plan.font, name: plan.name });
      if (r.seconds < seconds) continue;
      const cut = sliceRhythm(loopRhythm(r, seconds + 5), Math.min(Math.max(0, r.seconds - seconds), bestStart(r, seconds)), seconds);
      const slots = timeline(next, cut);
      // Son sahne ve kısa videonun imzası vuruşa değil sona bağlıdır.
      slots.slice(1).filter((s) => !isSign(s.scene)).forEach((s) => expect(Math.min(...cut.beats.map((b) => Math.abs(b - s.from)))).toBeLessThan(0.02));
    }
  });
  it('yazılar korunur, art arda kurulunca kaybolmaz', () => {
    const texts = (p: typeof plan) => new Set(p.scenes.filter((s) => !s.hook && s.text).map((s) => s.text));
    let now = plan;
    for (let i = 0; i < 20; i += 1) { now = rhythmPlan(now, club, { color: null }, random); expect(texts(now)).toEqual(texts(plan)); }
  });
  it('imzasız şablondan gelince imza geri döner, elle kapatılan kapalı kalır', () => {
    const loop = applyTemplate(TEMPLATES.find((t) => !t.plan.sign)!, null);
    expect(loop.sign).toBe(false);
    expect(rhythmPlan(loop, club, { color: null }, random).sign).toBe(true);
    expect(rhythmPlan({ ...plan, sign: false }, club, { color: null }, random).sign).toBe(false);
  });
});

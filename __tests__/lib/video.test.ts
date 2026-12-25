import { MAX_SCENES, MOVE_IDS, MoveId, PlanSchema, RATIO_IDS, RATIOS, sceneText } from '@/lib/video/model';
import { analyze, beatAt, bestStart, loopRhythm, sliceRhythm, steadyRhythm } from '@/lib/video/ritim';
import { HOOK_SECONDS, MIN_SCENE, slotAt, timeline } from '@/lib/video/zaman';
import { poseOf } from '@/lib/video/hareket';
import { PALETTES, TEMPLATES, TEMPLATE_GROUPS, TemplateGroup, applyTemplate, inGroup, surprise } from '@/lib/video/sablonlar';
import { TRACKS } from '@/lib/video/muzikler';
import { HOOKS, applyHook, hookOf } from '@/lib/video/hook';
import { SIGN_SECONDS, isSign } from '@/lib/video/imza';
import { isDini } from '@/lib/video/dini';
import { autoPlan, nameIn, occasionOf, paletteFor, vividColor } from '@/lib/video/oto';
import { parseLibrary, videoFileName } from '@/lib/video/kayitli';
import { waVideoLink } from '@/components/video/wa';
import { classifyPath } from '@/lib/analytics-utils';
import { FONTS } from '@/lib/tasarim/yazi-tipleri';
import { existsSync } from 'fs';
import { join } from 'path';

const luma = (hex: string) => [1, 3, 5].reduce((n, i, k) => n + (parseInt(hex.slice(i, i + 2), 16) / 255) * [0.299, 0.587, 0.114][k], 0);

describe('hazır lansmanlar', () => {
  const fonts = new Set(FONTS.map((f) => f.id));
  const tracks = new Set(TRACKS.map((t) => t.id));
  it.each(TEMPLATES.map((t) => [t.id, t] as const))('%s geçerli, yazı tipi ve müziği var, yazısı okunuyor', (_, t) => {
    expect(PlanSchema.safeParse(t.plan).error).toBeUndefined();
    expect(fonts.has(t.plan.font)).toBe(true);
    expect(tracks.has(t.plan.music.id!)).toBe(true);
    expect(Math.abs(luma(t.plan.ink) - luma(t.plan.background.a))).toBeGreaterThan(0.3);
    expect(t.plan.watermark.on).toBe(true);
  });
  it('kimlikler tek, yılbaşı içeriği yok', () => {
    expect(new Set(TEMPLATES.map((t) => t.id)).size).toBe(TEMPLATES.length);
    expect(JSON.stringify([TEMPLATES, HOOKS]).toLocaleLowerCase('tr')).not.toMatch(/yılbaşı|yeni yıl|noel/);
  });
  it('her şablon en az bir süzgeçte, süzgeçlerde olmayan şablon yok', () => {
    const groups = Object.keys(TEMPLATE_GROUPS) as TemplateGroup[];
    TEMPLATES.forEach((t) => expect([t.id, groups.some((g) => inGroup(t.id, g))]).toEqual([t.id, true]));
  });
  it('biri dışında hepsi hook ile açılır ve imzayla kapanır (dini görünümler imzasızdır)', () => {
    expect(TEMPLATES.every((t) => !isDini(t.plan) || hookOf(t.plan))).toBe(true);
    const without = TEMPLATES.filter((t) => !isDini(t.plan)).filter((t) => !hookOf(t.plan) || !t.plan.sign).map((t) => t.id);
    expect(without).toEqual(['sonsuz-donus']);
  });
  it('şablon değişince ad, boyut ve filigran korunur', () => {
    const now = { ...TEMPLATES[0].plan, name: 'Zeynep', ratio: '1:1' as const, watermark: { on: false, place: 'sag' as const } };
    expect(applyTemplate(TEMPLATES[3], now)).toMatchObject({ name: 'Zeynep', ratio: '1:1', watermark: { on: false, place: 'sag' }, template: TEMPLATES[3].id });
    expect(PlanSchema.safeParse(surprise(now, () => ['dancing'], () => 0.1)).success).toBe(true);
  });
  it('müzik dosyaları yerinde', () => { TRACKS.forEach((t) => expect(existsSync(join(process.cwd(), 'public', t.url))).toBe(true)); });
});

describe('zaman çizelgesi', () => {
  it('sahneler boşluksuz dizilir ve videoyu doldurur', () => {
    for (const t of TEMPLATES) for (const seconds of [6, 15, 60]) {
      const slots = timeline({ ...t.plan, seconds }, steadyRhythm(seconds, 128));
      expect(slots[0].from).toBe(0);
      expect(slots[slots.length - 1].to).toBe(seconds);
      slots.forEach((s, i) => { if (i) expect(s.from).toBe(slots[i - 1].to); expect(s.to - s.from).toBeGreaterThanOrEqual(MIN_SCENE - 1e-6); });
    }
  });
  it('hook uzun videoda uzamaz, imza sonda ve tam süresinde', () => {
    const slots = timeline({ ...TEMPLATES[0].plan, seconds: 60 }, null);
    expect(slots[0].to).toBeCloseTo(HOOK_SECONDS, 1);
    const sign = slots[slots.length - 1];
    expect(isSign(sign.scene)).toBe(true);
    expect(sign.to - sign.from).toBeCloseTo(SIGN_SECONDS, 5);
    expect(timeline({ ...TEMPLATES[0].plan, sign: false }, null).some((s) => isSign(s.scene))).toBe(false);
  });
  it('an doğru sahneyi bulur', () => { const s = timeline(TEMPLATES[0].plan, null); expect(slotAt(s, 999)).toBe(s[s.length - 1]); expect(slotAt(s, 0)).toBe(s[0]); });
});

describe('hareketler', () => {
  it.each([...MOVE_IDS, 'imza'] as MoveId[])('%s her anda ve kadrajda sonlu değer verir', (move) => {
    for (const r of RATIO_IDS) for (const back of [true, false]) for (let i = 0; i <= 40; i += 1) {
      const p = i / 40; const sec = p * 2.4;
      const f = poseOf(move, { p, sec, len: 2.4, beat: beatAt(steadyRhythm(3), sec), count: Math.floor(sec * 2), power: 1, back, mugs: 6, aspect: RATIOS[r].w / RATIOS[r].h, half: 0.85, height: 1.2 });
      const nums = [...f.actors.flatMap((a) => Object.values(a)), ...Object.values(f.camera), f.print, f.dark ?? 0] as number[];
      expect(nums.every(Number.isFinite)).toBe(true);
      expect(f.camera.zoom).toBeGreaterThan(0);
      f.actors.forEach((a) => expect(a.scale).toBeGreaterThan(0));
    }
  });
});

describe('ritim', () => {
  const RATE = 12000;
  const clicks = (bpm: number, seconds: number) => {
    const d = new Float32Array(RATE * seconds);
    for (let t = 0; t < seconds; t += 60 / bpm) for (let i = 0; i < 500; i += 1) d[Math.floor(t * RATE) + i] = Math.sin(i * 0.05) * Math.exp(-i / 120);
    return d;
  };
  it('tempoyu bulur', () => { expect(Math.abs(analyze(clicks(120, 20), RATE).bpm - 120)).toBeLessThan(3); });
  it('sessiz dosyada da çalışır', () => { const r = analyze(new Float32Array(RATE * 5), RATE); expect(Number.isFinite(r.bpm)).toBe(true); expect(Number.isFinite(bestStart(r, 3))).toBe(true); });
  it('kısa parça başa sarılır', () => {
    const r = sliceRhythm(loopRhythm(steadyRhythm(4), 14), 2, 12);
    expect(r.beats[r.beats.length - 1]).toBeGreaterThan(11);
    expect(r.beats.every((b, i) => !i || b > r.beats[i - 1])).toBe(true);
  });
});

describe('hook ve oto mod', () => {
  const plan = TEMPLATES[0].plan;
  it('hook değişir, tek kalır, kaldırılır', () => {
    const next = applyHook(plan, HOOKS[3]);
    expect(next.scenes.filter((s) => s.hook)).toHaveLength(1);
    expect(next.scenes[0]).toMatchObject({ text: HOOKS[3].text, move: HOOKS[3].move, place: 'dev' });
    expect(applyHook(next, null).scenes.some((s) => s.hook)).toBe(false);
    const full = { ...plan, scenes: Array.from({ length: MAX_SCENES }, (_, i) => ({ ...plan.scenes[1], id: `x${i}` })) };
    expect(PlanSchema.safeParse(applyHook(full, HOOKS[0])).success).toBe(true);
  });
  it('tasarımın konusunu ve ismini anlar', () => {
    const o = (texts: string[], hasPhoto = false) => occasionOf({ texts, hasPhoto });
    expect(o(['İYİ Kİ DOĞDUN'])).toBe('dogum');
    expect(o(['Seni seviyorum'])).toBe('sevgi');
    expect(o(['Canım Annem'])).toBe('aile');
    expect(o(['Önce kahve'])).toBe('kahve');
    expect(o([], true)).toBe('hediye');
    expect(o(['Kabiliyetli'])).toBe('genel');
    expect(nameIn(['İyi ki doğdun Zeynep'])).toBe('Zeynep');
    expect(nameIn(['İYİ Kİ DOĞDUN IŞIL'])).toBe('Işıl');
    expect(nameIn(['İyi ki', 'AHMET'])).toBe('Ahmet');
    expect(nameIn(['kahve', 'Seni seviyorum'])).toBe('');
  });
  it('baskın rengi ve yakın takımı bulur', () => {
    expect(vividColor([255, 255, 255, 255, 220, 30, 40, 255, 220, 30, 40, 255])).toBe('#DC1E28');
    expect(vividColor([255, 255, 255, 255, 20, 20, 20, 255])).toBeNull();
    expect(paletteFor('#DC1E28').a).toBe('#CF3128');
    expect(PALETTES).toContain(paletteFor('#1040D0'));
  });
  it('her denemede geçerli, hook’lu ve imzalı kurgu kurar', () => {
    let now = { ...plan, sign: false };
    for (let i = 0; i < 200; i += 1) {
      const texts = [['İyi ki doğdun Ece'], ['Aşkım'], ['Babam'], [], ['www.firma.com']][i % 5];
      const next = autoPlan({ texts, color: i % 2 ? '#1040D0' : null, hasPhoto: i % 3 === 0 }, now, () => ['dancing', 'unwind']);
      expect(PlanSchema.safeParse(next).error).toBeUndefined();
      expect(hookOf(next)).not.toBeNull();
      expect(next.sign).toBe(true);
      expect(hookOf(next)!.text).not.toBe(hookOf(now)?.text);
      now = next;
    }
  });
});

describe('yardımcılar', () => {
  it('ad boşsa yazı düzgün kalır', () => {
    expect(sceneText({ text: 'İyi ki doğdun {ad}!' }, '')).toBe('İyi ki doğdun!');
    expect(sceneText({ text: '{ad}, bu senin' }, '')).toBe('Bu senin');
    expect(sceneText({ text: '{ad}' }, ' Ece ')).toBe('Ece');
  });
  it('dosya adı ve bozuk kitaplık', () => {
    expect(videoFileName('Büyük Kupa · Işıl')).toBe('kartabaski-buyuk-kupa-isil-video');
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(parseLibrary({ muzikler: [{ id: '../x' }], sablonlar: 'x' })).toEqual({ muzikler: [], sablonlar: [] });
    warn.mockRestore();
  });
  it('WhatsApp numarası ülke koduyla açılır', () => {
    expect(waVideoLink('abc', '0532 000 00 00')).toContain('wa.me/905320000000?text=');
    expect(waVideoLink('abc')).toContain('wa.me/?text=');
  });
  it('gizli video bağlantısı istatistiğe yazılmaz', () => {
    expect(classifyPath('/video/abc123').kind).toBe('skip');
  });
  it('çok sahneli kısa videoda her sahne görünür', () => {
    const scenes = Array.from({ length: MAX_SCENES }, (_, i) => ({ ...TEMPLATES[0].plan.scenes[1], id: `s${i}` }));
    for (const rhythm of [null, steadyRhythm(4)]) {
      const slots = timeline({ scenes, seconds: 4 }, rhythm);
      expect(Math.min(...slots.map((s) => s.to - s.from))).toBeGreaterThan(0.05);
      expect(slots[slots.length - 1].to).toBe(4);
    }
  });
});

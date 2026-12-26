import { existsSync } from 'fs';
import { join } from 'path';
import { isDini, SOZLER, wearSoz } from '@/lib/video/dini';
import { DUYGULAR, HIKAYELER, KIMLER, KIME_FOTO, Kime, SARKILAR, hikayeAra, hikayeCaption, hikayeOf, hikayePlan, karisik, tiktokOf, wearHikaye } from '@/lib/video/hikayeler';
import { ILAHILER } from '@/lib/video/ilahiler';
import { MAX_VIDEO_TEXT, PHOTOS, PlanSchema, photosOf } from '@/lib/video/model';
import { steadyRhythm } from '@/lib/video/ritim';
import { TEMPLATES, applyTemplate, surprise } from '@/lib/video/sablonlar';
import { timeline } from '@/lib/video/zaman';
import parcalar from '@/lib/video/muzikler.json';

const plans = HIKAYELER.map((h) => ({ h, plan: hikayePlan(h) }));

describe('hikâye şablonları', () => {
  it('her hikâye geçerli bir kurgudur', () => {
    expect(HIKAYELER.length).toBeGreaterThanOrEqual(262);
    expect(new Set(HIKAYELER.map((h) => h.id)).size).toBe(HIKAYELER.length);
    plans.forEach(({ h, plan }) => {
      expect([h.id, PlanSchema.safeParse(plan).success]).toEqual([h.id, true]);
      expect(h.satir).toHaveLength(5);
      expect(h.zemin).toHaveLength(7);
      [h.hook, ...h.satir, h.son].forEach((s) => expect([h.id, s.length > 0 && s.length <= MAX_VIDEO_TEXT]).toEqual([h.id, true]));
      expect(h.kime.length).toBeGreaterThan(0);
      expect(h.kime.every((k) => k in KIMLER) && h.duygu in DUYGULAR).toBe(true);
    });
  });

  it('her cümle okunacak kadar ekranda kalır', () => {
    plans.forEach(({ h, plan }) => {
      const slots = timeline(plan, steadyRhythm(plan.seconds));
      slots.filter((s) => !s.scene.hook).forEach((s) => expect([h.id, s.to - s.from >= 1.9 && s.to - s.from >= s.scene.text.length * 0.045]).toEqual([h.id, true]));
    });
  });

  it('fotoğraflar, fon müziği ve şarkı bağlantısı vardır; müşteriye ilahi sesi gitmez', () => {
    const files = new Set(plans.flatMap(({ plan }) => photosOf(plan)).concat(Object.values(KIME_FOTO)));
    [...files, ...Object.keys(PHOTOS)].forEach((f) => ['', 'hikaye/'].forEach((dir) => expect([dir, f, existsSync(join(process.cwd(), 'public/video-zemin', `${dir}${f.slice(2)}.webp`))]).toEqual([dir, f, true])));
    HIKAYELER.forEach((h) => {
      expect([h.id, parcalar.some((p) => p.id === h.fon)]).toEqual([h.id, true]);
      expect([h.id, /^[\w-]{11}$/.test(SARKILAR[h.sarki]?.yt ?? '')]).toEqual([h.id, true]);
    });
    ILAHILER.forEach((s) => expect(SARKILAR[s.id]).toBeDefined());
    expect(tiktokOf(SARKILAR.elbet)).toContain('https://www.tiktok.com/search?q=');
  });

  it('sakin oynar: sarsma, flaş ve imza yoktur', () => {
    plans.forEach(({ plan }) => { expect(isDini(plan)).toBe(true); expect(plan.sign || plan.effects.shake || plan.effects.flash).toBe(false); });
  });

  it('ağır hikâyelerin paylaşım metninde satış cümlesi yoktur', () => {
    HIKAYELER.filter((h) => h.duygu === 'huzun').forEach((h) => expect(h.agir).toBe(true));
    HIKAYELER.filter((h) => h.agir).forEach((h) => expect(hikayeCaption(h, 'https://www.kartabaski.com')).not.toMatch(/kartabaski|tasarla|kupa(?=$)|#kişiyeözel/i));
    expect(hikayeCaption(HIKAYELER.find((h) => !h.agir)!, 'https://www.kartabaski.com')).toContain('kartabaski.com');
  });

  it('kime, duygu ve arama birlikte süzer', () => {
    (Object.keys(KIMLER) as Kime[]).forEach((k) => expect(hikayeAra('', k).length).toBeGreaterThan(4));
    expect(hikayeAra('', 'anne', 'umut').every((h) => h.kime.includes('anne') && h.duygu === 'umut')).toBe(true);
    expect(hikayeAra('BAYRAM').length).toBeGreaterThan(0);
    expect(new Set(karisik(HIKAYELER)).size).toBe(HIKAYELER.length);
  });

  it('ad, boyut ve filigran taşınır; hikâyeden çıkınca iz kalmaz', () => {
    const now = { ...applyTemplate(TEMPLATES[0], null), name: 'Elif', ratio: '1:1' as const };
    const h = wearHikaye(now, HIKAYELER[0]);
    expect([h.name, h.ratio, hikayeOf(h)]).toEqual(['Elif', '1:1', HIKAYELER[0]]);
    const t = applyTemplate(TEMPLATES[1], h);
    expect([hikayeOf(t), t.sign, t.scenes.some((s) => s.zemin)]).toEqual([null, TEMPLATES[1].plan.sign, false]);
    const s = wearSoz(h, SOZLER[0]);
    expect([hikayeOf(s), s.scenes.some((x) => x.zemin)]).toEqual([null, false]);
    for (let i = 0; i < 20; i += 1) expect(isDini(surprise(h, () => [], () => i / 20))).toBe(false);
  });
});

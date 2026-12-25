import { existsSync } from 'fs';
import { join } from 'path';
import { AKIS_GRUPLARI, AkisGrubu, akisKareleri } from '@/lib/video/akis';
import { applySoz, isDini, sozOf, SOZLER, wearSoz } from '@/lib/video/dini';
import { HAVALAR, Hava, ILAHILER, ILAHI_TEMPLATES, ILAHI_TRACKS, ilahiOf, ilahiPlan, ilahiTrackId, nakaratAt } from '@/lib/video/ilahiler';
import { applyHook } from '@/lib/video/hook';
import { MAX_SECONDS, PlanSchema, isPhoto } from '@/lib/video/model';
import { steadyRhythm } from '@/lib/video/ritim';
import { TEMPLATES, applyTemplate } from '@/lib/video/sablonlar';
import { hookSeconds, timeline } from '@/lib/video/zaman';
import catalog from '@/lib/tasarim/yazi-tipleri.json';

const havalar = Object.keys(HAVALAR) as Hava[];
const all = ILAHILER.flatMap((s) => havalar.map((h) => ({ s, h, plan: ilahiPlan(s, h) })));

describe('ilahi taslakları', () => {
  it('her şarkının iki geçerli taslağı vardır, kimlikler tektir', () => {
    expect(new Set(all.map((x) => x.plan.template)).size).toBe(ILAHILER.length * 2);
    all.forEach(({ s, h, plan }) => {
      expect(PlanSchema.safeParse(plan).success).toBe(true);
      expect(ilahiOf(plan)).toEqual({ s, h });
      expect(plan.seconds).toBeLessThanOrEqual(MAX_SECONDS);
    });
    expect(ILAHI_TEMPLATES).toHaveLength(ILAHILER.length);
  });

  it('kesimler şarkının ölçü başlarına oturur', () => {
    all.forEach(({ s, plan }) => {
      const bar = 240 / s.bpm;
      timeline(plan, steadyRhythm(plan.seconds, plan.tempo)).forEach((slot) => { const n = slot.from / bar; expect(Math.abs(n - Math.round(n)) * bar).toBeLessThan(0.06); });
    });
  });

  it('açılış ve her cümle okunacak kadar kalır', () => {
    all.forEach(({ s, plan }) => {
      const slots = timeline(plan, steadyRhythm(plan.seconds, plan.tempo));
      expect(slots[0].to - slots[0].from).toBeGreaterThanOrEqual(hookSeconds(s.hook) * 0.85);
      s.satir.forEach((text) => {
        const mine = slots.filter((x) => x.scene.text === text);
        expect(mine.reduce((n, x) => n + x.to - x.from, 0)).toBeGreaterThanOrEqual(2.4);
      });
    });
  });

  it('her şarkının nakarat yeri vardır', () => {
    ILAHILER.forEach((s) => { expect(s.nakarat).toBeGreaterThan(8); expect(nakaratAt(s)).toMatch(/^\d:[0-5]\d$/); });
    expect(nakaratAt(ILAHILER.find((s) => s.id === 'dugunu-var')!)).toBe('1:25');
  });

  it('sarsıntı, flaş ve melodili imza yoktur; her ilahinin MP3 sesi ve nakarat başlangıcı bağlıdır', () => {
    all.forEach(({ s, plan }) => {
      expect(plan.effects.shake || plan.effects.flash || plan.sign).toBe(false);
      expect(plan.scenes.some((x) => x.transition === 'flas')).toBe(false);
      expect(plan.music.id).toBe(ilahiTrackId(s.id));
      expect(plan.music.start).toBe(s.nakarat);
      expect(s.nakarat).toBeLessThan(s.sure);
      expect(isDini(plan)).toBe(true);
    });
    expect(ILAHI_TRACKS).toHaveLength(ILAHILER.length);
    ILAHI_TRACKS.forEach((t, i) => {
      expect(t.id).toBe(ilahiTrackId(ILAHILER[i].id));
      expect(t.url).toBe(`/api/admin/ilahi-ses/${ILAHILER[i].id}`);
    });
    const audioDir = join(process.cwd(), 'data/ilahi-ses');
    if (existsSync(audioDir)) {
      ILAHILER.forEach((s) => {
        expect(existsSync(join(audioDir, `${s.id}.mp3`))).toBe(true);
      });
    }
  });

  it('yazılar kısa, birbirinden farklı ve yazı tipi katalogdadır', () => {
    const texts = ILAHILER.flatMap((s) => [s.hook, ...s.satir]);
    expect(new Set(texts).size).toBe(texts.length);
    texts.forEach((t) => expect(t.length).toBeLessThanOrEqual(36));
    const known = JSON.stringify(catalog);
    ILAHILER.forEach((s) => expect(known).toContain(`"${s.font}"`));
  });

  it('zemin fotoğraflarının dosyası vardır', () => {
    all.filter(({ plan }) => isPhoto(plan.background.kind)).forEach(({ plan }) => expect(existsSync(join(process.cwd(), 'public/video-zemin', `${plan.background.kind.slice(2)}.webp`))).toBe(true));
  });

  it('önceki kurgudaki ayet, ilahi taslağının yazılarını değiştirmez', () => {
    const before = wearSoz(TEMPLATES[0].plan, sozOf(SOZLER[0].id)!);
    const next = applyTemplate(ILAHI_TEMPLATES[0], before);
    expect(next.scenes[0].text).toBe(ILAHILER[0].hook);
    expect(next.soz).toBeUndefined();
  });
});

describe('ilahi taslağından sonra', () => {
  const ilahi = (id: string, h: Hava = 'ritimli') => ilahiPlan(ILAHILER.find((s) => s.id === id)!, h);
  it('kapanış imzası sonraki şablonda yerindedir', () => {
    const normal = TEMPLATES.find((t) => t.plan.sign)!;
    expect(applyTemplate(normal, ilahi('ey-sevgili')).sign).toBe(true);
  });
  it('kutsal mekân önünde kupa dans etmez', () => {
    all.filter(({ s }) => ['kabe', 'kubbe', 'r-cami', 'r-avlu'].includes(s.bg[0])).forEach(({ plan }) => {
      plan.scenes.forEach((x) => expect(['dans', 'dalgalan', 'ayna', 'sutun', 'zipla']).not.toContain(x.move));
    });
  });
  it('açılış yazısı değişince öbür kesimler ölçüsünde kalır', () => {
    const deli = ilahi('deli-deli-oldum');
    expect(applyHook(deli, { move: 'savrul', text: 'Aklınız hep aynı yerde mi' }).seconds).toBe(deli.seconds);
    const p = ilahi('assalamu-alayka');
    const same = applyHook(p, { move: 'savrul', text: 'Selam vermek bedava mı' });
    expect(same.scenes[0].beats).toBe(p.scenes[0].beats);
    const long = applyHook(p, { move: 'savrul', text: 'Aklınız günün her saatinde hep aynı yerde kalıyor mu?' });
    const bar = 240 / p.tempo!;
    timeline(long, steadyRhythm(long.seconds, long.tempo)).forEach((x) => expect(Math.abs(x.from / bar - Math.round(x.from / bar)) * bar).toBeLessThan(0.06));
    expect(long.seconds).toBeGreaterThan(p.seconds);
  });
  it('kaydedilen taslak şarkısını, başka söz seçilince de ilahi ayarı kalmaz', () => {
    expect(ilahiOf({ ...ilahi('ey-sevgili'), template: 'sablon-1' })?.s.id).toBe('ey-sevgili');
    const p = applySoz(ilahi('ey-sevgili'), sozOf(SOZLER[0].id)!, () => 0);
    expect([p.tempo, p.ilahi]).toEqual([undefined, undefined]);
  });
  it('kendi sesi taslak değişince kalır', () => {
    const now = { ...TEMPLATES[0].plan, music: { ...TEMPLATES[0].plan.music, id: 'dosya-1' } };
    (['size', 'ilahi', 'soz', 'eglence'] as AkisGrubu[]).filter((g) => g in AKIS_GRUPLARI).forEach((g) => expect(akisKareleri(g, [], () => TEMPLATES[1].plan)[0].plan(now).music.id).toBe('dosya-1'));
  });
});

describe('taslak akışı', () => {
  const auto = () => TEMPLATES[1].plan;
  it.each(Object.keys(AKIS_GRUPLARI) as AkisGrubu[])('%s: kareler tek kimlikli ve kurulabilir', (g) => {
    const items = akisKareleri(g, [], auto);
    expect(items.length).toBeGreaterThan(3);
    expect(new Set(items.map((x) => x.id)).size).toBe(items.length);
    const now = { ...TEMPLATES[0].plan, name: 'Zeynep', ratio: '1:1' as const };
    items.filter((x) => !x.id.startsWith('oto-')).forEach((x) => { const p = x.plan(now); expect(PlanSchema.safeParse(p).success).toBe(true); expect([p.name, p.ratio]).toEqual(['Zeynep', '1:1']); });
  });
  it('ilahinin havası karede değişir', () => {
    const [x] = akisKareleri('ilahi', [], auto);
    expect(x.plan(TEMPLATES[0].plan, 'sakin').template).toMatch(/-sakin$/);
    expect(x.plan(TEMPLATES[0].plan, 'ritimli').template).toMatch(/-ritimli$/);
  });
});

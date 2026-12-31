import { existsSync } from 'fs';
import { join } from 'path';
import { AKIS_GRUPLARI, akisKareleri } from '@/lib/video/akis';
import { applySoz, isDini, sozOf, SOZLER, wearSoz } from '@/lib/video/dini';
import { applyHook } from '@/lib/video/hook';
import { ilahiTrackId } from '@/lib/video/ilahiler';
import { MAX_SECONDS, PlanSchema } from '@/lib/video/model';
import { steadyRhythm } from '@/lib/video/ritim';
import { TEMPLATES, applyTemplate } from '@/lib/video/sablonlar';
import {
  TREND_KATEGORILER, TREND_SARKILAR, TREND_STILLER, TREND_TEMPLATES, TREND_TRACKS, TrendKategori, TrendStil,
  filterTrend, trendCaption, trendNakaratAt, trendOf, trendPlan,
} from '@/lib/video/trend-muzikler';
import { hookSeconds, timeline } from '@/lib/video/zaman';
import catalog from '@/lib/tasarim/yazi-tipleri.json';

const stiller = Object.keys(TREND_STILLER) as TrendStil[];
const all = TREND_SARKILAR.flatMap((s) => stiller.map((stil) => ({ s, stil, plan: trendPlan(s, stil) })));

describe('trend müzik taslakları', () => {
  it('her şarkının iki geçerli taslağı vardır ve kimlikler tektir', () => {
    expect(TREND_SARKILAR.length).toBeGreaterThanOrEqual(20);
    expect(new Set(all.map((x) => x.plan.template)).size).toBe(TREND_SARKILAR.length * 2);
    all.forEach(({ s, stil, plan }) => {
      expect(PlanSchema.safeParse(plan).success).toBe(true);
      expect(trendOf(plan)).toEqual({ s, stil });
      expect(plan.seconds).toBeLessThanOrEqual(MAX_SECONDS);
      if (s.sure) {
        expect(plan.music.id).toBe(ilahiTrackId(s.id));
        expect(plan.music.start).toBe(s.nakarat);
        expect(s.nakarat).toBeLessThan(s.sure);
      } else {
        expect(plan.music.id).toBeNull();
      }
      expect(plan.sign).toBe(true);
      expect(isDini(plan)).toBe(false);
    });
    expect(TREND_TEMPLATES).toHaveLength(TREND_SARKILAR.length);
    expect(TREND_TRACKS).toHaveLength(28);
    const audioDir = join(process.cwd(), 'data/ilahi-ses');
    if (existsSync(audioDir)) {
      TREND_TRACKS.forEach((t) => {
        const id = t.id.replace(/^ilahi-ses-/, '');
        expect([id, existsSync(join(audioDir, `${id}.mp3`))]).toEqual([id, true]);
      });
    }
  });

  it('açılış ve her cümle okunacak kadar kalır, kesimler vuruşlara oturur', () => {
    all.forEach(({ s, plan }) => {
      const slots = timeline(plan, steadyRhythm(plan.seconds, plan.tempo));
      expect(slots[0].to - slots[0].from).toBeGreaterThanOrEqual(hookSeconds(s.hook) * 0.8);
      s.satir.forEach((text) => {
        const mine = slots.filter((x) => x.scene.text === text);
        expect(mine.reduce((n, x) => n + x.to - x.from, 0)).toBeGreaterThanOrEqual(1.8);
      });
    });
  });

  it('her şarkının giriş saniyesi, kurgu ipucu ve paylaşım metni vardır', () => {
    TREND_SARKILAR.forEach((s) => {
      expect(s.nakarat).toBeGreaterThan(10);
      expect(trendNakaratAt(s)).toMatch(/^\d:[0-5]\d$/);
      expect(s.ipucu.length).toBeGreaterThan(15);
      expect(trendCaption(s, 'https://www.kartabaski.com')).toContain('kartabaski.com');
    });
  });

  it('yazılar kısa, benzersiz, yılbaşı içermez ve yazı tipleri katalogdadır', () => {
    const texts = TREND_SARKILAR.flatMap((s) => [s.hook, ...s.satir]);
    expect(new Set(texts).size).toBe(texts.length);
    texts.forEach((t) => {
      expect(t.length).toBeLessThanOrEqual(36);
      expect(t.toLocaleLowerCase('tr')).not.toMatch(/yılbaşı|noel|christmas/);
    });
    const known = JSON.stringify(catalog);
    TREND_SARKILAR.forEach((s) => expect(known).toContain(`"${s.font}"`));
  });

  it('kategori süzgeci tüm kategorilerde sonuç döndürür', () => {
    (Object.keys(TREND_KATEGORILER) as TrendKategori[]).forEach((k) => {
      expect(filterTrend(k).length).toBeGreaterThan(0);
    });
  });

  it('önceki dini söz trend taslağının yazılarını bozmaz ve dini söze geçişte trend temizlenir', () => {
    const before = wearSoz(TEMPLATES[0].plan, sozOf(SOZLER[0].id)!);
    const next = applyTemplate(TREND_TEMPLATES[0], before);
    expect(next.scenes[0].text).toBe(TREND_SARKILAR[0].hook);
    expect(next.soz).toBeUndefined();
    expect(next.trend).toBe(TREND_TEMPLATES[0].plan.trend);

    const backToSoz = applySoz(next, sozOf(SOZLER[0].id)!, () => 0);
    expect([backToSoz.tempo, backToSoz.trend]).toEqual([undefined, undefined]);
  });

  it('açılış yazısı değişince süre BPM ölçüsünde güncellenir', () => {
    const p = trendPlan(TREND_SARKILAR[0], 'viral');
    const longer = applyHook(p, { move: 'carpma', text: 'Bu kupa masanızda gören herkesin dikkatini hemen çekecek mi?' });
    expect(longer.seconds).toBeGreaterThan(p.seconds);
    expect(PlanSchema.safeParse(longer).success).toBe(true);
  });

  it('akışta Trend Müzikler grubu vardır ve stili değiştirilebilir', () => {
    expect(AKIS_GRUPLARI.trend).toBe('Trend Müzikler');
    const items = akisKareleri('trend', [], () => TEMPLATES[0].plan);
    expect(items).toHaveLength(TREND_SARKILAR.length);
    const [first] = items;
    expect(first.plan(TEMPLATES[0].plan, 'viral').template).toMatch(/-viral$/);
    expect(first.plan(TEMPLATES[0].plan, 'estetik').template).toMatch(/-estetik$/);
  });
});

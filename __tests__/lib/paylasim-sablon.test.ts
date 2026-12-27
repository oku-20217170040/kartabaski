/** @jest-environment node */
import { existsSync } from 'node:fs';
import path from 'node:path';
import { planla } from '@/lib/paylasim/plan';
import { SOSYAL_SABLONLAR, KIS, sablonKisa, sablonMetni, sablonSec, sablonTelegram, type SosyalSablon } from '@/lib/paylasim/sablon';
import { PLATFORMLAR, VARSAYILAN_AYAR, type Paylasim } from '@/lib/paylasim/types';
import { TEMPLATES } from '@/lib/tasarim/sablonlar';
import { trTime } from '@/lib/tr-time';

const t = (id: string, grup: string): SosyalSablon => ({ id, ad: id.toUpperCase(), grup, slug: grup.toLowerCase() });
const list = [t('k1', KIS), t('k2', KIS), t('a1', 'Anneler'), t('a2', 'Anneler'), t('b1', 'Babalar')];
const NOW = trTime('2026-11-29', 12);
const SUMMER = trTime('2026-07-10', 12);
const ayar = { ...VARSAYILAN_AYAR, kinds: { karusel: true, hikaye: true, sablon: true, video: true } };
const base = { products: [], items: [] as Paylasim[], ayar, imageUsedAt: {}, white: {}, now: NOW, templates: list };
const item = (over: Partial<Paylasim>): Paylasim => ({
  key: 's|eski', kind: 'sablon', productId: 'a1', color: '', imageIds: ['sosyal/a1.jpg'], at: NOW, status: 'bekliyor', caption: '', targets: {}, createdAt: 1, ...over,
});

describe('paylaşım listesi', () => {
  it('her satırın şablonu ve görseli var', () => {
    const known = new Map(TEMPLATES.map((x) => [x.id, x]));
    for (const s of SOSYAL_SABLONLAR) {
      expect(known.get(s.id)).toMatchObject({ ad: s.ad, grup: s.grup });
      expect(existsSync(path.join(process.cwd(), 'public', 'sosyal', `${s.id}.jpg`))).toBe(true);
    }
    expect(new Set(SOSYAL_SABLONLAR.map((s) => s.id)).size).toBe(SOSYAL_SABLONLAR.length);
    expect(SOSYAL_SABLONLAR.length).toBeGreaterThan(60);
  });
});

describe('sablonSec', () => {
  it('kışta kış şablonuyla başlar, aynı başlığı art arda vermez', () => {
    expect(sablonSec(list, {}, NOW)?.id).toBe('k1');
    expect(sablonSec(list, { k1: 1 }, NOW, 'k1')?.grup).not.toBe(KIS);
  });
  it('kış dışında kış şablonu paylaşılmaz', () => {
    expect(sablonSec(list, {}, SUMMER)?.id).toBe('a1');
    expect(sablonSec(list.slice(0, 2), {}, SUMMER)).toBeNull();
  });
  it('hepsi paylaşıldıysa en eskisine döner', () => {
    expect(sablonSec(list, { k1: 50, k2: 40, a1: 10, a2: 30, b1: 20 }, NOW)?.id).toBe('a1');
  });
});

describe('planla: şablon paylaşımı', () => {
  it('varsayılan ayarda sıra oluşmaz', () => {
    expect(planla({ ...base, ayar: VARSAYILAN_AYAR }).create).toEqual([]);
  });
  it('günde bir, farklı şablon koyar', () => {
    const r = planla(base).create;
    expect(r.map((p) => p.key)).toEqual(['s|2026-11-29 16:00', 's|2026-11-30 16:00', 's|2026-12-01 16:00']);
    expect(new Set(r.map((p) => p.productId)).size).toBe(3);
    expect(r[0]).toMatchObject({ kind: 'sablon', productId: 'k1', imageIds: ['sosyal/k1.jpg'], at: trTime('2026-11-29', 16) });
  });
  it('dolu saate ikinci paylaşım koymaz, paylaşılmışı yinelemez', () => {
    const r = planla({ ...base, items: [item({ key: 's|2026-11-29 16:00', productId: 'k1', at: trTime('2026-11-29', 16) })] }).create;
    expect(r.map((p) => p.key)).toEqual(['s|2026-11-30 16:00', 's|2026-12-01 16:00']);
    expect(r.map((p) => p.productId)).not.toContain('k1');
  });
  it('listeden çıkan şablonun bekleyeni kaldırılır; liste yoksa dokunulmaz', () => {
    const gone = item({ productId: 'yok', at: trTime('2026-11-29', 16) });
    expect(planla({ ...base, items: [gone] }).remove).toEqual(['s|eski']);
    expect(planla({ ...base, templates: [], items: [gone] }).remove).toEqual([]);
  });
  it('günü geçen paylaşım iptal edilir', () => {
    expect(planla({ ...base, items: [item({ at: trTime('2026-11-28', 16) })] }).cancel).toEqual(['s|eski']);
  });
});

describe('metinler', () => {
  const s = list[2];
  it('bağlantı ve telefon bulunur, sınır aşılmaz', () => {
    expect(sablonMetni(s)).toContain('/sablonlar/anneler');
    expect(sablonMetni(s)).toContain('WhatsApp');
    expect(sablonKisa(s, 500).length).toBeLessThanOrEqual(500);
    expect(sablonTelegram(t('x<', 'Anneler'))).toContain('X&lt;');
  });
  it('TikTok ve hikâye platformu yok', () => {
    expect(PLATFORMLAR.sablon).not.toContain('tiktok');
  });
});

import { DECORATED, STYLES, styleLayers } from '@/lib/vitrin-stil';
import { LayerSchema } from '@/lib/tasarim/model';
import { isKnownFont } from '@/lib/tasarim/yazi-tipleri';
import { handoffSide, parseHandoff } from '@/lib/tasarim/devir';
import { yilbasiSatiri } from '@/lib/yilbasi-satiri';
import { trTime } from '@/lib/tr-time';

describe('vitrin stilleri', () => {
  it('yazı tipleri katalogda var', () => {
    for (const d of DECORATED) expect(isKnownFont(STYLES[d].font)).toBe(true);
  });

  it('katmanlar geçerli, yazı en fazla üç satır', () => {
    for (const d of DECORATED) {
      const layers = styleLayers(d, 'İyi ki doğdun canım annem nice yıllara', 2027);
      for (const l of layers) expect(LayerSchema.safeParse(l).success).toBe(true);
      const words = layers[0] as { text: string; font: string };
      expect(words.text.split('\n').length).toBeLessThanOrEqual(3);
      expect(words.font).toBe(STYLES[d].font);
      expect(layers.length).toBeGreaterThan(3);
    }
  });

  it('boş yazıda katman yok; yılbaşı stili yılı yazar', () => {
    expect(styleLayers('kalp', '  ', 2027)).toEqual([]);
    expect(styleLayers('yilbasi', 'Ece', 2027).some((l) => l.kind === 'text' && l.text === '2027')).toBe(true);
  });

  it('süslü stil tasarım ekranına katman olarak geçer; fotoğraflıysa geçmez', () => {
    const now = Date.now();
    const raw = (over: object) => JSON.stringify({ slug: 'a', text: 'Ece', font: 'duz', style: 'kalp', year: 2027, at: now, ...over });
    const side = handoffSide(parseHandoff(raw({}), 'a', now)!);
    expect(side.layers?.length).toBeGreaterThan(1);
    expect(parseHandoff(raw({ photo: 'f-1' }), 'a', now)!.style).toBeUndefined();
    expect(parseHandoff(raw({ style: 'yok' }), 'a', now)!.style).toBeUndefined();
  });
});

describe('yılbaşı satırı', () => {
  it('yalnız kasım ve aralıkta görünür', () => {
    expect(yilbasiSatiri(trTime('2026-10-31', 12))).toBeNull();
    expect(yilbasiSatiri(trTime('2027-01-01', 1))).toBeNull();
    expect(yilbasiSatiri(trTime('2026-11-29', 12))).toEqual({ note: 'Sipariş için öneri: 18 Aralık', year: 2027 });
  });
  it('tarih geçince ve başka yılda öneri tarihi yazılmaz', () => {
    expect(yilbasiSatiri(trTime('2026-12-18', 23))!.note).toContain('18 Aralık');
    expect(yilbasiSatiri(trTime('2026-12-19', 1))!.note).not.toContain('Aralık');
    expect(yilbasiSatiri(trTime('2027-11-10', 12))!.note).not.toContain('Aralık');
  });
});

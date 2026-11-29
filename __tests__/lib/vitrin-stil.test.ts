import { DECORATED, STYLES, styleLayers } from '@/lib/vitrin-stil';
import { LayerSchema } from '@/lib/tasarim/model';
import { isKnownFont } from '@/lib/tasarim/yazi-tipleri';
import { handoffSide, parseHandoff } from '@/lib/tasarim/devir';
import { kisMevsimi } from '@/lib/kis-satiri';
import { trTime } from '@/lib/tr-time';

describe('vitrin stilleri', () => {
  it('yazı tipleri katalogda var', () => {
    for (const d of DECORATED) expect(isKnownFont(STYLES[d].font)).toBe(true);
  });

  it('katmanlar geçerli, yazı en fazla üç satır', () => {
    for (const d of DECORATED) {
      const layers = styleLayers(d, 'İyi ki doğdun canım annem nice yıllara');
      for (const l of layers) expect(LayerSchema.safeParse(l).success).toBe(true);
      const words = layers[0] as { text: string; font: string };
      expect(words.text.split('\n').length).toBeLessThanOrEqual(3);
      expect(words.font).toBe(STYLES[d].font);
      expect(layers.length).toBeGreaterThan(3);
    }
  });

  it('boş yazıda katman yok', () => {
    expect(styleLayers('kalp', '  ')).toEqual([]);
    expect(styleLayers('kis', 'Ece').filter((l) => l.kind === 'text')).toHaveLength(1);
  });

  it('süslü stil tasarım ekranına katman olarak geçer; fotoğraflıysa geçmez', () => {
    const now = Date.now();
    const raw = (over: object) => JSON.stringify({ slug: 'a', text: 'Ece', font: 'duz', style: 'kalp', at: now, ...over });
    const side = handoffSide(parseHandoff(raw({}), 'a', now)!);
    expect(side.layers?.length).toBeGreaterThan(1);
    expect(parseHandoff(raw({ photo: 'f-1' }), 'a', now)!.style).toBeUndefined();
    expect(parseHandoff(raw({ style: 'yok' }), 'a', now)!.style).toBeUndefined();
  });
});

describe('kış satırı', () => {
  it('kasımdan şubat sonuna kadar görünür', () => {
    expect(kisMevsimi(trTime('2026-10-31', 12))).toBe(false);
    expect(kisMevsimi(trTime('2026-11-01', 1))).toBe(true);
    expect(kisMevsimi(trTime('2027-02-28', 23))).toBe(true);
    expect(kisMevsimi(trTime('2027-03-01', 1))).toBe(false);
  });
});

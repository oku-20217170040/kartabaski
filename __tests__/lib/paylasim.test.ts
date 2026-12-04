import { parseShare, SHARE_TOKEN_RE } from '@/lib/paylasim-turleri';
import { textLayer } from '@/lib/tasarim/model';

const text = textLayer({ text: 'Merhaba' });

describe('parseShare', () => {
  it('geçerli tasarımı kabul eder, tek yüzlüde arka yüzü boşaltır', () => {
    const s = parseShare({ slug: 'luks-kupa', color: 'sarı', twoSided: false, front: { layers: [text], photoCount: 0 }, back: { layers: [text], photoCount: 2 } });
    expect(s?.slug).toBe('luks-kupa');
    expect(s?.back).toEqual({ layers: [], photoCount: 0 });
  });
  it('boş tasarımı, bozuk adı ve fazla fotoğrafı reddeder', () => {
    expect(parseShare({ slug: 'luks-kupa', front: { layers: [] } })).toBeNull();
    expect(parseShare({ slug: '../x', front: { layers: [text] } })).toBeNull();
    expect(parseShare({ slug: 'a', twoSided: true, front: { layers: [text], photoCount: 5 }, back: { layers: [], photoCount: 5 } })).toBeNull();
  });
  it('paylaşım kodu 24 onaltılık karakterdir', () => {
    expect(SHARE_TOKEN_RE.test('a'.repeat(24))).toBe(true);
    expect(SHARE_TOKEN_RE.test('a'.repeat(32))).toBe(false);
  });
});

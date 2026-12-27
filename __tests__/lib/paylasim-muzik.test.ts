import { otoParcalar, telifliMi } from '@/lib/paylasim/muzik';
import { TRACKS } from '@/lib/video/muzikler';
import { TREND_TRACKS } from '@/lib/video/trend-muzikler';
import { ILAHILER, ilahiTrackId } from '@/lib/video/ilahiler';

const kendi = { id: 'kendi-1', ad: 'Benim', tur: 'kendi' as const, sure: 60, url: 'x' };

describe('havuz müziği', () => {
  it('yalnız sitedeki CC0 parçalar telifsizdir', () => {
    expect(telifliMi(TRACKS[0].id)).toBe(false);
    expect(telifliMi(TREND_TRACKS[0].id)).toBe(true);
    expect(telifliMi('kendi-1')).toBe(true);
  });
  it('otomatik seçim telifli olanı da içerir, ilahi ve dini sesi içermez, kapalıyı atlar', () => {
    const ids = otoParcalar([kendi], [TRACKS[0].id]).map((t) => t.id);
    expect(ids).toContain('kendi-1');
    expect(ids).toContain(TREND_TRACKS[0].id);
    expect(ids).not.toContain(TRACKS[0].id);
    for (const i of ILAHILER) expect(ids).not.toContain(ilahiTrackId(i.id));
    expect(otoParcalar([], []).some((t) => t.tur === 'manevi' || t.tur === 'tabiat')).toBe(false);
  });
  it('havaya göre ayırır; hepsi kapalıysa boş döner', () => {
    expect(otoParcalar([], [], 'sakin').every((t) => t.tur !== 'enerjik')).toBe(true);
    expect(otoParcalar([], otoParcalar([], []).map((t) => t.id))).toEqual([]);
  });
});

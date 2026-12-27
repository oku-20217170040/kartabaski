import { SESSIZ_SINIR, saglikUyarisi } from '@/lib/paylasim/saglik';
import type { Ayar, Paylasim } from '@/lib/paylasim/types';
import { gonderilebilir, hataDurumu } from '@/lib/paylasim/hedef';
import { saatHatasi } from '@/lib/paylasim/zaman';
import { trTime, trDayKey } from '@/lib/tr-time';

const ayar = { mode: 'canli', paused: false, kinds: { karusel: true, hikaye: true, sablon: false, video: true } } as unknown as Ayar;
const now = trTime('2027-01-10', 12, 0);
const eski = now - SESSIZ_SINIR - 3600000;

it('canlıda bir günden uzun sessizlikte uyarır', () => {
  expect(saglikUyarisi({ ayar, now, sonYayin: eski })).toContain('27 saattir');
});
it('yeni yayın, önizleme, duraklatma, aynı gün ve gece: uyarı yok', () => {
  expect(saglikUyarisi({ ayar, now, sonYayin: now - 3600000 })).toBeNull();
  expect(saglikUyarisi({ ayar: { ...ayar, mode: 'onizleme' }, now, sonYayin: eski })).toBeNull();
  expect(saglikUyarisi({ ayar: { ...ayar, paused: true }, now, sonYayin: eski })).toBeNull();
  expect(saglikUyarisi({ ayar, now, sonYayin: eski, uyariGunu: trDayKey(now) })).toBeNull();
  expect(saglikUyarisi({ ayar, now: trTime('2027-01-10', 3, 0), sonYayin: eski })).toBeNull();
});

describe('gönderim hedefi', () => {
  it('yanıtsız kalan gönderim yeniden denenmez, taslak sınırı hata sayılmaz', () => {
    expect(hataDurumu('The operation was aborted due to timeout')).toBe('belirsiz');
    expect(hataDurumu('Karusel yayını: This operation was aborted')).toBe('belirsiz');
    expect(hataDurumu('fetch failed')).toBe('belirsiz');
    expect(hataDurumu('spam_risk_too_many_pending_share: limit')).toBe('atlandi');
    expect(hataDurumu('Invalid parameter (kod 100)')).toBe('hata');
    expect(hataDurumu('Instagram medyayı zamanında işleyemedi')).toBe('hata');
  });
  it('gönderilecek kanalı kalmayan paylaşım sıraya alınmaz', () => {
    const item = { targets: { instagram: { status: 'tamam', attempts: 1 }, facebook: { status: 'belirsiz', attempts: 1 } } } as unknown as Paylasim;
    expect(gonderilebilir(item, ['instagram', 'facebook'])).toBe(false);
    expect(gonderilebilir(item, ['instagram', 'threads'])).toBe(true);
  });
  it('23:30 sonrasına saat verilemez', () => {
    const t = trTime('2027-01-09', 12, 0);
    expect(saatHatasi(trTime('2027-01-10', 23, 30), t)).toBeNull();
    expect(saatHatasi(trTime('2027-01-10', 23, 45), t)).not.toBeNull();
  });
});

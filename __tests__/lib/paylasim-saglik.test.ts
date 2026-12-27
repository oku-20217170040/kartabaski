import { SESSIZ_SINIR, saglikUyarisi } from '@/lib/paylasim/saglik';
import type { Ayar } from '@/lib/paylasim/types';
import { trTime, trDayKey } from '@/lib/tr-time';

const ayar = { mode: 'canli', paused: false, kinds: { karusel: true, hikaye: true, sablon: false } } as unknown as Ayar;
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

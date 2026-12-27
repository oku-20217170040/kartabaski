// Havuz videolarının müziği (saf, testli): hangi parçalar otomatik seçilebilir, hangisi telifli.
import { TRACKS, type Track } from '../video/muzikler';
import { TREND_TRACKS } from '../video/trend-muzikler';

export interface HavuzMuzik { id: string; ad: string; telifli: boolean }
export type Hava = '' | 'sakin' | 'hareketli';

/** Sitedeki CC0 parçalar dışındaki her ses (yüklenen, telefondan, popüler şarkı) telifli sayılır. */
export const telifliMi = (id: string) => !TRACKS.some((t) => t.id === id);

const sakinMi = (t: Track) => t.tur === 'sakin' || t.tur === 'duygusal' || (t.tur !== 'enerjik' && (t.bpm ?? 120) <= 95);

/**
 * Otomatik seçimin havuzu: CC0 parçalar, yöneticinin yükledikleri ve popüler şarkılar.
 * İlahiler ve dini sesler kendiliğinden seçilmez (şaka kupasında ilahi çalmasın); elle seçilebilir.
 */
export function otoParcalar(kendi: Track[], kapali: string[], hava: Hava = ''): Track[] {
  const acik = [...TRACKS.filter((t) => t.tur !== 'manevi' && t.tur !== 'tabiat'), ...kendi, ...TREND_TRACKS]
    .filter((t) => !kapali.includes(t.id));
  if (!hava) return acik;
  const uygun = acik.filter((t) => sakinMi(t) === (hava === 'sakin'));
  return uygun.length ? uygun : acik;
}

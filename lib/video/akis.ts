// Telefonda taslak seçme akışı: her karesi oynatılan hazır bir videodur, parmakla kaydırılır (saf, testli).
import { AKIS, TURLER, wearSoz } from './dini';
import { DUYGULAR, HIKAYELER, SARKILAR, karisik, wearHikaye } from './hikayeler';
import { Hava, ILAHILER, Ilahi, ilahiPlan, ilahiPlanId, nakaratAt } from './ilahiler';
import { TREND_SARKILAR, TrendSarki, TrendStil, trendAlt, trendPlan, trendPlanId } from './trend-muzikler';
import { isLocalTrack } from './kayitli';
import type { Plan } from './model';
import { TEMPLATES, TEMPLATE_GROUPS, TemplateGroup, VideoTemplate, applyTemplate, inGroup } from './sablonlar';

export type AkisGrubu = 'size' | 'trend' | 'hikaye' | 'ilahi' | 'soz' | 'kendi' | Exclude<TemplateGroup, 'dini'>;
export interface AkisKaresi {
  id: string; label: string; alt: string;
  /** İlahi taslağında şarkı: havası karenin üstünden değişir. */
  ilahi?: Ilahi;
  /** Trend müzik taslağında şarkı: stili karenin üstünden değişir. */
  trend?: TrendSarki;
  /** `now`: ad, boyut ve filigran buradan taşınır. */
  plan: (now: Plan, mode?: Hava | TrendStil) => Plan;
}

const { dini: _dini, ...REST } = TEMPLATE_GROUPS;
export const AKIS_GRUPLARI: Record<Exclude<AkisGrubu, 'kendi'>, string> = { size: 'Size özel', trend: 'Trend Müzikler', hikaye: 'Hikâyeler', ilahi: 'İlahiler', soz: 'Ayet, dua, söz', ...REST };

export const ilahiAlt = (s: Ilahi) => `${s.kim} · nakarat ${nakaratAt(s)}`;
/** Cihazdan eklenen ses taslak değişince de kalır. */
const own = (now: Plan) => isLocalTrack(now.music.id);
const withSound = (p: Plan, now: Plan): Plan => (own(now) ? { ...p, music: now.music } : p);
const ilahiKaresi = (s: Ilahi): AkisKaresi => ({
  id: `ilahi-${s.id}`, label: s.ad, alt: ilahiAlt(s), ilahi: s,
  plan: (now, mode) => {
    const hava: Hava = mode === 'sakin' || mode === 'ritimli' ? mode : s.hava;
    return applyTemplate({ id: ilahiPlanId(s.id, hava), label: s.ad, plan: ilahiPlan(s, hava) }, now, own(now));
  },
});
const trendKaresi = (s: TrendSarki): AkisKaresi => ({
  id: `trend-${s.id}`, label: s.ad, alt: trendAlt(s), trend: s,
  plan: (now, mode) => {
    const stil: TrendStil = mode === 'viral' || mode === 'estetik' ? mode : s.stil;
    return applyTemplate({ id: trendPlanId(s.id, stil), label: s.ad, plan: trendPlan(s, stil) }, now, own(now));
  },
});
const sablonKaresi = (t: VideoTemplate, alt = 'Hazır taslak'): AkisKaresi => ({ id: t.id, label: t.label, alt, plan: (now) => applyTemplate(t, now, own(now)) });

/** "Size özel"de tasarımdan kurulan videoların sayısı. */
export const OTO_SAYISI = 3;
/** Karışık vitrin: her türden birer ikişer örnek. */
const KARISIK = ['kar-ta', 'orkestra', 'agir-cekim', 'renk-gecidi', 'kahve-molasi', 'surpriz', 'uzay-yolculugu', 'sevgiliye'];

/** `auto(n)`: tasarımın kendisinden kurulan n. video. */
export function akisKareleri(grup: AkisGrubu, saved: VideoTemplate[], auto: (n: number, now: Plan) => Plan): AkisKaresi[] {
  if (grup === 'trend') return TREND_SARKILAR.map(trendKaresi);
  if (grup === 'ilahi') return ILAHILER.map(ilahiKaresi);
  if (grup === 'hikaye') return karisik(HIKAYELER).map((h) => ({ id: h.id, label: h.ad, alt: `${DUYGULAR[h.duygu]} · şarkı: ${SARKILAR[h.sarki].ad}, ${SARKILAR[h.sarki].kim}`, plan: (now) => withSound(wearHikaye(now, h), now) }));
  if (grup === 'soz') return AKIS.map((s) => ({ id: `soz-${s.id}`, label: s.hook, alt: [TURLER[s.tur], s.kaynak].filter(Boolean).join(' · '), plan: (now) => withSound(wearSoz(now, s), now) }));
  if (grup === 'kendi') return saved.map((t) => sablonKaresi(t, 'Sizin kaydettiğiniz'));
  if (grup !== 'size') return TEMPLATES.filter((t) => inGroup(t.id, grup)).map((t) => sablonKaresi(t));
  const mixed = KARISIK.flatMap((id, i) => [...TEMPLATES.filter((t) => t.id === id).map((t) => sablonKaresi(t)), ...ILAHILER.slice(i, i + 1).map(ilahiKaresi)]);
  return [
    ...Array.from({ length: OTO_SAYISI }, (_, n): AkisKaresi => ({ id: `oto-${n}`, label: 'Tasarımınıza göre', alt: `Yazı, renk ve müzik kupadan seçildi (${n + 1}/${OTO_SAYISI})`, plan: (now) => withSound(auto(n, now), now) })),
    ...mixed,
  ];
}

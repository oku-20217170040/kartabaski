// Motivasyon: emek ve karşılığı. "İnsan için ancak çalıştığının karşılığı vardır" (Necm, 39) ve atasözleri.
import { C, Template, e, group, k, t } from './araclar';
import { odul, yanCizim } from './kalip';
import { barlar } from './kalip2';

const cav = (color: string) => ({ font: 'caveat', color, bold: true });
const pac = (color: string) => ({ font: 'pacifico', color });

export const emek: Template[] = group('Motivasyon', 'mtv2', [
  { ad: 'Çalıştığının karşılığı', etiket: 'necm ayet emek çalışmak', make: () => [
    t('وَأَنْ لَيْسَ لِلْإِنْسَانِ إِلَّا مَا سَعَىٰ', 'amiri', 0.5, 0.29, 0.17, C.lacivert, { mw: 0.84 }),
    k('line', 0.5, 0.47, 0.02, C.altin, 12),
    t('İnsan için ancak\nçalıştığının karşılığı vardır.', 'cormorant-garamond', 0.5, 0.67, 0.11, C.siyah, { bold: true, mw: 0.86 }),
    t('Necm, 39', 'marcellus', 0.5, 0.91, 0.06, C.gri),
  ] },
  { ad: 'Ancak çalıştığın kadar', etiket: 'necm emek çalışmak büyük yazı', make: () => [
    t('İNSAN', 'anton', 0.5, 0.17, 0.2, C.siyah),
    t('ancak çalıştığının', 'caveat-brush', 0.5, 0.42, 0.17, C.turuncu, { mw: 0.9 }),
    t('KARŞILIĞINI ALIR', 'anton', 0.5, 0.68, 0.17, C.siyah, { mw: 0.9 }),
    t('Necm, 39', 'montserrat', 0.5, 0.9, 0.06, C.gri, { bold: true }),
  ] },
  { ad: 'Emeğin karşılığı', etiket: 'emek koşmak çalışmak', make: () => yanCizim('person-running', [
    ['çalış', cav(C.gri), 0.16], ['EMEĞİN', { font: 'bebas-neue', color: C.turuncu }, 0.28], ['karşılığı var', pac(C.lacivert), 0.15],
  ]) },
  { ad: 'Emek ve sonuç', etiket: 'grafik emek sabır bahane', make: () => barlar('EMEK = SONUÇ', [['Emek', 95, C.turuncu], ['Sabır', 85, C.mavi], ['Bahane', 4, C.kirmizi], ['Sonuç', 96, C.yesil]], 'oswald') },
  { ad: 'Damlaya damlaya', etiket: 'atasözü sabır birikim', make: () => [
    e('droplet', 0.16, 0.5, 0.42),
    t('Damlaya damlaya', 'pacifico', 0.62, 0.36, 0.16, C.gok, { mw: 0.62 }),
    t('göl olur', 'caveat-brush', 0.62, 0.66, 0.24, C.lacivert, { mw: 0.6 }),
  ] },
  { ad: 'Emek olmadan yemek olmaz', etiket: 'atasözü emek', make: () => [
    e('bread', 0.17, 0.5, 0.4, -8),
    t('EMEK', 'archivo-black', 0.64, 0.2, 0.17, C.kahve, { mw: 0.6 }),
    t('olmadan', 'caveat', 0.64, 0.42, 0.14, C.gri, { bold: true, mw: 0.6 }),
    t('YEMEK', 'archivo-black', 0.64, 0.64, 0.17, C.turuncu, { mw: 0.6 }),
    t('olmaz', 'caveat', 0.64, 0.86, 0.14, C.gri, { bold: true, mw: 0.6 }),
  ] },
  { ad: 'Ne ekersen onu biçersin', etiket: 'atasözü ekmek biçmek', make: () => yanCizim('seedling', [
    ['ne ekersen', cav(C.koyu), 0.17], ['ONU', { font: 'anton', color: C.yesil }, 0.26], ['biçersin', pac(C.koyu), 0.18],
  ]) },
  { ad: 'Çalışan kazanır', etiket: 'ödül emek isim', ornek: ['Elif'], make: () => odul('EMEĞİN ÖDÜLÜ', '{ad}', 'çalışarak kazanana', C.altin, 'trophy') },
  { ad: 'Emeğin boşa gitmez', etiket: 'emek umut çalışmak', make: () => [
    e('hammer-and-wrench', 0.17, 0.5, 0.4, -8),
    t('Emeğin', 'great-vibes', 0.64, 0.34, 0.22, C.turuncu, { mw: 0.6 }),
    t('BOŞA GİTMEZ', 'oswald', 0.64, 0.64, 0.14, C.siyah, { bold: true, mw: 0.6 }),
  ] },
]);

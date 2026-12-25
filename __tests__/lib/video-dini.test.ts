import { PlanSchema, isArabic, maxText } from '@/lib/video/model';
import { AKIS, BASLIKLAR, DINI_IDS, DURUMLAR, GORUNUMLER, KONULAR, SOZLER, SOZ_LIMITS, TURLER, applySoz, autoDini, dressSoz, fitsDay, isDini, looksFor, sozCaption, sozIn, sozOf, sozSearch, wearSoz } from '@/lib/video/dini';
import { TAKVIM, upcoming } from '@/lib/video/dini-gunler';
import { TEMPLATES, applyTemplate, surprise } from '@/lib/video/sablonlar';
import { autoPlan, occasionOf } from '@/lib/video/oto';
import { timeline } from '@/lib/video/zaman';
import { MAX_CAPTION } from '@/lib/video/kayitli';
import { TRACKS } from '@/lib/video/muzikler';
import { isPhoto } from '@/lib/video/model';
import { existsSync } from 'fs';
import { SITE_URL } from '@/lib/site';
import { createHash } from 'crypto';

const normal = TEMPLATES.find((t) => !isDini(t.plan))!.plan;
const at = (iso: string) => Date.parse(`${iso}T09:00:00Z`);

describe('dini sözler', () => {
  it('geniş bir içerik tabanı; kimlikler tek', () => {
    expect(SOZLER.length).toBeGreaterThanOrEqual(200);
    expect(new Set(SOZLER.map((s) => s.id)).size).toBe(SOZLER.length);
    Object.keys(KONULAR).forEach((k) => expect([k, SOZLER.filter((s) => s.konu === k).length >= 3]).toEqual([k, true]));
  });
  it.each(SOZLER.map((s) => [s.id, s] as const))('%s kaynaklı, sığar ve geçerli kurgu olur', (_, s) => {
    expect(KONULAR[s.konu]).toBeDefined();
    expect(TURLER[s.tur]).toBeDefined();
    expect(s.hook.length).toBeLessThanOrEqual(SOZ_LIMITS.hook);
    expect(s.satir.length).toBeGreaterThan(0);
    s.satir.forEach((l) => { expect(l.length).toBeLessThanOrEqual(SOZ_LIMITS.satir); expect(isArabic(l)).toBe(false); });
    // Ayet ve hadis kaynaksız yayınlanamaz; ayetin yeri sûre:ayet olarak yazılıdır.
    if (s.tur === 'ayet' || s.tur === 'hadis') expect(s.kaynak).toBeTruthy();
    if (s.tur === 'ayet') { expect(s.kaynak).toMatch(/sûresi/); expect(s.no).toMatch(/^\d{1,3}:\d{1,3}(-\d{1,3})?$/); }
    if (s.kaynak) expect(s.kaynak.length).toBeLessThanOrEqual(SOZ_LIMITS.kaynak);
    if (s.ar) { expect(isArabic(s.ar)).toBe(true); expect(s.ar.length).toBeLessThanOrEqual(maxText(s.ar)); }
    s.gun?.forEach((g) => expect([...Object.keys(DURUMLAR), ...TAKVIM.map((t) => t.gun), 'cuma', 'kandil', 'bayram']).toContain(g));
    for (const g of looksFor(s)) {
      const plan = dressSoz(g, s);
      expect(PlanSchema.safeParse(plan).error).toBeUndefined();
      // Her sahne okunacak kadar kalır.
      timeline(plan, null).slice(1).forEach((x) => expect(x.to - x.from).toBeGreaterThan(1.6));
      expect(sozIn(plan)).toBe(s);
    }
    expect(looksFor(s).length).toBeGreaterThan(0);
    expect(sozCaption(s, SITE_URL).length).toBeLessThanOrEqual(MAX_CAPTION);
  });
  it('yılbaşı içeriği ve satış baskısı yok', () => {
    expect(JSON.stringify([SOZLER, GORUNUMLER]).toLocaleLowerCase('tr')).not.toMatch(/yılbaşı|yeni yıl|noel|indirim|kampanya|sipariş ver/);
  });
  it('Arapça metinler kaynaktan kesildiği gibidir', () => {
    // Mushaf metniyle karşılaştırıldıktan sonra kilitlendi (Aralık 2026). Yeni söz eklenince yeniden karşılaştırın, sonra özeti yenileyin.
    const text = SOZLER.filter((s) => s.ar).map((s) => `${s.id}|${s.ar}`).sort().join('\n');
    expect(createHash('sha256').update(text).digest('hex').slice(0, 16)).toBe('0546fc89dd12821b');
  });
  it('ayet, hadis ve taziye metnine satış çağrısı girmez', () => {
    const sold = SOZLER.filter((s) => /kupa/.test(sozCaption(s, SITE_URL)));
    expect(sold.length).toBeGreaterThan(0);
    sold.forEach((s) => expect(['ayet', 'hadis'].includes(s.tur) && s.konu !== 'hediye' || s.konu === 'sifa' || Boolean(s.gun?.includes('taziye'))).toBe(false));
  });
  it('hayattan sahneler ayet ya da hadis gibi görünmez', () => {
    const daily = SOZLER.filter((s) => s.tur === 'gunluk');
    expect(daily.length).toBeGreaterThanOrEqual(50);
    daily.forEach((s) => {
      expect(s).toMatchObject({ konu: 'hayat' }); expect(s.kaynak).toBeUndefined(); expect(s.ar).toBeUndefined();
      expect(looksFor(s).every((g) => g.gunluk)).toBe(true);
    });
    SOZLER.filter((s) => s.tur !== 'gunluk').forEach((s) => expect(looksFor(s).some((g) => g.gunluk)).toBe(false));
  });
  it('açılış yazıları birbirini tekrar etmez', () => {
    const hooks = SOZLER.map((s) => s.hook);
    expect(hooks.filter((h, i) => hooks.indexOf(h) !== i)).toEqual([]);
  });
  it('arama Türkçe harfe takılmaz', () => {
    expect(sozSearch('SABIR').length).toBeGreaterThan(0);
    expect(sozSearch('insirah').length).toBeGreaterThan(0);
    expect(sozSearch('tirmizi').length).toBe(sozSearch('Tirmizî').length);
    expect(sozSearch('zzzz')).toEqual([]);
  });
  it('her durum ve her mübarek gün için söz var', () => {
    [...Object.keys(DURUMLAR), ...TAKVIM.map((g) => g.gun), 'cuma'].forEach((g) => expect([g, SOZLER.some((s) => fitsDay(s, g))]).toEqual([g, true]));
  });
});

describe('dini görünümler', () => {
  it('sarsıntısız, flaşsız, imzasız; kendi sözüyle gelir', () => {
    GORUNUMLER.forEach((g) => {
      const { plan } = TEMPLATES.find((t) => t.id === g.id)!;
      expect(sozOf(g.soz)).not.toBeNull();
      expect(plan).toMatchObject({ sign: false, effects: { shake: false, flash: false, zoom: false }, music: { sfx: false }, soz: g.soz });
    });
  });
  it('her görünümün müziği ve fotoğrafı vardır; akışta görünen kare seçilince gelir', () => {
    GORUNUMLER.forEach((g) => {
      expect([g.id, TRACKS.some((t) => t.id === g.music && existsSync(`public${t.url}`))]).toEqual([g.id, true]);
      if (isPhoto(g.bg[0])) expect([g.id, existsSync(`public/video-zemin/${g.bg[0].slice(2)}.webp`)]).toEqual([g.id, true]);
    });
    expect(AKIS.length).toBe(SOZLER.length);
    BASLIKLAR.forEach((b) => expect([b.id, SOZLER.filter(b.uyar).length >= 12]).toEqual([b.id, true]));
    AKIS.forEach((s) => { const a = wearSoz(normal, s); expect(a.template).toBe(wearSoz(a, s).template); expect(sozIn(a)).toBe(s); });
  });
  it('ayet hayattan görünümüne, hayattan sahne ayet görünümüne geçmez', () => {
    const daily = TEMPLATES.find((t) => t.id === 'hal-iftar')!; const verse = applySoz(normal, sozOf('insirah')!);
    expect(applyTemplate(daily, verse).soz).toBe('hal-iftara-uc');
    expect(looksFor(sozOf('insirah')!).map((g) => g.id)).toContain(applySoz(daily.plan, sozOf('insirah')!).template);
  });
  it('görünüm değişince söz, söz değişince görünüm kalır', () => {
    const soz = sozOf('dua-edin')!; const now = { ...applySoz(normal, soz), name: 'Ece', ratio: '1:1' as const };
    expect(isDini(now)).toBe(true);
    const other = applyTemplate(TEMPLATES.find((t) => t.id === 'din-cini')!, now);
    expect(other).toMatchObject({ template: 'din-cini', soz: 'dua-edin', name: 'Ece', ratio: '1:1' });
    expect(sozIn(other)).toBe(soz);
    expect(applySoz({ ...other, ink: '#101010' }, sozOf('insirah')!)).toMatchObject({ template: 'din-cini', soz: 'insirah', ink: '#101010' });
    expect(applyTemplate(TEMPLATES.find((t) => t.plan === normal)!, other).soz).toBeUndefined();
  });
  it('dini görünümden dönünce öteki şablonun imzası açık kalır', () => {
    const dini = TEMPLATES.find((t) => isDini(t.plan))!;
    expect(applyTemplate(TEMPLATES.find((t) => t.plan === normal)!, dini.plan).sign).toBe(true);
  });
  it('kaydedilmiş dini şablon da dinidir; söz değişince görünümü kalır', () => {
    const own = { ...applySoz(normal, sozOf('insirah')!), template: 'kendi-1', ink: '#101010' };
    expect(isDini(own)).toBe(true);
    expect(applySoz(own, sozOf('dua-edin')!)).toMatchObject({ template: 'kendi-1', soz: 'dua-edin', ink: '#101010' });
  });
  it('sürpriz iki dünyayı karıştırmaz', () => {
    let a = normal; let b = TEMPLATES.find((t) => t.id === DINI_IDS[0])!.plan;
    for (let i = 0; i < 60; i += 1) { a = surprise(a, () => []); b = surprise(b, () => ['dancing']); expect(isDini(a)).toBe(false); expect(isDini(b)).toBe(true); expect(b.music.id).not.toBe('dancing'); }
  });
  it('elle değişen yazıda hazır paylaşım metni verilmez', () => {
    const plan = applySoz(normal, sozOf('insirah')!);
    expect(sozIn({ ...plan, scenes: plan.scenes.map((s, i) => (i ? { ...s, text: 'Başka' } : s)) })).toBeNull();
  });
});

describe('oto mod dini tasarımı anlar', () => {
  const o = (text: string) => occasionOf({ texts: [text], hasPhoto: false });
  it.each(['Hayırlı cumalar', 'بِسْمِ اللَّهِ', 'Elhamdülillah', 'Hoş geldin Ramazan', 'Allah’a emanet ol', 'Rabbim yâr ve yardımcın olsun', 'Umre hatırası', 'Ramazan-ı Şerif', 'Hayırlı Ramazanlar', 'Kur’an okuyan kızım'])('%s', (t) => expect(o(t)).toBe('dini'));
  it.each(['Kabiliyetli', 'Cumartesi kahvesi', 'Şükriye', 'Önce kahve', 'Duatepe', 'Ramazan Usta', 'Hidayet', 'Cuma', 'Hadise', 'Vicdanın kurandı'])('%s dini sayılmaz', (t) => expect(o(t)).not.toBe('dini'));
  it('konuya uyan sözü kurar', () => {
    const said = (t: string) => sozOf(autoPlan({ texts: [t], color: '#1040D0', hasPhoto: false }, normal, () => ['dancing']).soz)!;
    for (let i = 0; i < 20; i += 1) {
      expect(said('Hayırlı cumalar').konu).toBe('cuma');
      expect(said('Hoş geldin ya şehr-i Ramazan').konu).toBe('ramazan');
      expect(fitsDay(said('Kurban bayramınız mübarek olsun'), 'kurban-bayrami')).toBe(true);
    }
    expect(PlanSchema.safeParse(autoDini('', normal)).success).toBe(true);
  });
});

describe('mübarek günler', () => {
  it('tarihler sıralı ve geçerli', () => {
    TAKVIM.forEach((g, i) => { expect(Number.isNaN(Date.parse(g.bas))).toBe(false); if (g.son) expect(g.son > g.bas).toBe(true); if (i) expect(g.bas > TAKVIM[i - 1].bas).toBe(true); });
  });
  it('yaklaşan ve süren günler', () => {
    const names = (iso: string) => upcoming(at(iso)).map((g) => [g.gun, g.kalan]);
    expect(names('2026-12-25').slice(0, 3)).toEqual([['cuma', 0], ['mirac', 10], ['berat', 28]]);
    expect(names('2027-02-20')).toEqual([['ramazan', 0], ['cuma', 6], ['kadir', 13], ['ramazan-bayrami', 17]]);
    expect(names('2028-06-01').map(([g]) => g)).toEqual(['cuma']);
  });
});

import { existsSync } from 'fs';
import path from 'path';
import { buildPatch } from '@/lib/analytics-utils';
import { rankTemplates } from '@/lib/sablon-sira';
import { groupSlug, templateById, templatesIn } from '@/lib/tasarim/sablonlar';
import { PRODUCT_STRIP, SEASON, SHELVES, SHOWCASE, seasonItems, showcaseMix, templateHref } from '@/lib/vitrin-sablon';

describe('şablon vitrini', () => {
  it('her görselin şablonu ve dosyası vardır; başlık adresleri tutar', () => {
    const bad = SHOWCASE.flatMap((g) => [
      ...(g.slug === groupSlug(g.ad) ? [] : [`adres ${g.ad}`]),
      ...(g.toplam === templatesIn(g.ad).length ? [] : [`sayı ${g.ad}: ${g.toplam} yerine ${templatesIn(g.ad).length}`]),
      ...g.ornekler.flatMap((o) => {
        const t = templateById(o.id);
        const file = existsSync(path.join(process.cwd(), 'public/sablonlar', `${o.id}.webp`));
        return t && t.grup === g.ad && file ? [] : [`${g.ad} ${o.id}`];
      }),
    ]);
    expect(bad).toEqual([]);
  });

  it('her başlık tam bir rafta durur ve simgesi vardır', () => {
    expect(SHELVES.flatMap((s) => s.sluglar).sort()).toEqual(SHOWCASE.map((g) => g.slug).sort());
    const icons = require('@iconify-json/fluent-emoji-flat/icons.json').icons;
    expect(SHOWCASE.filter((g) => !icons[g.ikon]).map((g) => g.ikon)).toEqual([]);
  });

  it('kış sayfasındaki bütün şablonların görseli vardır', () => {
    for (const section of SEASON) expect(seasonItems(section).map((i) => i.id)).toEqual(section.ids);
  });

  it('ürün sayfasındaki seçkinin kupasız görseli vardır', () => {
    expect(PRODUCT_STRIP).toHaveLength(4);
    const missing = PRODUCT_STRIP.filter((i) => !existsSync(path.join(process.cwd(), 'public/sablonlar/duz', `${i.id}.webp`)));
    expect(missing.map((i) => i.id)).toEqual([]);
  });

  it('karışık seçki başlıklardan sırayla, fotoğrafsız örnek alır', () => {
    const mix = showcaseMix(['dogum-gunu', 'kis', 'yok-boyle'], 4);
    expect(mix).toHaveLength(4);
    expect(mix.every((i) => !i.foto)).toBe(true);
    expect(templateById(mix[0].id)?.grup).toBe('Doğum günü');
    expect(templateById(mix[1].id)?.grup).toBe('Kış');
    expect(templateHref('luks-kupa', mix[0].id)).toBe(`/tasarla/luks-kupa?sablon=${mix[0].id}`);
  });
});

describe('şablon ölçümü', () => {
  const ctx = { hour: 10, ua: '', ownHost: 'x', country: '', city: '' };

  it('seçim ve sepet ayrı sayılır; bozuk kimlik yazılmaz', () => {
    expect(buildPatch({ t: 'ev', vid: 'v', ev: 'tpl_pick', slug: 'kis-7' }, ctx)).toEqual({ ev: { tpl_pick: 1 }, tpl: { 'kis-7': 1 } });
    expect(buildPatch({ t: 'ev', vid: 'v', ev: 'tpl_cart', slug: 'kis-7' }, ctx)).toEqual({ ev: { tpl_cart: 1 }, tplc: { 'kis-7': 1 } });
    expect(buildPatch({ t: 'ev', vid: 'v', ev: 'tpl_pick', slug: '../x y' }, ctx)).toEqual({});
  });

  it('sepete giren öne çıkar; tek denemelik şablon popüler sayılmaz', () => {
    expect(rankTemplates({ tpl: { a: 10, b: 1, c: 2 }, tplc: { c: 3 } })).toEqual(['c', 'a']);
    expect(rankTemplates({ tpl: {}, tplc: {} })).toEqual([]);
  });
});

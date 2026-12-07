import { DEFAULT_HERO, HERO_VARIANTS, heroField, parseHero } from '@/lib/hero';
import { heroKupalar, mugVolume } from '@/lib/hero-kupalar';
import { MUG_MODELS } from '@/lib/mug3d';
import { silhouette } from '@/lib/siluet';
import { HERO_MUGS } from '@/lib/vitrin';
import type { Product } from '@/types';

const product = (title: string, extra: Record<string, unknown> = {}) =>
  ({ id: title, slug: title, title, priceMin: 200, active: true, images: ['a', 'b'], description: 'uzun açıklama', ...extra }) as unknown as Product;

describe('açılış ekranı seçimi', () => {
  it('bilinen kimlik korunur, bilinmeyen varsayılana döner', () => {
    for (const v of HERO_VARIANTS) expect(parseHero(v.id)).toBe(v.id);
    expect(parseHero(undefined)).toBe(DEFAULT_HERO);
    expect(parseHero('yok')).toBe(DEFAULT_HERO);
  });

  it('eski Latte fincanı seçeneklerde durur', () => {
    expect(HERO_VARIANTS.map((v) => v.id)).toContain('latte');
  });

  it('zemin rengi kupanın renginden, yoksa sırayla gelir', () => {
    expect(heroField(HERO_MUGS[1].color, 0).field).toBe(HERO_MUGS[1].field);
    expect(heroField('Olmayan', HERO_MUGS.length + 2).field).toBe(HERO_MUGS[2].field);
  });
});

describe('açılış ekranındaki kupalar', () => {
  const list = heroKupalar(
    [product('Sihirli Kupa'), product('Latte Fincanı'), product('Latte Fincanı — Kişiye Özel Baskı'), product('Bilinmeyen Ürün'), product('Pro Kupa', { active: false })],
    [],
  );

  it('yalnız yayındaki ve modeli olan ürünler, her model bir kez', () => {
    expect(new Set(list.map((k) => k.model)).size).toBe(list.length);
    expect(list.map((k) => k.title)).toEqual(['Latte Fincanı', 'Sihirli Kupa']);
  });

  it('küçükten büyüğe sıralanır', () => {
    const volumes = list.map((k) => mugVolume(k.model));
    expect(volumes).toEqual([...volumes].sort((a, b) => a - b));
  });

  it('sayfaya uzun alanlar gitmez', () => {
    expect(list[0].product).not.toHaveProperty('description');
    expect(list[0].product.images).toHaveLength(1);
  });
});

describe('kupa silüeti', () => {
  it('her model için ölçüler sayı ve artı', () => {
    for (const model of Object.values(MUG_MODELS)) {
      const s = silhouette(model);
      expect(s.width).toBeGreaterThan(0);
      expect(s.height).toBeGreaterThan(0);
      expect([...s.body, ...s.strokes.map((t) => t.d)].join('')).not.toMatch(/NaN|undefined/);
    }
  });
});

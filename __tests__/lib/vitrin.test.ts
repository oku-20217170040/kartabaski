import { toLines } from '@/components/MugPreview';
import { HERO_MUGS, PRINT_SAMPLES, TURN_FRAMES, VITRIN_MUGS, sampleHref, turnMaskSrc, turnSrc, vitrinOrderText } from '@/lib/vitrin';
import { existsSync } from 'fs';
import path from 'path';

describe('toLines', () => {
  it('boş metinde satır üretmez', () => {
    expect(toLines('   ')).toEqual([]);
  });

  it('kısa metni tek satırda tutar', () => {
    expect(toLines('Önce kahve')).toEqual(['Önce kahve']);
  });

  it('uzun metni en fazla üç dengeli satıra böler', () => {
    expect(toLines('İyi ki doğdun Şule, nice yıllara')).toEqual(['İyi ki', 'doğdun Şule,', 'nice yıllara']);
  });

  it('tek uzun kelimeyi bölmez', () => {
    expect(toLines('Muvaffakiyetsizleştiriciler')).toEqual(['Muvaffakiyetsizleştiriciler']);
  });
});

describe('vitrin görselleri', () => {
  it('her kupa ve örnek için dosya public/vitrin altında bulunur', () => {
    for (const { file } of [...VITRIN_MUGS, ...PRINT_SAMPLES]) {
      expect(existsSync(path.join(process.cwd(), 'public', 'vitrin', `${file}.webp`))).toBe(true);
    }
  });
});

describe('ana sayfa fincanı', () => {
  it('her rengin her çevirme karesi ve maskesi vardır', () => {
    for (const mug of HERO_MUGS) {
      for (let frame = 0; frame < TURN_FRAMES; frame += 1) {
        for (const src of [turnSrc(mug, frame), turnMaskSrc(mug, frame) as string]) {
          expect(existsSync(path.join(process.cwd(), 'public', src))).toBe(true);
        }
      }
    }
  });
});

describe('baskı örnekleri', () => {
  it('her örnek kendi ürününün sayfasını o renk ve fotoğrafla açar', () => {
    for (const s of PRINT_SAMPLES) {
      expect(s.product).toMatch(/^[a-z0-9-]+$/);
      expect(sampleHref(s)).toBe(`/urun/${s.product}?renk=${encodeURIComponent(s.color)}&gorsel=${s.photo}`);
    }
  });
});

describe('vitrinOrderText', () => {
  it('yazı ve fotoğraf yoksa yalnızca rengi söyler', () => {
    expect(vitrinOrderText({ text: '', color: 'Mavi', handwriting: false, hasPhoto: false }))
      .toBe('Merhaba, mavi kulplu kupaya baskı yaptırmak istiyorum.');
  });

  it('yazıyı, yazı tipini ve fotoğrafı ekler', () => {
    const text = vitrinOrderText({ text: ' Elif ', color: 'Koyu yeşil', handwriting: true, hasPhoto: true });
    expect(text).toContain('Yazı: "Elif" (el yazısı).');
    expect(text).toContain('Fotoğrafı bu mesajın ardından gönderiyorum.');
  });
});

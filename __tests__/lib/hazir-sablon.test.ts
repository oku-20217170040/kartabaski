import { layersForTemplate, readyAsTemplate } from '@/lib/hazir-tasarim-turleri';
import { LayersSchema, photoLayer, textLayer } from '@/lib/tasarim/model';
import { applyTemplate } from '@/lib/tasarim/sablonlar';

describe('yönetimden kaydedilen şablon', () => {
  const layers = [photoLayer(-1, { s: 1 }), photoLayer(3, { x: 0.3 }), textLayer({ text: '{ad}' }), photoLayer(5, { x: 0.7, cut: true })];

  it('müşteri fotoğrafları sıfırdan başlayan boş yerlere döner, dekupe bilgisi atılır', () => {
    const out = layersForTemplate(layers, false);
    expect(out.filter((l) => l.kind === 'photo').map((l) => (l.kind === 'photo' ? [l.n, l.cut] : null))).toEqual([[0, undefined], [1, undefined]]);
    expect(LayersSchema.safeParse(out).success).toBe(true);
  });

  it('hazır görsel katmanı yalnız görsel kaydedilince kalır', () => {
    expect(layersForTemplate(layers, true).some((l) => l.kind === 'photo' && l.n === -1)).toBe(true);
  });

  it('şablon gibi uygulanır: isim yerleşir, fotoğrafsız yerler boş kalır', () => {
    const tpl = readyAsTemplate({ id: 'x', name: 'Deneme', image: '', category: 'Diğer', kind: 'sablon', layers: layersForTemplate(layers, false) });
    const { layers: out, slots } = applyTemplate([], tpl, 0, 'Deniz');
    expect(out.some((l) => l.kind === 'text' && l.text === 'Deniz')).toBe(true);
    expect(slots).toHaveLength(2);
    expect(new Set(tpl.make({ ad: 'a', es: 'b' }).map((l) => l.id)).size).toBe(3);
  });
});

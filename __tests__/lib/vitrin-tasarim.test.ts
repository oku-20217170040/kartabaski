import { parseHandoff, handoffSide } from '@/lib/tasarim/devir';
import { photoLayer, textLayer } from '@/lib/tasarim/model';
import { HeroPhoto, compactDesign, compactSide, emptyDesign } from '@/lib/vitrin-tasarim';

const photo = (name: string) => ({ file: new Blob([name]), image: {} as HTMLImageElement }) as HeroPhoto;

describe('vitrin fotoğraf tasarımı', () => {
  it('silinen katmanın fotoğrafını ve boş yazıyı atar, sıraları yeniden numaralar', () => {
    const photos = [photo('a'), photo('b'), photo('c')];
    const side = compactSide({ photos, layers: [photoLayer(2), textLayer({ text: '  ' }), photoLayer(0)] });
    expect(side.photos).toEqual([photos[0], photos[2]]);
    expect(side.layers.map((l) => (l.kind === 'photo' ? l.n : -9))).toEqual([1, 0]);
  });

  it('iki yüz de boşsa tasarım yoktur', () => {
    expect(compactDesign(emptyDesign())).toBeNull();
    const back = emptyDesign();
    back.back.layers = [textLayer({ text: 'Arka' })];
    expect(compactDesign(back)?.back.layers).toHaveLength(1);
  });

  it('iki yüz tasarım ekranına aktarılır; bozuk dosya kimliği reddedilir', () => {
    const base = { slug: 'latte', text: '', font: 'duz', at: 1000 };
    const sides = { front: { photos: ['a1'], layers: [photoLayer(0)] }, back: { photos: [], layers: [textLayer({ text: 'Arka' })] } };
    const found = parseHandoff(JSON.stringify({ ...base, sides }), 'latte', 2000);
    expect(found?.sides?.back?.layers).toHaveLength(1);
    expect(handoffSide(found!).photos).toEqual(['a1']);
    const bad = { front: { photos: ['../x'], layers: [photoLayer(0)] } };
    expect(parseHandoff(JSON.stringify({ ...base, sides: bad }), 'latte', 2000)).toBeNull();
  });
});

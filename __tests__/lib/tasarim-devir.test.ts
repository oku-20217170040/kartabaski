import { layersFromLegacy } from '@/lib/tasarim/donustur';
import { photoLayer, textLayer } from '@/lib/tasarim/model';
import { HANDOFF_TTL_MS, handoffSide, parseHandoff, saveHandoff, takeHandoff } from '@/lib/tasarim/devir';

const NOW = 1_800_000_000_000;
const raw = (over: object = {}) => JSON.stringify({ slug: 'luks-kupa', text: 'İyi ki doğdun', font: 'el', at: NOW, ...over });

describe('vitrinden tasarım ekranına aktarım', () => {
  it('başka kupaya geçince hazır desen, boş yer, adet ve not da gelir', () => {
    const sides = { front: { layers: [textLayer({ text: 'Ece' })], photos: ['f-1'], ready: { id: 'r', name: 'Desen' }, slots: [{ layer: photoLayer(0) }] } };
    const moved = { qty: 3, note: 'Not', needsDesign: true, inCart: true };
    const found = parseHandoff(raw({ text: '', sides, moved }), 'luks-kupa', NOW)!;
    expect(handoffSide(found)).toMatchObject({ photos: ['f-1'], ready: { id: 'r' }, slots: [{ layer: { kind: 'photo' } }] });
    expect(found.moved).toEqual(moved);
    expect(parseHandoff(raw({ text: '', moved: { qty: 2, note: 'Yalnız not' } }), 'luks-kupa', NOW)!.moved!.note).toBe('Yalnız not');
  });
  it('yazı, yazı tipiyle birlikte katmana dönüşür', () => {
    const found = parseHandoff(raw(), 'luks-kupa', NOW)!;
    const layers = layersFromLegacy(handoffSide(found));
    expect(layers).toHaveLength(1);
    expect(layers[0]).toMatchObject({ kind: 'text', font: 'el' });
    expect((layers[0] as { text: string }).text.replace(/\n/g, ' ')).toBe('İyi ki doğdun');
  });

  it('fotoğraf yerleşimi ve arka plan isteği taşınır', () => {
    const found = parseHandoff(raw({ photo: 'abc-1', placement: { x: 0.1, y: 0, scale: 1.2, rotate: 15 }, removeBg: true }), 'luks-kupa', NOW)!;
    const layers = layersFromLegacy(handoffSide(found));
    expect(layers[0]).toMatchObject({ kind: 'photo', n: 0, s: 1.2, r: 15, cut: true });
  });

  it('başka kupanın, eski, boş ya da bozuk kayıt alınmaz', () => {
    expect(parseHandoff(raw(), 'baska-kupa', NOW)).toBeNull();
    expect(parseHandoff(raw(), 'luks-kupa', NOW + HANDOFF_TTL_MS + 1)).toBeNull();
    expect(parseHandoff(raw({ text: '  ' }), 'luks-kupa', NOW)).toBeNull();
    expect(parseHandoff('{', 'luks-kupa', NOW)).toBeNull();
    expect(parseHandoff(raw({ text: '', photo: '../x' }), 'luks-kupa', NOW)).toBeNull();
  });

  it('bir kez okunur', () => {
    saveHandoff({ slug: 'luks-kupa', text: 'Merhaba', font: 'duz', at: Date.now() });
    expect(takeHandoff('baska-kupa')).toBeNull();
    expect(takeHandoff('luks-kupa')?.text).toBe('Merhaba');
    expect(takeHandoff('luks-kupa')).toBeNull();
  });
});

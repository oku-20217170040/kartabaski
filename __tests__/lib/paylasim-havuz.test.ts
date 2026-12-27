import { bosVideoSaati, uretimSec, videoMetni, type HavuzVideo } from '@/lib/paylasim/havuz';
import { planla } from '@/lib/paylasim/plan';
import { VARSAYILAN_AYAR, type Paylasim, type PaylasimUrun } from '@/lib/paylasim/types';
import { trTime } from '@/lib/tr-time';

const urun = (id: string, title: string): PaylasimUrun => ({
  id, title, slug: id, category: 'Büyük Kupa', shortDesc: '', deliveryDays: 3, createdAt: 0,
  images: [`${id}/1`], colors: [{ name: 'Mavi', images: [] }, { name: 'Sarı', images: [] }], price: 200, indirim: true,
});
const urunler = [urun('a', 'Latte Fincanı'), urun('b', 'Sihirli Kupa'), urun('c', 'Bilinmeyen Şey')];
const sablonlar = [{ id: 'kis-1', grup: 'Kış' }, { id: 'din-1', grup: 'Dini' }, { id: 'x-1', grup: 'Aile' }, { id: 'x-2', grup: 'Aile' }, { id: 'y-1', grup: 'Spor' }];
const yaz = trTime('2027-07-01', 10, 0);

describe('video havuzu', () => {
  it('modeli olan ürünleri döndürür; dini ve mevsim dışı şablon seçmez; aynı başlığı art arda koymaz', () => {
    const is = uretimSec(urunler, [], sablonlar, yaz, { adet: 3 });
    expect(is.map((i) => i.sablonId)).toEqual(['x-1', 'y-1', 'x-2']);
    expect(is.map((i) => i.productId)).toEqual(['a', 'b', 'a']);
    expect(is[0].colors).toEqual(['Mavi', 'Sarı']);
  });
  it('videosu olan ürün sona geçer, rengi döner', () => {
    const havuz = [{ id: '1', productId: 'a', sablonId: 'x-1', createdAt: 5 }] as unknown as HavuzVideo[];
    const is = uretimSec(urunler, havuz, sablonlar, yaz, { adet: 2 });
    expect(is.map((i) => i.productId)).toEqual(['b', 'a']);
    expect(is[1].color).toBe('Mavi');
  });
  it('istek ürün, renk, konu ve adedi daraltır; şablon biterse başa döner', () => {
    const is = uretimSec(urunler, [], sablonlar, yaz, { adet: 3, urunler: ['b'], renk: 'Sarı', grup: 'Spor' });
    expect(is.map((i) => [i.productId, i.color, i.sablonId])).toEqual([['b', 'Sarı', 'y-1'], ['b', 'Sarı', 'y-1'], ['b', 'Sarı', 'y-1']]);
    expect(uretimSec(urunler, [], sablonlar, yaz, { grup: 'Dini' })).toEqual([]);
    expect(uretimSec(urunler, [], sablonlar, yaz, { adet: 99 })).toHaveLength(8);
  });
  it('açıklamada kanca ilk satırdadır ve kısa metin sınırı aşmaz', () => {
    const m = videoMetni('Bu kupa kime?', urunler[0]);
    expect(m.uzun.startsWith('Bu kupa kime?\n\n')).toBe(true);
    expect(m.kisa.length).toBeLessThanOrEqual(500);
  });
  it('dolu video saati atlanır', () => {
    const now = trTime('2027-07-01', 10, 0);
    const dolu = { kind: 'video', status: 'bekliyor', at: trTime('2027-07-01', 19, 30) } as Paylasim;
    expect(bosVideoSaati(['19:30'], [dolu], now)).toBe(trTime('2027-07-02', 19, 30));
  });
  it('planlayıcı sıradaki videoya dokunmaz, günü geçeni havuza döndürür', () => {
    const video = (key: string, at: number) => ({ key, kind: 'video', productId: 'a', color: '', imageIds: [], at, status: 'bekliyor', caption: '', targets: {}, createdAt: 0 }) as unknown as Paylasim;
    const now = trTime('2027-07-02', 10, 0);
    const plan = planla({ products: urunler, items: [video('v|1', trTime('2027-07-02', 19, 30)), video('v|2', trTime('2027-07-01', 19, 30))], ayar: VARSAYILAN_AYAR, imageUsedAt: {}, white: {}, now });
    expect(plan.remove).toEqual(['v|2']);
    expect(plan.update.map((u) => u.key)).not.toContain('v|1');
  });
});

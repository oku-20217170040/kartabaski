import { durumHesapla, planla, yenilenecekler } from '@/lib/paylasim/plan';
import { isDue, slotTimes } from '@/lib/paylasim/zaman';
import { VARSAYILAN_AYAR, type Paylasim, type PaylasimUrun } from '@/lib/paylasim/types';
import { trTime } from '@/lib/tr-time';

const NOW = trTime('2026-11-28', 12);
const u: PaylasimUrun = {
  id: 'a', title: 'A', slug: 'a', category: 'Lüks Kupa', shortDesc: '', deliveryDays: 3, createdAt: 1, images: ['i1'],
  colors: [{ name: 'Siyah', images: ['s1'] }], price: 250, indirim: true,
};
const base = { products: [u], items: [] as Paylasim[], ayar: VARSAYILAN_AYAR, imageUsedAt: {}, white: { i1: false, s1: false }, now: NOW };
const item = (over: Partial<Paylasim>): Paylasim => ({
  key: 'k|a|mix', kind: 'karusel', productId: 'a', color: '', imageIds: ['i1'], at: NOW, status: 'bekliyor', caption: '', targets: {}, createdAt: 1, ...over,
});

describe('zaman', () => {
  it('yalnız gelecek saatleri verir', () => {
    expect(slotTimes(['11:00', '18:00'], NOW, 2)).toEqual([trTime('2026-11-28', 18), trTime('2026-11-29', 11), trTime('2026-11-29', 18)]);
  });
  it('vakti geçen paylaşım yalnız aynı gün içinde yayınlanır', () => {
    expect(isDue(trTime('2026-11-28', 11), NOW)).toBe(true);
    expect(isDue(trTime('2026-11-27', 18), NOW)).toBe(false);
  });
});

describe('planla', () => {
  it('günde bir karusel, her hikâye saatine bir hikâye koyar', () => {
    const r = planla(base);
    const k = r.create.filter((p) => p.kind === 'karusel');
    expect(k.map((p) => p.key)).toEqual(['k|2026-11-29 11:00', 'k|2026-11-30 11:00']);
    expect(r.create.filter((p) => p.kind === 'hikaye')[0].key).toBe('h|2026-11-28 14:00');
  });
  it('gün içinde karusel varsa saat değişse de ikincisi eklenmez', () => {
    const r = planla({ ...base, items: [item({ key: 'k|2026-11-29 18:00', at: trTime('2026-11-29', 18) })] });
    expect(r.create.filter((p) => p.kind === 'karusel').map((p) => p.key)).toEqual(['k|2026-11-30 11:00']);
  });
  it('önceki günden kalan karusel silinir, hikâye iptal edilir', () => {
    const old = trTime('2026-11-27', 18);
    const r = planla({ ...base, items: [item({ key: 'k|2026-11-27 18:00', at: old }), item({ key: 'h|eski', kind: 'hikaye', at: old })] });
    expect(r.remove).toEqual(['k|2026-11-27 18:00']);
    expect(r.cancel).toEqual(['h|eski']);
  });
  it('tükenen rengin görselleri bekleyen paylaşımdan çıkar, rengi kalmayan karusel kaldırılır', () => {
    const at = trTime('2026-11-29', 11);
    const r = planla({ ...base, items: [item({ key: 'k|2026-11-29 11:00', at, imageIds: ['i1', 'gitti'] }), item({ key: 'k|2026-11-30 11:00', color: 'Mavi', imageIds: ['m1'], at })] });
    expect(r.update).toEqual([{ key: 'k|2026-11-29 11:00', imageIds: ['i1'] }]);
    expect(r.remove).toEqual(['k|2026-11-30 11:00']);
  });
  it('yarım kalıp günü geçen paylaşım sonucuyla kapanır', () => {
    const old = item({ at: trTime('2026-11-27', 18), targets: { instagram: { status: 'tamam', attempts: 1 } } });
    expect(planla({ ...base, items: [old] }).close).toEqual([{ key: 'k|a|mix', status: 'kismi' }]);
  });
  it('uygunluğunu yitiren ürünün bekleyen paylaşımı kaldırılır', () => {
    expect(planla({ ...base, products: [], items: [item({ at: trTime('2026-11-28', 18) })] }).remove).toEqual(['k|a|mix']);
  });
  it('hikâye saatleri değişse de günlük sayı aşılmaz, eski planlayıcının karuseli ayıklanır', () => {
    const olds = ['09:30', '14:30', '20:30'].map((t) => item({ key: `h|2026-11-29 ${t}`, kind: 'hikaye', at: trTime('2026-11-29', Number(t.slice(0, 2)), 30) }));
    const r = planla({ ...base, items: [...olds, item({ at: trTime('2026-11-29', 11) })] });
    expect(r.create.filter((p) => p.kind === 'hikaye' && p.key.includes('11-29'))).toEqual([]);
    expect(r.remove).toEqual(['k|a|mix']);
  });
  it('uzun süredir paylaşılmayan ürün öne geçer', () => {
    const v = { ...u, id: 'b', createdAt: 0 };
    const r = planla({ ...base, products: [u, v], karuselUsedAt: { a: NOW - 1000, 'a:Siyah': NOW - 1000 } });
    expect(r.create.find((p) => p.kind === 'karusel')?.productId).toBe('b');
  });
});

describe('durumHesapla', () => {
  const ok = { status: 'tamam' as const, attempts: 1 };
  const bad = { status: 'hata' as const, attempts: 3 };
  it('hepsi bittiyse sonuca göre', () => {
    expect(durumHesapla({ instagram: ok, facebook: { status: 'atlandi', attempts: 0 } }, ['instagram', 'facebook'])).toBe('yayinlandi');
    expect(durumHesapla({ instagram: ok, facebook: bad }, ['instagram', 'facebook'])).toBe('kismi');
    expect(durumHesapla({ instagram: bad }, ['instagram'])).toBe('hata');
  });
  it('hiçbir platforma gitmediyse yayınlandı sayılmaz', () => {
    expect(durumHesapla({ instagram: { status: 'atlandi', attempts: 1 } }, ['instagram'])).toBe('hata');
  });
  it('denenecek hedef kaldıysa bekliyor', () => {
    expect(durumHesapla({ instagram: ok }, ['instagram', 'facebook'])).toBe('bekliyor');
  });
});

describe('yenilenecekler', () => {
  it('yalnız hiç gönderilmemiş bekleyen paylaşımlar yenilenir', () => {
    const list = [
      item({ key: 'bekleyen' }),
      item({ key: 'yarim', targets: { instagram: { status: 'tamam', attempts: 1 } } }),
      item({ key: 'bitti', status: 'yayinlandi' }),
      item({ key: 'iptal', status: 'iptal' }),
    ];
    expect(yenilenecekler(list)).toEqual(['bekleyen']);
  });
});

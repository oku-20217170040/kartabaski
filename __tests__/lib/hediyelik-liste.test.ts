import { mixList } from '@/lib/hediyelik-liste';

const mugs = [1, 2, 3, 4, 5].map((n) => ({ id: `k${n}`, price: n * 100 }));
const gifts = [1, 2, 3].map((n) => ({ id: `h${n}`, price: n * 90 }));
const ids = (list: { id: string }[]) => list.map((x) => x.id).join(' ');

describe('mixList', () => {
  it('her üç kupadan sonra bir hediyelik koyar, kalanları sona ekler', () => {
    expect(ids(mixList(mugs, gifts, 0))).toBe('k1 k2 k3 h1 k4 k5 h2 h3');
  });
  it('fiyat sıralamasında ikisini birlikte sıralar', () => {
    expect(ids(mixList(mugs, gifts, 1))).toBe('h1 k1 h2 k2 h3 k3 k4 k5');
    expect(ids(mixList(mugs, gifts, -1))).toBe('k5 k4 k3 h3 k2 h2 k1 h1');
  });
  it('kupa yoksa yalnız hediyelik döner', () => {
    expect(ids(mixList([], gifts, 0))).toBe('h1 h2 h3');
  });
});

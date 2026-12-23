// Ana listede kupa ve hediyeliklerin sırası. Kupa önde kalır: hediyelik aralara serpilir.

interface Sirali { price: number }

/** `fiyat` 1 artan, -1 azalan, 0 ise her üç kupadan sonra bir hediyelik; artanlar sona. */
export function mixList<A extends Sirali, B extends Sirali>(mugs: A[], gifts: B[], fiyat: 1 | -1 | 0): (A | B)[] {
  if (fiyat) return [...mugs, ...gifts].sort((a, b) => (a.price - b.price) * fiyat);
  const out: (A | B)[] = [];
  let g = 0;
  mugs.forEach((m, i) => {
    out.push(m);
    if (i % 3 === 2 && g < gifts.length) out.push(gifts[g++]);
  });
  return [...out, ...gifts.slice(g)];
}

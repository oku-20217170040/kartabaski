/** Bundan açık (ortalama renk) pikseller "soluk" sayılır. */
const FAINT = 215;
/** İçeriğin bu payından küçük, soluk ve ayrı duran parçalar leke sayılır. */
const SPECK_SHARE = 0.02;
/** Aynı parça sayılmak için iki piksel arasındaki en büyük boşluk. */
const GAP = 2;

/**
 * Saydam ya da beyaza yakın kenar payı dışında kalan dikdörtgen (görsel boşsa null).
 * Köşede unutulmuş soluk lekeler hesaba katılmaz; yoksa tasarım küçülüp kenara kayar.
 */
export function contentBounds(rgba: Uint8ClampedArray, width: number, height: number) {
  const size = width * height;
  // 0 boş, 1 koyu, 2 soluk
  const kind = new Uint8Array(size);
  let total = 0;
  for (let p = 0; p < size; p += 1) {
    const i = p * 4;
    if (rgba[i + 3] < 16 || (rgba[i] > 244 && rgba[i + 1] > 244 && rgba[i + 2] > 244)) continue;
    kind[p] = (rgba[i] + rgba[i + 1] + rgba[i + 2]) / 3 > FAINT ? 2 : 1;
    total += 1;
  }

  let left = width;
  let top = height;
  let right = -1;
  let bottom = -1;
  const seen = new Uint8Array(size);
  const stack: number[] = [];
  for (let start = 0; start < size; start += 1) {
    if (!kind[start] || seen[start]) continue;
    seen[start] = 1;
    stack.push(start);
    let count = 0;
    let faint = true;
    let l = width;
    let t = height;
    let r = -1;
    let b = -1;
    while (stack.length) {
      const p = stack.pop() as number;
      const x = p % width;
      const y = (p - x) / width;
      count += 1;
      if (kind[p] === 1) faint = false;
      if (x < l) l = x;
      if (x > r) r = x;
      if (y < t) t = y;
      if (y > b) b = y;
      for (let ny = Math.max(0, y - GAP); ny <= Math.min(height - 1, y + GAP); ny += 1) {
        for (let nx = Math.max(0, x - GAP); nx <= Math.min(width - 1, x + GAP); nx += 1) {
          const q = ny * width + nx;
          if (kind[q] && !seen[q]) { seen[q] = 1; stack.push(q); }
        }
      }
    }
    if (faint && count < total * SPECK_SHARE) continue;
    if (l < left) left = l;
    if (r > right) right = r;
    if (t < top) top = t;
    if (b > bottom) bottom = b;
  }
  return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

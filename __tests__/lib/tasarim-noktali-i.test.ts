import { looksDotless, printedText } from '@/lib/tasarim/noktali-i';

/** Harf başına sahte çizim: dolu piksellerin sıraları. */
const fake = (shapes: Record<string, number[]>) => (letter: string) => {
  const data = new Uint8ClampedArray(100 * 4);
  for (const at of shapes[letter] ?? []) data[at * 4 + 3] = 255;
  return data;
};
const stem = Array.from({ length: 40 }, (_, n) => n + 10);
const dot = [0, 1, 2, 3, 4, 5, 6, 7];

describe('noktasız i tanıma', () => {
  it('noktalı i, noktasız ve büyük harften ayrılır', () => {
    expect(looksDotless(fake({ i: [...stem, ...dot], 'ı': stem, I: [...stem, 60, 61, 62, 63] }))).toBe(false);
  });
  it('yalnız büyük harfli tipte i büyük I ile aynıdır', () => {
    expect(looksDotless(fake({ i: stem, 'ı': stem, I: stem }))).toBe(true);
  });
  it('küçük büyük harfli tipte i noktasız ı ile aynıdır', () => {
    expect(looksDotless(fake({ i: stem, 'ı': stem, I: [...stem, 60, 61, 62, 63, 64, 65] }))).toBe(true);
  });
  it('boş çizimde karar vermez', () => {
    expect(looksDotless(fake({}))).toBe(false);
    expect(looksDotless(() => null)).toBe(false);
  });
  it('tarayıcı yazı tipi bilgisi yokken metin değişmez', () => {
    expect(printedText('İyi ki', { family: "'kt-bungee', sans-serif", weight: 400, style: 'normal' })).toBe('İyi ki');
  });
});

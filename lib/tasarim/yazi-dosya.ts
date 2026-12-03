// Yazı tipi dosyaları: adres ve tarayıcıya tanıtma. Büyük aile listesini içe aktarmaz; ana sayfa da kullanır.

export const SUBSETS = {
  latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD',
  'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF',
  arabic: 'U+0600-06FF,U+0750-077F,U+0870-088E,U+0890-0891,U+0897-08E1,U+08E3-08FF,U+200C-200E,U+2010-2011,U+204F,U+2E41,U+FB50-FDFF,U+FE70-FE74,U+FE76-FEFC',
} as const;

export type Subset = keyof typeof SUBSETS;

/** Arapça harfleri de olan aileler (dini şablonlar ve hat yazıları). */
export const ARABIC_FONTS = new Set(['amiri', 'reem-kufi', 'el-messiri', 'noto-naskh-arabic', 'katibeh', 'kufam', 'lalezar', 'mirza', 'cairo', 'changa', 'markazi-text']);

/** Ailenin indirilecek alt kümeleri. */
export const subsetsOf = (id: string): Subset[] => (ARABIC_FONTS.has(id) ? ['latin', 'latin-ext', 'arabic'] : ['latin', 'latin-ext']);

export const fontFileUrl = (id: string, subset: Subset, weight: number, style: 'normal' | 'italic') =>
  `/api/yazi-tipi/${id}/${subset}-${weight}-${style}.woff2`;

/** Aileyi `kt-<kimlik>` adıyla alt kümeleriyle tanıtır. Arapça dosyası bulunamazsa Latin harfleri yine çalışır. */
export async function addFontFaces(id: string, weight: number, style: 'normal' | 'italic'): Promise<void> {
  await Promise.all(subsetsOf(id).map(async (subset) => {
    const face = new FontFace(`kt-${id}`, `url(${fontFileUrl(id, subset, weight, style)}) format('woff2')`, {
      weight: String(weight), style, unicodeRange: SUBSETS[subset], display: 'swap',
    });
    const loaded = face.load();
    if (subset === 'arabic') {
      if (await loaded.then(() => true, () => false)) document.fonts.add(face);
      return;
    }
    await loaded;
    document.fonts.add(face);
  }));
}

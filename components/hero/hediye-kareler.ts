/** Hediyelik çevirmeli kareleri (Blender Cycles, `tools/hediye-model/render.py` → `public/hediye/<tür>/NNN.webp`). */
export type GiftKind = 'kure' | 'mum' | 'pelus';

/** Her türde tam turu kaplayan kare sayısı. */
export const GIFT_FRAMES = 192;

export const frameUrl = (kind: GiftKind, i: number) => `/hediye/${kind}/${String(i).padStart(3, '0')}.webp`;

/** Kareler kare biçimlidir; ekran konumları karenin 0–1 aralığında (sol üst başlangıç). */
export interface GiftMeta {
  /** Mumun alevi, her karede. */
  flame?: [number, number][];
  /** Kar küresinin camı: merkez ve yarıçap (genişliğe oranla). */
  dome?: { x: number; y: number; r: number };
}

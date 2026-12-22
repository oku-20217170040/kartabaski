// KAR-TA imzası: her videonun sonunda aynı kapanış. İki kupa tokuşur; ilk notada KAR, ikincisinde TA çıkar.
// Renk, hareket ve ses şablona göre DEĞİŞMEZ: akılda kalması tekrarına bağlıdır.
import type { Scene } from './model';

export const SIGN_SECONDS = 2.2;
/** Kapanışın başından tokuşmaya ve ikinci heceye geçen süre. */
export const CLINK = 0.5;
export const SECOND = 0.2;
export const SIGN_COLORS = { field: '#1D47C4', sun: '#FFC51B', ink: '#FFFFFF', dark: '#121214' };
/** İki notalı ses: KAR (sol), TA (do). Açılışta yalnız ilk nota duyulur. */
export const NOTES = { kar: 783.99, ta: 1046.5 };

export const signScene: Scene = { id: 'imza', move: 'imza', beats: 1, transition: 'daire', text: '', place: 'ust', anim: 'sabit' };
export const isSign = (s: Pick<Scene, 'move'>) => s.move === 'imza';

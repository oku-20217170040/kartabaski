// Orkestra: hangi hareket oynarsa oynasın kupa duyulan sese karşılık verir (saf, testli).
// Davulda ezilip yaylanır, ezgide yana vurur, zilde titrer; ses susunca durur, patlamadan önce kamera sokulur, patlayınca açılır.
import type { MoveId } from './model';
import type { Beat, Voice } from './ritim';
import { Frame, spring } from './hareket';

/** Kendi saati olan hareketler: ilk andaki çarpma ve iniş gecikmez. */
const TIMED = new Set<MoveId>(['carpma', 'siluet', 'patlama', 'imza', 'dusus', 'elbirak', 'elal']);
export const isTimed = (move: MoveId) => TIMED.has(move);
/** Sesi kendisi oynayan hareketler: üstüne ikinci bir ezilme binmez. */
const PLAYERS = new Set<MoveId>(['davul', 'orkestra', 'sutun', 'plak', 'konusan', 'yanki']);

export function conduct(frame: Frame, beat: Beat, power: number, move: MoveId): Frame {
  // Elin tuttuğu kupa ritme göre oynamaz.
  if (power <= 0 || frame.hand) return frame;
  const { bass, mid, high } = beat; const c = frame.camera;
  const many = frame.actors.length > 1;
  const actors = PLAYERS.has(move) ? frame.actors : frame.actors.map((a, i) => {
    // Kupalar birden çoksa her biri başka bir çalgıya kulak verir.
    const lead: Voice = many ? [bass, mid, high][i % 3] : bass;
    const press = (spring(lead) * 0.75 + (many ? spring(bass) * 0.25 : spring(mid) * 0.25)) * power;
    const lean = many ? lead : mid;
    return {
      ...a,
      sy: (a.sy ?? 1) * (1 - 0.17 * press), sx: (a.sx ?? 1) * (1 + 0.1 * press),
      rz: a.rz + 0.085 * lean.s * power,
      turn: a.turn + 0.1 * lean.s * power + 0.03 * high.s * power,
      y: a.y + 0.05 * (many ? lead.k : mid.k) * power,
    };
  });
  return {
    ...frame, actors,
    camera: {
      ...c,
      zoom: c.zoom * (1 + power * (0.035 * bass.k + 0.12 * beat.tension - 0.09 * beat.drop)),
      roll: c.roll + power * (0.012 * bass.s + 0.05 * beat.drop * bass.s),
    },
  };
}

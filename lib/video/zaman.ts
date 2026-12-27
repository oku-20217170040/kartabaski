// Sahnelerin zaman çizelgesi: payları toplam süreye yayar ve sınırları müziğin vuruşlarına oturtur (saf, testli).
import type { Plan, Scene } from './model';
import type { Rhythm } from './ritim';
import { SIGN_SECONDS, signScene } from './imza';

export interface Slot { scene: Scene; index: number; from: number; to: number }

/** Bir sahnenin en kısa hali. */
export const MIN_SCENE = 0.4;
/** Hook'un uzunluğu: kısa videoda kısalır, uzun videoda uzamaz. */
export const HOOK_SECONDS = 2;
/** Uzun hook okunacak kadar kalır. */
export const hookSeconds = (text: string) => Math.min(3.6, Math.max(HOOK_SECONDS, 0.9 + text.length * 0.042));

/** Tempolu taslakta açılışın vuruş sayısı: yazı okunacak kadar, tam ölçü. */
export const hookBeats = (text: string, tempo: number) => Math.max(1, Math.ceil((hookSeconds(text) * 0.92 * tempo) / 240 - 0.05)) * 4;

/** Sahneler ve istenmişse sonda KAR-TA imzası; imza da bir vuruşta başlar. */
export function timeline(plan: Pick<Plan, 'scenes' | 'seconds' | 'tempo' | 'hikaye'> & { sign?: boolean }, rhythm: Rhythm | null): Slot[] {
  if (!plan.sign) return spread(plan.scenes, plan.seconds, rhythm, plan.tempo, Boolean(plan.hikaye));
  const ideal = plan.seconds - SIGN_SECONDS;
  const end = (rhythm?.beats ?? []).filter((b) => b <= ideal && ideal - b < 0.5).pop() ?? ideal;
  return [...spread(plan.scenes, end, rhythm, plan.tempo, Boolean(plan.hikaye)), { scene: signScene, index: plan.scenes.length, from: end, to: plan.seconds }];
}

/** `story`: cümlenin okunma süresi müzikten önce gelir; kesim yalnız çok yakındaki vuruşa kayar. `tempo`: bir şarkının ölçülerine göre kurulmuş taslak; açılışın uzunluğu da ölçüsüyle verilmiştir. */
function spread(scenes: Scene[], seconds: number, rhythm: Rhythm | null, tempo?: number, story = false): Slot[] {
  // Çok sahneli kısa videoda da her sahne görünür.
  const least = Math.min(MIN_SCENE, seconds / scenes.length);
  const beats = scenes.map((s) => s.beats);
  if (!tempo && scenes[0].hook && scenes.length > 1) {
    const share = Math.min(hookSeconds(scenes[0].text), seconds * 0.28) / seconds;
    beats[0] = (beats.slice(1).reduce((n, b) => n + b, 0) * share) / (1 - share);
  }
  const total = beats.reduce((n, b) => n + b, 0);
  const edges = [0];
  let sum = 0;
  scenes.forEach((_, i) => {
    sum += beats[i];
    if (i === scenes.length - 1) { edges.push(seconds); return; }
    const ideal = (sum / total) * seconds;
    const min = edges[i] + least;
    const max = seconds - (scenes.length - 1 - i) * least;
    let edge = ideal;
    if (rhythm) {
      // Yakındaki ölçü başı, yoksa en yakın vuruş; aradaki fark sahneyi belirgin kısaltmasın.
      const share = (Math.min(beats[i], beats[i + 1]) / total) * seconds;
      const near = (list: number[], reach: number) => list
        .filter((b) => b >= min && b <= max && Math.abs(b - ideal) <= reach)
        .sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal))[0];
      edge = story ? near(rhythm.beats, 0.14) ?? ideal : near(rhythm.bars, share * 0.3) ?? near(rhythm.beats, share * 0.5) ?? ideal;
    }
    edges.push(Math.min(max, Math.max(min, edge)));
  });
  return scenes.map((scene, index) => ({ scene, index, from: edges[index], to: edges[index + 1] }));
}

export function slotAt(slots: Slot[], t: number): Slot {
  return slots.find((s) => t < s.to) ?? slots[slots.length - 1];
}

// Hazır taslaktan kurgu masasına: her sahne ayrı bir klip, her yazı düzenlenebilir bir katman olur (saf, testli).
import { isDini } from '../dini';
import { Plan, Scene, TextPlace, isArabic, sceneText } from '../model';
import type { Rhythm } from '../ritim';
import { isSign } from '../imza';
import { timeline } from '../zaman';
import { Design, Layer, Project, centre, emptyProject, makeClip, makeSound, makeText } from './proje';
import { inkOn, signClip } from './oto-kurgu';

const JOIN: Record<Scene['transition'], string> = { kesme: 'kesme', flas: 'beyaz', silme: 'silme', daire: 'daire', kaydir: 'kaydir', zoom: 'zoom', karart: 'karart' };
const ENTER: Record<Scene['anim'], string> = { kelime: 'kelime', daktilo: 'daktilo', kay: 'kay', zipla: 'harf', buyu: 'buyu', ses: 'harf', sabit: 'belir' };
const STYLE: Record<Plan['textStyle'], string> = { duz: 'duz', kutu: 'kutu', golge: 'golge', kontur: 'bos' };
const TALL: Record<Exclude<TextPlace, 'arka'>, number> = { ust: 0.2, alt: 0.79, orta: 0.5, dev: 0.24 };
const WIDE: Record<Exclude<TextPlace, 'arka'>, number> = { ust: 0.14, alt: 0.85, orta: 0.5, dev: 0.2 };

export interface PlanSource { slug: string; title: string; color: string; design?: { id: string; value: Design } | null }

export function projectFromPlan(plan: Plan, rhythm: Rhythm | null, source: PlanSource, music?: { name: string; total: number; start: number } | null): Project {
  const p = emptyProject(plan.ratio, plan.name || source.title);
  if (source.design) p.designs = { [source.design.id]: source.design.value };
  p.mark = plan.watermark.on;
  if (isDini(plan)) p.dini = true;
  const slots = timeline(plan, rhythm);
  const y = plan.ratio === '9:16' ? TALL : WIDE;
  p.clips = slots.map((s, i) => {
    const join = { kind: i ? JOIN[s.scene.transition] : 'kesme', seconds: Math.min(0.6, (s.to - s.from) * 0.45) };
    if (isSign(s.scene)) return { ...signClip(), len: s.to - s.from, total: s.to - s.from, join };
    const flip = plan.background.swap && i % 2 === 1; const behind = s.scene.place === 'arka'; const { a, b } = plan.background;
    const len = s.to - s.from; const said = sceneText(s.scene, plan.name);
    return makeClip({
      kind: 'kupa', name: `Kupa ${i + 1}`, len, join,
      mug: {
        slug: source.slug, color: source.color, design: source.design?.id ?? null, room: said && !behind ? s.scene.place : undefined,
        plan: { ...plan, seconds: len, sign: false, watermark: { ...plan.watermark, on: false }, music: { ...plan.music, id: null, sfx: false }, background: { ...plan.background, a: flip ? b : a, b: flip ? a : b, swap: false }, scenes: [{ ...s.scene, text: behind ? said : '', hook: undefined, transition: 'kesme' }] },
      },
    });
  });
  // Art arda sahnelerde süren aynı yazı tek katmandır.
  const layers: Layer[] = [];
  slots.forEach((s, i) => {
    const text = isSign(s.scene) || s.scene.place === 'arka' ? '' : sceneText(s.scene, plan.name);
    if (!text) return;
    const before = slots[i - 1]?.scene; const last = layers[layers.length - 1];
    if (last && before?.text === s.scene.text && before.place === s.scene.place) { last.len = Math.round((s.to - last.at) * 1000) / 1000; return; }
    const boxed = plan.textStyle === 'kutu' || Boolean(s.scene.hook) || s.scene.move === 'detay' || s.scene.move === 'kesit';
    const arabic = isArabic(text);
    layers.push(makeText(text, Math.round(s.from * 1000) / 1000, Math.round((s.to - s.from) * 1000) / 1000, {
      font: plan.font, style: boxed ? 'kutu' : STYLE[plan.textStyle], color: boxed || plan.textStyle === 'kutu' ? inkOn(plan.accent) : plan.ink, accent: plan.accent, size: plan.textSize * (s.scene.place === 'dev' ? 1.3 : 1),
    }, { enter: arabic ? 'belir' : ENTER[s.scene.anim], leave: 'belir', place: centre({ y: y[s.scene.place as Exclude<TextPlace, 'arka'>] }) }));
  });
  p.layers = layers;
  if (plan.music.id && music) {
    const start = Math.min(music.start, Math.max(0, music.total - 1));
    p.sounds = [makeSound({ track: plan.music.id, name: music.name, at: 0, in: start, len: Math.min(plan.seconds, music.total - start), total: music.total, volume: plan.music.volume, fadeOut: 1 })];
  }
  return p;
}

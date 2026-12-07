// Kupanın yandan silüeti, model ölçülerinden (görsel indirmeden). Kulp solda; birim: santimetre.
import type { MugModel } from './mug3d';

export interface Silhouette {
  width: number;
  height: number;
  /** Gövde (ve tabak) dolu yolları. */
  body: string[];
  /** Kulp parçaları: orta çizgi ve kalınlık. */
  strokes: { d: string; width: number }[];
}

export function silhouette(m: MugModel): Silhouette {
  const cm = m.size?.diameter ?? 8;
  const seat = m.saucer?.seat ?? 0;
  const reach = Math.max(m.radius, ...m.tubes.flatMap((t) => t.path.map(([x]) => x + t.radius)));
  const left = Math.max(reach, m.saucer?.radius ?? 0);
  const right = Math.max(m.radius, m.saucer?.radius ?? 0);
  const top = m.height + seat;
  const X = (x: number) => +((left + x) * cm).toFixed(2);
  const Y = (y: number) => +((top - y) * cm).toFixed(2);
  const foot = m.base.radius;
  const rise = seat + m.base.rise;
  const r = m.radius;
  const body = [
    `M${X(-r)} ${Y(top)}H${X(r)}V${Y(rise)}Q${X(r)} ${Y(seat)} ${X(foot)} ${Y(seat)}H${X(-foot)}Q${X(-r)} ${Y(seat)} ${X(-r)} ${Y(rise)}Z`,
  ];
  if (m.saucer) {
    const s = m.saucer;
    body.push(`M${X(-s.radius)} ${Y(s.height)}H${X(s.radius)}L${X(s.radius * 0.6)} ${Y(0)}H${X(-s.radius * 0.6)}Z`);
  }
  const strokes = m.tubes.map((t) => ({
    d: t.path.map(([x, y], i) => `${i ? 'L' : 'M'}${X(-x)} ${Y(y + seat)}`).join(''),
    width: +(t.radius * 2 * cm).toFixed(2),
  }));
  return { width: +((left + right) * cm).toFixed(2), height: +(top * cm).toFixed(2), body, strokes };
}

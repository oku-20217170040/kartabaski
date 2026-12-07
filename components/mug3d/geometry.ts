/** Kupa parçalarının geometrisi: gövde ve tabak (kulplar tools/kupa-model ile Blender'da üretilir). */
import * as THREE from 'three';
import type { MugModel } from '@/lib/mug3d';
import { Point, bodyProfile, saucerProfile } from './profiller';

const SEGMENTS = 160;

/** Döner yüzey. Açı baskı silindiriyle aynıdır: x = r·sin θ, z = r·cos θ. */
const lathe = (points: Point[]) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), SEGMENTS);

/** Çizginin `y` yüksekliğinde ikiye bölünmesi (renkli alt bant). */
function splitAt(points: Point[], y: number): [Point[], Point[]] {
  const i = points.findIndex(([, py]) => py > y);
  const [ax, ay] = points[i - 1];
  const [bx, by] = points[i];
  const cut: Point = [ax + ((bx - ax) * (y - ay)) / (by - ay), y];
  return [[...points.slice(0, i), cut], [cut, ...points.slice(i)]];
}

/**
 * Golf topu dokulu alt bant (Karizma): çizgi döndürülürken altıgen dizili sığ çukurlar yüzeyden içeri oyulur.
 */
function dimpled(profile: Point[], band: number) {
  const around = 416;
  const rows = 90;
  const length = profile.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - profile[i][0], y - profile[i][1]), 0);
  // Çizgi eşit aralıklarla yeniden örneklenir.
  const samples: Point[] = [];
  let i = 0;
  let walked = 0;
  for (let k = 0; k <= rows; k += 1) {
    const at = (length * k) / rows;
    let step = Math.hypot(profile[i + 1][0] - profile[i][0], profile[i + 1][1] - profile[i][1]);
    while (walked + step < at && i < profile.length - 2) {
      walked += step;
      i += 1;
      step = Math.hypot(profile[i + 1][0] - profile[i][0], profile[i + 1][1] - profile[i][1]);
    }
    const t = step ? Math.min(1, (at - walked) / step) : 0;
    samples.push([profile[i][0] + (profile[i + 1][0] - profile[i][0]) * t, profile[i][1] + (profile[i + 1][1] - profile[i][1]) * t]);
  }
  const cols = 26;
  const pitch = (2 * Math.PI * 0.43) / cols;
  const rowHeight = pitch * 0.84;
  const reach = pitch * 0.5;
  const position: number[] = [];
  const index: number[] = [];
  for (let r = 0; r <= rows; r += 1) {
    const [x, y] = samples[r];
    for (let a = 0; a < around; a += 1) {
      const theta = (a / around) * Math.PI * 2;
      let depth = 0;
      // Yalnız bandın yan duvarında: taban ve üst kenar düz kalır.
      const fade = THREE.MathUtils.smoothstep(y, 0.035, 0.06) * (1 - THREE.MathUtils.smoothstep(y, band - 0.025, band - 0.006));
      if (fade) {
        const near = Math.round((band - 0.04 - y) / rowHeight);
        for (let row = near - 1; row <= near + 1; row += 1) {
          const cy = band - 0.055 - row * rowHeight;
          const shift = (row & 1) * 0.5;
          const u = (theta / (Math.PI * 2)) * cols - shift;
          const du = (u - Math.round(u)) * pitch;
          // Çukurlar yatayda biraz geniştir.
          const d = Math.hypot(du * 0.92, (y - cy) * 1.08);
          if (d < reach) depth = Math.max(depth, 1 - (d / reach) ** 2);
        }
      }
      const radius = x - 0.011 * depth * fade;
      position.push(radius * Math.sin(theta), y, radius * Math.cos(theta));
    }
  }
  for (let r = 0; r < rows; r += 1) {
    for (let a = 0; a < around; a += 1) {
      const p = r * around + a;
      const q = r * around + ((a + 1) % around);
      index.push(p, q, p + around, q, q + around, p + around);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function buildBody(model: MugModel, outer: THREE.Material, inner: THREE.Material, bottom: THREE.Material) {
  const group = new THREE.Group();
  const profile = bodyProfile(model);
  if (model.band) {
    const [low, high] = splitAt(profile.outer, model.band);
    group.add(new THREE.Mesh(model.dimples ? dimpled(low, model.band) : lathe(low), bottom));
    group.add(new THREE.Mesh(lathe(high), outer));
  } else {
    group.add(new THREE.Mesh(lathe(profile.outer), outer));
  }
  group.add(new THREE.Mesh(lathe(profile.inner), inner));
  if (profile.bead) group.add(new THREE.Mesh(lathe(profile.bead), bottom));
  return group;
}

export function buildSaucer(model: MugModel, material: THREE.Material) {
  return new THREE.Mesh(lathe(saucerProfile(model)), material);
}

/** Kupanın kadraja sığması için ölçüler: yükseklik, kulp tarafı ve öbür tarafın uzaklığı. */
export function bounds(model: MugModel) {
  const handle = Math.max(model.radius, ...model.tubes.flatMap((t) => t.path.map(([x]) => x + t.radius)));
  const plate = model.saucer?.radius ?? 0;
  // Emaye kupanın kıvrık ağzı gövdeden taşar.
  const wall = model.radius + (model.ring ? 0.06 : 0);
  return {
    top: model.height + (model.saucer?.seat ?? 0),
    right: Math.max(handle, plate),
    left: Math.max(wall, plate),
  };
}

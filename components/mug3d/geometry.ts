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

/**
 * Termosun alt yarısı iki parçadır: seramik gövde kılıfın içinde basamakla daralır, silikon kılıf ona alttan geçer.
 * Takılı görünüm tek gövdeyle aynıdır; kılıf `kilif` adlı gruptur (açılış ekranında ayrılıp birleşir).
 */
function sleeved(group: THREE.Group, low: Point[], band: number, ceramic: THREE.Material, silicone: THREE.Material) {
  const inset = (gap: number) => low.map(([x, y]): Point => [Math.max(0.001, x - gap), y + gap * Math.max(0, 1 - y / band)]);
  const [edge] = low[low.length - 1];
  group.add(new THREE.Mesh(lathe(inset(0.022)), ceramic));
  group.add(new THREE.Mesh(lathe([[edge - 0.022, band], [edge, band]]), ceramic));
  const sleeve = new THREE.Group();
  sleeve.name = 'kilif';
  sleeve.add(new THREE.Mesh(lathe(low), silicone));
  sleeve.add(new THREE.Mesh(lathe(inset(0.018).reverse()), silicone));
  sleeve.add(new THREE.Mesh(lathe([[edge, band - 0.0006], [edge - 0.018, band - 0.0006]]), silicone));
  group.add(sleeve);
}

export function buildBody(model: MugModel, outer: THREE.Material, inner: THREE.Material, bottom: THREE.Material) {
  const group = new THREE.Group();
  const profile = bodyProfile(model);
  if (model.band) {
    const [low, high] = splitAt(profile.outer, model.band);
    if (model.finish === 'sleeve') sleeved(group, low, model.band, outer, bottom);
    else group.add(new THREE.Mesh(model.dimples ? dimpled(low, model.band) : lathe(low), bottom));
    group.add(new THREE.Mesh(lathe(high), outer));
  } else {
    group.add(new THREE.Mesh(lathe(profile.outer), outer));
  }
  group.add(new THREE.Mesh(lathe(profile.inner), inner));
  if (profile.bead) group.add(new THREE.Mesh(lathe(profile.bead), bottom));
  return group;
}

/** Termos kapağının ağzın içine giren tıpası ve iki silikon contası (yalnız kapak kalkınca görünür). */
export function buildPlug(model: MugModel, material: THREE.Material) {
  const top = model.height - (model.lid ?? 0) - 0.015;
  const plug = new THREE.Group();
  plug.add(new THREE.Mesh(lathe([[0.001, top - 0.12], [0.39, top - 0.12], [0.405, top - 0.105], [0.405, top]]), material));
  const silicone = new THREE.MeshPhysicalMaterial({ color: '#d5d8da', roughness: 0.25, transparent: true, opacity: 0.7 });
  [0.035, 0.08].forEach((down) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.408, 0.014, 10, 96), silicone);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = top - down;
    plug.add(ring);
  });
  return plug;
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

/**
 * Grafik hızlandırması olmayan tarayıcı için kupa çizicisi: aynı three.js sahnesini işlemciyle çizer.
 * `THREE.WebGLRenderer`ın bu projede kullanılan işlevlerini taşır, yerine geçer. Işık `studyo.ts`teki odadan gelir.
 *
 * Sıra: opak yüzeyler (derinlik, normal, renk) → baskı yüzey rengine karışır → ışık → saydamlar (gölge, cam).
 */
import * as THREE from 'three';
import { EXPOSURE, ROOMS, Room } from './studyo';

const SHARP = 128;
const SOFT = 40;
const TEXTURE = 1024;
/** Durunca çizilen net görüntünün ve hareket hâlinin ekran noktası başına örneği. */
const STILL = 2;
const MOVING = 0.8;
/** Tek seferlik net görüntünün en çok örneği ve sonrasında bellekte tutulan tamponun sınırı. */
const MAX_STILL = 3_000_000;
const KEEP = 2_100_000;
/** Hareket ederken bir karenin hedef süresi (ms): cihaz yetişemezse ayrıntı düşer. */
const FRAME = 30;

type Vec = [number, number, number];
const unit = ([x, y, z]: Vec): Vec => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const peak = (v: number, at: number, w: number) => Math.exp(-(((v - at) / w) ** 2));

/** Yön, sekizyüzlü haritada kareye açılır: aramada üçgen işlev gerekmez. */
function direction(u: number, v: number): Vec {
  const x = u * 2 - 1; const z = v * 2 - 1; const y = 1 - Math.abs(x) - Math.abs(z);
  return y >= 0 ? unit([x, y, z]) : unit([(1 - Math.abs(z)) * Math.sign(x || 1), y, (1 - Math.abs(x)) * Math.sign(z || 1)]);
}
function lookup(map: Float32Array, size: number, x: number, y: number, z: number) {
  const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1;
  let u = x / s; let v = z / s;
  if (y < 0) { const a = (1 - Math.abs(v)) * (u < 0 ? -1 : 1); v = (1 - Math.abs(u)) * (v < 0 ? -1 : 1); u = a; }
  const px = (u * 0.5 + 0.5) * size - 0.5; const py = (v * 0.5 + 0.5) * size - 0.5;
  const x0 = Math.max(0, Math.min(size - 2, Math.floor(px))); const y0 = Math.max(0, Math.min(size - 2, Math.floor(py)));
  const fx = Math.min(1, Math.max(0, px - x0)); const fy = Math.min(1, Math.max(0, py - y0));
  const i = y0 * size + x0;
  return (map[i] * (1 - fx) + map[i + 1] * fx) * (1 - fy) + (map[i + size] * (1 - fx) + map[i + size + 1] * fx) * fy;
}

interface Env { sharp: Float32Array; rough: Float32Array; diffuse: Float32Array }

/** Oda duvarı ve ışık panelleri: her yönde gelen ışık, ardından mat ve dağınık yansıma için yumuşatılmışı. */
export function buildEnv(room: Room): Env {
  const panels = room.panels.map(({ at, width, height, power }) => {
    const n = unit([-at[0], 0.4 - at[1], -at[2]]);
    const right = unit(cross(Math.abs(n[1]) > 0.999 ? [0, 0, 1] : [0, 1, 0], n));
    return { at: at as Vec, n, right, up: cross(n, right), w: width / 2, h: height / 2, power };
  });
  const ray = (d: Vec) => {
    let light = room.wall;
    for (const p of panels) {
      const facing = dot(d, p.n);
      if (facing > -1e-3) continue;
      const t = dot(p.at, p.n) / facing;
      const hit: Vec = [d[0] * t - p.at[0], d[1] * t - p.at[1], d[2] * t - p.at[2]];
      const edge = 0.05 * t;
      const k = (1 - smooth(p.w - edge, p.w + edge, Math.abs(dot(hit, p.right)))) * (1 - smooth(p.h - edge, p.h + edge, Math.abs(dot(hit, p.up))));
      light = Math.max(light, light + (p.power - light) * k);
    }
    return light;
  };
  const fill = (size: number, value: (d: Vec) => number) => {
    const map = new Float32Array(size * size);
    for (let y = 0; y < size; y += 1) for (let x = 0; x < size; x += 1) map[y * size + x] = value(direction((x + 0.5) / size, (y + 0.5) / size));
    return map;
  };
  const count = 1200;
  const around = Array.from({ length: count }, (_, i): { d: Vec; l: number } => {
    const y = 1 - (2 * i + 1) / count; const r = Math.sqrt(1 - y * y); const a = i * 2.399963;
    const d: Vec = [r * Math.cos(a), y, r * Math.sin(a)];
    return { d, l: ray(d) };
  });
  const lobe = (power: number) => (n: Vec) => {
    let sum = 0; let weight = 0;
    for (const { d, l } of around) { const c = dot(n, d); if (c > 0) { const w = c ** power; sum += l * w; weight += w; } }
    return sum / weight;
  };
  return { sharp: fill(SHARP, ray), rough: fill(SOFT, lobe(24)), diffuse: fill(SOFT, lobe(1)) };
}

/** Khronos PBR Neutral: `THREE.NeutralToneMapping` ile aynı. */
function tone(r: number, g: number, b: number, to: Float32Array, at: number) {
  const low = r < g ? (r < b ? r : b) : g < b ? g : b;
  const offset = low < 0.08 ? low - 6.25 * low * low : 0.04;
  const x = r - offset; const y = g - offset; const z = b - offset;
  const top = x > y ? (x > z ? x : z) : y > z ? y : z;
  let k = 1; let add = 0;
  if (top >= 0.76) {
    const next = 1 - (0.24 * 0.24) / (top + 0.24 - 0.76);
    const mix = 1 - 1 / (0.15 * (top - next) + 1);
    k = (next / top) * (1 - mix); add = next * mix;
  }
  to[at] = encode(x * k + add); to[at + 1] = encode(y * k + add); to[at + 2] = encode(z * k + add);
}
export function neutral(r: number, g: number, b: number): Vec {
  const to = new Float32Array(3);
  tone(r, g, b, to, 0);
  return [to[0], to[1], to[2]];
}

const ENCODE = Float32Array.from({ length: 4097 }, (_, i) => { const c = i / 4096; return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055; });
const DECODE = Float32Array.from({ length: 256 }, (_, i) => { const c = i / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const encode = (c: number) => ENCODE[c <= 0 ? 0 : c >= 1 ? 4096 : (c * 4096) | 0];

interface Shape { count: number; position: Float32Array; normal: Float32Array; uv: Float32Array | null; index: ArrayLike<number> }
const shapes = new WeakMap<THREE.BufferGeometry, Shape>();
function shapeOf(geometry: THREE.BufferGeometry): Shape {
  const known = shapes.get(geometry);
  if (known) return known;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const flat = (name: string, size: number) => {
    const a = geometry.attributes[name];
    if (!a) return null;
    const out = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i += 1) { out[i * size] = a.getX(i); out[i * size + 1] = a.getY(i); if (size > 2) out[i * size + 2] = a.getZ(i); }
    return out;
  };
  const count = geometry.attributes.position.count;
  const shape: Shape = { count, position: flat('position', 3)!, normal: flat('normal', 3)!, uv: flat('uv', 2), index: geometry.index?.array ?? Uint32Array.from({ length: count }, (_, i) => i) };
  shapes.set(geometry, shape);
  return shape;
}

interface Pixels { version: number; width: number; height: number; data: Uint8ClampedArray }
const textures = new WeakMap<THREE.Texture, Pixels>();
function pixelsOf(texture: THREE.Texture): Pixels | null {
  const known = textures.get(texture);
  if (known?.version === texture.version) return known;
  const source = texture.image as HTMLCanvasElement | undefined;
  if (!source?.width) return null;
  const k = Math.min(1, TEXTURE / source.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(source.width * k)); canvas.height = Math.max(1, Math.round(source.height * k));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const made = { version: texture.version, width: canvas.width, height: canvas.height, data: ctx.getImageData(0, 0, canvas.width, canvas.height).data };
  textures.set(texture, made);
  return made;
}
const texel = new Float32Array(4);
/** İki yönde yumuşatılmış renk (0–255) ve örtücülük. */
function sample({ data, width, height }: Pixels, u: number, v: number) {
  const x = Math.min(width - 1.001, Math.max(0, u * width - 0.5)); const y = Math.min(height - 1.001, Math.max(0, (1 - v) * height - 0.5));
  const x0 = x | 0; const y0 = y | 0; const fx = x - x0; const fy = y - y0;
  const i = (y0 * width + x0) * 4; const j = i + (x0 + 1 < width ? 4 : 0); const k = y0 + 1 < height ? width * 4 : 0;
  for (let c = 0; c < 4; c += 1) texel[c] = (data[i + c] * (1 - fx) + data[j + c] * fx) * (1 - fy) + (data[i + k + c] * (1 - fx) + data[j + k + c] * fx) * fy;
}

/** Cam malzemesinin `cam.ts`teki tarifi. */
export interface GlassNote { kind: 'wall' | 'rod'; top: number; floor: number; clear: number; edge: number; power: number; tint: THREE.Color }
interface Note { half?: 'far' | 'near'; glass?: GlassNote }

type Surface = THREE.MeshPhysicalMaterial & { userData: Note };
type Fragment = (at: number, a: number, b: number, c: number) => void;

export class YazilimCizici {
  readonly domElement = document.createElement('canvas');
  readonly capabilities = { getMaxAnisotropy: () => 1 };
  readonly isSoftware = true;
  toneMapping = THREE.NeutralToneMapping;
  toneMappingExposure = EXPOSURE;
  /** Durunca net çizim: tasarım ekranında açık, sürekli akan videoda kapalı. */
  refine = true;
  /** Video dosyası yazılırken açık: her kare tam ayrıntıda, hep aynı çizilir. */
  exact = false;

  private pace = 0.6;
  private env: Env = buildEnv(ROOMS.gloss);
  private envs = new Map<Room, Env>();
  private ratio = 1;
  private size = new THREE.Vector2(300, 150);
  private view: { w: number; h: number } | null = null;
  private work = document.createElement('canvas');
  private timer = 0;
  private w = 0;
  private h = 0;
  private z = new Float32Array(0);
  private n = new Float32Array(0);
  private c = new Float32Array(0);
  private kind = new Uint8Array(0);
  private out = new Float32Array(0);
  // Köşe tamponu: x, y, 1/w, derinlik, normal (3), u/w, v/w, eksene uzaklık, yerel y, eksenden yarıçap.
  private v = new Float32Array(0);

  setStudio(room: Room) {
    let env = this.envs.get(room);
    if (!env) { env = buildEnv(room); this.envs.set(room, env); }
    this.env = env;
  }

  setPixelRatio(ratio: number) { this.ratio = ratio; this.setSize(this.size.x, this.size.y); }
  getPixelRatio() { return this.ratio; }
  getSize(target: THREE.Vector2) { return target.copy(this.size); }
  setSize(width: number, height: number) {
    this.size.set(width, height);
    const w = Math.max(1, Math.floor(width * this.ratio)); const h = Math.max(1, Math.floor(height * this.ratio));
    if (this.domElement.width !== w || this.domElement.height !== h) { this.domElement.width = w; this.domElement.height = h; }
  }
  setViewport(_x: number, _y: number, w: number, h: number) { this.view = { w: Math.round(w * this.ratio), h: Math.round(h * this.ratio) }; }
  setScissor() { /* Görüş alanı zaten kesilir. */ }
  setScissorTest() { /* Görüş alanı zaten kesilir. */ }
  forceContextLoss() { /* Bırakılacak ekran kartı belleği yok. */ }
  dispose() { window.clearTimeout(this.timer); }

  render(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    window.clearTimeout(this.timer);
    const shown = this.view ? this.view.w * this.view.h : this.domElement.width * this.domElement.height;
    if (this.exact) { this.paint(scene, camera, 1); return; }
    const from = performance.now();
    this.paint(scene, camera, Math.min(this.pace, Math.sqrt(900_000 / shown)));
    const spent = Math.max(1, performance.now() - from);
    this.pace = Math.min(MOVING, Math.max(0.35, this.pace * Math.min(1.15, Math.max(0.6, Math.sqrt(FRAME / spent)))));
    if (!this.refine) return;
    // Durunca net: cihazın hızına göre yarım saniyeyi aşmayacak ayrıntıda.
    const each = spent / (this.w * this.h);
    const still = Math.max(1, Math.min(STILL, Math.sqrt(500 / (each * shown))));
    this.timer = window.setTimeout(() => this.paint(scene, camera, still), 140);
  }
  /** Ekran görüntüsü: beklemeden net çizer. */
  renderSharp(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    window.clearTimeout(this.timer);
    const shown = this.view ? this.view.w * this.view.h : this.domElement.width * this.domElement.height;
    this.paint(scene, camera, Math.min(STILL, Math.sqrt(MAX_STILL / shown)));
    if (this.z.length > KEEP) this.release();
  }

  /** Büyük bir görüntüden sonra tamponlar bellekte beklemesin. */
  private release() {
    this.z = new Float32Array(0); this.n = new Float32Array(0); this.c = new Float32Array(0); this.kind = new Uint8Array(0); this.out = new Float32Array(0);
  }

  private paint(scene: THREE.Scene, camera: THREE.PerspectiveCamera, detail: number) {
    const canvas = this.domElement;
    const vw = this.view?.w ?? canvas.width; const vh = this.view?.h ?? canvas.height;
    const w = Math.max(1, Math.round(vw * detail)); const h = Math.max(1, Math.round(vh * detail));
    this.reserve(w, h);
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();

    const solid: THREE.Mesh[] = []; const prints: THREE.Mesh[] = []; const clear: THREE.Mesh[] = [];
    const suns: { d: Vec; c: Vec }[] = [];
    scene.traverseVisible((o) => {
      if (o instanceof THREE.DirectionalLight && o.intensity > 0) {
        const k = o.intensity / Math.PI;
        suns.push({ d: unit(o.position.toArray() as Vec), c: [o.color.r * k, o.color.g * k, o.color.b * k] });
      } else if (o instanceof THREE.PointLight && o.intensity > 0) {
        const p = o.position.toArray() as Vec; const k = o.intensity / Math.PI / Math.hypot(...p) ** o.decay;
        suns.push({ d: unit(p), c: [o.color.r * k, o.color.g * k, o.color.b * k] });
      } else if (o instanceof THREE.Mesh) {
        const m = o.material as Surface;
        if (!m.visible || !m.colorWrite || (m.transparent && m.opacity <= 0.003)) return;
        if (!m.transparent) solid.push(o); else if (m.map && m instanceof THREE.MeshPhysicalMaterial && !m.userData.half) prints.push(o); else clear.push(o);
      }
    });
    const far = new Map(clear.map((o) => [o, this.groupOrder(o)]));
    clear.sort((a, b) => far.get(a)! - far.get(b)! || a.renderOrder - b.renderOrder);

    const eye = camera.matrixWorld.elements;
    const { z, n, c, kind } = this;
    const looks: { rough: number; coat: number; soft: boolean }[] = [];
    for (const mesh of solid) {
      const m = mesh.material as Surface;
      looks.push({ rough: m.specularIntensity, coat: m.clearcoat, soft: m.roughness > 0.3 });
      const id = Math.min(255, looks.length); const { r, g, b } = m.color; const V = this.v;
      this.raster(mesh, camera, (at, i, j, k) => {
        n[at * 3] = V[i + 4] * wa + V[j + 4] * wb + V[k + 4] * wc;
        n[at * 3 + 1] = V[i + 5] * wa + V[j + 5] * wb + V[k + 5] * wc;
        n[at * 3 + 2] = V[i + 6] * wa + V[j + 6] * wb + V[k + 6] * wc;
        c[at * 3] = r; c[at * 3 + 1] = g; c[at * 3 + 2] = b; kind[at] = id;
      }, true);
    }
    for (const mesh of prints) {
      const m = mesh.material as Surface; const map = pixelsOf(m.map!);
      if (!map) continue;
      this.raster(mesh, camera, (at, i, j, k) => {
        this.texture(map, i, j, k);
        const a = (texel[3] / 255) * m.opacity;
        if (a <= 0) return;
        for (let q = 0; q < 3; q += 1) c[at * 3 + q] += (DECODE[texel[q] | 0] - c[at * 3 + q]) * a;
      }, false);
    }

    const { out, env } = this;
    const exposure = this.toneMappingExposure; const bright = scene.environmentIntensity;
    // Bakış yönü: kamera ekseni ve ekran noktasının payı.
    const inv = camera.projectionMatrixInverse.elements;
    const look = (x: number, y: number) => {
      const cx = ((x + 0.5) / w) * 2 - 1; const cy = 1 - ((y + 0.5) / h) * 2;
      const vx = inv[0] * cx + inv[12]; const vy = inv[5] * cy + inv[13];
      dx = eye[0] * vx + eye[4] * vy - eye[8]; dy = eye[1] * vx + eye[5] * vy - eye[9]; dz = eye[2] * vx + eye[6] * vy - eye[10];
      const l = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);
      dx *= l; dy *= l; dz *= l;
    };
    /** Yüzeyin parlaması: taban `under`, cila `sheen`, payı `fresnel`. */
    const gloss = (nx: number, ny: number, nz: number, soft: boolean) => {
      const facing = -(nx * dx + ny * dy + nz * dz);
      const rx = dx + 2 * facing * nx; const ry = dy + 2 * facing * ny; const rz = dz + 2 * facing * nz;
      const k = 1 - Math.min(1, Math.abs(facing)); const k2 = k * k;
      fresnel = 0.04 + 0.96 * k2 * k2 * k;
      const sharp = lookup(env.sharp, SHARP, rx, ry, rz);
      const wide = lookup(env.rough, SOFT, rx, ry, rz);
      under = fresnel * (soft ? wide * 0.7 : sharp * 0.55 + wide * 0.45) * bright; sheen = fresnel * sharp * bright;
    };
    // Işıklar düz dizide: noktanın başına nesne okunmaz.
    const sun = Float32Array.from(suns.flatMap((q) => [...q.d, ...q.c]));
    for (let y = 0; y < h; y += 1) {
      const row = y * w;
      for (let x = 0; x < w; x += 1) {
        const at = row + x;
        if (!kind[at]) continue;
        const skin = looks[kind[at] - 1];
        look(x, y);
        const i3 = at * 3;
        let nx = n[i3]; let ny = n[i3 + 1]; let nz = n[i3 + 2];
        let l = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        if (nx * dx + ny * dy + nz * dz > 0) l = -l;
        nx *= l; ny *= l; nz *= l;
        const base = lookup(env.diffuse, SOFT, nx, ny, nz) * bright;
        let lr = base; let lg = base; let lb = base;
        for (let q = 0; q < sun.length; q += 6) { const k = nx * sun[q] + ny * sun[q + 1] + nz * sun[q + 2]; if (k > 0) { lr += k * sun[q + 3]; lg += k * sun[q + 4]; lb += k * sun[q + 5]; } }
        gloss(nx, ny, nz, skin.soft);
        const keep = 1 - skin.coat * fresnel; const shine = under * skin.rough * keep + sheen * skin.coat;
        tone((c[i3] * lr * keep + shine) * exposure, (c[i3 + 1] * lg * keep + shine) * exposure, (c[i3 + 2] * lb * keep + shine) * exposure, out, at * 4);
        out[at * 4 + 3] = 1;
      }
    }

    const over = (at: number, r: number, g: number, b: number, a: number) => {
      const o = at * 4; const k = 1 - a;
      out[o] = r * a + out[o] * k; out[o + 1] = g * a + out[o + 1] * k; out[o + 2] = b * a + out[o + 2] * k; out[o + 3] = a + out[o + 3] * k;
    };
    for (const mesh of clear) {
      const m = mesh.material as Surface; const map = m.map ? pixelsOf(m.map) : null;
      const { half, glass } = m.userData; const V = this.v;
      this.raster(mesh, camera, (at, i, j, k) => {
        if (half) { const ahead = V[i + 9] * wa + V[j + 9] * wb + V[k + 9] * wc; if (half === 'far' ? ahead >= 0 : ahead < 0) return; }
        if (!glass) {
          if (map) this.texture(map, i, j, k); else texel.fill(255);
          const a = (texel[3] / 255) * m.opacity;
          if (a > 0) over(at, texel[0] / 255, texel[1] / 255, texel[2] / 255, a);
          return;
        }
        let nx = V[i + 4] * wa + V[j + 4] * wb + V[k + 4] * wc; let ny = V[i + 5] * wa + V[j + 5] * wb + V[k + 5] * wc; let nz = V[i + 6] * wa + V[j + 6] * wb + V[k + 6] * wc;
        const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
        look(at % w, (at / w) | 0);
        if (nx * dx + ny * dy + nz * dz > 0) { nx = -nx; ny = -ny; nz = -nz; }
        const grazing = 1 + (nx * dx + ny * dy + nz * dz);
        gloss(nx, ny, nz, false);
        const glow = under + sheen * m.clearcoat;
        let shine = Math.min(0.95, glow * smooth(0.1, 0.42, glow));
        let shade: number; let r = glass.tint.r; let g = glass.tint.g; let b = glass.tint.b;
        const height = V[i + 10] * wa + V[j + 10] * wb + V[k + 10] * wc;
        if (glass.kind === 'wall') {
          const flat = smooth(0.75, 0.97, Math.abs(ny));
          shade = (glass.clear + (glass.edge - glass.clear) * grazing ** glass.power) * (1 - 0.78 * flat);
          shade += 0.42 * smooth(glass.top - 0.022, glass.top - 0.006, height) * smooth(0.12, 0.6, grazing);
          const low = height / glass.floor; const base = 1 - smooth(0.96, 1, low);
          shade += base * (1 - flat) * (0.22 * peak(low, 0.2, 0.1) + 0.12 * peak(low, 0.52, 0.07) + 0.12 * peak(low, 0.93, 0.05));
          shine = Math.max(shine, base * 0.45 * peak(low, 0.36, 0.07));
        } else {
          // Kulbun yönü ekrana göredir: sağ ve yukarı eksenlerin payı.
          const sx = nx * eye[0] + ny * eye[1] + nz * eye[2]; const sy = nx * eye[4] + ny * eye[5] + nz * eye[6]; const sl = Math.hypot(sx, sy) || 1;
          const side = (-0.55 * sx + 0.835 * sy) / sl;
          shade = 0.05 + 0.1 * smooth(0.02, 0.2, grazing) + 0.5 * peak(grazing, 0.74, 0.13) + 0.3 * peak(grazing, 0.3, 0.09) * smooth(0.1, -0.7, side) + 0.2 * smooth(0.88, 1, grazing);
          shine = Math.max(shine, 0.7 * peak(grazing, 0.46, 0.08) * smooth(-0.1, 0.7, side));
          const joint = 1 - smooth(0.5, 0.56, V[i + 11] * wa + V[j + 11] * wb + V[k + 11] * wc);
          r += (0.03 - r) * joint; g += (0.085 - g) * joint; b += (0.07 - b) * joint;
          shade += joint * 0.26;
        }
        shade = Math.min(0.9, Math.max(0, shade));
        const alpha = shade + shine * (1 - shade); const q = Math.max(alpha, 0.001) / exposure;
        tone((r * shade * (1 - shine) + shine) / q, (g * shade * (1 - shine) + shine) / q, (b * shade * (1 - shine) + shine) / q, ink, 0);
        over(at, ink[0], ink[1], ink[2], alpha * m.opacity);
      }, false);
    }
    this.show(w, h, vw, vh);
  }

  /** Grupların çizim sırası (videodaki cam kupalar arkadan öne). */
  private groupOrder(o: THREE.Object3D) {
    for (let p = o.parent; p; p = p.parent) if (p instanceof THREE.Group && p.renderOrder) return p.renderOrder;
    return 0;
  }

  private reserve(w: number, h: number) {
    const size = w * h;
    this.w = w; this.h = h;
    if (this.z.length < size) {
      this.z = new Float32Array(size); this.n = new Float32Array(size * 3); this.c = new Float32Array(size * 3);
      this.kind = new Uint8Array(size); this.out = new Float32Array(size * 4);
    }
    this.z.fill(Infinity, 0, size); this.kind.fill(0, 0, size); this.out.fill(0, 0, size * 4);
  }

  private texture(map: Pixels, i: number, j: number, k: number) {
    const V = this.v;
    const q = V[i + 2] * wa + V[j + 2] * wb + V[k + 2] * wc;
    sample(map, (V[i + 7] * wa + V[j + 7] * wb + V[k + 7] * wc) / q, (V[i + 8] * wa + V[j + 8] * wb + V[k + 8] * wc) / q);
  }

  /** Üçgenleri ekrana döker; görünen her nokta için `put` köşe sıralarıyla çağrılır (paylar `wa`, `wb`, `wc`). */
  private raster(mesh: THREE.Mesh, camera: THREE.PerspectiveCamera, put: Fragment, write: boolean) {
    const shape = shapeOf(mesh.geometry);
    const { count, position, normal, uv, index } = shape;
    if (this.v.length < count * STRIDE) this.v = new Float32Array(count * STRIDE);
    const { v: V, w, h, z } = this;
    const world = mesh.matrixWorld.elements;
    const full = matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(mesh.matrixWorld).elements;
    const nm = normals.getNormalMatrix(mesh.matrixWorld).elements;
    const back = camera.matrixWorldInverse.elements;
    for (let i = 0; i < count; i += 1) {
      const x = position[i * 3]; const y = position[i * 3 + 1]; const zz = position[i * 3 + 2];
      const cw = 1 / (full[3] * x + full[7] * y + full[11] * zz + full[15]);
      const o = i * STRIDE;
      V[o] = ((full[0] * x + full[4] * y + full[8] * zz + full[12]) * cw * 0.5 + 0.5) * w;
      V[o + 1] = (0.5 - (full[1] * x + full[5] * y + full[9] * zz + full[13]) * cw * 0.5) * h;
      V[o + 2] = cw;
      V[o + 3] = (full[2] * x + full[6] * y + full[10] * zz + full[14]) * cw;
      const a = normal[i * 3]; const b = normal[i * 3 + 1]; const c = normal[i * 3 + 2];
      V[o + 4] = nm[0] * a + nm[3] * b + nm[6] * c; V[o + 5] = nm[1] * a + nm[4] * b + nm[7] * c; V[o + 6] = nm[2] * a + nm[5] * b + nm[8] * c;
      if (uv) { V[o + 7] = uv[i * 2] * cw; V[o + 8] = uv[i * 2 + 1] * cw; }
      // Eksene göre öne uzaklık (cam kupanın ön ve arka yarısı).
      const ox = world[0] * x + world[8] * zz; const oy = world[1] * x + world[9] * zz; const oz = world[2] * x + world[10] * zz;
      V[o + 9] = back[2] * ox + back[6] * oy + back[10] * oz;
      V[o + 10] = y; V[o + 11] = Math.hypot(x, zz);
    }
    const front = (mesh.material as THREE.Material).side === THREE.FrontSide;
    for (let t = 0; t + 2 < index.length; t += 3) {
      const i = index[t] * STRIDE; const j = index[t + 1] * STRIDE; const k = index[t + 2] * STRIDE;
      if (V[i + 2] <= 0 || V[j + 2] <= 0 || V[k + 2] <= 0) continue;
      const ax = V[i]; const ay = V[i + 1]; const bx = V[j]; const by = V[j + 1]; const cx = V[k]; const cy = V[k + 1];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      // Ekranda y aşağı bakar: öndeki yüzün alanı eksidir.
      if (!area || (front && area > 0)) continue;
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)); const x1 = Math.min(w - 1, Math.floor(Math.max(ax, bx, cx) - 0.5));
      const y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)); const y1 = Math.min(h - 1, Math.floor(Math.max(ay, by, cy) - 0.5));
      const s = 1 / area;
      const da = (by - cy) * s; const db = (cy - ay) * s; const dc = (ay - by) * s;
      for (let y = y0; y <= y1; y += 1) {
        const py = y + 0.5; const px = x0 + 0.5;
        let a = ((bx - px) * (cy - py) - (by - py) * (cx - px)) * s;
        let b = ((cx - px) * (ay - py) - (cy - py) * (ax - px)) * s;
        let c = 1 - a - b;
        for (let x = x0, at = y * w + x0; x <= x1; x += 1, at += 1, a += da, b += db, c += dc) {
          if (a < -1e-6 || b < -1e-6 || c < -1e-6) continue;
          const depth = V[i + 3] * a + V[j + 3] * b + V[k + 3] * c;
          if (depth > z[at]) continue;
          if (write) z[at] = depth;
          wa = a; wb = b; wc = c;
          put(at, i, j, k);
        }
      }
    }
  }

  private show(w: number, h: number, vw: number, vh: number) {
    const { work, out, domElement: canvas } = this;
    if (work.width !== w || work.height !== h) { work.width = w; work.height = h; }
    const small = work.getContext('2d'); const ctx = canvas.getContext('2d');
    if (!small || !ctx) return;
    const image = small.createImageData(w, h); const d = image.data;
    for (let i = 0; i < w * h * 4; i += 4) {
      const a = out[i + 3];
      if (a <= 0) continue;
      const k = 255 / a;
      d[i] = out[i] * k; d[i + 1] = out[i + 1] * k; d[i + 2] = out[i + 2] * k; d[i + 3] = a * 255;
    }
    small.putImageData(image, 0, 0);
    const y = canvas.height - vh;
    ctx.clearRect(0, y, vw, vh);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(work, 0, 0, w, h, 0, y, vw, vh);
  }
}

const STRIDE = 12;
const matrix = new THREE.Matrix4();
const normals = new THREE.Matrix3();
let wa = 0; let wb = 0; let wc = 0;
// Noktanın bakış yönü ve parlaması: her nokta için dizi ayrılmasın diye burada tutulur.
let dx = 0; let dy = 0; let dz = 0;
let under = 0; let sheen = 0; let fresnel = 0;
const ink = new Float32Array(3);

/** Ekran kartıyla çizer; tarayıcıda hızlandırma kapalıysa işlemciyle çizene geçer. */
export function makeRenderer(options: THREE.WebGLRendererParameters): THREE.WebGLRenderer {
  try { return new THREE.WebGLRenderer(options); } catch { return new YazilimCizici() as unknown as THREE.WebGLRenderer; }
}
export const softwareOf = (renderer: THREE.WebGLRenderer): YazilimCizici | null => ((renderer as unknown as YazilimCizici).isSoftware ? renderer as unknown as YazilimCizici : null);

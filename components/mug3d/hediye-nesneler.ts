/**
 * Hediyelik tanıtım sahnesi: kar küresi, kokulu mum ve peluş anahtarlık. Modeller Blender'da hazırlanır (`tools/hediye-model`, `public/hediye/*.glb`); kar ve alev kodda hareket eder.
 * Ana sayfadaki deneme açılış ekranında kupanın yerine geçer; aynı stüdyo ışığını kullanır.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { lightStudio, shadowTexture } from './studyo';

export type GiftKind = 'kure' | 'mum' | 'pelus';

const FOV = 28;
/** Her nesne bu yüksekliğe ölçeklenir; böylece üçü de aynı kadrajda durur. */
const TARGET_HEIGHT: Record<GiftKind, number> = { kure: 1.55, mum: 1.0, pelus: 1.2 };
/** Başlangıçta önün kameraya bakması için gereken dönüş (peluşun yüzü +x yönündedir). */
const FRONT: Record<GiftKind, number> = { kure: 0, mum: 0, pelus: 0.15 };
/** Nesnenin en geniş yanı bunu geçmez. */
const TARGET_WIDTH = 1.9;

const std = (color: number, o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...o });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const out = new THREE.Mesh(g, m);
  out.position.set(x, y, z);
  return out;
};

const scaled = <T extends THREE.Object3D>(o: T, x: number, y: number, z: number): T => { o.scale.set(x, y, z); return o; };

function lathe(points: [number, number][], material: THREE.Material, segments = 64) {
  return new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segments), material);
}

function glowTexture(inner: string) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, 'rgba(255,170,60,0.35)');
  g.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

function flakeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.6, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

interface Built { group: THREE.Group; update?: (t: number) => void }

const loader = new GLTFLoader();
const files = new Map<GiftKind, Promise<THREE.Group>>();
/** Blender'da hazırlanan model (public/hediye/*.glb); bir kez indirilir, her açılışta kopyası alınır. */
function modelFile(kind: GiftKind) {
  let p = files.get(kind);
  if (!p) {
    p = loader.loadAsync(`/hediye/${kind}.glb`).then((g) => g.scene);
    p.catch(() => files.delete(kind));
    files.set(kind, p);
  }
  return p;
}

const GLOBE_CENTRE = new THREE.Vector3(0, 0.91, 0);
const GLOBE_RADIUS = 0.55;

/** Kar küresi: model Blender'dan; camı gerçek cam malzemesine çevirir, düşen karı ekler. */
function liveGlobe(group: THREE.Group): Built {
  group.traverse((o) => {
    if (o instanceof THREE.Mesh && o.name === 'cam') {
      o.material = new THREE.MeshPhysicalMaterial({
        color: 0xe8f2ff, transparent: true, opacity: 0.14, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.8, depthWrite: false,
      });
      o.renderOrder = 2;
    }
  });
  const inside = new THREE.Group();
  inside.position.copy(GLOBE_CENTRE);
  group.add(inside);
  const radius = GLOBE_RADIUS;
  const count = 170;
  const positions = new Float32Array(count * 3);
  const seeds = Array.from({ length: count }, () => ({ a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()) * radius * 0.82, p: Math.random(), v: 0.05 + Math.random() * 0.07 }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snow = new THREE.Points(geometry, new THREE.PointsMaterial({ map: flakeTexture(), size: 0.035, transparent: true, depthWrite: false, sizeAttenuation: true }));
  snow.frustumCulled = false;
  inside.add(snow);
  const update = (t: number) => {
    seeds.forEach((s, i) => {
      const f = (s.p + t * s.v) % 1;
      const y = radius * 0.78 - f * radius * 1.15;
      const sway = Math.sin(t * 0.8 + s.a * 3) * 0.02;
      positions[i * 3] = Math.cos(s.a + t * 0.05) * s.r + sway;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(s.a + t * 0.05) * s.r;
    });
    geometry.attributes.position.needsUpdate = true;
  };
  update(0);
  return { group, update };
}

/** Mum: model Blender'dan; titreyen alev, ışıma ve oda ışığı kodda. */
function liveCandle(group: THREE.Group): Built {
  const flame = new THREE.Group();
  flame.position.set(0, 0.5, 0);
  const core = mesh(new THREE.SphereGeometry(0.035, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffd98a }));
  core.scale.set(1, 1.9, 1);
  flame.add(core);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('rgba(255,225,150,0.95)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(0.65);
  flame.add(glow);
  group.add(flame);
  const light = new THREE.PointLight(0xffb15c, 1.2, 2.2, 2);
  light.position.set(0, 0.6, -0.1);
  light.visible = false;
  group.add(light);
  const update = (t: number) => {
    const f = 1 + Math.sin(t * 9) * 0.06 + Math.sin(t * 17.3) * 0.04;
    core.scale.set(1 / f, 1.9 * f, 1 / f);
    flame.position.x = Math.sin(t * 5.1) * 0.004;
    glow.scale.setScalar(0.62 + Math.sin(t * 7) * 0.04);
    light.intensity = 1.1 + Math.sin(t * 11) * 0.15;
  };
  return { group, update };
}

const LIVE: Record<GiftKind, (g: THREE.Group) => Built> = { kure: liveGlobe, mum: liveCandle, pelus: (group) => ({ group }) };

/** Tek bir tuvalde bir hediyelik gösterir; `show` ile değiştirilir, `render` her karede çağrılır. */
export function createGiftScene(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  let disposeLight: () => void;
  try {
    disposeLight = lightStudio(renderer, scene);
  } catch (e) {
    renderer.dispose();
    throw e;
  }
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 40);
  const shadow = mesh(new THREE.PlaneGeometry(2.4, 2.4), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.55 }));
  shadow.rotation.x = -Math.PI / 2;
  scene.add(shadow);
  const spin = new THREE.Group();
  scene.add(spin);

  const cache = new Map<GiftKind, { holder: THREE.Group; update?: (t: number) => void }>();
  let current: GiftKind | null = null;
  let wanted: GiftKind | null = null;
  let disposed = false;
  let aspect = 1;

  const build = async (kind: GiftKind) => {
    let entry = cache.get(kind);
    if (entry) return entry;
    const source = await modelFile(kind);
    entry = cache.get(kind);
    if (entry) return entry;
    const built = LIVE[kind](source.clone(true));
    // Nesne ölçeklenir, ortalanır ve tabanı zemine (y = 0) oturur.
    const box = new THREE.Box3().setFromObject(built.group);
    const size = box.getSize(new THREE.Vector3());
    const k = Math.min(TARGET_HEIGHT[kind] / size.y, TARGET_WIDTH / Math.max(size.x, size.z));
    const holder = new THREE.Group();
    built.group.position.set(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
    holder.add(built.group);
    holder.scale.setScalar(k);
    holder.userData.height = size.y * k;
    entry = { holder, update: built.update };
    cache.set(kind, entry);
    return entry;
  };

  const place = () => {
    const h = current ? (cache.get(current)!.holder.userData.height as number) : 1.4;
    const middle = h / 2;
    // Dar (dikey) ekranda nesne sığsın diye kamera geri gider.
    const fit = Math.max(h * 0.78, 1.0) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const dist = Math.max(fit, 1.05 / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect));
    camera.position.set(0, middle + 0.5, dist);
    camera.lookAt(0, middle - 0.02, 0);
  };

  return {
    /** Model inene kadar önceki nesne görünür kalır; iki hızlı tıklamada yalnız sonuncusu gösterilir. */
    async show(kind: GiftKind) {
      wanted = kind;
      if (current === kind) return;
      const entry = await build(kind);
      if (wanted !== kind || disposed) return;
      if (current) {
        const old = cache.get(current)!.holder;
        spin.remove(old);
        old.traverse((o) => { if (o instanceof THREE.PointLight) o.visible = false; });
      }
      current = kind;
      spin.add(entry.holder);
      // Mumun ışığı yalnız mum seçiliyken açılır; ışık sayısı değişmez, malzemeler yeniden derlenmez.
      entry.holder.traverse((o) => { if (o instanceof THREE.PointLight) o.visible = true; });
      place();
    },
    resize(width: number, height: number) {
      renderer.setSize(width, height, false);
      aspect = width / Math.max(1, height);
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
      place();
    },
    /** `turn`: dönüş açısı (radyan); `t`: saniye. */
    render(t: number, turn: number) {
      if (!current) return;
      const entry = cache.get(current)!;
      entry.update?.(t);
      spin.rotation.y = FRONT[current] + turn;
      // Hafif süzülme: zemin gölgesi yerinde kalır.
      entry.holder.position.y = Math.sin(t * 1.2) * 0.012;
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      disposeLight();
      // Sahnede olmayan türler de dahil: önbellekteki bütün nesneler, dokular ve sprite malzemeleri.
      const roots: THREE.Object3D[] = [scene, ...Array.from(cache.values()).map((e) => e.holder)];
      roots.forEach((root) => root.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!m) return;
        (o as THREE.Mesh).geometry?.dispose();
        (Array.isArray(m) ? m : [m]).forEach((x) => { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); });
      }));
      renderer.dispose();
      // Tuval sayfadan kalktıysa bağlam bırakılır (çipler arası gezinirken sınır dolmasın); yeniden takılıyorsa dokunulmaz.
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss(); }, 0);
    },
  };
}

export type GiftScene = ReturnType<typeof createGiftScene>;

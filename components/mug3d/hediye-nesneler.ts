/**
 * Hediyelik tanıtım sahnesi: kar küresi, kokulu mum ve peluş anahtarlık, hepsi kodla üretilmiş basit biçimler.
 * Ana sayfadaki deneme açılış ekranında kupanın yerine geçer; aynı stüdyo ışığını kullanır.
 */
import * as THREE from 'three';
import { lightStudio, shadowTexture } from './studyo';

export type GiftKind = 'kure' | 'mum' | 'pelus';

const FOV = 28;
/** Her nesne bu yüksekliğe ölçeklenir; böylece üçü de aynı kadrajda durur. */
const TARGET_HEIGHT: Record<GiftKind, number> = { kure: 1.55, mum: 1.0, pelus: 1.2 };
/** Başlangıçta önün kameraya bakması için gereken dönüş (peluşun yüzü +x yönündedir). */
const FRONT: Record<GiftKind, number> = { kure: 0, mum: 0, pelus: -1.0 };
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

/** Işıklı, karlı küre: lacivert kaide, içinde ev ve iki ağaç, düşen kar. */
function buildGlobe(): Built {
  const group = new THREE.Group();
  const navy = std(0x1b2257, { roughness: 0.35, metalness: 0.15 });
  const gold = std(0xffc51b, { roughness: 0.28, metalness: 0.85 });
  group.add(lathe([[0, 0], [0.62, 0], [0.66, 0.05], [0.64, 0.2], [0.52, 0.3], [0.46, 0.34], [0, 0.34]], navy));
  group.add(mesh(new THREE.TorusGeometry(0.5, 0.025, 12, 64), gold, 0, 0.345, 0).rotateX(Math.PI / 2));

  const centre = new THREE.Vector3(0, 0.34 + 0.52, 0);
  const radius = 0.52;
  const inside = new THREE.Group();
  inside.position.copy(centre);
  group.add(inside);

  // Kar zemini: kürenin alt kapağı.
  inside.add(mesh(new THREE.SphereGeometry(radius * 0.97, 48, 16, 0, Math.PI * 2, Math.PI * 0.74, Math.PI * 0.26), std(0xffffff, { roughness: 0.9 })));
  const house = new THREE.Group();
  house.position.set(0, -0.31, 0);
  house.add(mesh(new THREE.BoxGeometry(0.26, 0.18, 0.2), std(0xfff4e0, { roughness: 0.8 }), 0, 0.09, 0));
  house.add(mesh(new THREE.ConeGeometry(0.2, 0.14, 4), std(0xe24b4a), 0, 0.25, 0).rotateY(Math.PI / 4));
  house.add(mesh(new THREE.BoxGeometry(0.05, 0.09, 0.01), std(0xffc51b, { emissive: 0xffa500, emissiveIntensity: 0.6 }), 0, 0.07, 0.101));
  inside.add(house);
  const tree = (x: number, z: number, s: number) => {
    const t = new THREE.Group();
    t.position.set(x, -0.31, z);
    t.add(mesh(new THREE.CylinderGeometry(0.01, 0.012, 0.05, 8), std(0x5b3a1e), 0, 0.025, 0));
    [0.14, 0.1, 0.065].forEach((r, i) => t.add(mesh(new THREE.ConeGeometry(r, 0.14, 10), std(0x2f7d4f), 0, 0.1 + i * 0.075, 0)));
    t.scale.setScalar(s);
    return t;
  };
  inside.add(tree(-0.2, 0.06, 1), tree(0.19, -0.05, 0.85), tree(0.12, 0.17, 0.6));

  // Düşen kar.
  const count = 140;
  const positions = new Float32Array(count * 3);
  const seeds = Array.from({ length: count }, () => ({ a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()) * radius * 0.82, p: Math.random(), v: 0.05 + Math.random() * 0.07 }));
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const snow = new THREE.Points(geometry, new THREE.PointsMaterial({ map: flakeTexture(), size: 0.035, transparent: true, depthWrite: false, sizeAttenuation: true }));
  snow.frustumCulled = false;
  inside.add(snow);

  // Cam: en sonda çizilir.
  const glass = mesh(new THREE.SphereGeometry(radius, 64, 40), new THREE.MeshPhysicalMaterial({
    color: 0xe8f2ff, transparent: true, opacity: 0.16, roughness: 0.02, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.6, depthWrite: false,
  }), centre.x, centre.y, centre.z);
  glass.renderOrder = 2;
  group.add(glass);

  const update = (t: number) => {
    seeds.forEach((s, i) => {
      const f = (s.p + t * s.v) % 1;
      const y = radius * 0.8 - f * radius * 1.45;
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

/** Metal kutuda kokulu mum: altın rengi kutu, krem mum, titreyen alev ve ışıma. */
function buildCandle(): Built {
  const group = new THREE.Group();
  const gold = std(0xd9a441, { roughness: 0.28, metalness: 0.9 });
  group.add(lathe([[0, 0], [0.5, 0], [0.52, 0.03], [0.52, 0.4], [0.5, 0.42], [0.47, 0.41], [0.47, 0.38], [0, 0.38]], gold, 72));
  group.add(mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.02, 64), std(0xfff1d2, { roughness: 0.85 }), 0, 0.37, 0));
  group.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8), std(0x2a2118), 0, 0.42, 0));
  // Yanda duran kapak.
  const lid = lathe([[0, 0], [0.54, 0], [0.54, 0.09], [0.5, 0.1], [0, 0.1]], gold, 72);
  lid.position.set(0.78, 0.0, 0.25);
  lid.rotation.z = -0.0;
  group.add(lid);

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
  light.position.set(0, 0.55, 0.1);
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

/** Kapibara peluş anahtarlık: kahverengi gövde, yuvarlak kafa, küçük kulaklar, halka. */
function buildPlush(): Built {
  const group = new THREE.Group();
  const fur = std(0xa9774a, { roughness: 1 });
  const furLight = std(0xc99a68, { roughness: 1 });
  const dark = std(0x1c1410, { roughness: 0.25 });
  const body = mesh(new THREE.SphereGeometry(0.5, 40, 28), fur, 0, 0.36, 0);
  body.scale.set(1.08, 0.78, 0.8);
  group.add(body);
  const head = mesh(new THREE.SphereGeometry(0.34, 40, 28), fur, 0.5, 0.58, 0);
  head.scale.set(1, 0.92, 0.95);
  group.add(head);
  const snout = mesh(new THREE.SphereGeometry(0.19, 32, 24), furLight, 0.76, 0.5, 0);
  snout.scale.set(0.95, 0.72, 0.95);
  group.add(snout);
  group.add(mesh(new THREE.SphereGeometry(0.045, 16, 12), dark, 0.93, 0.56, 0));
  for (const z of [-0.15, 0.15]) {
    group.add(mesh(new THREE.SphereGeometry(0.04, 16, 12), dark, 0.74, 0.68, z));
    group.add(scaled(mesh(new THREE.SphereGeometry(0.075, 20, 14), fur, 0.42, 0.88, z * 1.6), 1, 0.8, 0.7));
    group.add(scaled(mesh(new THREE.SphereGeometry(0.115, 24, 16), furLight, 0.62, 0.55, z * 1.7), 0.9, 0.55, 0.6));
  }
  for (const [x, z] of [[0.3, 0.26], [0.3, -0.26], [-0.34, 0.26], [-0.34, -0.26]] as const) {
    const leg = mesh(new THREE.CapsuleGeometry(0.075, 0.1, 8, 14), fur, x, 0.09, z);
    group.add(leg);
  }
  // Anahtarlık halkası ve zincir.
  const ring = new THREE.Group();
  const metal = std(0xc8ccd6, { roughness: 0.25, metalness: 0.95 });
  ring.add(mesh(new THREE.TorusGeometry(0.11, 0.018, 12, 40), metal, -0.05, 0.9, 0));
  ring.add(mesh(new THREE.TorusGeometry(0.06, 0.014, 10, 24), metal, -0.05, 1.01, 0).rotateY(Math.PI / 2));
  group.add(ring);
  group.add(mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.14, 8), metal, -0.05, 0.78, 0));
  return { group };
}

const BUILDERS: Record<GiftKind, () => Built> = { kure: buildGlobe, mum: buildCandle, pelus: buildPlush };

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
  let aspect = 1;

  const prepare = (kind: GiftKind) => {
    let entry = cache.get(kind);
    if (entry) return entry;
    const built = BUILDERS[kind]();
    // Nesne ölçeklenir, ortalanır ve tabanı zemine (y = 0) oturur.
    const box = new THREE.Box3().setFromObject(built.group);
    const size = box.getSize(new THREE.Vector3());
    // Hem yüksekliği hem eni kadraja sığsın (mumun yanındaki kapak gibi geniş parçalar için).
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
    show(kind: GiftKind) {
      if (current === kind) return;
      if (current) {
        const old = cache.get(current)!.holder;
        spin.remove(old);
        old.traverse((o) => { if (o instanceof THREE.PointLight) o.visible = false; });
      }
      current = kind;
      const entry = prepare(kind);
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

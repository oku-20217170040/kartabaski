/**
 * Ana sayfadaki gerçek zamanlı Latte Fincanı: boştayken yavaşça döner, sürüklenince her yöne çevrilir,
 * iki parmakla (ya da tıklandıktan sonra tekerlekle) yakınlaşır. Gövde ölçüleri tools/latte-render/model.py ile
 * aynıdır; T kulp o modelden dışa verilir. Ön yüz baskısı kulp soldayken, arka yüz sağdayken karşıya bakar.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { PrintContent } from '@/lib/mug-print';
import { drawPrint } from '@/lib/mug-print';
import { mugModelFor, printSize } from '@/lib/mug3d';
import { SIDE_LABELS, SideId } from '@/lib/design-sides';

const HEIGHT = 0.9375;
const BODY = '#F6F2E5';
/** Baskı alanının en/boy oranı tasarım ekranı ve baskı dosyasıyla aynıdır. */
const SHEET = printSize(mugModelFor('Latte Fincanı')!, 1400);
const PRINT = { height: 0.67, centerY: 0.55, radius: 0.5012, angle: (0.67 * SHEET.width) / (SHEET.height * 0.5012) };
const FOV = 14;
/** Poster (önceden çizilmiş kare) ile aynı kadraj: dönmeye başlayınca eksene ortalanıp biraz uzaklaşır. */
const POSTER = { x: -0.17, half: 0.7 };
const SPIN = { x: 0, half: 0.86 };
const CENTER_Y = 0.455;
const HOME_TILT = (6 * Math.PI) / 180;
const SPIN_TILT = 0.2;
/** Parmak kalktıktan sonra dönüşün yeniden başlaması. */
const IDLE_MS = 1200;
const TILT = { min: -0.6, max: 1.25 };
const ZOOM = { min: 0.85, max: 1.7 };

type Point = [number, number];

/** Catmull-Rom ile yumuşatılmış profil. */
function smooth(points: Point[], steps = 5): THREE.Vector2[] {
  const out: THREE.Vector2[] = [];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p = [points[Math.max(i - 1, 0)], points[i], points[i + 1], points[Math.min(i + 2, points.length - 1)]];
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const at = (k: 0 | 1) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * t + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * t * t
        + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * t * t * t);
      out.push(new THREE.Vector2(at(0), at(1)));
    }
  }
  const [x, y] = points[points.length - 1];
  out.push(new THREE.Vector2(x, y));
  return out;
}

/** Ayak, yuvarlak alt köşe, düz duvar, yarım daire ağız dudağı ve iç yüzey. */
function bodyProfile(): THREE.Vector2[] {
  const foot: Point[] = [[0.001, 0.016], [0.2, 0.016], [0.315, 0.012], [0.34, 0.001], [0.362, 0.003], [0.379, 0.018], [0.386, 0.038],
    [0.386, 0.052], [0.383, 0.058], [0.394, 0.06], [0.425, 0.068], [0.452, 0.09], [0.472, 0.122], [0.487, 0.16], [0.496, 0.205], [0.5, 0.265], [0.5, 0.3]];
  const inner: Point[] = [[0.466, 0.3], [0.462, 0.2], [0.445, 0.13], [0.4, 0.092], [0.3, 0.08], [0.001, 0.078]];
  const lip = 0.017;
  const rim = Array.from({ length: 25 }, (_, k) => new THREE.Vector2(
    0.483 + lip * Math.cos((Math.PI * k) / 24), HEIGHT - lip + lip * Math.sin((Math.PI * k) / 24),
  ));
  return [...smooth(foot), ...rim, ...smooth(inner)];
}

/** Stüdyo yansıması: gri oda, sol üstte geniş ışık, sağda parlak çizgiyi veren dar şerit. */
function studio(): THREE.Scene {
  const room = new THREE.Scene();
  room.add(new THREE.Mesh(new THREE.BoxGeometry(16, 16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.52, 0.53, 0.55), side: THREE.BackSide })));
  const panel = (position: [number, number, number], width: number, height: number, power: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power) }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0.4, 0);
    room.add(mesh);
  };
  panel([-4, 4.5, 4], 3.4, 3.4, 3.4);
  panel([3.6, 0.8, 3.2], 0.6, 6, 6.5);
  panel([-4.4, 0.8, 2.6], 0.8, 5, 3);
  panel([0, 7, -1], 5, 5, 1.3);
  panel([3, 2.5, -5], 2.5, 2.5, 2);
  return room;
}

function shadowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 30, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.55)');
  g.addColorStop(0.55, 'rgba(0,0,0,0.24)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

export interface VitrinSceneOptions {
  handleColor: string;
  /** Tuvalin dokunma kutusundan taşma oranı (yakınlaşınca kenarda kesilmesin). */
  bleed: number;
  /** Boştayken dönüş hızı (radyan/saniye). */
  spinSpeed: number;
}

export async function createVitrinScene(host: HTMLElement, options: VitrinSceneOptions) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.18;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = studio();
  const environment = pmrem.fromScene(room, 0.015).texture;
  scene.environment = environment;
  scene.environmentIntensity = 1;
  const key = new THREE.DirectionalLight(0xfff4e4, 1.15);
  key.position.set(-2.2, 3, 2);
  scene.add(key);

  const glaze = { roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.04 };
  const porcelain = new THREE.MeshPhysicalMaterial({ ...glaze, color: BODY, side: THREE.DoubleSide });
  const colored = new THREE.MeshPhysicalMaterial({ ...glaze, color: options.handleColor });

  const mug = new THREE.Group();
  mug.add(new THREE.Mesh(new THREE.LatheGeometry(bodyProfile(), 128), porcelain));
  const gltf = await new GLTFLoader().loadAsync('/vitrin/latte/latte-kulp.glb');
  gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) o.material = o.name === 'tutamak' ? colored : porcelain; });
  // Modelde kulp sağda; baskıda "ön yüz" kulp soldayken karşıya bakandır.
  gltf.scene.rotation.y = Math.PI;
  mug.add(gltf.scene);

  const face3d = (middle: number) => {
    const sheet = document.createElement('canvas');
    sheet.width = SHEET.width;
    sheet.height = SHEET.height;
    const texture = new THREE.CanvasTexture(sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(PRINT.radius, PRINT.radius, PRINT.height, 96, 1, true, middle - PRINT.angle / 2, PRINT.angle),
      new THREE.MeshPhysicalMaterial({ ...glaze, map: texture, transparent: true, depthWrite: false }),
    );
    mesh.position.y = PRINT.centerY;
    mug.add(mesh);
    return { sheet, texture, mesh };
  };
  const prints = { front: face3d(0), back: face3d(Math.PI) };
  prints.back.mesh.visible = false;

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.003;
  scene.add(shadow, mug);

  const canvas = renderer.domElement;
  host.appendChild(canvas);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60);

  // `framing`: 0 posterdeki kadraj, 1 dönüş kadrajı.
  const view = { turn: 0, tilt: HOME_TILT, zoom: 1, framing: 0 };
  const goal = { ...view };
  let velocity = 0;
  let spin = 0;
  let held = false;
  let paused = false;
  let visible = true;
  let idleAt = performance.now() + 900;
  let last = performance.now();
  let frame = 0;
  let disposed = false;
  let boxAspect = 1.2;

  const place = (v: typeof view, aspect: number, bleed: number) => {
    const x = THREE.MathUtils.lerp(POSTER.x, SPIN.x, v.framing);
    // Dar kutuda yükseklik de sığsın.
    const half = THREE.MathUtils.lerp(POSTER.half, SPIN.half, v.framing) * Math.max(1, 1.2 / aspect) * (1 + 2 * bleed);
    const distance = half / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * aspect) / v.zoom;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.position.set(x, CENTER_Y + Math.sin(v.tilt) * distance, Math.cos(v.tilt) * distance);
    camera.lookAt(x, CENTER_Y, 0);
    mug.rotation.y = v.turn;
  };

  const draw = () => {
    place(view, boxAspect, options.bleed);
    renderer.render(scene, camera);  };

  const request = () => { if (!frame && !disposed && visible) frame = requestAnimationFrame(tick); };

  const tick = (now: number) => {
    frame = 0;
    if (disposed) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    const spinning = !held && !paused && now > idleAt;
    // Dönüş yumuşak başlar ve durur.
    spin += ((spinning ? options.spinSpeed : 0) - spin) * Math.min(1, dt * 2.2);
    if (!held) {
      goal.turn += (velocity + spin) * dt;
      velocity *= Math.exp(-3.2 * dt);
      if (Math.abs(velocity) < 0.02) velocity = 0;
    }
    if (spinning) {
      const k = Math.min(1, dt * 0.9);
      goal.tilt += (SPIN_TILT - goal.tilt) * k;
      goal.zoom += (1 - goal.zoom) * k;
      goal.framing = 1;
    }
    const follow = 1 - Math.exp(-(held ? 26 : 12) * dt);
    view.turn += (goal.turn - view.turn) * follow;
    view.tilt += (goal.tilt - view.tilt) * follow;
    view.zoom += (goal.zoom - view.zoom) * follow;
    view.framing += (goal.framing - view.framing) * (1 - Math.exp(-2.4 * dt));
    draw();
    const moving = held || spinning || velocity !== 0 || Math.abs(spin) > 0.002
      || Math.abs(goal.turn - view.turn) + Math.abs(goal.tilt - view.tilt) + Math.abs(goal.zoom - view.zoom) + Math.abs(goal.framing - view.framing) > 0.002;
    // Bekleme süresi dolunca dönüş başlayacaksa döngü açık kalır.
    if (moving || !paused) request();
  };

  // Saat yalnız döngü dururken kurulur: her harekette kurulursa kareler arası süre sıfıra iner, fincan takılır.
  const wake = () => { if (!frame) last = performance.now(); request(); };
  const touched = () => { velocity = 0; spin = 0; idleAt = performance.now() + IDLE_MS; goal.framing = 1; };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    boxAspect = w / h;
    draw();
  };
  const sizeObserver = new ResizeObserver(resize);
  sizeObserver.observe(host);
  const seen = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; if (visible) wake(); });
  seen.observe(host);
  resize();
  wake();

  return {
    paint: (front: PrintContent, back?: PrintContent) => {
      drawPrint(prints.front.sheet, front);
      prints.front.texture.needsUpdate = true;
      prints.back.mesh.visible = Boolean(back);
      if (back) {
        drawPrint(prints.back.sheet, back);
        prints.back.texture.needsUpdate = true;
      }
      wake();
    },
    setHandle: (color: string) => { colored.color.set(color); draw(); },
    /** Parmak değdi: dönüş durur. */
    hold: () => { held = true; touched(); wake(); },
    release: (turnVelocity: number) => { held = false; velocity = THREE.MathUtils.clamp(turnVelocity, -9, 9); idleAt = performance.now() + IDLE_MS; wake(); },
    turnBy: (dx: number, dy: number) => {
      goal.turn += dx;
      goal.tilt = THREE.MathUtils.clamp(goal.tilt + dy, TILT.min, TILT.max);
      idleAt = performance.now() + IDLE_MS;
      goal.framing = 1;
      wake();
    },
    zoomBy: (factor: number) => {
      goal.zoom = THREE.MathUtils.clamp(goal.zoom * factor, ZOOM.min, ZOOM.max);
      idleAt = performance.now() + IDLE_MS * 2.5;
      wake();
    },
    /** Baskılı yüz karşıya gelir (yazı yazılırken, renk seçilirken). */
    face: (side: SideId = 'front', waitMs = IDLE_MS * 2) => {
      touched();
      const full = Math.PI * 2;
      const target = side === 'back' ? Math.PI : 0;
      goal.turn = target + Math.round((view.turn - target) / full) * full;
      goal.tilt = HOME_TILT;
      goal.zoom = 1;
      idleAt = performance.now() + waitMs;
      wake();
    },
    setPaused: (on: boolean) => { paused = on; if (!on) idleAt = performance.now() + IDLE_MS; wake(); },
    /** Sepet görüntüsü: zemin renginde JPEG. İki yüzlüde ön ve arka yan yana, altlarında adlarıyla. */
    snapshot: (background: string, twoSided = false): Promise<Blob | null> => {
      const size = renderer.getSize(new THREE.Vector2());
      const ratio = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(1008, 840, false);
      const out = document.createElement('canvas');
      out.width = twoSided ? 1680 : 1008;
      out.height = 840;
      const ctx = out.getContext('2d');
      if (ctx) {
        ctx.fillStyle = background;
        ctx.fillRect(0, 0, out.width, out.height);
        // Sepetteki küçük resim kare kırpılır: fincan ve tutamak ortadaki karede kalsın.
        const shoot = (side: SideId) => {
          place({ turn: side === 'back' ? Math.PI : 0, tilt: HOME_TILT, zoom: 1, framing: 0 }, 1.2, 0.13);
          // Arkada kulp sağdadır: kadraj ona göre kayar.
          if (side === 'back') camera.position.x -= 2 * POSTER.x;
          renderer.render(scene, camera);
        };
        if (twoSided) {
          (['front', 'back'] as const).forEach((side, i) => {
            shoot(side);
            ctx.drawImage(canvas, 84, 0, 840, 840, i * 840, 0, 840, 840);
            // Açık zeminde koyu, koyu zeminde beyaz ad.
            ctx.fillStyle = new THREE.Color(background).getHSL({ h: 0, s: 0, l: 0 }).l > 0.65 ? '#17171A' : '#fff';
            ctx.font = "700 42px 'Archivo Variable', sans-serif";
            ctx.textAlign = 'center';
            ctx.fillText(SIDE_LABELS[side], i * 840 + 420, 800);
          });
        } else {
          shoot('front');
          ctx.drawImage(canvas, 0, 0);
        }
      }
      renderer.setPixelRatio(ratio);
      renderer.setSize(size.x, size.y, false);
      draw();
      return ctx ? new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.9)) : Promise.resolve(null);
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frame);
      sizeObserver.disconnect();
      seen.disconnect();
      [scene, room].forEach((s) => s.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshPhysicalMaterial;
        m.map?.dispose();
        m.dispose();
      }));
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}

export type VitrinScene = Awaited<ReturnType<typeof createVitrinScene>>;

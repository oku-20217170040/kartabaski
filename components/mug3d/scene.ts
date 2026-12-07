/** three.js sahnesi: kupa geometrisi, ışık, döndürme ve ekran görüntüsü. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MugColors, MugModel } from '@/lib/mug3d';
import { MAGIC_COLD, handleFile, printSize } from '@/lib/mug3d';
import { bounds, buildBody, buildSaucer } from './geometry';
import { GLAZE, lightStudio, shadowTexture } from './studyo';
import { wallRadius } from './profiller';
import { SIDES, SIDE_LABELS, SideId } from '@/lib/design-sides';

const FOV = 18;
const MIN_ZOOM = 0.75;
const MAX_ZOOM = 1.6;
const MIN_TILT = -0.05;
const MAX_TILT = 0.75;
const SHOT_WIDTH = 960;
const SHOT_HEIGHT = 720;

export interface View { turn: number; tilt: number }
/**
 * Ön yüz karşıdakinin gördüğü yüzdür (kupa sağ elle tutulurken; kulp bakana göre solda), arka yüz içenin gördüğü yüz.
 */
export const VIEWS = {
  front: { turn: Math.PI, tilt: 0.27 },
  back: { turn: 0, tilt: 0.27 },
  handle: { turn: -Math.PI / 2, tilt: 0.27 },
} satisfies Record<string, View>;

export function createMugScene(host: HTMLElement, model: MugModel) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const unlight = lightStudio(renderer, scene, model.studio);

  const outer = new THREE.MeshPhysicalMaterial({ ...GLAZE, side: THREE.DoubleSide });
  const inner = new THREE.MeshPhysicalMaterial({ ...GLAZE, side: THREE.DoubleSide });
  // Golf dokulu bant mat sırdır.
  const bandMaterial = new THREE.MeshPhysicalMaterial({ ...GLAZE, ...(model.dimples && { roughness: 0.42, clearcoat: 0.2, specularIntensity: 0.55 }), side: THREE.DoubleSide });
  const gripMaterial = new THREE.MeshPhysicalMaterial(GLAZE);
  // Yatay duran tabak tavan ışığını çok yansıtır; koyu renk gri görünmesin diye parlaklığı kısılır.
  const saucerMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.08, specularIntensity: 0.45, side: THREE.DoubleSide });

  // `mug` döner; tabaklı fincanda kupa tabağın yuvasına oturur.
  const mug = new THREE.Group();
  const cup = new THREE.Group();
  cup.position.y = model.saucer?.seat ?? 0;
  mug.add(cup);
  cup.add(buildBody(model, outer, inner, bandMaterial));
  if (model.saucer) mug.add(buildSaucer(model, saucerMaterial));
  const size3d = bounds(model);

  // Baskı: gövdenin hemen üstünde, ön ve arka yüzü saran ince silindir parçaları.
  const size = printSize(model);
  const { angle, height, centerY } = model.print;
  const wall = (y: number) => (model.taper ? wallRadius(model, y) : model.radius) + 0.0012;
  const buildPrint = (middle: number) => {
    const sheet = document.createElement('canvas');
    sheet.width = size.width;
    sheet.height = size.height;
    const texture = new THREE.CanvasTexture(sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(wall(centerY + height / 2), wall(centerY - height / 2), height, 128, 1, true, middle - angle / 2, angle),
      new THREE.MeshPhysicalMaterial({ ...GLAZE, map: texture, transparent: true, depthWrite: false }),
    );
    mesh.position.y = centerY;
    cup.add(mesh);
    return { sheet, texture, mesh };
  };
  const prints: Record<SideId, ReturnType<typeof buildPrint>> = { front: buildPrint(Math.PI), back: buildPrint(0) };
  prints.back.mesh.visible = false;

  const footprint = Math.max(1.5, size3d.left * 2.2);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(footprint, footprint),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.6 }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -0.004;
  scene.add(shadow, mug);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const raycaster = new THREE.Raycaster();
  const target = new THREE.Vector3(0, size3d.top * (model.saucer ? 0.3 : 0.4), 0);
  const now: View & { zoom: number } = { ...VIEWS.front, zoom: 1 };
  const goal = { ...now };
  let spinning = false;
  // Sihirli Kupa: 1 sıcak (baskı görünür), 0 soğuk (siyah).
  let heat = 1;
  let heatGoal = 1;
  let hot = new THREE.Color();
  const cold = new THREE.Color(MAGIC_COLD);
  let grip = new THREE.Color();
  const applyHeat = (value: number) => {
    if (model.finish !== 'magic') return;
    outer.color.copy(cold).lerp(hot, value);
    gripMaterial.color.copy(cold).lerp(grip, value);
    SIDES.forEach((id) => { (prints[id].mesh.material as THREE.MeshPhysicalMaterial).opacity = value; });
  };
  let frame = 0;
  let disposed = false;

  const place = (view: View, zoom: number) => {
    mug.rotation.y = view.turn;
    // Kulp dönerken de kadraja sığsın: yarı genişlik ve yarı yükseklik.
    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const halfHeight = Math.max(0.58, size3d.top * 0.62 + (model.saucer ? 0.27 : 0.15));
    const halfWidth = size3d.right + 0.1;
    const distance = Math.max(halfHeight / t, halfWidth / (t * camera.aspect)) / zoom;
    camera.position.set(0, target.y + Math.sin(view.tilt) * distance, Math.cos(view.tilt) * distance);
    camera.lookAt(target);
  };

  const tick = () => {
    frame = 0;
    if (disposed) return;
    if (spinning) goal.turn += 0.012;
    let moving = spinning;
    for (const k of ['turn', 'tilt', 'zoom'] as const) {
      const d = goal[k] - now[k];
      if (Math.abs(d) > 0.0005) { now[k] += d * 0.18; moving = true; } else now[k] = goal[k];
    }
    if (Math.abs(heatGoal - heat) > 0.002) { heat += (heatGoal - heat) * 0.08; moving = true; } else heat = heatGoal;
    applyHeat(heat);
    place(now, now.zoom);
    renderer.render(scene, camera);
    if (moving) request();
  };
  const request = () => { if (!frame && !disposed) frame = requestAnimationFrame(tick); };

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = host;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Boyut değişince tuval silinir: hemen çiz.
    place(now, now.zoom);
    renderer.render(scene, camera);
  };
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();

  // Kulp Blender modelinden gelir: `boyun` gövde, `tutamak` kulp, `alt` bant rengindedir.
  const parts: Record<string, THREE.Material> = { boyun: outer, tutamak: gripMaterial, alt: bandMaterial };
  const ready = new GLTFLoader().loadAsync(handleFile(model)).then((gltf) => {
    const meshes: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
    if (disposed) { meshes.forEach((o) => o.geometry.dispose()); return; }
    meshes.forEach((o) => { o.material = parts[o.name.split('_')[0]] ?? outer; });
    cup.add(gltf.scene);
    request();
  });

  return {
    /** Kulp yüklenince çözülür. */
    ready,
    sheets: { front: prints.front.sheet, back: prints.back.sheet },
    canvas: renderer.domElement,
    printChanged: (side: SideId) => { prints[side].texture.needsUpdate = true; request(); },
    /**
     * Ekran noktasının baskı alanındaki yeri (0–1, sol üstten). Nokta baskı alanında değilse
     * ya da önünde kulp varsa null.
     */
    pick: (clientX: number, clientY: number): { side: SideId; u: number; v: number } | null => {
      const r = renderer.domElement.getBoundingClientRect();
      if (!r.width || !r.height) return null;
      raycaster.setFromCamera(new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1), camera);
      mug.updateMatrixWorld();
      const first = raycaster.intersectObject(mug, true).find((h) => h.object.visible);
      const side = SIDES.find((id) => prints[id].mesh === first?.object);
      return side && first?.uv ? { side, u: first.uv.x, v: 1 - first.uv.y } : null;
    },
    setBackVisible: (on: boolean) => { prints.back.mesh.visible = on; request(); },
    setColors: (c: MugColors) => {
      outer.color.set(c.body);
      inner.color.set(c.inner);
      bandMaterial.color.set(c.band);
      saucerMaterial.color.set(c.saucer);
      gripMaterial.color.set(c.handle);
      grip = new THREE.Color(c.handle);
      hot = new THREE.Color(c.body);
      applyHeat(heat);
      request();
    },
    turnBy: (dx: number, dy: number) => {
      spinning = false;
      goal.turn += dx;
      goal.tilt = THREE.MathUtils.clamp(goal.tilt + dy, MIN_TILT, MAX_TILT);
      request();
    },
    zoomBy: (factor: number) => { goal.zoom = THREE.MathUtils.clamp(goal.zoom * factor, MIN_ZOOM, MAX_ZOOM); request(); },
    show: (view: View) => {
      spinning = false;
      // En kısa yoldan dön.
      const full = Math.PI * 2;
      goal.turn = view.turn + Math.round((now.turn - view.turn) / full) * full;
      goal.tilt = view.tilt;
      goal.zoom = 1;
      request();
    },
    setSpinning: (on: boolean) => { spinning = on; request(); },
    setCold: (on: boolean) => { heatGoal = on ? 0 : 1; request(); },
    /**
     * Verilen zemin rengiyle JPEG yapar. Tek yüzde önden kare görüntü (küçük resimde kulp kesilmesin);
     * iki yüzde ön ve arka yan yana, altlarında adlarıyla.
     */
    snapshot: async (background: string, twoSided = false, scale = 1): Promise<Blob | null> => {
      await ready.catch(() => {});
      if (disposed) return null;
      // Ekrandaki alan küçük ya da gizli olsa da görüntü aynı boyda alınır.
      const shown = renderer.getSize(new THREE.Vector2());
      const ratio = renderer.getPixelRatio();
      const aspect = camera.aspect;
      renderer.setPixelRatio(1);
      renderer.setSize(Math.round(SHOT_WIDTH * scale), Math.round(SHOT_HEIGHT * scale), false);
      camera.aspect = SHOT_WIDTH / SHOT_HEIGHT;
      camera.updateProjectionMatrix();
      const { width, height } = renderer.domElement;
      const restore = () => {
        renderer.setPixelRatio(ratio);
        renderer.setSize(shown.x, shown.y, false);
        camera.aspect = aspect;
        camera.updateProjectionMatrix();
        place(now, now.zoom);
        renderer.render(scene, camera);
      };
      const out = document.createElement('canvas');
      const ctx = out.getContext('2d');
      if (!ctx) { restore(); return null; }
      out.width = twoSided ? height * 2 : Math.max(width, height);
      out.height = twoSided ? height : out.width;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, out.width, out.height);
      // Sepet görüntüsünde baskı görünür.
      applyHeat(1);
      if (twoSided) {
        SIDES.forEach((side, i) => {
          place(VIEWS[side], 1);
          camera.updateMatrixWorld();
          renderer.render(scene, camera);
          // Kulp bir yana taşar: kesit, kupanın ekrandaki sınırlarına göre alınır.
          const edge = (x: number) => ((new THREE.Vector3(x, target.y, 0).project(camera).x + 1) / 2) * width;
          const a = edge(side === 'back' ? -size3d.left : -size3d.right);
          const b = edge(side === 'back' ? size3d.right : size3d.left);
          const crop = Math.max(height, (b - a) * 1.08);
          const fitted = (height * height) / crop;
          ctx.drawImage(renderer.domElement, (a + b - crop) / 2, 0, crop, height, i * height, (height - fitted) / 2, height, fitted);
          ctx.fillStyle = '#17171A';
          ctx.font = `700 ${Math.round(height * 0.055)}px 'Archivo Variable', sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(SIDE_LABELS[side], i * height + height / 2, height * 0.95);
        });
      } else {
        place(VIEWS.front, 1);
        renderer.render(scene, camera);
        ctx.drawImage(renderer.domElement, (out.width - width) / 2, (out.height - height) / 2);
      }
      applyHeat(heat);
      restore();
      request();
      return new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.9));
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshPhysicalMaterial;
        m.map?.dispose();
        m.dispose();
      });
      unlight();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}

export type MugScene = ReturnType<typeof createMugScene>;

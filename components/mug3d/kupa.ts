/** Tek bir kupanın üç boyutlu parçaları: gövde, tabak, kulp, baskı yüzeyleri ve renkleri (tasarım ekranı ve vitrin ortak). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MugColors, MugModel } from '@/lib/mug3d';
import { MAGIC_COLD, handleFile, printSize } from '@/lib/mug3d';
import { bounds, buildBody, buildSaucer } from './geometry';
import { GLAZE, shadowTexture } from './studyo';
import { wallRadius } from './profiller';
import { SIDES, SideId } from '@/lib/design-sides';

export function buildMug(model: MugModel, anisotropy: number, sheetWidth?: number) {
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
  const size = printSize(model, sheetWidth);
  const { angle, height, centerY } = model.print;
  const wall = (y: number) => (model.taper ? wallRadius(model, y) : model.radius) + 0.0012;
  const buildPrint = (middle: number) => {
    const sheet = document.createElement('canvas');
    sheet.width = size.width;
    sheet.height = size.height;
    const texture = new THREE.CanvasTexture(sheet);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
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

  const cold = new THREE.Color(MAGIC_COLD);
  let hot = new THREE.Color();
  let grip = new THREE.Color();
  let heat = 1;
  /** Sihirli Kupa: 1 sıcak (baskı görünür), 0 soğuk (siyah). */
  const applyHeat = (value: number) => {
    heat = value;
    if (model.finish !== 'magic') return;
    outer.color.copy(cold).lerp(hot, value);
    gripMaterial.color.copy(cold).lerp(grip, value);
    SIDES.forEach((id) => { (prints[id].mesh.material as THREE.MeshPhysicalMaterial).opacity = value; });
  };
  const setColors = (c: MugColors) => {
    outer.color.set(c.body);
    inner.color.set(c.inner);
    bandMaterial.color.set(c.band);
    saucerMaterial.color.set(c.saucer);
    gripMaterial.color.set(c.handle);
    grip = new THREE.Color(c.handle);
    hot = new THREE.Color(c.body);
    applyHeat(heat);
  };
  let disposed = false;
  // Kulp Blender modelinden gelir: `boyun` gövde, `tutamak` kulp, `alt` bant rengindedir.
  const parts: Record<string, THREE.Material> = { boyun: outer, tutamak: gripMaterial, alt: bandMaterial };
  const ready = new GLTFLoader().loadAsync(handleFile(model)).then((gltf) => {
    const meshes: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
    if (disposed) { meshes.forEach((o) => o.geometry.dispose()); return; }
    meshes.forEach((o) => { o.material = parts[o.name.split('_')[0]] ?? outer; });
    cup.add(gltf.scene);
  });


  return {
    /** Dönen grup; `cup` tabaklı fincanda tabağın üstünde durur. */
    mug,
    cup,
    shadow,
    prints,
    size3d,
    /** Kulp yüklenince çözülür. */
    ready,
    setColors,
    applyHeat,
    dispose: () => {
      disposed = true;
      [mug, shadow].forEach((root) => root.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        const m = o.material as THREE.MeshPhysicalMaterial;
        m.map?.dispose();
        m.dispose();
      }));
    },
  };
}

export type Mug = ReturnType<typeof buildMug>;

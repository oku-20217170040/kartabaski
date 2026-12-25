/** Tek bir kupanın üç boyutlu parçaları: gövde, tabak, kulp, baskı yüzeyleri ve renkleri (tasarım ekranı ve vitrin ortak). */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { MugColors, MugModel } from '@/lib/mug3d';
import { MAGIC_COLD, handleFile, printSize } from '@/lib/mug3d';
import { bounds, buildBody, buildPlug, buildSaucer } from './geometry';
import { GLAZE, shadowTexture } from './studyo';
import { bodyProfile, wallRadius } from './profiller';
import { ORDER, addFarHalf, glassMaterial, halfOnly } from './cam';
import { SIDES, SideId } from '@/lib/design-sides';

export function buildMug(model: MugModel, anisotropy: number, sheetWidth?: number) {
  const clear = model.finish === 'glass';
  // Camın iç tabanı: iç çizginin son noktası.
  const floor = clear ? bodyProfile(model).inner.slice(-1)[0][1] : 0;
  const glass = (kind: 'wall' | 'rod', half: 'far' | 'near') => glassMaterial(kind, half, model.height, floor);
  const outer = clear ? glass('wall', 'near') : new THREE.MeshPhysicalMaterial({ ...GLAZE, side: THREE.DoubleSide });
  const inner = clear ? glass('wall', 'near') : new THREE.MeshPhysicalMaterial({ ...GLAZE, side: THREE.DoubleSide });
  // Golf dokulu bant mat sırdır.
  // Silikon kılıf ve kapağı mattır.
  const bandMaterial = new THREE.MeshPhysicalMaterial({
    ...GLAZE, ...(model.dimples && { roughness: 0.42, clearcoat: 0.2, specularIntensity: 0.55 }),
    ...(model.matte && { roughness: 0.55, clearcoat: 0, specularIntensity: 0.45 }), side: THREE.DoubleSide,
  });
  const gripMaterial = clear ? glass('rod', 'near') : new THREE.MeshPhysicalMaterial(GLAZE);
  // Termos kapağı sert plastiktir: kılıftan biraz daha parlak, kenarları ve sürgüsü seçilir.
  const lidMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.2, clearcoatRoughness: 0.3, specularIntensity: 0.7 });
  // Yatay duran tabak tavan ışığını çok yansıtır; koyu renk gri görünmesin diye parlaklığı kısılır.
  const saucerMaterial = new THREE.MeshPhysicalMaterial({ roughness: 0.16, clearcoat: 0.6, clearcoatRoughness: 0.08, specularIntensity: 0.45, side: THREE.DoubleSide });

  // `mug` döner; tabaklı fincanda kupa tabağın yuvasına oturur.
  const mug = new THREE.Group();
  const cup = new THREE.Group();
  cup.position.y = model.saucer?.seat ?? 0;
  mug.add(cup);
  const body = buildBody(model, outer, inner, bandMaterial);
  cup.add(body);
  if (clear) {
    (body.children as THREE.Mesh[]).slice().forEach((mesh) => {
      const wall = mesh.material === outer ? 'outer' : 'inner';
      mesh.renderOrder = ORDER.near[wall];
      addFarHalf(mesh, glass('wall', 'far'), ORDER.far[wall]);
    });
  }
  const sleeve = body.getObjectByName('kilif');
  // Kapak kendi ekseninde dönüp kalkabilsin diye ayrı gruptadır; altında ağza giren contalı tıpa vardır.
  const lid = model.lid ? new THREE.Group() : undefined;
  if (lid) {
    lid.add(buildPlug(model, lidMaterial));
    cup.add(lid);
  }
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
    // Tam tur saran baskıda (termos) iki yüz yan yana gelir, üst üste binmez.
    const sweep = Math.min(angle, Math.PI);
    const geometry = new THREE.CylinderGeometry(model.radius + 0.0012, model.radius + 0.0012, height, 128, model.taper ? 32 : 1, true, middle - sweep / 2, sweep);
    if (model.taper) {
      // Her halka gövde duvarının o yükseklikteki yarıçapına oturur.
      const p = geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i += 1) {
        const scale = wall(centerY + p.getY(i)) / (model.radius + 0.0012);
        p.setX(i, p.getX(i) * scale);
        p.setZ(i, p.getZ(i) * scale);
      }
      geometry.computeVertexNormals();
    }
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshPhysicalMaterial({ ...GLAZE, map: texture, transparent: true, depthWrite: false, side: clear ? THREE.DoubleSide : THREE.FrontSide }),
    );
    if (clear) {
      // Camda karşı yüzün baskısı içeriden, ters görünür.
      halfOnly(mesh.material, 'near');
      mesh.renderOrder = ORDER.near.print;
      addFarHalf(mesh, halfOnly(mesh.material.clone(), 'far'), ORDER.far.print);
    }
    mesh.position.y = centerY;
    cup.add(mesh);
    return { sheet, texture, mesh };
  };
  const prints: Record<SideId, ReturnType<typeof buildPrint>> = { front: buildPrint(Math.PI), back: buildPrint(0) };
  prints.back.mesh.visible = false;

  // Cam ışığı geçirir: gölgesi açıktır.
  const shadowPower = clear ? 0.45 : 1;
  const footprint = Math.max(1.5, size3d.left * 2.2);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(footprint, footprint),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, opacity: 0.6 * shadowPower }),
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
    fadePrint(value);
  };
  /** Baskının görünürlüğü (camda arka yarı da aynı anda solar). */
  const fadePrint = (value: number) => SIDES.forEach((id) => prints[id].mesh.traverse((o) => {
    ((o as THREE.Mesh).material as THREE.MeshPhysicalMaterial).opacity = value;
  }));
  const setColors = (c: MugColors) => {
    if (clear) return;
    outer.color.set(c.body);
    inner.color.set(c.inner);
    bandMaterial.color.set(c.band);
    lidMaterial.color.set(c.band);
    saucerMaterial.color.set(c.saucer);
    gripMaterial.color.set(c.handle);
    grip = new THREE.Color(c.handle);
    hot = new THREE.Color(c.body);
    applyHeat(heat);
  };
  let disposed = false;
  // Kulp (termosta kapak) Blender modelinden gelir: `boyun` gövde, `tutamak` kulp, `alt` ve `kapak` bant rengindedir.
  const parts: Record<string, THREE.Material> = { boyun: clear ? gripMaterial : outer, tutamak: gripMaterial, alt: bandMaterial, kapak: lidMaterial };
  const ready = new GLTFLoader().loadAsync(handleFile(model)).then((gltf) => {
    const meshes: THREE.Mesh[] = [];
    gltf.scene.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
    if (disposed) { meshes.forEach((o) => o.geometry.dispose()); return; }
    meshes.forEach((o) => { o.material = parts[o.name.split('_')[0]] ?? outer; });
    if (clear) {
      meshes.forEach((o) => {
        o.renderOrder = ORDER.near.grip;
        addFarHalf(o, glass('rod', 'far'), ORDER.far.grip);
      });
    }
    (lid ?? cup).add(gltf.scene);
  });


  return {
    /** Dönen grup; `cup` tabaklı fincanda tabağın üstünde durur. */
    mug,
    cup,
    sleeve,
    lid,
    shadow,
    prints,
    size3d,
    /** Kulp yüklenince çözülür. */
    ready,
    setColors,
    applyHeat,
    fadePrint,
    /** Temas gölgesinin koyuluk payı. */
    shadowPower,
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

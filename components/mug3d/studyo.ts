/** Ürün stüdyosu: yansıma ortamı, sır ayarı ve temas gölgesi (ana sayfa vitriniyle aynı ışık düzeni; beyaz kupada çizgi yansıma biraz yumuşatıldı). */
import * as THREE from 'three';

export const EXPOSURE = 1.18;
export const GLAZE = { roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.08 };

/** Gri oda, sol üstte geniş ışık, sağda parlak çizgiyi veren dar şerit. */
function room(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(16, 16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.52, 0.53, 0.55), side: THREE.BackSide })));
  const panel = (position: [number, number, number], width: number, height: number, power: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power) }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0.4, 0);
    scene.add(mesh);
  };
  panel([-4, 4.5, 4], 3.4, 3.4, 3.4);
  panel([3.6, 0.8, 3.2], 0.6, 6, 6.5);
  panel([-4.4, 0.8, 2.6], 0.8, 5, 3);
  panel([0, 7, -1], 5, 5, 1.3);
  panel([3, 2.5, -5], 2.5, 2.5, 2);
  return scene;
}

/**
 * Beyaz porselen: ürün fotoğrafındaki gibi geniş, yumuşak ışık. Çizgi şerit yoktur; sırın parlaklığını
 * iki yandaki ince, yumuşak şeritler verir, yanlar hafif gölgelenerek biçimi belli eder.
 */
function softRoom(): THREE.Scene {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(16, 16, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.42, 0.43), side: THREE.BackSide })));
  const panel = (position: [number, number, number], width: number, height: number, power: number) => {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power) }));
    mesh.position.set(...position);
    mesh.lookAt(0, 0.4, 0);
    scene.add(mesh);
  };
  panel([0.5, 1.4, 6], 7, 5, 0.95);
  panel([-4.2, 3.8, 3.6], 3, 3.6, 3);
  panel([5, 1.6, 0.6], 2.6, 5.5, 1.3);
  panel([0, 7, 0], 7, 7, 1.5);
  // Dik duvardaki parlama: kamera yukarıdan baktığı için şeritler alçağa iner.
  panel([-4.6, 0.3, 2.9], 0.55, 4.6, 5);
  panel([-3.7, 0.3, 3.9], 0.18, 4, 4);
  panel([4.3, 0.3, 2.2], 0.45, 4.2, 3.6);
  panel([3, 2.5, -5], 2.5, 2.5, 1.8);
  return scene;
}

/** Sahneye stüdyo yansımasını ve ana ışığı ekler; dönen işlev belleği bırakır. */
export function lightStudio(renderer: THREE.WebGLRenderer, scene: THREE.Scene, kind?: 'porcelain') {
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const stage = kind === 'porcelain' ? softRoom() : room();
  const environment = pmrem.fromScene(stage, 0.045).texture;
  scene.environment = environment;
  const key = new THREE.DirectionalLight(0xfff4e4, 1.15);
  key.position.set(-2.2, 3, 2);
  scene.add(key);
  stage.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    (o.material as THREE.Material).dispose();
  });
  pmrem.dispose();
  return () => environment.dispose();
}

export function shadowTexture() {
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

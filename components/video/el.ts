// Kupayı tutan el (yüz yok, yalnız el ve kazak kolu). Model: tools/seri/film.py `el-glb`.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const LOOK: Record<string, { color: string; roughness: number }> = {
  ten: { color: '#B27B5A', roughness: 0.6 },
  tirnak: { color: '#D0A088', roughness: 0.3 },
  kol: { color: '#39457F', roughness: 0.95 },
};

export async function loadHand(): Promise<THREE.Group> {
  const { scene } = await new GLTFLoader().loadAsync('/video-esya/el.glb');
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const name = (o.material as THREE.Material).name.split('.')[0];
    (o.material as THREE.Material).dispose();
    o.material = new THREE.MeshStandardMaterial(LOOK[name] ?? LOOK.ten);
  });
  return scene;
}

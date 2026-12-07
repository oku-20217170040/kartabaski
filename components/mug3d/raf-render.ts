/**
 * Açılış ekranlarının çizicisi: tek bir WebGL bağlamı kupaları sırayla çizer ve sonucu her kupanın kendi
 * 2D tuvaline kopyalar. Böylece onlarca kupa tek sayfada durur, kaydırma tarayıcının kendi kaydırmasıdır.
 */
import * as THREE from 'three';
import { MUG_MODELS, MugModelId, mugPalette } from '@/lib/mug3d';
import { PrintContent, drawPrint, whenFontReady } from '@/lib/mug-print';
import { buildMug } from './kupa';
import { lightStudio } from './studyo';

const FOV = 18;
const FRONT = Math.PI;
const TILT = 0.22;
/** Gerçek boy kadrajında görünen yükseklik (cm): en uzun kupa ve altında biraz zemin. */
export const REAL_FRAME_CM = 11.4;

export interface Pose {
  /** Önden sapma (radyan). */
  turn?: number;
  /** Sihirli Kupa: 1 sıcak, 0 soğuk. */
  heat?: number;
  /** Tabaklı fincanda kupanın tabaktan yüksekliği (inerken). */
  drop?: number;
  /** `fit`: tuvale sığdırılır; `real`: bütün kupalar aynı santimetre ölçeğinde, tabanda hizalı. */
  frame?: 'fit' | 'real';
}

export function createStudio() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(1);
  renderer.setScissorTest(true);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 80);
  const rooms = new Map<string, THREE.Scene>();
  const room = (kind?: 'porcelain') => {
    const key = kind ?? 'tabela';
    let scene = rooms.get(key);
    if (!scene) {
      scene = new THREE.Scene();
      lightStudio(renderer, scene, kind);
      rooms.set(key, scene);
    }
    return scene;
  };

  /** Anahtar: model ve kullanım (büyük dönen kupa ile küçük resim ayrı renk taşıyabilir). */
  const mugs = new Map<string, ReturnType<typeof create>>();

  function create(id: MugModelId) {
    const model = MUG_MODELS[id];
    const built = buildMug(model, renderer.capabilities.getMaxAnisotropy(), 768);
    let job = 0;
    return {
      model,
      built,
      /** Rengi ve baskıyı verir; yazı tipi inince çözülür. */
      set(color: string | undefined, print: PrintContent): Promise<void> {
        const palette = mugPalette(model, color || model.defaultColor);
        built.setColors(palette);
        const current = ++job;
        return new Promise((resolve) => {
          const paint = () => {
            if (current === job) {
              drawPrint(built.prints.front.sheet, { ...print, base: palette.body });
              built.prints.front.texture.needsUpdate = true;
            }
            resolve();
          };
          whenFontReady(print.font, print.text, paint);
        });
      },
    };
  }

  const draw = (key: string, width: number, height: number, pose: Pose) => {
    const mug = mugs.get(key)!;
    const { built, model } = mug;
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x < width || size.y < height) renderer.setSize(Math.max(size.x, width), Math.max(size.y, height), false);
    renderer.setViewport(0, 0, width, height);
    renderer.setScissor(0, 0, width, height);

    const turn = pose.turn ?? 0;
    built.mug.rotation.y = FRONT + turn;
    built.cup.position.y = (model.saucer?.seat ?? 0) + (pose.drop ?? 0);
    built.applyHeat(pose.heat ?? 1);

    const t = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    const { top, left, right } = built.size3d;
    let targetY: number;
    let targetX = 0;
    let distance: number;
    if (pose.frame === 'real') {
      const unit = model.size?.diameter ?? 8;
      const view = REAL_FRAME_CM / unit;
      distance = view / 2 / t;
      // Taban tuvalin altından aynı santimetrede durur.
      targetY = view / 2 - 0.9 / unit;
      // Önden bakışta kulp soldadır: kupa kulbuyla birlikte ortalanır.
      targetX = -(right - left) / 2;
    } else {
      targetY = top * (model.saucer ? 0.36 : 0.45);
      const halfHeight = Math.max(0.56, top * 0.6 + (model.saucer ? 0.22 : 0.13));
      distance = Math.max(halfHeight / t, (right + 0.08) / (t * camera.aspect));
    }
    camera.position.set(targetX, targetY + Math.sin(TILT) * distance, Math.cos(TILT) * distance);
    camera.lookAt(targetX, targetY, 0);

    const scene = room(model.studio);
    scene.add(built.shadow, built.mug);
    renderer.render(scene, camera);
    scene.remove(built.shadow, built.mug);
  };

  return {
    /** Kupayı (bir kez) kurar; kulbu inince çözülür. */
    async mug(id: MugModelId, use: 'live' | 'thumb' = 'thumb') {
      const key = `${id}:${use}`;
      let mug = mugs.get(key);
      if (!mug) {
        mug = create(id);
        mugs.set(key, mug);
      }
      await mug.built.ready;
      return mug;
    },
    /** Kurulmuş kupayı tuvalin kendi piksel boyunda çizer. */
    paint(key: string, canvas: HTMLCanvasElement, pose: Pose = {}) {
      const ctx = canvas.getContext('2d');
      if (!ctx || !mugs.has(key) || !canvas.width || !canvas.height) return;
      draw(key, canvas.width, canvas.height, pose);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const source = renderer.domElement;
      ctx.drawImage(source, 0, source.height - canvas.height, canvas.width, canvas.height, 0, 0, canvas.width, canvas.height);
    },
    /** Sepet görseli: önden, zemin renginde kare JPEG. */
    async snapshot(id: MugModelId, color: string | undefined, print: PrintContent, background: string): Promise<Blob | null> {
      const mug = await this.mug(id, 'thumb');
      await mug.set(color, print);
      const out = document.createElement('canvas');
      out.width = 960;
      out.height = 960;
      const shot = document.createElement('canvas');
      shot.width = 960;
      shot.height = 720;
      this.paint(`${id}:thumb`, shot);
      const ctx = out.getContext('2d');
      if (!ctx) return null;
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, 960, 960);
      ctx.drawImage(shot, 0, 120);
      return new Promise((resolve) => out.toBlob(resolve, 'image/jpeg', 0.9));
    },
  };
}

export type Studio = ReturnType<typeof createStudio>;

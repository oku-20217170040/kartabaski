/**
 * Video motoru: kurgunun `t` anındaki karesini verilen tuvale çizer. Önizleme, küçük resimler ve indirilen
 * dosya aynı işlevi kullanır; bu yüzden ekranda ne görünüyorsa dosyada da odur.
 * Sıra: zemin → arkadaki yazı → saydam WebGL kupalar → parçacıklar → yazı → geçiş → filigran.
 */
import * as THREE from 'three';
import type { MugModel } from '@/lib/mug3d';
import { makeRenderer, softwareOf } from '@/components/mug3d/yazilim';
import { mugPalette, printGround } from '@/lib/mug3d';
import { PrintContent, drawPrint, whenFontReady } from '@/lib/mug-print';
import { Mug, buildMug } from '@/components/mug3d/kupa';
import { lightStudio, shadowTexture } from '@/components/mug3d/studyo';
import { CAST, LightId, Plan, TextPlace, groundOf, isPhoto, sceneText } from '@/lib/video/model';
import { Beat, Rhythm, beatAt, flow, steadyRhythm } from '@/lib/video/ritim';
import { Slot, slotAt, timeline } from '@/lib/video/zaman';
import { Frame, poseOf } from '@/lib/video/hareket';
import { isRhythmPlan } from '@/lib/video/ritim-kurgu';
import { loadHand } from './el';
import { conduct, isTimed } from '@/lib/video/orkestra';
import { Paint, drawBackground, drawBurst, drawParticles, noise } from './zemin';
import { VideoFont, drawSignField, drawSignText, drawText, drawWatermark, readable, textBox } from './yazi';
import { SIGN_COLORS, isSign } from '@/lib/video/imza';

export interface MugSource {
  model: MugModel;
  color?: string;
  /** Ürünün satıştaki renkleri (renk geçidi, halka, duvar). */
  colors?: string[];
  front: PrintContent;
  /** Arka yüzde tasarım yoksa boş bırakılır. */
  back?: PrintContent | null;
}

/** Çizime hazır kurgu. */
export interface Cut {
  plan: Plan; rhythm: Rhythm; slots: Slot[]; font: VideoFont;
  /** Kurgu masası: ilk kupanın renk sırası (`colors` içinde). */
  tint?: number;
  /** Kurgu masası: yazı ayrı katmandadır, sahne yalnız yerini açık bırakır. */
  room?: TextPlace;
}

export const makeCut = (plan: Plan, rhythm: Rhythm | null, font: VideoFont): Cut => {
  const r = rhythm ?? steadyRhythm(plan.seconds, plan.tempo);
  return { plan, rhythm: r, slots: timeline(plan, r), font };
};

const SHEET = 1024;
const VARIANT_SHEET = 640;
const MAX_COLORS = 6;
const LIGHTING: Record<LightId, { env: number; key: number; color: number; rim: number }> = {
  studyo: { env: 1, key: 1.15, color: 0xfff4e4, rim: 0 },
  sicak: { env: 0.86, key: 2, color: 0xffd9a8, rim: 4 },
  gece: { env: 0.42, key: 0.7, color: 0xdfe6ff, rim: 26 },
};

interface Copy { root: THREE.Group; tilt: THREE.Group; turn: THREE.Object3D; shadow: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial> }

export function createEngine() {
  const renderer = makeRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  const soft = softwareOf(renderer);
  if (soft) soft.refine = false;
  renderer.setPixelRatio(1);
  renderer.setScissorTest(true);
  const camera = new THREE.PerspectiveCamera(18, 1, 0.05, 120);
  const scene = new THREE.Scene();
  let unlight: (() => void) | null = null;
  let studioKind: MugModel['studio'] | null = null;
  let keyLight: THREE.DirectionalLight | null = null;
  const rims = [-1, 1].map((side) => {
    const light = new THREE.PointLight(0xffffff, 0, 0, 1.6);
    light.position.set(side * 1.9, 1.1, -0.7);
    scene.add(light);
    return light;
  });
  const shade = shadowTexture();
  // Kupa kadrajın dışındayken hiçbir şey çizilmezse tarayıcı tuvalde önceki kareyi bırakıyor; görünmez bir çizim bunu önler.
  const touch = new THREE.Mesh(new THREE.PlaneGeometry(0.01, 0.01), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  touch.frustumCulled = false;
  scene.add(touch);

  /** Kupayı tutan el; ilk gereken kurguda yüklenir. */
  let hand: THREE.Group | null = null;

  let model: MugModel | null = null;
  let source: MugSource | null = null;
  let colors: string[] = [];
  /** Renk sırasına göre kurulmuş kupalar ve sahnedeki kopyaları. */
  let mugs: (Mug | undefined)[] = [];
  let copies: Copy[][] = [];
  /** Kulbu yüklenmekte olan kupalar; hazır olunca `mugs`a girer. */
  let pending = new Map<number, Promise<void>>();
  let round = 0;
  let job = 0;
  let dead = false;

  const clear = () => {
    copies.flat().forEach((c) => {
      scene.remove(c.root, c.shadow);
      c.shadow.geometry.dispose(); c.shadow.material.dispose();
    });
    mugs.forEach((m) => m?.dispose());
    mugs = []; copies = []; pending = new Map(); round += 1;
  };

  const paintMug = (mug: Mug, color: string) => {
    if (!source) return;
    const palette = mugPalette(source.model, color);
    mug.setColors(palette);
    for (const side of ['front', 'back'] as const) {
      const content = side === 'front' ? source.front : source.back;
      const print = mug.prints[side];
      print.mesh.visible = Boolean(content);
      if (!content) continue;
      drawPrint(print.sheet, { ...content, base: printGround(palette) });
      print.texture.needsUpdate = true;
    }
  };
  const fontsReady = async () => {
    if (!source) return;
    await Promise.all([source.front, source.back].map((c) => c && new Promise<void>((ok) => { whenFontReady(c.font, c.text, ok); })));
  };

  const need = async (index: number) => {
    if (!model || mugs[index]) return;
    const waiting = pending.get(index);
    if (waiting) { await waiting; return; }
    const mug = buildMug(model, renderer.capabilities.getMaxAnisotropy(), index ? VARIANT_SHEET : SHEET);
    const mine = round;
    // Kupa kulbuyla birlikte sahneye girer: yarım kupanın kopyası kulpsuz kalırdı.
    const work = mug.ready.catch(() => undefined).then(() => {
      if (dead || mine !== round || colors[index] === undefined) { mug.dispose(); if (mine === round) pending.delete(index); return; }
      paintMug(mug, colors[index]);
      copies[index] = [];
      mugs[index] = mug;
      pending.delete(index);
    });
    pending.set(index, work);
    await work;
  };

  const copy = (index: number, nth: number): Copy => {
    const list = copies[index];
    while (list.length <= nth) {
      const mug = mugs[index]!;
      const turn = list.length ? mug.mug.clone(true) : mug.mug;
      const tilt = new THREE.Group();
      tilt.rotation.order = 'ZXY';
      tilt.add(turn);
      const root = new THREE.Group();
      root.add(tilt);
      const foot = Math.max(1.5, mug.size3d.left * 2.2);
      const shadow = new THREE.Mesh(new THREE.PlaneGeometry(foot, foot), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }));
      shadow.rotation.x = -Math.PI / 2;
      scene.add(root, shadow);
      list.push({ root, tilt, turn, shadow });
    }
    return list[nth];
  };

  const light = (id: LightId, a: string, b: string, dark = 0, beat: Beat | null = null, power = 0) => {
    const l = LIGHTING[id];
    // Işıkçı da orkestrada: davulda parlar, susunca kısılır, zilde kenar ışığı çakar.
    const live = beat ? 1 + power * (0.4 * beat.bass.k + 0.3 * beat.drop - 0.42 * beat.quiet - 0.25 * beat.tension) : 1;
    scene.environmentIntensity = l.env * (1 - dark * 0.97) * (0.4 + 0.6 * live);
    if (keyLight) { keyLight.intensity = l.key * (1 - dark) * live; keyLight.color.set(l.color); }
    rims.forEach((r, i) => { r.intensity = l.rim + dark * 34 + (beat ? power * 15 * (i ? beat.high.k : beat.mid.k) : 0); r.color.set(id === 'sicak' ? '#FFB45E' : i ? b : a); });
  };

  /** Masaya düşen gölge: kupanın dibinde koyu, ışığın tersine (sağa) doğru yumuşar. Kamera drawMugs içinde kurulmuştur. */
  const tableShadow = (ctx: CanvasRenderingContext2D, a: Frame['actors'][number] | undefined, w: number, h: number) => {
    if (!a) return;
    const r = Math.min(mugs[0]!.size3d.left, mugs[0]!.size3d.right) * a.scale;
    const at = (x: number, z: number) => { const v = new THREE.Vector3(a.x + x, 0, a.z + z).project(camera); return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }; };
    const mid = at(0, 0); const rx = at(r, 0).x - mid.x; const ry = Math.max(rx * 0.12, at(0, r).y - mid.y);
    // Kupa kalktıkça gölge açılır ve silinir.
    const near = Math.max(0, 1 - Math.max(0, a.y) * 1.9);
    if (near < 0.02) return;
    ([[0.18, 1.75, 1.7, 0.42 * near], [0.03, 1.12, 1.35, 0.7 * near ** 2]] as const).forEach(([dx, kx, ky, power]) => {
      ctx.save();
      ctx.translate(mid.x + dx * rx, mid.y); ctx.scale(rx * kx, ry * ky);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, `rgba(20,10,4,${power})`); g.addColorStop(0.55, `rgba(20,10,4,${power * 0.85})`); g.addColorStop(1, 'rgba(20,10,4,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  };

  /** `masa`: kupa fotoğraftaki masada durur; kamera masayı gören açıdadır, gölge koyudur. `ceiling`: kupanın ağzı kadrajda bu çizginin (0 üst, 1 alt) üstüne çıkmaz. */
  const drawMugs = (frame: Frame, w: number, h: number, shift: number, room: number, masa = false, ceiling = 0, tint = 0) => {
    const size = renderer.getSize(new THREE.Vector2());
    if (size.x < w || size.y < h) renderer.setSize(Math.max(size.x, w), Math.max(size.y, h), false);
    renderer.setViewport(0, 0, w, h);
    renderer.setScissor(0, 0, w, h);
    copies.flat().forEach((c) => { c.root.visible = false; c.shadow.visible = false; });
    if (hand) hand.visible = false;

    const { top, right } = mugs[0]!.size3d;
    const middle = top * (model!.saucer ? 0.36 : 0.47);
    const used = new Map<number, number>();
    for (const actor of frame.actors) {
      // Tabaklı fincanı el taşımaz: havada kalmasın diye masadan hiç kalkmaz.
      const a = frame.hand && model!.saucer ? { ...actor, x: 0, y: 0, z: 0, rx: 0, rz: 0 } : actor;
      // Kurulmamış renk varsa ilk kupayla sürdürülür.
      const want = (a.mug + tint) % Math.max(1, colors.length);
      const index = mugs[want] ? want : mugs[tint] ? tint : 0;
      const nth = used.get(index) ?? 0;
      used.set(index, nth + 1);
      const c = copy(index, nth);
      c.root.visible = true;
      c.root.position.set(a.x, middle + a.y, a.z);
      c.root.scale.setScalar(a.scale);
      c.tilt.rotation.set(a.rx, 0, a.rz);
      c.turn.position.y = -middle;
      c.turn.scale.set(a.sx ?? 1, a.sy ?? 1, a.sx ?? 1);
      c.turn.rotation.y = a.turn;
      // Saydam kupalar birbirinin arkasında kalınca bütün olarak arkadan öne çizilir.
      if (model!.finish === 'glass') c.turn.traverse((o) => { if (o instanceof THREE.Group) o.renderOrder = 100 + Math.round(a.z * 20); });
      const lift = a.y + middle * (1 - a.scale);
      const dark = 0.62 * Math.max(0, 1 - Math.max(0, lift) * 1.3) * Math.max(0, 1 - Math.abs(a.rz) * 1.4) * (a.y < -0.05 ? 0 : 1);
      c.shadow.visible = dark > 0.02;
      c.shadow.material.opacity = masa ? Math.min(1, dark * 1.6) : dark * mugs[index]!.shadowPower;
      c.shadow.position.set(a.x, -0.004, a.z);
      c.shadow.scale.setScalar(a.scale * (1 + Math.max(0, lift) * 0.5));
    }
    const held = frame.actors[0];
    if (hand && frame.hand && held && !model!.saucer && frame.hand.away < 1) {
      const { away } = frame.hand; const radius = Math.min(mugs[0]!.size3d.left, right) * held.scale;
      // Termosta el alttaki kılıftan tutar, yazıyı kapatmaz.
      const grip = top > radius * 3 ? 0.3 : 0.5;
      hand.visible = true;
      // Parmaklar kupanın arkasındadır: el yalnız yana kayarak ayrılır, kupanın içinden geçmez.
      hand.position.set(held.x + radius - 0.5 + 2.3 * away, held.y + top * grip - 0.47 + 0.25 * away * away, held.z);
      hand.rotation.set(held.rx, 0, held.rz);
    }
    mugs.forEach((m) => {
      if (!m) return;
      m.applyHeat(model!.finish === 'magic' ? frame.print : 1);
      if (model!.finish !== 'magic') m.fadePrint(frame.print);
    });

    const cam = masa ? { ...frame.camera, tilt: Math.max(0.3, frame.camera.tilt) } : frame.camera;
    camera.fov = cam.fov;
    camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const halfHeight = cam.halfHeight ?? Math.max(0.56, top * 0.6 + (model!.saucer ? 0.2 : 0.1));
    const halfWidth = cam.halfWidth ?? Math.max(0.72, right * 1.08, top * 0.45);
    const distance = Math.max(halfHeight / (t * room), halfWidth / (t * camera.aspect)) / cam.zoom;
    const x = cam.x; const y = middle + cam.y;
    const aim = (far: number) => {
      camera.position.set(x, y + Math.sin(cam.tilt) * far, Math.cos(cam.tilt) * far);
      camera.up.set(Math.sin(cam.roll), Math.cos(cam.roll), 0);
      camera.lookAt(x, y, 0);
      camera.setViewOffset(w, h, 0, -shift * h, w, h);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
    };
    aim(distance);
    if (ceiling) {
      // Uzun ya da yukarı kalkan kupa yazıya binmesin: ağzı yazının altında kalana kadar kamera geri çekilir.
      const lip = () => Math.min(...frame.actors.flatMap((a) => [-1, 1].map((side) => (1 - new THREE.Vector3(a.x, middle + a.y + (top - middle) * a.scale, a.z + side * right * 0.7 * a.scale).project(camera).y) / 2)));
      let far = distance; const centre = 0.5 + shift;
      for (let i = 0; i < 4; i += 1) { far *= Math.max(1, (centre - lip()) / (centre - ceiling)); aim(far); }
    }
    renderer.render(scene, camera);
  };

  /** Aynı yazı art arda sahnelerde sürüyorsa baştan oynatılmaz. */
  const textRun = (cut: Cut, slot: Slot) => {
    const same = (i: number) => {
      const s = cut.slots[i]?.scene;
      return s && s.text === slot.scene.text && s.place === slot.scene.place;
    };
    let a = slot.index; let b = slot.index;
    while (same(a - 1)) a -= 1;
    while (same(b + 1)) b += 1;
    return { from: cut.slots[a].from, to: b === cut.slots.length - 1 ? Infinity : cut.slots[b].to };
  };

  /** `bare`: küçük resim (yazı, geçiş ve filigran yok). */
  const render = (canvas: HTMLCanvasElement, cut: Cut, time: number, bare = false) => {
    const ctx = canvas.getContext('2d');
    if (!ctx || dead || !model || !source || !mugs[0]) return;
    const { plan, rhythm } = cut;
    const w = canvas.width; const h = canvas.height;
    const t = Math.min(Math.max(0, time), plan.seconds - 1e-4);
    const slot = slotAt(cut.slots, t);
    const beat = beatAt(rhythm, t);
    const sec = t - slot.from; const len = slot.to - slot.from;
    const flip = plan.background.swap && slot.index % 2 === 1;
    const a = flip ? plan.background.b : plan.background.a;
    const b = flip ? plan.background.a : plan.background.b;
    const ink = readable(plan.ink, a);
    const sign = isSign(slot.scene);
    // Hikâyenin masalı kamerası yalnız fotoğraf zeminde; stüdyo ışığında kupa serbesttir.
    const masa = Boolean(plan.hikaye) && isPhoto(groundOf(plan, slot.scene)) && !sign;
    const paint: Paint = { ctx, w, h, t, beat, rhythm, seconds: plan.seconds, power: plan.power, a, b, accent: plan.accent, masa };

    // Geçiş, sınırın iki yanına yayılır.
    const next = cut.slots[slot.index + 1];
    const entering = slot.index > 0 && sec < slot.to - t;
    const wipe = sign || (next && isSign(next.scene) && !entering) ? SIGN_COLORS.sun : plan.accent;
    const kind = bare ? 'kesme' : entering ? slot.scene.transition : next?.scene.transition ?? 'kesme';
    const other = entering ? cut.slots[slot.index - 1] : next;
    const reach = other ? Math.min(0.3, 0.45 * len, 0.45 * (other.to - other.from)) : 0;
    /** -1 → 0 sınırdan önce, 0 → 1 sınırdan sonra; dışında null. */
    const gap = entering ? sec : t - slot.to;
    const cross = reach && kind !== 'kesme' && Math.abs(gap) < reach ? gap / reach : null;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.save();
    if (cross !== null && kind === 'kaydir') {
      ctx.fillStyle = wipe; ctx.fillRect(0, 0, w, h);
      ctx.translate((cross < 0 ? -((1 + cross) ** 3) : (1 - cross) ** 3) * w, 0);
    }
    let k = 1;
    if (plan.effects.zoom && !sign) k += 0.03 * beat.pulse * plan.power;
    if (plan.effects.shake) k += 0.03;
    if (cross !== null && kind === 'zoom') k *= 1 + 0.7 * (1 - Math.abs(cross)) ** 2;
    if (k !== 1 && !bare) {
      const push = plan.effects.shake ? beat.pulse * plan.power * Math.min(w, h) * 0.014 : 0;
      ctx.translate(w / 2 + push * (noise(Math.floor(t * 30)) * 2 - 1), h / 2 + push * (noise(Math.floor(t * 30) + 99) * 2 - 1));
      ctx.scale(k, k);
      ctx.translate(-w / 2, -h / 2);
    }

    const ground = groundOf(plan, slot.scene);
    if (sign) drawSignField(ctx, w, h, sec);
    else drawBackground(ground, paint, mugs[0]!.prints.front.sheet);
    if (!bare && !sign) drawBurst(paint);
    const text = bare ? '' : sceneText(slot.scene, plan.name);
    // Hook ve yakın çekim yazıları vurgu renginde kutudadır: kupanın üstüne gelse de okunur.
    const close = slot.scene.place !== 'arka' && (slot.scene.move === 'detay' || slot.scene.move === 'kesit');
    // Hareketli desenin üstünde düz yazı okunmaz; sesten türeyen renkte ses çubukları da yazıya değebilir.
    const busy = plan.textStyle === 'duz' && (ground === 'tablo' || ground === 'pist' || (isRhythmPlan(plan) && (ground === 'ses' || ground === 'iz' || ground === 'ekolayzer')));
    const boxed = plan.textStyle === 'kutu' || slot.scene.hook || close || busy;
    const words = () => {
      const run = textRun(cut, slot);
      drawText(ctx, w, h, cut.font, {
        text, place: slot.scene.place, anim: slot.scene.anim, style: boxed ? 'kutu' : plan.textStyle, size: plan.textSize,
        ink: boxed ? readable(plan.ink, plan.accent) : ink, accent: plan.accent, soft: !boxed && isPhoto(ground), since: t - run.from + (slot.scene.hook && !run.from ? 0.3 : 0), left: run.to - t, beat, power: plan.power,
      });
    };
    if (text && slot.scene.place === 'arka') words();
    if (!bare && !sign) drawParticles(plan.particles, paint, false);

    const aspect = w / h;
    const { size3d } = mugs[0]!;
    const cast = CAST[slot.scene.move];
    const first = beatAt(rhythm, slot.from + 0.03).index;
    // Hareketin saati sesin saatidir: ses coşunca hızlanır, susunca kupa nefesini tutar.
    const p = Math.min(1, sec / len);
    const own = sign || isTimed(slot.scene.move) ? p : p + (flow(rhythm, slot.from, slot.to, t) - p) * plan.power * 0.9;
    const pose = poseOf(slot.scene.move, {
      p: own, sec: own * len, len, beat, at: (dt) => beatAt(rhythm, Math.max(0, t + dt)), count: beat.index - first, power: plan.power, back: Boolean(source.back),
      mugs: cast?.count ?? 1, aspect, half: size3d.right, height: size3d.top,
    });
    const frame = sign ? pose : conduct(pose, beat, plan.power, slot.scene.move);
    if (cast?.from === 'ayni') frame.actors.forEach((x) => { x.mug = 0; });
    if (sign) light('studyo', plan.accent, b); else light(plan.light, plan.accent, b, frame.dark, beat, plan.power);
    // Yazıya yer açılır: üstteyse kupa aşağı, alttaysa yukarı kayar.
    const place = text ? slot.scene.place : cut.room ?? null;
    const wide = aspect > 0.75;
    const shift = sign ? 0.07 : place === 'dev' ? (wide ? 0.13 : 0.1) : place === 'ust' ? (wide ? 0.085 : 0.035) : place === 'alt' ? (wide ? -0.085 : -0.05) : 0;
    drawMugs(frame, w, h, shift, place === 'dev' ? (wide ? 0.62 : 0.56) : sign ? 0.7 : place === 'ust' || place === 'alt' ? (wide ? 0.74 : 0.62) : 0.92, masa, plan.hikaye && (place === 'ust' || place === 'dev') ? textBox(place, aspect).y + textBox(place, aspect).h * 0.58 : 0, sign ? 0 : cut.tint);
    if (masa) tableShadow(ctx, frame.actors[0], w, h);
    const gl = renderer.domElement;
    ctx.drawImage(gl, 0, gl.height - h, w, h, 0, 0, w, h);

    if (!bare && !sign) drawParticles(plan.particles, paint, true);
    if (sign) drawSignText(ctx, w, h, sec);
    if (text && slot.scene.place !== 'arka') words();
    ctx.restore();
    if (bare) return;

    if (plan.effects.vignette && !sign) {
      const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.hypot(w, h) * 0.56);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
    if (plan.effects.flash && !sign) {
      // Yalnız ölçü başında ve hafif: hızlı yanıp sönme göz yorar.
      const bar = rhythm.bars.filter((x) => x <= t).pop();
      if (bar !== undefined) { ctx.fillStyle = `rgba(255,255,255,${0.2 * plan.power * Math.exp(-(t - bar) * 8)})`; ctx.fillRect(0, 0, w, h); }
    }
    if (cross !== null) {
      const near = 1 - Math.abs(cross);
      if (kind === 'flas' && cross >= 0) { ctx.fillStyle = `rgba(255,255,255,${0.8 * near ** 2})`; ctx.fillRect(0, 0, w, h); }
      if (kind === 'karart') { ctx.fillStyle = `rgba(0,0,0,${near})`; ctx.fillRect(0, 0, w, h); }
      if (kind === 'silme') {
        ctx.fillStyle = wipe;
        const x = Math.sign(cross) * Math.abs(cross) ** 1.6 * w * 1.2;
        ctx.beginPath(); ctx.moveTo(x - w * 0.14, 0); ctx.lineTo(x + w * 1.14, 0); ctx.lineTo(x + w * 1.02, h); ctx.lineTo(x - w * 0.02 - w * 0.14, h); ctx.closePath(); ctx.fill();
      }
      if (kind === 'daire') {
        const r = Math.hypot(w, h) / 2;
        ctx.fillStyle = wipe; ctx.beginPath();
        if (cross < 0) ctx.arc(w / 2, h / 2, r * (1 + cross), 0, Math.PI * 2);
        else { ctx.rect(0, 0, w, h); ctx.arc(w / 2, h / 2, r * cross, 0, Math.PI * 2, true); }
        ctx.fill();
      }
    }
    // İmzada site adı zaten iri yazılıdır.
    if (plan.watermark.on && !sign) drawWatermark(ctx, w, h, plan.watermark.place);
  };

  return {
    /** Tarayıcının grafik hızlandırması kapalı: kareler işlemcide çizilir. */
    slow: Boolean(soft),
    /** Dosyaya yazılan kareler önizleme hızına göre bulanıklaşmaz. */
    exact(on: boolean) { if (soft) soft.exact = on; },
    /** Kupayı kurar ya da (aynı ürünse) yalnız baskısını ve rengini yeniler. */
    async load(next: MugSource): Promise<void> {
      const current = ++job;
      const color = next.color || next.model.defaultColor || '';
      const rest = next.model.finish === 'magic' ? [] : (next.colors ?? []).filter((c) => c !== color);
      const list = [color, ...rest].slice(0, MAX_COLORS);
      const same = model === next.model;
      source = next;
      if (!same) {
        clear();
        model = next.model;
        if (studioKind !== (next.model.studio ?? undefined) || !unlight) {
          unlight?.();
          if (keyLight) scene.remove(keyLight);
          unlight = lightStudio(renderer, scene, next.model.studio);
          studioKind = next.model.studio;
          keyLight = scene.children.find((o): o is THREE.DirectionalLight => o instanceof THREE.DirectionalLight) ?? null;
        }
      }
      colors = list;
      await fontsReady();
      if (current !== job || dead) return;
      mugs.forEach((m, i) => { if (m && colors[i] !== undefined) paintMug(m, colors[i]); });
      await need(0);
    },
    /** Kurgudaki çok kupalı hareketlerin renklerini hazırlar. */
    async prepare(plan: Pick<Plan, 'scenes'>, tint = 0): Promise<boolean> {
      const count = Math.max(1, ...plan.scenes.map((s) => { const c = CAST[s.move]; return c?.from === 'renk' ? c.count : 1; }));
      let added = false;
      if (!hand && plan.scenes.some((s) => s.move === 'elbirak' || s.move === 'elal')) {
        const made = await loadHand().catch(() => null);
        if (dead || !made) return false;
        if (!hand) { hand = made; hand.visible = false; scene.add(hand); added = true; }
      }
      for (let k = 0; k < Math.min(count, colors.length); k += 1) {
        const i = (k + tint) % colors.length;
        if (dead) return false;
        if (!mugs[i]) { added = true; await need(i); }
      }
      return added;
    },
    render,
    /** Verilen rengin sırası; listede yoksa ilk renk. */
    tintOf: (color: string) => Math.max(0, colors.indexOf(color)),
    /** Ön yüz baskısının tuvali (oto mod baskın rengi buradan okur). */
    sheet: () => mugs[0]?.prints.front.sheet ?? null,
    dispose() {
      dead = true; job += 1;
      clear(); unlight?.(); hand?.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); shade.dispose(); touch.geometry.dispose(); touch.material.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;

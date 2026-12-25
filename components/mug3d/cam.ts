/**
 * Cam kupanın malzemesi. Gerçek ışık kırılması (transmission) her kare sahneyi bir kez daha çizdirir ve saydam tuvalde
 * çalışmaz; bunun yerine ürün fotoğrafındaki görünüm hesaplanır: yüzeye dik bakılan yer saydam, kenara döndükçe koyu,
 * üstüne stüdyonun yansıması biner. Dolu kulpta ve kalın dipte ışığın kırılmasıyla oluşan koyu / açık bantlar vardır.
 *
 * Saydam yüzeyler arkadan öne çizilmelidir. Her parça iki kez çizilir: kupanın ekseninin arkasında kalan yarısı (`far`)
 * ve önünde kalan yarısı (`near`); kupa nasıl dönerse dönsün sıra bozulmaz.
 */
import * as THREE from 'three';

/** `wall` ince duvar, `rod` dolu cam çubuk (kulp). */
export type GlassKind = 'wall' | 'rod';
type Half = 'far' | 'near';

/** Arkadan öne çizim sırası. */
export const ORDER = {
  far: { grip: 0, print: 1, outer: 2, inner: 3 },
  near: { inner: 4, outer: 5, print: 6, grip: 7 },
} as const;

const HALF_VERTEX = `
  vec4 glassAxis = modelViewMatrix * vec4(0.0, position.y, 0.0, 1.0);
  vAhead = mvPosition.z - glassAxis.z;
  vLocal = position;
  vFlat = abs(normalize(normal).y);
`;
const HALF_VARY = 'varying float vAhead;\nvarying vec3 vLocal;\nvarying float vFlat;\n';

/** Yüzeyin yalnız arkada ya da yalnız önde kalan yarısını çizer. */
export function halfOnly<T extends THREE.Material>(material: T, half: Half, extra?: (shader: THREE.WebGLProgramParametersWithUniforms) => void): T {
  // İşlemciyle çizen (`yazilim.ts`) hangi yarı olduğunu buradan okur.
  material.userData.half = half;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = HALF_VARY + shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>\n${HALF_VERTEX}`);
    shader.fragmentShader = HALF_VARY + shader.fragmentShader.replace('#include <clipping_planes_fragment>',
      `#include <clipping_planes_fragment>\n  if (vAhead ${half === 'far' ? '>=' : '<'} 0.0) discard;`);
    extra?.(shader);
  };
  material.customProgramCacheKey = () => `cam-${half}-${extra ? extra.toString().length : 0}`;
  return material;
}

/** Renk ve koyuluk ayarları: saydam yerin örtücülüğü, kenarın örtücülüğü, kenara geçişin sertliği, camın koyu tonu. */
const LOOK: Record<GlassKind, { clear: number; edge: number; power: number; tint: string }> = {
  wall: { clear: 0.02, edge: 0.7, power: 4.2, tint: '#59625f' },
  rod: { clear: 0.05, edge: 0.5, power: 1.5, tint: '#5f6967' },
};

/** `top` ağız dudağının, `floor` iç tabanın yüksekliği. */
export function glassMaterial(kind: GlassKind, half: Half, top: number, floor: number) {
  const look = LOOK[kind];
  const material = new THREE.MeshPhysicalMaterial({
    color: '#000000', roughness: 0.06, clearcoat: 0.5, clearcoatRoughness: 0.03, ior: 1.52,
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
  });
  material.userData.glass = { kind, top, floor, clear: look.clear, edge: look.edge, power: look.power, tint: new THREE.Color(look.tint) };
  halfOnly(material, half, (shader) => {
    shader.uniforms.glassTint = { value: new THREE.Color(look.tint) };
    shader.uniforms.glassLook = { value: new THREE.Vector3(look.clear, look.edge, look.power) };
    shader.uniforms.glassSize = { value: new THREE.Vector3(top, floor, kind === 'wall' ? 0 : 1) };
    shader.fragmentShader = `uniform vec3 glassTint;\nuniform vec3 glassLook;\nuniform vec3 glassSize;\nfloat glassPeak(float v, float at, float w) { float d = (v - at) / w; return exp(-d * d); }\n${shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 n = normalize(normal);
      float grazing = 1.0 - abs(dot(n, normalize(vViewPosition)));
      float shade = mix(glassLook.x, glassLook.y, pow(grazing, glassLook.z));
      vec3 tint = glassTint;
      // Yalnız ışık kaynaklarının parlaması kalır; gri odanın düz yansıması camı buğulu gösterirdi.
      float glow = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
      float shine = clamp(glow * smoothstep(0.1, 0.42, glow), 0.0, 0.95);
      if (glassSize.z < 0.5) {
        // Yatay yüzeyler (iç taban, alt) neredeyse saydamdır.
        shade *= mix(1.0, 0.22, smoothstep(0.75, 0.97, vFlat));
        // Ağız dudağı koyu bir çizgi verir; dolu dipte ışık kırılıp ince yatay bantlar oluşturur.
        shade += 0.42 * smoothstep(glassSize.x - 0.022, glassSize.x - 0.006, vLocal.y) * smoothstep(0.12, 0.6, grazing);
        float low = vLocal.y / glassSize.y;
        float solid = 1.0 - smoothstep(0.96, 1.0, low);
        shade += solid * (1.0 - smoothstep(0.75, 0.97, vFlat)) * (0.22 * glassPeak(low, 0.2, 0.1) + 0.12 * glassPeak(low, 0.52, 0.07) + 0.12 * glassPeak(low, 0.93, 0.05));
        shine = max(shine, solid * 0.45 * glassPeak(low, 0.36, 0.07));
      } else {
        // Dolu çubuk mercek gibidir: ortası açık, yanlarda ince koyu bantlar, aralarında parlak şerit.
        float side = dot(normalize(n.xy + 1e-4), vec2(-0.55, 0.835));
        shade = 0.05 + 0.1 * smoothstep(0.02, 0.2, grazing) + 0.5 * glassPeak(grazing, 0.74, 0.13)
          + 0.3 * glassPeak(grazing, 0.3, 0.09) * smoothstep(0.1, -0.7, side) + 0.2 * smoothstep(0.88, 1.0, grazing);
        shine = max(shine, 0.7 * glassPeak(grazing, 0.46, 0.08) * smoothstep(-0.1, 0.7, side));
        // Kulbun gövdeye kaynadığı yerde kalın cam yeşile döner, içinde koyu kırık çizgiler görünür.
        float joint = 1.0 - smoothstep(0.5, 0.56, length(vLocal.xz));
        float shard = smoothstep(0.35, 0.95, sin(vLocal.y * 46.0 + n.x * 8.0) * 0.6 + sin(vLocal.z * 83.0 - vLocal.y * 29.0 + n.y * 7.0) * 0.6);
        tint = mix(tint, vec3(0.03, 0.085, 0.07), joint);
        shade += joint * (0.12 + 0.42 * shard);
      }
      shade = clamp(shade, 0.0, 0.9);
      float alpha = shade + shine * (1.0 - shade);
      vec3 light = (tint * shade * (1.0 - shine) + vec3(shine)) / max(alpha, 0.001);
      gl_FragColor = vec4(light, alpha * diffuseColor.a);
    `)}`;
  });
  material.customProgramCacheKey = () => `cam-${kind}-${half}`;
  return material;
}

/** Parçanın arka yarısını, ön yarısının altına çocuk olarak ekler (görünürlük ve konum ortaktır). */
export function addFarHalf(mesh: THREE.Mesh, material: THREE.Material, order: number) {
  const far = new THREE.Mesh(mesh.geometry, material);
  far.renderOrder = order;
  // Dokunma yalnız öndeki yüzeyi bulur.
  far.raycast = () => {};
  mesh.add(far);
  return far;
}

"""
Hediyelik 3B modelleri (kar küresi, mum, kapibara peluş) -> public/hediye/*.glb

Çalıştırma:
  blender -b --factory-startup -P tools/hediye-model/model.py -- public/hediye [kure mum pelus]

Eksenler: Blender Z yukarı, ön yüz -Y (glTF'ye çevrilince +Z, kameraya bakar).
Hareketli parçalar (kar, alev) burada yoktur; tarayıcıda hediye-nesneler.ts ekler.
Cam küre "cam" adıyla çıkar; tarayıcı onu gerçek cam malzemesiyle değiştirir.
"""
import bpy, bmesh, math, sys, os, random
from mathutils import Vector, noise

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = argv[0] if argv else 'public/hediye'
ONLY = argv[1:] or ['kure', 'mum', 'pelus']
random.seed(7)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def mat(name, color, rough=0.5, metal=0.0, sheen=0.0, emit=None, emit_k=0.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if sheen:
        b.inputs['Sheen Weight'].default_value = sheen
        b.inputs['Sheen Roughness'].default_value = 0.5
        b.inputs['Sheen Tint'].default_value = (*color, 1)
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.05
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = emit_k
    return m


def hexc(h):
    r, g, b = ((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255
    f = lambda c: c ** 2.2  # sRGB -> doğrusal
    return (f(r), f(g), f(b))


def finish(obj, material, smooth=True):
    obj.data.materials.append(material)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    return obj


def lathe(name, profile, material, seg=96, loc=(0, 0, 0)):
    """profile: (yarıçap, yükseklik) noktaları, alttan üste."""
    verts, faces = [], []
    n = len(profile)
    for i, (r, z) in enumerate(profile):
        for j in range(seg):
            a = 2 * math.pi * j / seg
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(n - 1):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.location = loc
    # Ters yüzler için normalleri dışarı çevir.
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    return finish(ob, material)


def sphere(name, r, loc, scale=(1, 1, 1), material=None, seg=48, rings=32, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale = scale
    bpy.ops.object.transform_apply(scale=True, rotation=True)
    return finish(ob, material) if material else ob


def cyl(name, r, h, loc, material, seg=32, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    return finish(ob, material)


def cone(name, r1, r2, h, loc, material, seg=24):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=h, location=loc)
    ob = bpy.context.active_object
    ob.name = name
    return finish(ob, material)


def torus(name, major, minor, loc, material, rot=(0, 0, 0), ms=48, mi=12):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=ms, minor_segments=mi, location=loc, rotation=rot)
    ob = bpy.context.active_object
    ob.name = name
    return finish(ob, material)


def fuzz(ob, amp=0.012, scale=22.0, amp2=0.004, scale2=70.0, seed=0.0):
    """Peluş tüyü: yüzey normali boyunca iki katmanlı gürültü."""
    me = ob.data
    me.calc_normals_split() if hasattr(me, 'calc_normals_split') else None
    for v in me.vertices:
        p = v.co + ob.location
        d = noise.noise(p * scale + Vector((seed, 0, 0))) * amp + noise.noise(p * scale2 + Vector((0, seed, 0))) * amp2
        v.co += v.normal * d
    me.update()


def export(name):
    os.makedirs(OUT, exist_ok=True)
    path = os.path.join(OUT, name + '.glb')
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=True,
                              export_yup=True, export_cameras=False, export_lights=False, export_image_format='WEBP')
    print('YAZILDI', path, os.path.getsize(path) // 1024, 'KB')


# ----------------------------------------------------------------- kar küresi
def build_globe():
    navy = mat('lacivert', hexc(0x1b2257), 0.28, 0.1, coat=0.8)
    gold = mat('altin', hexc(0xe3b341), 0.22, 1.0)
    snow = mat('kar', hexc(0xf6f9ff), 0.9, sheen=0.6)
    wall = mat('duvar', hexc(0xfff1d9), 0.85)
    roof = mat('catı', hexc(0xc9403a), 0.6)
    wood = mat('odun', hexc(0x5b3a1e), 0.8)
    pine = mat('cam-yesil', hexc(0x2f7d4f), 0.75)
    glow = mat('pencere', hexc(0xffd27a), 0.4, emit=hexc(0xffb347), emit_k=3.0)
    # Kaide: basamaklı, yuvarlatılmış.
    lathe('kaide', [(0, 0), (0.70, 0), (0.74, 0.02), (0.75, 0.06), (0.72, 0.16), (0.66, 0.22), (0.60, 0.27),
                    (0.58, 0.30), (0.62, 0.32), (0.62, 0.34), (0.56, 0.36), (0, 0.36)], navy)
    torus('halka', 0.585, 0.022, (0, 0, 0.30), gold)
    torus('halka2', 0.70, 0.016, (0, 0, 0.13), gold)
    # Kar tepesi (küre tabanı) ve içeriği.
    cz, R = 0.36 + 0.55, 0.55
    lathe('zemin', [(0, 0.36), (0.50, 0.36), (0.52, 0.40), (0.46, 0.46), (0.30, 0.50), (0.0, 0.52)], snow)
    house = [cyl('ev', 0.0, 0.0, (0, 0, 0), wall)] if False else []
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.0, 0.0, 0.62)); ev = bpy.context.active_object; ev.name = 'ev'
    ev.scale = (0.30, 0.22, 0.20); bpy.ops.object.transform_apply(scale=True); finish(ev, wall, False)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.26, radius2=0.0, depth=0.18, location=(0, 0, 0.82), rotation=(0, 0, math.pi / 4))
    c = bpy.context.active_object; c.name = 'cati'; c.scale = (1.05, 0.8, 1); bpy.ops.object.transform_apply(scale=True, rotation=True); finish(c, roof, False)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.09, 0.03, 0.90)); b = bpy.context.active_object; b.name = 'baca'; b.scale = (0.05, 0.05, 0.12)
    bpy.ops.object.transform_apply(scale=True); finish(b, wood, False)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.0, -0.112, 0.63)); w = bpy.context.active_object; w.name = 'pencere'; w.scale = (0.09, 0.012, 0.09)
    bpy.ops.object.transform_apply(scale=True); finish(w, glow, False)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(0.0, -0.112, 0.55)); d = bpy.context.active_object; d.name = 'kapı'; d.scale = (0.07, 0.014, 0.12)
    bpy.ops.object.transform_apply(scale=True); finish(d, wood, False)

    def tree(x, y, s):
        cyl('govde', 0.016 * s, 0.07 * s, (x, y, 0.53 + 0.035 * s), wood, 10)
        for i, (r, h) in enumerate([(0.15, 0.16), (0.11, 0.15), (0.07, 0.14)]):
            cone('agac', r * s, 0.0, h * s, (x, y, 0.53 + (0.1 + i * 0.09) * s), pine, 18)
            cone('agac-kar', r * s * 0.62, 0.0, h * s * 0.55, (x, y, 0.53 + (0.15 + i * 0.09) * s), snow, 18)
    tree(-0.27, 0.08, 1.0); tree(0.26, -0.06, 0.85); tree(0.16, 0.24, 0.62); tree(-0.14, -0.26, 0.55)
    # Cam küre: tarayıcıda gerçek cam malzemeyle değişir.
    sphere('cam', R, (0, 0, cz), material=mat('cam', (0.9, 0.95, 1.0), 0.02), seg=72, rings=48)


# ------------------------------------------------------------------------ mum
def build_candle():
    gold = mat('altin', hexc(0xd9a441), 0.30, 1.0)
    inner = mat('ic-altin', hexc(0xb98530), 0.45, 1.0)
    wax = mat('balmumu', hexc(0xfff0d4), 0.55, sheen=0.3)
    wick = mat('fitil', hexc(0x2a2118), 0.9)
    bark = mat('tarcin', hexc(0x8a4b24), 0.8)
    twine = mat('ip', hexc(0xc9a36a), 0.9)
    anise = mat('anason', hexc(0x5a2f18), 0.55, coat=0.3)
    # Kutu: yuvarlatılmış dudak ve kenar fırça çizgisi için ince halkalar.
    lathe('kutu', [(0, 0), (0.49, 0), (0.52, 0.03), (0.525, 0.10), (0.525, 0.35), (0.53, 0.385), (0.515, 0.405), (0.495, 0.395),
                   (0.485, 0.37), (0.485, 0.08), (0, 0.08)], gold)
    lathe('ici', [(0.485, 0.36), (0.485, 0.384), (0.47, 0.384)], inner, seg=96)
    # Balmumu: yüzeyi hafif çukur.
    lathe('mum', [(0, 0.318), (0.12, 0.32), (0.30, 0.33), (0.43, 0.338), (0.477, 0.345), (0.477, 0.30), (0, 0.30)], wax)
    cyl('fitil', 0.008, 0.09, (0, 0, 0.375), wick, 8)
    # Kapak, yanda.
    lathe('kapak', [(0, 0), (0.545, 0), (0.55, 0.012), (0.55, 0.095), (0.53, 0.108), (0.0, 0.108)], gold, loc=(0.92, 0.18, 0))
    torus('kapak-halka', 0.43, 0.012, (0.92, 0.18, 0.108), inner, ms=72)
    # Tarçın deste ve ip, kapağın üstünde.
    for i, (dx, dy, rz) in enumerate([(-0.07, 0.0, 0.1), (0.0, 0.05, -0.12), (0.07, -0.02, 0.0)]):
        c = cyl('tarcin', 0.032, 0.5, (0.92 + dx, 0.18 + dy, 0.108 + 0.03 + i * 0.002), bark, 16, rot=(0, math.pi / 2, rz + 0.5))
    torus('ip', 0.058, 0.007, (0.92, 0.18, 0.14), twine, rot=(0, math.pi / 2, 0.5), ms=24, mi=6)
    # Yıldız anason.
    bm = bmesh.new()
    for k in range(8):
        a = k * math.pi / 4
        pts = [(0, 0), (0.07 * math.cos(a - 0.35), 0.07 * math.sin(a - 0.35)), (0.20 * math.cos(a), 0.20 * math.sin(a)), (0.07 * math.cos(a + 0.35), 0.07 * math.sin(a + 0.35))]
        vs = [bm.verts.new((x, y, 0)) for x, y in pts]
        bm.faces.new(vs)
    me = bpy.data.meshes.new('anason'); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new('anason', me); bpy.context.collection.objects.link(ob)
    ob.location = (0.80, -0.12, 0.125)
    mod = ob.modifiers.new('k', 'SOLIDIFY'); mod.thickness = 0.04
    finish(ob, anise)
    # Küçük yıldız dolgusu: ortadaki tohum.
    sphere('tohum', 0.03, (0.80, -0.12, 0.17), (1, 1, 0.6), anise, 16, 10)


# ----------------------------------------------------------------- kapibara
def build_pelus():
    fur = mat('tuy', hexc(0x9b6b43), 0.95, sheen=1.0)
    fur2 = mat('tuy-acik', hexc(0xc79a6b), 0.95, sheen=1.0)
    dark = mat('burun', hexc(0x2a1a12), 0.35, coat=0.6)
    eye = mat('goz', hexc(0x0b0b0d), 0.12, coat=1.0)
    scarf = mat('atki', hexc(0xc9403a), 0.9, sheen=1.0)
    metal = mat('metal', hexc(0xc7ccd2), 0.25, 1.0)
    parts = []

    def blob(name, r, loc, sc, m, seg=80, rings=52, seed=0.0, amp=0.011):
        o = sphere(name, r, loc, sc, m, seg, rings)
        fuzz(o, amp, 24.0, amp * 0.35, 80.0, seed)
        parts.append(o)
        return o

    blob('govde', 1.0, (0, 0.24, 0.30), (0.33, 0.58, 0.29), fur, seed=1.3)
    blob('karin', 1.0, (0, 0.05, 0.16), (0.26, 0.42, 0.17), fur2, 64, 40, 2.1)
    blob('kafa', 1.0, (0, -0.52, 0.40), (0.25, 0.30, 0.23), fur, seed=3.7)
    blob('burun-sirt', 1.0, (0, -0.79, 0.36), (0.19, 0.21, 0.15), fur, 64, 40, 4.4, 0.008)
    for s in (-1, 1):
        blob('kulak', 1.0, (s * 0.15, -0.41, 0.585), (0.045, 0.035, 0.05), fur, 32, 20, 5.0 + s, 0.003)
        blob('bacak-on', 1.0, (s * 0.17, -0.20, 0.09), (0.09, 0.13, 0.10), fur, 40, 26, 6.0 + s, 0.006)
        blob('bacak-arka', 1.0, (s * 0.20, 0.50, 0.11), (0.11, 0.16, 0.12), fur, 40, 26, 7.0 + s, 0.006)
        sphere('goz', 0.026, (s * 0.15, -0.68, 0.49), (1, 0.8, 1.1), eye, 24, 16)
        sphere('goz-isik', 0.007, (s * 0.15 + 0.006, -0.70, 0.505), (1, 1, 1), mat('isik', (1, 1, 1), 0.2, emit=(1, 1, 1), emit_k=1.5), 8, 6)
    sphere('burun', 0.05, (0, -0.985, 0.40), (1.7, 0.7, 1.0), dark, 32, 20)
    # Kırmızı atkı: boyunda.
    torus('atki', 0.225, 0.05, (0, -0.30, 0.34), scarf, rot=(math.radians(80), 0, 0), ms=64, mi=16)
    sphere('atki-dugum', 0.06, (0.17, -0.34, 0.25), (1, 1.2, 1), scarf, 24, 16)
    # Anahtarlık halkası ve zincir, sırtta.
    torus('halka', 0.07, 0.011, (0, 0.34, 0.63), metal, rot=(math.radians(90), 0, 0), ms=32, mi=8)
    for i in range(3):
        torus('zincir', 0.026, 0.006, (0, 0.34, 0.77 + i * 0.045), metal, rot=(math.radians(90 if i % 2 == 0 else 0), 0, 0 if i % 2 == 0 else math.radians(90)), ms=20, mi=6)


BUILD = {'kure': build_globe, 'mum': build_candle, 'pelus': build_pelus}

for k in ONLY:
    reset()
    BUILD[k]()
    export(k)

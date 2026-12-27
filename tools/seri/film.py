"""Seri filminin 3B sahneleri (Blender, Cycles): gerçek ışık, gölge, alan derinliği ve kamera hareketi.

Birim 10 cm'dir. Yüz yoktur; insan yalnız el ve kol olarak görünür.
  blender -b --factory-startup -P tools/seri/film.py -- <plan> <bölüm klasörü> <çıktı klasörü> <kareler: 0,40 ya da 0-120> [ölçek%]
"""
import math
import os
import random
import sys

import bpy
import bmesh
from mathutils import Matrix, Vector

A = sys.argv[sys.argv.index('--') + 1:]
PLAN, BOLUM, CIKTI, KARE = A[0], os.path.abspath(A[1]), os.path.abspath(A[2]), A[3]
OLCEK = int(A[4]) if len(A) > 4 else 100
KOK = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
H, R, WALL = 0.9375, 0.5, 0.036
FPS = 30


def lin(h):
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.0,)


def yumusak(x):
    x = max(0.0, min(1.0, x))
    return x * x * x * (x * (6 * x - 15) + 10)


def ara(t, a, b):
    """a-b saniyeleri arasında 0'dan 1'e yumuşak geçiş."""
    return yumusak((t - a) / (b - a))


# ---------- malzeme ----------
def mat(ad, renk, puruz=0.5, kat=0.0, metal=0.0, isilti=0.0, deri=0.0, cam=0.0):
    m = bpy.data.materials.new(ad)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(renk)
    b.inputs['Roughness'].default_value = puruz
    b.inputs['Coat Weight'].default_value = kat
    b.inputs['Coat Roughness'].default_value = 0.06
    b.inputs['Metallic'].default_value = metal
    if isilti:
        b.inputs['Emission Color'].default_value = lin(renk)
        b.inputs['Emission Strength'].default_value = isilti
    if deri:
        b.inputs['Subsurface Weight'].default_value = deri
        b.inputs['Subsurface Radius'].default_value = (0.10, 0.035, 0.018)
    if cam:
        b.inputs['Transmission Weight'].default_value = cam
        b.inputs['IOR'].default_value = 1.35
        m.use_raytrace_refraction = True
    return m


def bsdf(m):
    return next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')


def desen(m, r1, r2, olcek, kabart=0.15, tur='gurultu', esnet=(1, 1, 1)):
    """Yüzeye damar ya da dokuma: iki renk arasında gezen işlemsel doku ve hafif kabartma."""
    t, b = m.node_tree, bsdf(m)
    kor = t.nodes.new('ShaderNodeTexCoord')
    esle = t.nodes.new('ShaderNodeMapping')
    esle.inputs['Scale'].default_value = esnet
    n = t.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = olcek
    n.inputs['Detail'].default_value = 8
    r = t.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.32, 0.68
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = lin(r1), lin(r2)
    k = t.nodes.new('ShaderNodeBump')
    k.inputs['Strength'].default_value = kabart
    k.inputs['Distance'].default_value = 0.02
    t.links.new(kor.outputs['Object'], esle.inputs['Vector'])
    t.links.new(esle.outputs['Vector'], n.inputs['Vector'])
    t.links.new(n.outputs[0], r.inputs[0])
    t.links.new(r.outputs['Color'], b.inputs['Base Color'])
    t.links.new(n.outputs[0], k.inputs['Height'])
    t.links.new(k.outputs['Normal'], b.inputs['Normal'])
    return m


def ahsap(ad='ahsap', r1='#4A2413', r2='#9A5C33', puruz=0.38):
    return desen(mat(ad, r2, puruz, 0.25), r1, r2, 2.2, 0.25, esnet=(0.35, 5.5, 1))


# ---------- geometri ----------
def ekle(ad, me, m=None, ebeveyn=None):
    o = bpy.data.objects.new(ad, me)
    bpy.context.scene.collection.objects.link(o)
    if m:
        me.materials.append(m)
    if ebeveyn:
        o.parent = ebeveyn
    return o


def bos(ad='bos', at=(0, 0, 0), ebeveyn=None):
    o = bpy.data.objects.new(ad, None)
    o.location = at
    bpy.context.scene.collection.objects.link(o)
    o.parent = ebeveyn
    return o


def kutu(ad, boy, at, m, pah=0.02, ebeveyn=None, don=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=boy, verts=bm.verts)
    if pah:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(pah, min(boy) * 0.45), segments=3, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    o = ekle(ad, me, m, ebeveyn)
    o.location, o.rotation_euler = at, don
    return o


def yay(cx, cy, r, a, b, n=12):
    return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


KESIT = {}


def torna(ad, cizgi, m, adim=128, ebeveyn=None, at=(0, 0, 0)):
    v, f = [], []
    for x, y in cizgi:
        v += [(x * math.cos(2 * math.pi * k / adim), x * math.sin(2 * math.pi * k / adim), y) for k in range(adim)]
    for i in range(len(cizgi) - 1):
        for k in range(adim):
            n = (k + 1) % adim
            f.append((i * adim + k, i * adim + n, (i + 1) * adim + n, (i + 1) * adim + k))
    me = bpy.data.meshes.new(ad)
    me.from_pydata(v, [], f)
    me.shade_smooth()
    o = ekle(ad, me, m, ebeveyn)
    o.location = at
    KESIT[o.name] = list(cizgi)
    return o


def kupa(ebeveyn=None, baski='baski.png'):
    """Lüks Kupa: gövde ölçüsü ve kulp ürün modelinden, üstünde bölümün baskısı. Yazı -Y yönüne bakar."""
    p = bos('kupa', ebeveyn=ebeveyn)
    beyaz, renk = mat('govde', '#F4F0E6', 0.14, 0.7), mat('kulp', '#C22A22', 0.14, 0.7)
    c, lip = 0.036, WALL / 2
    dis = [(0.001, 0.012), (0.419, 0.012), (0.436, 0.001), (0.458, 0)] + yay(0.5 - c, c + 0.003, c, -84, 0) + [(R, y / 20 * (H - lip)) for y in range(2, 20)] + yay(R - lip, H - lip, lip, 0, 90)
    x = R - WALL
    ic = yay(R - lip, H - lip, lip, 90, 180) + [(x, 0.7), (x, 0.4)] + yay(x - 0.045, 0.105, 0.045, 0, -90) + [(0.2, 0.06), (0.001, 0.06)]
    parca = [torna('dis', dis, beyaz, 160), torna('ic', ic, renk, 160)]
    yari, n = math.radians(71.6), 90
    a, u = (H - 0.8125) / 2, (H + 0.8125) / 2
    v = [((R + 0.0012) * -math.sin(-yari + 2 * yari * i / n), (R + 0.0012) * math.cos(-yari + 2 * yari * i / n), z) for z in (a, u) for i in range(n + 1)]
    me = bpy.data.meshes.new('baski')
    me.from_pydata(v, [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)])
    uv = me.uv_layers.new()
    for q in me.polygons:
        for li in q.loop_indices:
            k = me.loops[li].vertex_index
            uv.data[li].uv = ((k % (n + 1)) / n, k // (n + 1))
    me.shade_smooth()
    bm = mat('baski', '#FFFFFF', 0.16, 0.7)
    tx = bm.node_tree.nodes.new('ShaderNodeTexImage')
    tx.image = bpy.data.images.load(os.path.join(BOLUM, 'kupa', baski))
    bm.node_tree.links.new(tx.outputs['Color'], bsdf(bm).inputs['Base Color'])
    bm.node_tree.links.new(tx.outputs['Alpha'], bsdf(bm).inputs['Alpha'])
    bm.surface_render_method = 'BLENDED'
    parca.append(ekle('baski', me, bm))
    once = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(KOK, 'public', 'mug3d', 'luks.glb'))
    for o in set(bpy.data.objects) - once:
        if o.type == 'MESH':
            o.data.materials.clear()
            o.data.materials.append(renk if o.name.startswith('tutamak') else beyaz)
            parca.append(o)
    ic_ = bos('kupa-yon', ebeveyn=p)
    ic_.rotation_euler = (0, 0, math.pi)
    for o in parca:
        w = o.matrix_world.copy()
        o.parent = ic_
        o.matrix_local = w
    return p


def damla(bm, a, b, ra, rb, n=20):
    """İki ucu yuvarlak, incelen parça (parmak boğumu)."""
    a, b = Vector(a), Vector(b)
    for k in range(n + 1):
        t = k / n
        bmesh.ops.create_icosphere(bm, subdivisions=2, radius=ra + (rb - ra) * t, matrix=Matrix.Translation(a.lerp(b, t)))


KEMIK = [(-0.36, 0.86, 0.02), (-0.12, 0.93, 0.05), (0.12, 0.90, 0.04), (0.33, 0.79, 0.0)]


def parmaklar(ac=0.0, bas_yan=52, karsi=False):
    """Dört parmak ve başparmak: (kök, boğum boyları, kalınlıklar, bükülme ekseni, yön)."""
    boy = [(0.43, 0.26, 0.21), (0.47, 0.30, 0.22), (0.44, 0.28, 0.22), (0.34, 0.20, 0.19)]
    cap = [(0.106, 0.092, 0.084, 0.068), (0.108, 0.094, 0.086, 0.070), (0.102, 0.089, 0.081, 0.066), (0.089, 0.077, 0.071, 0.058)]
    liste = []
    for i in range(4):
        y = math.radians((-1.5 + i) * (3.5 + ac))
        liste.append((KEMIK[i], boy[i], cap[i], (math.cos(y), -math.sin(y), 0), (math.sin(y), math.cos(y), 0)))
    if karsi:
        # Kavrayışta başparmak parmakların karşısına geçer, kupayı önden sarar.
        return liste + [((-0.24, 0.20, -0.06), (0.42, 0.33, 0.26), (0.150, 0.116, 0.104, 0.082), (-1, 0, 0), (-0.22, -0.10, -1))]
    y = math.radians(bas_yan)
    return liste + [((-0.33, 0.30, -0.08), (0.40, 0.31, 0.25), (0.148, 0.112, 0.102, 0.080), (0.35, 0.55, 0.75), (-math.sin(y), math.cos(y), -0.22))]


def el(ad, bukum, bas=(35, 25, 15), ac=0.0, karsi=False, kol='#7E8F5A', yon=1, ebeveyn=None, bas_yan=52, ten='#C98A66'):
    """Sağ el: avuç -Z'ye, parmaklar +Y'ye bakar. bukum = dört parmak için (dip, orta, uç) derece."""
    p = bos(ad, ebeveyn=ebeveyn)
    bm = bmesh.new()
    # Avuç: bilekten dört parmak köküne giden dolgun tarak kemikleri.
    kok = KEMIK
    for i, k in enumerate(kok):
        damla(bm, (-0.17 + 0.11 * i, 0.02, 0.0), k, 0.165, 0.118 - 0.006 * i, 14)
    damla(bm, (-0.24, 0.12, -0.05), (-0.36, 0.52, -0.09), 0.15, 0.13, 10)
    damla(bm, (0.2, 0.1, -0.05), (0.28, 0.6, -0.06), 0.13, 0.11, 10)
    damla(bm, (0.0, -0.75, 0.0), (0.0, 0.05, 0.0), 0.205, 0.185, 14)
    damla(bm, (-0.09, -0.75, 0.0), (-0.09, 0.05, 0.0), 0.19, 0.17, 14)
    damla(bm, (0.09, -0.75, 0.0), (0.09, 0.05, 0.0), 0.19, 0.165, 14)
    tirnak = []

    def zincir(kk, uzun, r, donus, eksen, ileri):
        at, yon_, ust = Vector(kk), Vector(ileri).normalized(), None
        eksen = Vector(eksen).normalized()
        for j, (u, d) in enumerate(zip(uzun, donus)):
            yon_ = Matrix.Rotation(math.radians(-d), 3, eksen) @ yon_
            son = at + yon_ * u
            damla(bm, at, son, r[j], r[j + 1], 10)
            # Boğum: eklem hafif çıkıntılıdır.
            bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r[j] * 1.045, matrix=Matrix.Translation(at))
            at = son
        ust = eksen.cross(yon_).normalized()
        tirnak.append((at, yon_, ust, eksen, r[-1]))

    for i, (kk, uzun, r, eksen, ileri) in enumerate(parmaklar(ac, bas_yan, karsi)):
        zincir(kk, uzun, r, bas if i == 4 else bukum[i] if isinstance(bukum[0], (tuple, list)) else bukum, eksen, ileri)
    me = bpy.data.meshes.new(ad)
    bm.to_mesh(me)
    bm.free()
    et = mat('ten-' + ad, ten, 0.46, 0.0, deri=0.22)
    desen(et, ten, '#D79A78', 5, 0.0)
    o = ekle(ad + '-et', me, et, p)
    r = o.modifiers.new('birlestir', 'REMESH')
    r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', 0.021, True
    s = o.modifiers.new('yumusat', 'CORRECTIVE_SMOOTH')
    s.factor, s.iterations, s.use_only_smooth = 0.5, 9, True
    # İnce deri dokusu.
    tb = et.node_tree
    n = tb.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 38
    k = tb.nodes.new('ShaderNodeBump')
    k.inputs['Strength'].default_value, k.inputs['Distance'].default_value = 0.18, 0.012
    tb.links.new(n.outputs[0], k.inputs['Height'])
    tb.links.new(k.outputs['Normal'], bsdf(et).inputs['Normal'])
    bpy.context.view_layer.update()
    donuk = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    o.data = donuk
    tm = mat('tirnak', '#E3B39C', 0.24, 0.4)
    for at, ileri, ust, yan, rr in tirnak:
        b2 = bmesh.new()
        bmesh.ops.create_uvsphere(b2, u_segments=20, v_segments=12, radius=1)
        m2 = bpy.data.meshes.new('tirnak')
        b2.to_mesh(m2)
        b2.free()
        m2.shade_smooth()
        q = ekle('tirnak', m2, tm, p)
        q.matrix_local = Matrix.Translation(at + ileri * rr * 0.12 + ust * rr * 0.62) @ Matrix((yan, ileri, ust)).transposed().to_4x4() @ Matrix.Diagonal((rr * 0.62, rr * 0.88, rr * 0.36, 1))
    # Kazak kolu.
    kum = desen(mat('kazak', kol, 0.95), kol, kol, 60, 0.6)
    bsdf(kum).inputs['Sheen Weight'].default_value = 0.5
    prof = [(0.27, -0.42), (0.30, -0.45), (0.325, -0.52), (0.31, -0.60), (0.345, -0.68), (0.37, -1.2), (0.43, -2.4), (0.50, -4.2), (0.62, -9.5)]
    prof = [(0.235, -0.50)] + prof
    k = torna('kol', [(a, -b) for a, b in prof], kum, 64, p)
    k.rotation_euler = (math.pi / 2, 0, 0)
    k.scale = (1.08, 0.92, 1)
    if yon < 0:
        p.scale = (-1, 1, 1)
    return p


def tabak(m, ebeveyn=None, at=(0, 0, 0), s=1.0):
    c = [(0.001, 0.03), (0.62, 0.03), (0.66, 0.0), (0.72, 0.0), (0.76, 0.035), (0.98, 0.105), (1.2, 0.15), (1.215, 0.165), (1.2, 0.178), (0.98, 0.135), (0.8, 0.075), (0.72, 0.055), (0.001, 0.052)]
    o = torna('tabak', [(x * s, y * s) for x, y in c], m, 128, ebeveyn, at)
    return o


def bardak(ebeveyn, at, caym, camm, tabm=None):
    """İnce belli çay bardağı ve tabağı."""
    g = bos('bardak', at, ebeveyn)
    if tabm:
        torna('btabak', [(0.001, 0.02), (0.26, 0.02), (0.3, 0.0), (0.36, 0.02), (0.55, 0.085), (0.56, 0.1), (0.54, 0.1), (0.36, 0.04), (0.001, 0.035)], tabm, 64, g)
    ic = [(0.001, 0.09), (0.2, 0.09), (0.255, 0.14), (0.275, 0.24), (0.245, 0.38), (0.205, 0.5), (0.215, 0.62), (0.25, 0.74)]
    torna('cay', ic + [(0.001, 0.74)], caym, 64, g)
    torna('cam', [(0.001, 0.045), (0.2, 0.045), (0.265, 0.09), (0.3, 0.2), (0.285, 0.34), (0.235, 0.47), (0.222, 0.53), (0.24, 0.66), (0.285, 0.8), (0.3, 0.92), (0.286, 0.92), (0.27, 0.8), (0.228, 0.66), (0.21, 0.53)], camm, 64, g)
    return g


# ---------- ışık, kamera, dünya ----------
def ana(at, hedef, guc, renk, aci=80, boy=1.0):
    """Sahnenin gölge veren tek büyük ışığı (güneş, pencere). Çok gölgeli ışık Eevee'de kare kare titrer."""
    return spot(at, hedef, guc * 4, renk, aci, 0.9, boy)


def alan(at, hedef, boy, guc, renk, sekil='RECTANGLE'):
    """Dolgu ışığı: gölgesizdir."""
    d = bpy.data.lights.new('isik', 'AREA')
    d.use_shadow = False
    d.shape, d.size, d.energy, d.color = sekil, boy[0], guc, lin(renk)[:3]
    if sekil in ('RECTANGLE', 'ELLIPSE'):
        d.size_y = boy[1]
    o = bpy.data.objects.new('isik', d)
    o.location = at
    o.rotation_euler = (Vector(hedef) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def spot(at, hedef, guc, renk, aci=60, yumus=0.6, boy=0.4, golge=True):
    d = bpy.data.lights.new('spot', 'SPOT')
    d.use_shadow = golge
    d.energy, d.color, d.spot_size, d.spot_blend, d.shadow_soft_size = guc, lin(renk)[:3], math.radians(aci), yumus, boy
    o = bpy.data.objects.new('spot', d)
    o.location = at
    o.rotation_euler = (Vector(hedef) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.collection.objects.link(o)
    return o


def dunya(renk, guc, sis=0.0):
    w = bpy.data.worlds.new('dunya')
    bpy.context.scene.world = w
    w.use_nodes = True
    b = next(q for q in w.node_tree.nodes if q.type == 'BACKGROUND')
    b.inputs[0].default_value, b.inputs[1].default_value = lin(renk), guc
    if sis and os.environ.get('SIS') == '1':  # hacimli sis çok yavaş; yalnız istenirse
        m = bpy.data.materials.new('sis')
        m.use_nodes = True
        m.node_tree.nodes.clear()
        v = m.node_tree.nodes.new('ShaderNodeVolumePrincipled')
        v.inputs['Density'].default_value = sis
        v.inputs['Anisotropy'].default_value = 0.35
        o = m.node_tree.nodes.new('ShaderNodeOutputMaterial')
        m.node_tree.links.new(v.outputs[0], o.inputs['Volume'])
        kutu('sis', (22, 22, 12), (0, 0, 5), m, 0)


class Kamera:
    def __init__(s, mm=50, f=2.0):
        d = bpy.data.cameras.new('kamera')
        d.lens, d.sensor_width, d.sensor_height, d.sensor_fit = mm, 24, 36, 'VERTICAL'
        d.dof.use_dof, d.dof.aperture_fstop = True, f
        s.o = bpy.data.objects.new('kamera', d)
        bpy.context.scene.collection.objects.link(s.o)
        bpy.context.scene.camera = s.o

    def kur(s, at, hedef, odak=None, mm=None, t=0.0, el_titre=0.012):
        """El kamerası gibi çok hafif salınım; odak verilmezse hedefe odaklanır."""
        at = Vector(at) + Vector((math.sin(t * 0.9) + 0.5 * math.sin(t * 1.7 + 1), 0, math.sin(t * 0.7 + 2) + 0.4 * math.sin(t * 1.9))) * el_titre
        hedef = Vector(hedef)
        s.o.location = at
        s.o.rotation_euler = (hedef - at).to_track_quat('-Z', 'Y').to_euler()
        s.o.data.dof.focus_distance = max(0.1, (Vector(odak or hedef) - at).length)
        if mm:
            s.o.data.lens = mm


def buhar(at, m, sayi=26, yuk=1.3, tohum=1):
    """Yükselip dağılan buhar: yumuşak kenarlı, kameraya dönük lekeler."""
    rnd = random.Random(tohum)
    liste = []
    for i in range(sayi):
        me = bpy.data.meshes.new('buhar')
        me.from_pydata([(-1, 0, -1), (1, 0, -1), (1, 0, 1), (-1, 0, 1)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new()
        for li, c in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
            uv.data[li].uv = c
        mm = m.copy()
        o = ekle('buhar', me, mm)
        liste.append((o, mm, i / sayi, rnd.random() * 6.28, rnd.uniform(0.8, 1.2)))

    def kos(t, guc=1.0, at=at):
        for o, mm, faz, a, hiz in liste:
            p = (t * 0.32 * hiz + faz) % 1
            o.location = (at[0] + 0.13 * math.sin(a + p * 3.5) * (0.4 + p), at[1] + 0.1 * math.cos(a * 2 + p * 2.4), at[2] + p * yuk)
            b = 0.10 + 0.30 * p
            o.scale = (b, 1, b * 1.5)
            o.rotation_euler = (0, a + p * 1.2, 0)
            next(n for n in mm.node_tree.nodes if n.label == 'guc').outputs[0].default_value = guc * 0.085 * math.sin(math.pi * min(1, p * 1.05)) ** 1.3
    return kos


def buhar_mat():
    m = bpy.data.materials.new('buhar')
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    kor = t.nodes.new('ShaderNodeTexCoord')
    g = t.nodes.new('ShaderNodeTexGradient')
    g.gradient_type = 'SPHERICAL'
    es = t.nodes.new('ShaderNodeMapping')
    es.inputs['Location'].default_value, es.inputs['Scale'].default_value = (-1, -1, 0), (2, 2, 1)
    v = t.nodes.new('ShaderNodeValue')
    v.label = 'guc'
    c = t.nodes.new('ShaderNodeMath')
    c.operation = 'MULTIPLY'
    s, e = t.nodes.new('ShaderNodeBsdfTransparent'), t.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value, e.inputs[1].default_value = lin('#FFF4E2'), 0.9
    k, o = t.nodes.new('ShaderNodeMixShader'), t.nodes.new('ShaderNodeOutputMaterial')
    t.links.new(kor.outputs['UV'], es.inputs[0]); t.links.new(es.outputs[0], g.inputs[0])
    t.links.new(g.outputs['Factor'] if 'Factor' in g.outputs else g.outputs[1], c.inputs[0]); t.links.new(v.outputs[0], c.inputs[1])
    t.links.new(c.outputs[0], k.inputs[0]); t.links.new(s.outputs[0], k.inputs[1]); t.links.new(e.outputs[0], k.inputs[2]); t.links.new(k.outputs[0], o.inputs[0])
    m.surface_render_method = 'BLENDED'
    return m


def tut(e, x, y, z, yaw=0.0, egim=0.0):
    """Yandan kavrama: avuç kupaya (-X), başparmak yukarı bakar. egim: kol öne doğru yükselir."""
    e.rotation_euler = (Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(egim, 3, 'X') @ Matrix.Rotation(math.radians(90), 3, 'Y')).to_euler()
    e.location = (x, y, z)


KAVRA = ((16, 34, 26), (18, 26, 20))
KENAR = ((26, 38, 30), (6, 22, 16))


def tut_m(x, y, z, yaw=0.0, egim=0.0):
    return Matrix.Translation((x, y, z)) @ (Matrix.Rotation(yaw, 4, 'Z') @ Matrix.Rotation(egim, 4, 'X') @ Matrix.Rotation(math.radians(90), 4, 'Y'))


def silindir(yr, yh):
    """Yuvarlak eşya: (içine giriyor mu, yüzeye uzaklık). Ortası (0,0), tabanı 0, yarıçapı yr, boyu yh."""
    return (lambda q, rr: -rr < q.z < yh + rr and math.hypot(q.x, q.y) < yr + 0.004 + rr * 0.93,
            lambda q, rr: max(0, math.hypot(q.x, q.y) - yr - rr) if -0.05 < q.z < yh + 0.05 else 0.5)


def cizgili(prof):
    """Tepsi gibi ince, dönel eşya: prof = (yarıçap, yükseklik) noktaları."""
    def uzak(q):
        x, z, en = math.hypot(q.x, q.y), q.z, 9
        for (a, b), (c, d) in zip(prof, prof[1:]):
            t = max(0, min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / max(1e-9, (c - a) ** 2 + (d - b) ** 2)))
            en = min(en, math.hypot(x - a - t * (c - a), z - b - t * (d - b)))
        return en
    return (lambda q, rr: uzak(q) < rr + 0.012, lambda q, rr: max(0, uzak(q) - rr))


def sar(m, esya=None):
    """Eşya (0,0,0)dayken her eklemi ona değene kadar büker (varsayılan: kupa). Avuç ya da bir parmak içine giriyorsa None."""
    girer, uzakta = esya or silindir(R, H)

    def bos_mu(a, b, ra, rb):
        for i in range(9):
            q = m @ a.lerp(b, i / 8)
            rr = ra + (rb - ra) * i / 8
            if girer(q, rr):
                return False
        return True
    for i, k in enumerate(KEMIK):
        if not bos_mu(Vector((-0.17 + 0.11 * i, 0.02, 0)), Vector(k), 0.15, 0.115):
            return None
    sonuc, uzak, uc = [], [], []
    for kk, uzun, r, eksen, ileri in parmaklar(karsi=True):
        at, yon, eksen, aci = Vector(kk), Vector(ileri).normalized(), Vector(eksen).normalized(), []
        for j, u in enumerate(uzun):
            son = None
            for d in range(-40, 71, 2):
                y2 = Matrix.Rotation(math.radians(-d), 3, eksen) @ yon
                if bos_mu(at, at + y2 * u, r[j], r[j + 1]):
                    son = d
                elif son is not None:
                    break
            if son is None:
                return None
            # Kupaya hiç değmeyen boğum yumruk olmaz, gevşek durur.
            son = min(son, 34) if son >= 70 else son
            aci.append(son)
            yon = Matrix.Rotation(math.radians(-son), 3, eksen) @ yon
            at = at + yon * u
            q = m @ at
            uzak.append(uzakta(q, r[j + 1]))
        sonuc.append(tuple(aci))
        uc.append((math.degrees(math.atan2(q.y, q.x)), q.z))
    return sonuc, uzak, uc


EGIM = math.radians(-14)


KAVRA_UZAK = float(os.environ.get('UZAK', '0.99'))


def kavra(ad, yaw, **ek):
    """Kupayı gerçekten saran el ve kupaya göre yeri. Kupa yuvarlaktır: `ara-tutus` ile bulunan tutuş her yöne döner."""
    a = yaw - math.radians(45.8)
    yer = (KAVRA_UZAK * math.cos(a), KAVRA_UZAK * math.sin(a), 0.52)
    s = sar(tut_m(*yer, yaw, EGIM))
    if not s:
        raise RuntimeError('el kupaya giriyor: ' + ad)
    return el(ad, s[0][:4], s[0][4], karsi=True, **ek), yer


class Kavrayan:
    """Kupayı tutan ve bırakan el. Bırakırken parmaklar önce açılır, el sonra avucun tersine, en son kol boyunca çekilir; kupanın içinden geçmez."""
    N = 7

    def __init__(self, ad, yaw, kupa_, z=0.56, egim=EGIM, ac=((-30, -24, -14), (-22, -10, -4)), **ek):
        a = yaw - math.radians(45.8)
        self.kupa, self.yaw, self.egim, self.yer = kupa_, yaw, egim, (KAVRA_UZAK * math.cos(a), KAVRA_UZAK * math.sin(a), z)
        s = sar(tut_m(*self.yer, yaw, egim))
        if not s:
            raise RuntimeError('el kupaya giriyor: ' + ad)
        self.eller = []
        for i in range(self.N):
            k = i / (self.N - 1)
            self.eller.append(el(f'{ad}{i}', [tuple(x + y * k for x, y in zip(p_, ac[0])) for p_ in s[0][:4]], tuple(x + y * k for x, y in zip(s[0][4], ac[1])), karsi=True, **ek))

    def koy(self, m, ac=0.0, uzak=0.0, kol=0.0, yuk=0.0):
        """m: kupanın yeri; ac 0-1 parmak açıklığı; uzak: avuçtan geriye, kol: kol boyunca geriye, yuk: yukarı."""
        y = Matrix.Translation((uzak * math.cos(self.yaw) + kol * math.sin(self.yaw), uzak * math.sin(self.yaw) - kol * math.cos(self.yaw), yuk)) @ m @ tut_m(*self.yer, self.yaw, self.egim)
        n = round(ac * (self.N - 1))
        for i, e in enumerate(self.eller):
            e.matrix_basis = y if i == n else Matrix.Translation((0, 60, 0))


BARDAK, TEPSI = silindir(0.305, 0.93), cizgili([(0.0, -0.005), (2.0, -0.005), (2.12, 0.02), (2.24, 0.2)])
TABAK = cizgili([(0.0, 0.04), (0.60, 0.03), (0.69, 0.0), (0.76, 0.035), (0.98, 0.115), (1.21, 0.165)])

if PLAN == 'ara-bardak':
    iyi = []
    for eg in (-22, -14, -6):
        yaw, egim = 0.0, math.radians(eg)
        don = tut_m(0, 0, 0, yaw, egim)
        for cy in range(40, 121, 5):
            for cz in range(36, 72, 2):
                for zz in (0.58, 0.64, 0.70):
                    q = don @ Vector((0, cy / 100, -cz / 100))
                    s = sar(tut_m(-q.x, -q.y, zz, yaw, egim), BARDAK)
                    if s:
                        iyi.append((round(sum(s[1]), 2), eg, cy, cz, round(-q.x, 3), round(-q.y, 3), zz, s[0]))
    for s in sorted(iyi, key=lambda q: q[0])[:6]:
        print('TUTUS', s)
    sys.exit()

if PLAN in ('ara-tepsi', 'ara-tabak'):
    # Avuç yukarı, parmaklar tepsinin altında içe bakar, başparmak kenarın üstünden kıvrılır. Kol -Y yönünden gelir; tepsinin ortası (0, 0).
    iyi = []
    esya, kr = (TEPSI, 2.26) if PLAN == 'ara-tepsi' else (TABAK, 1.215)
    for eg in (-16, -8, 0, 8):
        for pay in range(-40, 41, 5):
            for zz in range(-60, -14, 3):
                m = Matrix.Translation((0, -kr + pay / 100, zz / 100)) @ Matrix.Rotation(math.radians(eg), 4, 'X') @ Matrix.Rotation(math.pi, 4, 'Y')
                s = sar(m, esya)
                if s:
                    iyi.append((round(sum(s[1]), 2), eg, pay, zz, s[0], [round(x, 2) for x in s[1][-3:]]))
    print(len(iyi))
    for s in sorted(iyi, key=lambda q: q[0] + 3 * q[5][2])[:8]:
        print('TUTUS', s)
    sys.exit()

if PLAN == 'ara-tutus':
    # En sıkı tutuşu arar: parmaklar arkadan, başparmak önden sarar. blender … -- ara-tutus tools/seri/bolum-1 . 0 <eğim> <yön>
    iyi = []
    yaw, egim = math.radians(int(A[5])), math.radians(-OLCEK)
    don = tut_m(0, 0, 0, yaw, egim)
    for cy in range(50, 121, 5):
        for cz in range(56, 90, 2):
            for zz in (0.36, 0.44, 0.52):
                q = don @ Vector((0, cy / 100, -cz / 100))
                s = sar(tut_m(-q.x, -q.y, zz, yaw, egim))
                if s:
                    iyi.append((round(sum(s[1]), 2), cy, cz, round(-q.x, 3), round(-q.y, 3), zz, s[0], [round(u[0]) for u in s[2]]))
    for s in sorted(iyi, key=lambda q: q[0])[:6]:
        print('TUTUS', s)
    sys.exit()


def plan_tutus():
    p = bos('tut')
    kupa(p)
    e = Kavrayan('el', math.radians(34), p)

    def kos(t):
        # 0-6: parmaklar açılır; 7 ve sonrası: el çekilir.
        k = round(t * FPS)
        e.koy(p.matrix_basis, min(1, k / 6), max(0, k - 6) * 0.15)
    return kos


exec(compile(open(os.path.join(BOLUM, 'film.py'), encoding='utf-8').read(), 'bolum', 'exec'))


def plan_kapak():
    """Dizi kapağı: filmin gece masası, bölüm numarası kupanın üstünde (kapak.mjs çağırır)."""
    gece_masasi()
    kopya_lamba((0, 0.3, 3.7))
    alan((-5, 4, 4), (0, 0, 0.6), (3, 4), 150, '#6F8BFF')
    alan((0.6, -6, 3.0), (0, 0, 0.5), (2.6, 2.4), 430, '#FFEBD2')
    kupa(baski='numara.png')
    kam = Kamera(82, 5)
    return lambda t: kam.kur((0, -7.2, 1.55), (-0.09, 0, 0.44), (0, -0.5, 0.5), el_titre=0)


PLANLAR['kapak'] = plan_kapak

if PLAN == 'el-glb':
    # Video stüdyosundaki el: kupayı yandan kavrar, kupanın ortası (0,0,0), birim gövde çapıdır.
    #   blender -b --factory-startup -P tools/seri/film.py -- el-glb tools/seri/bolum-1 public/video-esya 0
    bpy.ops.wm.read_factory_settings(use_empty=True)
    e, yer = kavra('el', math.radians(34), kol='#39457F')
    tut(e, *yer, math.radians(34), EGIM)
    bpy.context.view_layer.update()
    for o in [q for q in bpy.data.objects if q.type == 'MESH']:
        d = o.modifiers.new('azalt', 'DECIMATE')
        d.ratio = min(1, {'el-et': 9000}.get(o.name, 260 if o.name.startswith('tirnak') else 1600) / max(1, len(o.data.polygons) * 2))
        m = o.material_slots[0].material
        m.node_tree.nodes.clear()
        m.name = 'tirnak' if o.name.startswith('tirnak') else 'ten' if o.name == 'el-et' else 'kol'
    os.makedirs(CIKTI, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(CIKTI, 'el.glb'), export_apply=True, export_yup=True, export_texcoords=False, export_animations=False, export_draco_mesh_compression_enable=False)
    sys.exit()

# ---------- çıktı ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
kos = plan_tutus() if PLAN == 'tutus' else PLANLAR[PLAN]()
r = sc.render
# Cycles (işlemci): Eevee bu ekran kartında (Iris Xe) gölgeli ışığı rastgele karelerde söndürüyor, kullanılmaz.
r.engine = 'CYCLES'
c = sc.cycles
c.samples, c.use_denoising, c.seed = int(os.environ.get('ORNEK', '4')), True, 7
c.denoising_quality, c.denoising_prefilter = 'FAST', 'FAST'
c.use_adaptive_sampling, c.adaptive_threshold = True, 0.05
c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.volume_bounces, c.transparent_max_bounces = 4, 2, 2, 0, 40
c.caustics_reflective = c.caustics_refractive = False
r.use_persistent_data = True
r.resolution_x, r.resolution_y, r.resolution_percentage, r.fps = 1080, 1920, OLCEK, FPS
r.image_settings.file_format, r.image_settings.quality = 'JPEG', 95
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
os.makedirs(CIKTI, exist_ok=True)
kareler = range(int(KARE.split('-')[0]), int(KARE.split('-')[1]) + 1) if '-' in KARE else [int(x) for x in KARE.split(',')]
if os.environ.get('DENET'):
    # Çizmeden önce: her karede elin eşyaya ne kadar girdiğini ölçer. DENET=1 blender ... -- <plan> <bölüm> <çıktı> 0-200 50
    # Dönel eşyanın katı kesiti (yarıçap, yükseklik) bilinir; kulp gibi dolu parçada en yakın yüze bakılır.
    from mathutils.bvhtree import BVHTree
    agac = {}

    def iceride(kesit, x, y):
        ic_, n = False, len(kesit)
        for i in range(n):
            (a, b), (c_, d) = kesit[i], kesit[i - 1]
            if (b > y) != (d > y) and x < (c_ - a) * (y - b) / (d - b) + a:
                ic_ = not ic_
        return ic_

    def kenar(kesit, x, y):
        en = 9
        for (a, b), (c_, d) in zip(kesit, kesit[1:]):
            t = max(0, min(1, ((x - a) * (c_ - a) + (y - b) * (d - b)) / max(1e-9, (c_ - a) ** 2 + (d - b) ** 2)))
            en = min(en, math.hypot(x - a - t * (c_ - a), y - b - t * (d - b)))
        return en
    for f in kareler:
        kos(f / FPS)
        sc.frame_set(0)
        bpy.context.view_layer.update()
        hep = [o for o in sc.objects if o.type == 'MESH']
        eller = [o for o in hep if o.name.split('.')[0].endswith('-et') and abs(o.matrix_world.translation.y) < 40]
        for e in eller:
            for o in hep:
                ad = o.name.split('.')[0]
                if ad in ('dis', 't', 'tabak', 'btabak', 'cam') and o.name in KESIT:
                    k = list(KESIT[o.name])
                    if ad == 'dis':
                        k += KESIT[next(w.name for w in o.parent.children if w.name in KESIT and w.name.split('.')[0] == 'ic')]
                    if ad == 'cam':
                        k = k[:10] + [(0.001, 0.92)]
                    rm, zm, z0 = max(q[0] for q in k), max(q[1] for q in k), min(q[1] for q in k)
                elif ad in ('tutamak', 'sag', 'sol', 'on', 'arka', 'kapak', 'kapak-a', 'kapak-o'):
                    k = None
                    if o.name not in agac:
                        agac[o.name] = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices], [tuple(q.vertices) for q in o.data.polygons])
                else:
                    continue
                m = o.matrix_world.inverted() @ e.matrix_world
                derin, say, orta = 0, 0, Vector()
                for v in e.data.vertices:
                    q = m @ v.co
                    if k:
                        x = math.hypot(q.x, q.y)
                        if x > rm or not z0 < q.z < zm or not iceride(k, x, q.z):
                            continue
                        u = kenar(k, x, q.z)
                    else:
                        yer_, n, _, u = agac[o.name].find_nearest(q, 0.2)
                        if yer_ is None or (q - yer_).dot(n) >= 0:
                            continue
                    derin, say, orta = max(derin, u), say + 1, orta + v.co
                if derin > 0.012:
                    print(f'GIRIYOR {PLAN} {f} {e.name} {o.name} derinlik {derin:.3f} nokta {say} elde {[round(w / say, 2) for w in orta]}', flush=True)
    print('DENET BITTI')
    sys.exit()
for f in kareler:
    yol = os.path.join(CIKTI, f'{PLAN}-{f:04d}.jpg')
    if '-' in KARE and os.path.exists(yol):
        continue
    kos(f / FPS)
    sc.frame_set(0)
    r.filepath = yol
    bpy.ops.render.render(write_still=True)

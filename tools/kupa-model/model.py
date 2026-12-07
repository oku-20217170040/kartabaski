"""
Tasarım ekranı ve yönetici panelindeki 3D kupaların kulpları: Blender'da modellenir, GLB olarak dışa verilir.

Orta çizgi, kalınlık ve renk sınırları lib/mug3d.ts'ten okunur (ürün fotoğraflarından ölçülü). Burada kesit biçimi
ve gövdeye kaynaşan boyun eklenir; parçalar voksel ile tek yüzeye kaynatılıp yumuşatılır. Çıkan dosyada
`boyun` gövde, `tutamak` kulp, `alt` bant rengine boyanır. Gövde, ağız, ayak ve tabak components/mug3d/profiller.ts
çizgilerinden tarayıcıda döndürülür. Latte'nin kulbu ana sayfa vitrinininkidir (tools/latte-render).

Kullanım (render yok, ekran kartı gerekmez):
  blender -b --factory-startup -P tools/kupa-model/model.py -- public/mug3d [kimlik ...]
"""
import json
import math
import os
import subprocess
import sys

import bmesh
import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(ARGS[0])
ONLY = ARGS[1:]
HERE = os.path.dirname(os.path.abspath(__file__))

# Kesit üssü: 2 elips, büyüdükçe köşeli (yassı şerit kulplar).
SECTION = {'luks': 3.0, 'kahve': 3.6, 'afilli': 3.0, 'pro': 2.4}
# Gövdeye bağlanırken kalınlaşma oranı (kaynak boynu).
FLARE = {'tabakli': 0.7, 'pro': 0.45, 'halka': 0.2, 'elegance': 0.5, 'kahve': 0.42, 'luks': 0.55, 'motto': 0.18,
         'takim': 0.25, 'karizma': 0.4, 'emaye': 0.4}
TRIANGLES = 9000
AROUND = 48


def spline(points, steps=14):
    """Centripetal Catmull-Rom (three.js ile aynı eğri): keskin köşelerde taşma yapmaz."""
    pts = [Vector((x, y)) for x, y in points]
    pts = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]
    out = []
    for i in range(1, len(pts) - 2):
        p0, p1, p2, p3 = pts[i - 1], pts[i], pts[i + 1], pts[i + 2]
        t0 = 0.0
        t1 = t0 + max((p1 - p0).length, 1e-6) ** 0.5
        t2 = t1 + max((p2 - p1).length, 1e-6) ** 0.5
        t3 = t2 + max((p3 - p2).length, 1e-6) ** 0.5
        for s in range(steps):
            t = t1 + (t2 - t1) * s / steps
            a1 = p0.lerp(p1, (t - t0) / (t1 - t0))
            a2 = p1.lerp(p2, (t - t1) / (t2 - t1))
            a3 = p2.lerp(p3, (t - t2) / (t3 - t2))
            b1 = a1.lerp(a2, (t - t0) / (t2 - t0))
            b2 = a2.lerp(a3, (t - t1) / (t3 - t1))
            out.append(b1.lerp(b2, (t - t1) / (t2 - t1)))
    out.append(pts[-2])
    return out


def lengths(curve):
    out = [0.0]
    for a, b in zip(curve, curve[1:]):
        out.append(out[-1] + (b - a).length)
    return [v / out[-1] for v in out]


def sweep(bm, curve, radius, depth, power, flare, caps, axes=None):
    """Orta çizgi (x: eksenden uzaklık, y: yükseklik) boyunca süper elips kesitli, uçları kapalı boru."""
    t = lengths(curve)
    frames = []
    for i, p in enumerate(curve):
        tangent = (curve[min(i + 1, len(curve) - 1)] - curve[max(i - 1, 0)]).normalized()
        scale = 1.0
        # Yalnız gövdeye değen uçlarda: duvara (r = 0.5) yaklaştıkça kalınlaşır.
        if flare and (t[i] < 0.3 or t[i] > 0.7):
            near = max(0.0, 1.0 - max(p.x - 0.5, 0.0) / (radius * 2.2))
            scale += flare * near ** 2
        frames.append((p, tangent, radius * scale, radius * depth * (1 + (scale - 1) * 0.6)))
    if caps:                                     # yuvarlak uçlar
        start, end = frames[0], frames[-1]
        head, tail = [], []
        for k in range(10, 0, -1):
            a = math.pi / 2 * k / 10.4
            head.append((start[0] - start[1] * start[2] * math.sin(a), start[1], start[2] * math.cos(a), start[3] * math.cos(a)))
        for k in range(1, 11):
            a = math.pi / 2 * k / 10.4
            tail.append((end[0] + end[1] * end[2] * math.sin(a), end[1], end[2] * math.cos(a), end[3] * math.cos(a)))
        frames = head + frames + tail

    def shape(v):
        return math.copysign(abs(v) ** (2 / power), v)

    loops = []
    for index, (p, tangent, a, b) in enumerate(frames):
        # Kenarları çizilmiş kulpta kesitin düzlemdeki ekseni dış kenara bakar ve genişliği oradan gelir.
        normal = axes[index].normalized() if axes else Vector((-tangent.y, tangent.x))
        if axes:
            a = axes[index].length
        ring = []
        for i in range(AROUND):
            angle = 2 * math.pi * i / AROUND
            n = a * shape(math.cos(angle))
            # Blender'da yükseklik Z, derinlik Y.
            ring.append(bm.verts.new((p.x + normal.x * n, b * shape(math.sin(angle)), p.y + normal.y * n)))
        loops.append(ring)
    for a, b in zip(loops, loops[1:]):
        for i in range(AROUND):
            bm.faces.new((a[i], a[(i + 1) % AROUND], b[(i + 1) % AROUND], b[i]))
    bm.faces.new(tuple(reversed(loops[0])))
    bm.faces.new(tuple(loops[-1]))


def welded(name, tubes, model_id):
    """Boruları tek, yumuşak bir yüzeye kaynatır."""
    bm = bmesh.new()
    for tube in tubes:
        joined = not tube.get('caps')
        curve, axes = spline(tube['path']), None
        if tube.get('half'):
            pairs = list(zip(tube['path'], tube['half']))
            outer = spline([(x + u, y + v) for (x, y), (u, v) in pairs])
            inner = spline([(x - u, y - v) for (x, y), (u, v) in pairs])
            curve = [(o + i) / 2 for o, i in zip(outer, inner)]
            axes = [(o - i) / 2 for o, i in zip(outer, inner)]
            joined = False
        sweep(bm, curve, tube['radius'], tube['depth'], SECTION.get(model_id, 2.0),
              FLARE.get(model_id, 0.55) if joined else 0, tube.get('caps', False), axes)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    source = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(source)
    remesh = source.modifiers.new('kaynas', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = 0.0036
    soften = source.modifiers.new('yumusat', 'SMOOTH')
    soften.factor = 0.55
    soften.iterations = 9
    bpy.context.view_layer.update()
    full = bpy.data.meshes.new_from_object(source.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(source)

    slim = bpy.data.objects.new('ham', full)
    bpy.context.scene.collection.objects.link(slim)
    cut = slim.modifiers.new('sadelestir', 'DECIMATE')
    cut.ratio = min(1.0, TRIANGLES / max(1, len(full.polygons) * 2))
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(slim.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(slim)
    return mesh


def slice_at(bm, point, normal, reach):
    """Yalnız `point` çevresindeki yüzleri verilen düzlemle böler (keskin renk sınırı)."""
    faces = [f for f in bm.faces if (f.calc_center_median() - point).xz.length < reach]
    geom = list({v for f in faces for v in f.verts}) + list({e for f in faces for e in f.edges}) + faces
    if geom:
        bmesh.ops.bisect_plane(bm, geom=geom, plane_co=point, plane_no=normal)


def emit(name, mesh_bm, keep):
    """`keep` koşulunu sağlayan yüzleri `name` adlı nesne yapar."""
    bm = mesh_bm.copy()
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context='FACES')
    if not bm.faces:
        bm.free()
        return
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for poly in me.polygons:
        poly.use_smooth = True
    bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, me))


def build(model_id, model):
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    for me in list(bpy.data.meshes):
        bpy.data.meshes.remove(me)

    painted = model['tubes']
    bm = bmesh.new()
    bm.from_mesh(welded('kulp', painted, model_id))

    band = model['band']
    if band:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, band), plane_no=(0, 0, 1))
        upper = 'tutamak' if model['finish'] == 'accent' else 'boyun'
    else:
        upper = None

    # Renk sınırı: borunun başından `from`, sonundan `to` kadarı gövde renginde.
    main = painted[0]
    curve = spline(main['path'])
    t = lengths(curve)
    low, high = main.get('from', 0), 1 - main.get('to', 0)
    for edge in (low, high):
        if 0 < edge < 1:
            i = min(range(len(t)), key=lambda k: abs(t[k] - edge))
            tangent = curve[min(i + 1, len(curve) - 1)] - curve[max(i - 1, 0)]
            slice_at(bm, Vector((curve[i].x, 0, curve[i].y)), Vector((tangent.x, 0, tangent.y)).normalized(), main['radius'] * 2.4)

    # Her yüz en yakın boruya göre sınıflanır; çok borulu kulpta (T) yalnız ilk borunun sınırı geçerlidir.
    samples = [(p, s, i) for i, tube in enumerate(painted) for p, s in zip(spline(tube['path']), lengths(spline(tube['path'])))]

    bounds = []
    for edge, sign in ((low, -1), (high, 1)):
        if 0 < edge < 1:
            i = min(range(len(t)), key=lambda k: abs(t[k] - edge))
            tangent = (curve[min(i + 1, len(curve) - 1)] - curve[max(i - 1, 0)]).normalized()
            bounds.append((curve[i], tangent * sign))

    cut = main.get('cut')
    if cut:
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(cut, 0, 0), plane_no=(1, 0, 0))

    def neck(center):
        if cut:
            return center.x < cut
        p = Vector((center.x, center.z))
        # Kesim yerinin yakınında düzlemin hangi yanında olduğuna bakılır (sınır pürüzsüz kalır).
        for point, outward in bounds:
            if (p - point).length < main['radius'] * 2.4:
                return (p - point).dot(outward) > 0
        _, s, i = min(samples, key=lambda q: (q[0] - p).length_squared)
        return i == 0 and (s < low or s > high)

    if band:
        emit('alt', bm, lambda c: c.z < band)
        emit(upper, bm, lambda c: c.z >= band)
    else:
        emit('boyun', bm, neck)
        emit('tutamak', bm, lambda c: not neck(c))
    bm.free()

    path = os.path.join(OUT, f'{model_id}.glb')
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_materials='NONE',
                              export_texcoords=False, export_normals=True)
    print('MODEL', model_id, [o.name for o in bpy.data.objects], os.path.getsize(path) // 1024, 'KB')


def main():
    data = json.loads(subprocess.run(['node', '--no-warnings', os.path.join(HERE, 'disa-aktar.mjs')],
                                     check=True, capture_output=True, text=True, encoding='utf-8').stdout)
    os.makedirs(OUT, exist_ok=True)
    for model_id, model in data.items():
        if model_id != 'latte' and (not ONLY or model_id in ONLY):
            build(model_id, model)


main()

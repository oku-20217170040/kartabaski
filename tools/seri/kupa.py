"""Seri videosunun gerçekçi kupası: Lüks Kupa (gövde ölçüsü ve kulp lib/mug3d.ts modelinden), üstünde bölümün baskısı.

Kulp önde başlar, kupa döner ve yazı öne gelir. Zemin saydamdır; gölgeyi video çizer.
  blender -b --factory-startup -P tools/seri/kupa.py -- <bolum/kupa klasoru> <public/mug3d/luks.glb> <bas> <son> [olcek%]
"""
import math
import os
import sys

import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT, GLB = os.path.abspath(ARGS[0]), os.path.abspath(ARGS[1])
FIRST, LAST = int(ARGS[2]), int(ARGS[3])
SCALE = int(ARGS[4]) if len(ARGS) > 4 else 100
FRAMES, START, END = 40, 104, -16
H, R, WALL = 0.9375, 0.5, 0.036


def linear(h):
    f = lambda v: v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(f(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.0,)


def glaze(name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = linear(color)
    b.inputs['Roughness'].default_value = 0.16
    b.inputs['Coat Weight'].default_value = 0.6
    b.inputs['Coat Roughness'].default_value = 0.05
    return m, b


def arc(cx, cy, r, a, b, n=12):
    return [(cx + r * math.cos(math.radians(a + (b - a) * i / n)), cy + r * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def lathe(name, line, mat, steps=160):
    verts, faces = [], []
    for x, y in line:
        verts += [(x * math.cos(2 * math.pi * k / steps), x * math.sin(2 * math.pi * k / steps), y) for k in range(steps)]
    for i in range(len(line) - 1):
        for k in range(steps):
            n = (k + 1) % steps
            faces.append((i * steps + k, i * steps + n, (i + 1) * steps + n, (i + 1) * steps + k))
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.shade_smooth()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
white, white_b = glaze('govde', '#F7F4EC')
colour, _ = glaze('kulp', '#CF3128')
pivot = bpy.data.objects.new('kupa', None)
scene.collection.objects.link(pivot)

c, lip = 0.036, WALL / 2
outer = [(0.001, 0.012), (0.419, 0.012), (0.436, 0.001), (0.458, 0)] + arc(0.5 - c, c + 0.003, c, -84, 0) + [(R, y / 20 * (H - lip)) for y in range(2, 20)] + arc(R - lip, H - lip, lip, 0, 90)
x = R - WALL
inner = arc(R - lip, H - lip, lip, 90, 180) + [(x, 0.7), (x, 0.4)] + arc(x - 0.045, 0.105, 0.045, 0, -90) + [(0.2, 0.06), (0.001, 0.06)]
parts = [lathe('dis', outer, white), lathe('ic', inner, colour)]

# Baskı: önyüzün 10 × 6,5 cm'lik alanı, duvarın hemen dışında ince bir yüzey.
half, n = math.radians(71.6), 90
low, high = (H - 0.8125) / 2, (H + 0.8125) / 2
verts = [((R + 0.0008) * -math.sin(-half + 2 * half * i / n), (R + 0.0008) * math.cos(-half + 2 * half * i / n), z) for z in (low, high) for i in range(n + 1)]
me = bpy.data.meshes.new('baski')
me.from_pydata(verts, [], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)])
uv = me.uv_layers.new()
for p in me.polygons:
    for li in p.loop_indices:
        v = me.loops[li].vertex_index
        uv.data[li].uv = ((v % (n + 1)) / n, v // (n + 1))
me.shade_smooth()
printed, pb = glaze('baski', '#FFFFFF')
tree = printed.node_tree
tex = tree.nodes.new('ShaderNodeTexImage')
tex.image = bpy.data.images.load(os.path.join(OUT, 'baski.png'))
tree.links.new(tex.outputs['Color'], pb.inputs['Base Color'])
tree.links.new(tex.outputs['Alpha'], pb.inputs['Alpha'])
me.materials.append(printed)
sheet = bpy.data.objects.new('baski', me)
scene.collection.objects.link(sheet)
parts.append(sheet)

before = set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=GLB)
for o in set(bpy.data.objects) - before:
    if o.type == 'MESH':
        o.data.materials.clear()
        o.data.materials.append(colour if o.name.startswith('tutamak') else white)
        parts.append(o)
for o in parts:
    world = o.matrix_world.copy()
    o.parent = pivot
    o.matrix_world = world


def area(at, size, power, color):
    d = bpy.data.lights.new('isik', 'AREA')
    d.shape, d.size, d.size_y, d.energy, d.color = 'RECTANGLE', size[0], size[1], power, color
    o = bpy.data.objects.new('isik', d)
    o.location = at
    o.rotation_euler = (Vector((0, 0, H / 2)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
    scene.collection.objects.link(o)


area((-2.6, -1.9, 2.0), (1.1, 2.4), 125, (1, 0.94, 0.86))
area((2.8, -1.2, 1.3), (0.7, 2.4), 34, (0.82, 0.89, 1))
area((0.2, 1.4, 3.0), (2.4, 1.2), 60, (1, 1, 1))
scene.world = bpy.data.worlds.new('dunya')
scene.world.use_nodes = True
bg = next(q for q in scene.world.node_tree.nodes if q.type == 'BACKGROUND')
bg.inputs[0].default_value = (0.8, 0.84, 0.95, 1)
bg.inputs[1].default_value = 0.32

cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera'))
scene.collection.objects.link(cam)
target = Vector((0, 0, H * 0.48))
el, dist = math.radians(13), 5.2
cam.location = target + Vector((0, -math.cos(el), math.sin(el))) * dist
cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
cam.data.lens, cam.data.sensor_width = 85, 36
scene.camera = cam

r = scene.render
r.engine = 'CYCLES'
scene.cycles.samples, scene.cycles.use_denoising = 32, True
scene.cycles.max_bounces = 5
r.film_transparent = True
r.resolution_x = r.resolution_y = 960
r.resolution_percentage = SCALE
r.use_persistent_data = True
r.image_settings.file_format, r.image_settings.color_mode = 'PNG', 'RGBA'
scene.view_settings.view_transform = 'Standard'
for i in range(FIRST, LAST + 1):
    t = i / (FRAMES - 1)
    pivot.rotation_euler = (0, 0, math.radians(180 + START + (END - START) * t))
    r.filepath = os.path.join(OUT, f'{i:02d}.png')
    bpy.ops.render.render(write_still=True)

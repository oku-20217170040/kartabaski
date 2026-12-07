"""
Ana sayfa vitrinindeki Latte Fincanı: Blender'da modellenir ve Cycles ile çizilir.

Ölçüler ürünün stüdyo fotoğrafından alınır (birim: gövde çapı = 1). Her kulp rengi için önden tek görsel
çizilir: üç boyutlu vitrin açılana kadar görünen kare budur. Kamera dikeydir (orthographic): baskı yerleşimi
hesaplanabilir.

Kullanım:
  blender -b --factory-startup -P tools/latte-render/model.py -- <cikti-klasoru> [--dene]
  python tools/latte-render/webp.py <cikti-klasoru>
  blender -b --factory-startup -P tools/latte-render/model.py -- public/vitrin/latte --glb   (3D vitrinin kulbu)
"""
import json
import math
import os
import sys

import bmesh
import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:]
OUT = os.path.abspath(ARGS[0])
TRIAL = '--dene' in ARGS

HEIGHT = 0.9375          # 7,5 cm / 8 cm
ELEVATION = math.radians(6)
FRAME_W, FRAME_H = 1.40, 1.40 / 1.2
PIXELS = (1008, 840)
# Kulbun gövde renginden kulp rengine geçtiği yer (eksenden uzaklık).
SPLIT = 0.573
BODY = '#F3EFE2'
COLORS = {
    'mavi': '#0079BC', 'kirmizi': '#D10F08', 'turuncu': '#FA6400', 'yesil': '#6CBB57',
    'pembe': '#EC5A4C', 'koyuyesil': '#163C3C', 'lacivert': '#14163A', 'siyah': '#101012',
}
PRINT_LOW, PRINT_HIGH = 0.235, 0.865


def linear(hex_color):
    def channel(v):
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4
    return tuple(channel(int(hex_color[i:i + 2], 16) / 255) for i in (1, 3, 5)) + (1.0,)


def smooth_path(points, steps=8):
    """Catmull-Rom ile yumuşatılmış çizgi."""
    out = []
    for i in range(len(points) - 1):
        p0, p1 = points[max(i - 1, 0)], points[i]
        p2, p3 = points[i + 1], points[min(i + 2, len(points) - 1)]
        for s in range(steps):
            t = s / steps
            out.append(tuple(
                0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t
                       + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t)
                for k in range(2)))
    out.append(points[-1])
    return out


def mesh_object(name, rings, material, cap_start=False, cap_end=False):
    """Aynı sayıda noktadan oluşan halkaları kaplayan ağ."""
    bm = bmesh.new()
    loops = [[bm.verts.new(p) for p in ring] for ring in rings]
    n = len(loops[0])
    for a, b in zip(loops, loops[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap_start:
        bm.faces.new(tuple(reversed(loops[0])))
    if cap_end:
        bm.faces.new(tuple(loops[-1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(material)
    for poly in me.polygons:
        poly.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def body(material):
    h = HEIGHT
    # (yarıçap, yükseklik): ayak, ayak üstü oluk, yuvarlak alt köşe, düz duvar, ağız dudağı, iç yüzey.
    foot = [(0.001, 0.016), (0.20, 0.016), (0.315, 0.012), (0.340, 0.001), (0.362, 0.003), (0.379, 0.018),
            (0.386, 0.038), (0.386, 0.052), (0.383, 0.058), (0.394, 0.060), (0.425, 0.068), (0.452, 0.090),
            (0.472, 0.122), (0.487, 0.160), (0.496, 0.205), (0.500, 0.265), (0.500, 0.30)]
    # Ağız dudağı tam yarım daire: Catmull-Rom burada iz bırakıyordu.
    lip = 0.017
    rim = [(0.483 + lip * math.cos(math.pi * k / 24), h - lip + lip * math.sin(math.pi * k / 24)) for k in range(25)]
    inner = [(0.466, 0.30), (0.462, 0.20), (0.445, 0.130), (0.40, 0.092), (0.30, 0.080), (0.001, 0.078)]
    wall = [(0.500, 0.30 + (h - lip - 0.30) * k / 16) for k in range(1, 16)]
    deep = [(0.466, h - lip - (h - lip - 0.30) * k / 16) for k in range(1, 16)]
    profile = smooth_path(foot, 6) + wall + rim + deep + smooth_path(inner, 6)
    n = 320
    rings = [[(r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
             for r, z in profile]
    return mesh_object('govde', rings, material, cap_start=True, cap_end=True)


def handle(material):
    """T kulp: gövdeden çıkan boyun ve uçları yuvarlak dik tutamak, tek parça ve kaynaşık."""
    z0 = 0.4715
    n = 96
    # Boyun: x boyunca elips kesitler. (x, dikey yarıçap, derinlik yarıçapı)
    sections = [(0.470, 0.118, 0.105), (0.495, 0.108, 0.096), (0.515, 0.088, 0.080), (0.540, 0.069, 0.066),
                (0.575, 0.0635, 0.0625), (0.620, 0.0635, 0.0625), (0.648, 0.067, 0.063), (0.668, 0.082, 0.064),
                (0.685, 0.104, 0.062), (0.705, 0.118, 0.055)]
    rings = [[(x, ry * math.cos(2 * math.pi * i / n), z0 + rz * math.sin(2 * math.pi * i / n)) for i in range(n)]
             for x, rz, ry in sections]
    neck = mesh_object('boyun', rings, material, cap_start=True, cap_end=True)

    cx, radius, low, high = 0.733, 0.0690, 0.184, 0.759
    rings = []
    for k in range(1, 25):                       # alt yarım küre
        a = -math.pi / 2 + (math.pi / 2) * k / 24
        rings.append((radius * math.cos(a), low + radius * math.sin(a)))
    rings += [(radius, low + (high - low) * k / 24) for k in range(1, 24)]
    for k in range(0, 24):                       # üst yarım küre
        a = (math.pi / 2) * k / 24
        rings.append((radius * math.cos(a), high + radius * math.sin(a)))
    grip = mesh_object('tutamak', [
        [(cx + r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n), z) for i in range(n)]
        for r, z in rings], material, cap_start=True, cap_end=True)

    bpy.ops.object.select_all(action='DESELECT')
    neck.select_set(True)
    grip.select_set(True)
    bpy.context.view_layer.objects.active = neck
    bpy.ops.object.join()
    neck.name = 'kulp'
    remesh = neck.modifiers.new('kaynas', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = 0.0045
    remesh.use_smooth_shade = True
    soften = neck.modifiers.new('yumusat', 'SMOOTH')
    soften.factor = 0.6
    soften.iterations = 14
    return neck


def glaze(name, color, split_color=None):
    """Parlak seramik sırı. `split_color` verilirse SPLIT'in dışı o renge boyanır."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    tree = mat.node_tree
    bsdf = next(n for n in tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Base Color'].default_value = linear(color)
    bsdf.inputs['Roughness'].default_value = 0.16
    bsdf.inputs['IOR'].default_value = 1.5
    bsdf.inputs['Coat Weight'].default_value = 0.15
    bsdf.inputs['Coat Roughness'].default_value = 0.035
    coords = tree.nodes.new('ShaderNodeTexCoord')
    # Sırın hafif dalgası: yansıma çizgileri cetvel gibi düz olmasın.
    noise = tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 7.0
    noise.inputs['Detail'].default_value = 1.5
    bump = tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.05
    bump.inputs['Distance'].default_value = 0.05
    tree.links.new(coords.outputs['Object'], noise.inputs['Vector'])
    tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    tree.links.new(bump.outputs['Normal'], bsdf.inputs['Normal'])
    tree.links.new(bump.outputs['Normal'], bsdf.inputs['Coat Normal'])
    if split_color:
        sep = tree.nodes.new('ShaderNodeSeparateXYZ')
        step = tree.nodes.new('ShaderNodeMath')
        step.operation = 'GREATER_THAN'
        step.inputs[1].default_value = SPLIT
        mix = tree.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        mix.inputs[6].default_value = linear(color)
        mix.inputs[7].default_value = linear(split_color)
        tree.links.new(coords.outputs['Object'], sep.inputs[0])
        tree.links.new(sep.outputs['X'], step.inputs[0])
        tree.links.new(step.outputs[0], mix.inputs[0])
        tree.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        mat['mix'] = mix.name
    return mat


def area_light(name, position, power, size, size_y=None, target=(0, 0, 0.45)):
    light = bpy.data.lights.new(name, 'AREA')
    light.energy = power
    light.size = size
    if size_y:
        light.shape = 'RECTANGLE'
        light.size_y = size_y
    ob = bpy.data.objects.new(name, light)
    bpy.context.scene.collection.objects.link(ob)
    ob.location = position
    ob.rotation_euler = (Vector(target) - Vector(position)).to_track_quat('-Z', 'Y').to_euler()
    return ob


def build():
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    scene = bpy.context.scene

    porcelain = glaze('sir', BODY)
    handle_mat = glaze('kulp-sir', BODY, COLORS['kirmizi'])
    cup = bpy.data.objects.new('fincan', None)
    scene.collection.objects.link(cup)
    parts = [body(porcelain), handle(handle_mat)]
    for part in parts:
        part.parent = cup

    bpy.ops.mesh.primitive_plane_add(size=12, location=(0, 0, 0))
    floor = bpy.context.object
    floor.is_shadow_catcher = True

    world = bpy.data.worlds.new('studyo')
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.80, 0.81, 0.83, 1)
    bg.inputs['Strength'].default_value = 0.60

    area_light('ana', (-2.2, -2.0, 3.0), 74, 1.2)
    area_light('serit', (2.3, -1.5, 0.9), 11, 0.18, 2.2)
    area_light('dolgu', (-2.8, -0.8, 0.7), 7, 0.5, 1.8)
    area_light('arka', (1.2, 2.2, 2.2), 18, 1.4)

    cam = bpy.data.cameras.new('kamera')
    cam.type = 'ORTHO'
    cam.ortho_scale = FRAME_W
    camera = bpy.data.objects.new('kamera', cam)
    scene.collection.objects.link(camera)
    scene.camera = camera
    target = Vector((0.17, 0, 0.455))
    back = Vector((0, -math.cos(ELEVATION), math.sin(ELEVATION)))
    camera.location = target + back * 6
    camera.rotation_euler = (math.radians(90) - ELEVATION, 0, 0)

    scene.render.engine = 'CYCLES'
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = PIXELS
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    scene.cycles.samples = 56
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    scene.render.use_persistent_data = True

    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI'):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = 'GPU'
            print('CIHAZ', kind)
            break
    return scene, cup, parts, floor, handle_mat


def export_glb(path):
    """T kulbu gerçek zamanlı vitrin için dışa verir: gövde renkli `boyun` ve boyanan `tutamak` (SPLIT'ten ayrılır)."""
    for ob in list(bpy.data.objects):
        bpy.data.objects.remove(ob)
    source = handle(glaze('sir', BODY))
    bpy.context.view_layer.update()
    full = bpy.data.meshes.new_from_object(source.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(source)
    slim = bpy.data.objects.new('ham', full)
    bpy.context.scene.collection.objects.link(slim)
    cut = slim.modifiers.new('sadelestir', 'DECIMATE')
    cut.ratio = min(1.0, 9000 / max(1, len(full.polygons) * 2))
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(slim.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(slim)

    for name, outer in (('boyun', False), ('tutamak', True)):
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(SPLIT, 0, 0),
                               plane_no=(1, 0, 0), clear_inner=outer, clear_outer=not outer)
        part = bpy.data.meshes.new(name)
        bm.to_mesh(part)
        bm.free()
        for poly in part.polygons:
            poly.use_smooth = True
        part.materials.clear()
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, part))
        print('PARCA', name, len(part.vertices), 'kose')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_materials='NONE',
                              export_texcoords=False, export_normals=True)


def geometry(scene):
    """Baskı alanının görüntü içindeki yeri (0–1, üstten)."""
    bpy.context.view_layer.update()

    def view(x, y, z):
        v = world_to_camera_view(scene, scene.camera, Vector((x, y, z)))
        return v.x, 1 - v.y

    top = view(0, -0.5, PRINT_HIGH)[1]
    return {
        'width': PIXELS[0] // 2, 'height': PIXELS[1] // 2,
        'bodyLeft': round(view(-0.5, 0, 0.5)[0], 4), 'bodyRight': round(view(0.5, 0, 0.5)[0], 4),
        'printTop': round(top, 4), 'printBottom': round(view(0, -0.5, PRINT_LOW)[1], 4),
        'sag': round(top - view(0.5, 0, PRINT_HIGH)[1], 4),
    }


def frame_handle(scene, handle_object):
    """Render sınırını kulbun ekrandaki yerine çeker (biraz payla)."""
    bpy.context.view_layer.update()
    points = [world_to_camera_view(scene, scene.camera, handle_object.matrix_world @ Vector(corner))
              for corner in handle_object.bound_box]
    pad = 0.05
    scene.render.border_min_x = max(min(p.x for p in points) - pad, 0)
    scene.render.border_max_x = min(max(p.x for p in points) + pad, 1)
    scene.render.border_min_y = max(min(p.y for p in points) - pad, 0)
    scene.render.border_max_y = min(max(p.y for p in points) + pad, 1)


def render(scene, path):
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main():
    if '--glb' in ARGS:
        export_glb(os.path.join(OUT, 'latte-kulp.glb'))
        return
    os.makedirs(OUT, exist_ok=True)
    scene, cup, parts, floor, handle_mat = build()
    info = geometry(scene)
    print('OLCU', json.dumps(info))
    with open(os.path.join(OUT, 'olcu.json'), 'w') as f:
        json.dump(info, f)
    mix = handle_mat.node_tree.nodes[handle_mat['mix']]

    if TRIAL:
        render(scene, os.path.join(OUT, 'dene.png'))
        return

    # Taban: gövde renginde kulpla tam kare. Renkler: yalnız kulbun çevresi.
    mix.inputs[7].default_value = linear(BODY)
    render(scene, os.path.join(OUT, 'taban.png'))
    scene.render.use_border = True
    scene.render.use_crop_to_border = False
    frame_handle(scene, parts[1])
    for name, color in COLORS.items():
        mix.inputs[7].default_value = linear(color)
        render(scene, os.path.join(OUT, f'{name}.png'))
    scene.render.use_border = False

    # Maske: yalnız kulbun görünen pikselleri (webp.py renkli kareden kulbu bununla keser).
    floor.hide_render = True
    parts[0].is_holdout = True
    scene.cycles.samples = 12
    scene.cycles.use_denoising = False
    render(scene, os.path.join(OUT, 'maske.png'))


main()

"""
Hediyelik fotogerçekçi çevirmeli kareler (Cycles) -> public/hediye/<tür>/<NN>.webp için PNG kareleri.

  blender -b --factory-startup -P tools/hediye-model/render.py -- <tür> <çıktı klasörü> <kare sayısı> <piksel> <örnek>
  tür: pelus | mum | kure.  Kare sayısı 1 ise tek deneme karesi (açı 30°).
Kare sayısı 36: her 10° bir kare; hepsi saydam arka plan ve gölge yakalayıcı zeminle alınır.
"""
import bpy, math, sys, os, random
from mathutils import Vector, Euler

argv = sys.argv[sys.argv.index('--') + 1:]
KIND, OUT, FRAMES, PX, SAMPLES = argv[0], argv[1], int(argv[2]), int(argv[3]), int(argv[4])
random.seed(11)

# ------------------------------------------------------------------ yardımcılar
def lin(h):
    f = lambda c: (c / 255) ** 2.2
    return (f((h >> 16) & 255), f((h >> 8) & 255), f(h & 255), 1)


def new_mat(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    return m, m.node_tree.nodes, m.node_tree.links, m.node_tree.nodes['Principled BSDF']


def principled(name, color, rough=0.5, metal=0.0, **kw):
    m, n, l, b = new_mat(name)
    b.inputs['Base Color'].default_value = color
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    for k, v in kw.items():
        key = k.replace('_', ' ')
        if key in b.inputs:
            b.inputs[key].default_value = v
    return m


def noise_bump(m, scale=60, strength=0.15, detail=8):
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n['Principled BSDF']
    tc = n.new('ShaderNodeTexCoord'); nt = n.new('ShaderNodeTexNoise'); bu = n.new('ShaderNodeBump')
    nt.inputs['Scale'].default_value = scale; nt.inputs['Detail'].default_value = detail
    bu.inputs['Strength'].default_value = strength
    l.new(tc.outputs['Object'], nt.inputs['Vector']); l.new(nt.outputs['Fac'], bu.inputs['Height']); l.new(bu.outputs['Normal'], b.inputs['Normal'])


def link_obj(ob):
    bpy.context.collection.objects.link(ob)
    return ob


def add_sphere(name, r, loc, scale=(1, 1, 1), mat=None, seg=64, rings=40):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=r, location=loc)
    ob = bpy.context.active_object; ob.name = name; ob.scale = scale
    bpy.ops.object.transform_apply(scale=True)
    bpy.ops.object.shade_smooth()
    if mat: ob.data.materials.append(mat)
    return ob


def add_torus(name, major, minor, loc, mat, rot=(0, 0, 0), ms=64, mi=16):
    bpy.ops.mesh.primitive_torus_add(major_radius=major, minor_radius=minor, major_segments=ms, minor_segments=mi, location=loc, rotation=rot)
    ob = bpy.context.active_object; ob.name = name
    bpy.ops.object.shade_smooth(); ob.data.materials.append(mat)
    return ob


def lathe(name, profile, mat, seg=128, loc=(0, 0, 0)):
    import bmesh
    me = bpy.data.meshes.new(name)
    verts, faces = [], []
    for r, z in profile:
        for j in range(seg):
            a = 2 * math.pi * j / seg
            verts.append((r * math.cos(a), r * math.sin(a), z))
    for i in range(len(profile) - 1):
        for j in range(seg):
            a, b = i * seg + j, i * seg + (j + 1) % seg
            faces.append((a, b, b + seg, a + seg))
    me.from_pydata(verts, [], faces); me.update()
    ob = link_obj(bpy.data.objects.new(name, me)); ob.location = loc
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    me.materials.append(mat)
    return ob


def smooth_profile(points, n=6):
    """Köşeli profili Catmull-Rom ile yumuşatır (yuvarlak kenarlar için)."""
    out = []
    P = [points[0]] + points + [points[-1]]
    for i in range(1, len(P) - 2):
        p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
        for k in range(n):
            t = k / n
            f = lambda a, b, c, d: 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t ** 3)
            out.append((max(0, f(p0[0], p1[0], p2[0], p3[0])), f(p0[1], p1[1], p2[1], p3[1])))
    out.append(points[-1])
    return out


# ---------------------------------------------------------------- sahne kurulumu
def setup_scene(target_z, dist, lens=70, elev=10, px=0.0):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    cy = sc.cycles
    cy.device = 'CPU'; cy.samples = SAMPLES if KIND == 'mum' else min(SAMPLES, 32); cy.use_denoising = True; cy.denoiser = 'OPENIMAGEDENOISE'; cy.denoising_prefilter = 'ACCURATE'; cy.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    cy.max_bounces = 12; cy.transmission_bounces = 12; cy.glossy_bounces = 6; cy.diffuse_bounces = 4; cy.transparent_max_bounces = 12
    cy.sample_clamp_indirect = 4.0; cy.caustics_reflective = False; cy.caustics_refractive = False
    sc.render.resolution_x = sc.render.resolution_y = PX
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = -0.6
    sc.cycles.use_adaptive_sampling = True
    # Stüdyo dünyası: yumuşak gradyan, yansımalar için.
    w = bpy.data.worlds.new('stud'); sc.world = w; w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    bg = n['Background']; bg.inputs['Strength'].default_value = 0.55
    tc = n.new('ShaderNodeTexCoord'); gr = n.new('ShaderNodeTexGradient'); ramp = n.new('ShaderNodeValToRGB'); mp = n.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value = (0, math.radians(-90), 0)
    l.new(tc.outputs['Generated'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], gr.inputs['Vector']); l.new(gr.outputs['Fac'], ramp.inputs['Fac']); l.new(ramp.outputs['Color'], bg.inputs['Color'])
    ramp.color_ramp.elements[0].color = (0.18, 0.2, 0.28, 1); ramp.color_ramp.elements[1].color = (0.85, 0.88, 0.95, 1)

    def area(name, loc, size, power, color=(1, 1, 1), aim=(0, 0, target_z)):
        d = bpy.data.lights.new(name, 'AREA'); d.energy = power; d.size = size; d.color = color
        ob = link_obj(bpy.data.objects.new(name, d)); ob.location = loc
        v = Vector(aim) - Vector(loc); ob.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler()
        return ob
    area('anahtar', (-3.2, -3.5, target_z + 3.0), 3.5, 900, (1.0, 0.96, 0.9))
    area('dolgu', (4.0, -2.5, target_z + 0.8), 4.0, 260, (0.85, 0.92, 1.0))
    area('arka', (1.5, 4.0, target_z + 3.0), 3.0, (70 if KIND == 'pelus' else 260), (1.0, 1.0, 1.0))
    area('ust', (0, 0, target_z + 5.0), 4.0, 300, (1, 1, 1))
    # Zemin: yalnız gölge ve yansıma yakalar.
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, 0)); fl = bpy.context.active_object; fl.name = 'zemin'
    fl.is_shadow_catcher = True
    # Kamera.
    cam_d = bpy.data.cameras.new('kam'); cam_d.lens = lens; cam_d.sensor_width = 36
    cam = link_obj(bpy.data.objects.new('kam', cam_d)); sc.camera = cam
    e = math.radians(elev)
    cam.location = (px, -dist * math.cos(e), target_z + dist * math.sin(e))
    cam.rotation_euler = (Vector((px, 0, target_z)) - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler()
    spin = link_obj(bpy.data.objects.new('don', None))
    spin.location = (px, 0, 0)
    bpy.context.view_layer.update()
    return spin


def parent_all(spin, objs):
    inv = spin.matrix_world.inverted()
    for o in objs:
        o.parent = spin
        o.matrix_parent_inverse = inv


def hair(ob, count, length, name, color_node_builder, children=10, clump=0.6):
    ps_mod = ob.modifiers.new(name, 'PARTICLE_SYSTEM')
    ps = ob.particle_systems[-1]; st = ps.settings
    st.type = 'HAIR'; st.count = count; st.hair_length = length; st.hair_step = 5
    st.child_type = 'INTERPOLATED'; st.child_percent = max(2, children // 3); st.rendered_child_count = children
    st.child_length = 1.0; st.child_radius = 0.04; st.child_roundness = 1.0
    st.clump_factor = clump; st.clump_shape = 0.2
    st.roughness_1 = 0.06; st.roughness_1_size = 3; st.roughness_2 = 0.03; st.roughness_endpoint = 0.04
    st.use_advanced_hair = False
    st.root_radius = 0.0019; st.tip_radius = 0.0004
    return st


# -------------------------------------------------------------------- peluş
def build_pelus():
    parts = []
    def el(co, size):
        parts.append(add_sphere('p', 1.0, co, size, None, 64, 40))
    el((0, 0.24, 0.30), (0.33, 0.58, 0.29))        # gövde
    el((0, -0.52, 0.40), (0.25, 0.29, 0.23))       # kafa
    el((0, -0.78, 0.34), (0.19, 0.20, 0.15))       # burun bloğu
    for s in (-1, 1):
        el((s * 0.17, -0.22, 0.09), (0.09, 0.13, 0.10))
        el((s * 0.20, 0.52, 0.10), (0.11, 0.15, 0.11))
        el((s * 0.15, -0.41, 0.585), (0.05, 0.04, 0.055))   # kulak
    bpy.ops.object.select_all(action='DESELECT')
    for p in parts: p.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    ob = bpy.context.active_object; ob.name = 'govde'
    rm = ob.modifiers.new('r', 'REMESH'); rm.mode = 'VOXEL'; rm.voxel_size = 0.014
    sm = ob.modifiers.new('s', 'SMOOTH'); sm.factor = 0.9; sm.iterations = 14
    bpy.ops.object.modifier_apply(modifier='r'); bpy.ops.object.modifier_apply(modifier='s')
    bpy.ops.object.shade_smooth()
    # Gövde kumaşı (tüyün altı): koyu kahve.
    base = principled('tuy-alti', lin(0x6a4526), 0.95, sheen_weight=0.6)
    ob.data.materials.append(base)

    # Tüy malzemesi: kök koyu, uç açık; karın ve yüz altı daha açık.
    m, n, l, _ = new_mat('tuy')
    for x in list(n):
        if x.type != 'OUTPUT_MATERIAL': n.remove(x)
    out = n['Material Output']
    hb = n.new('ShaderNodeBsdfHairPrincipled'); hb.parametrization = 'COLOR'
    hb.inputs['Roughness'].default_value = 0.38; hb.inputs['Radial Roughness'].default_value = 0.5; hb.inputs['Coat'].default_value = 0.0; hb.inputs['IOR'].default_value = 1.45
    hi = n.new('ShaderNodeHairInfo'); geo = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'
    rp = n.new('ShaderNodeValToRGB'); gp = n.new('ShaderNodeValToRGB'); rnd = n.new('ShaderNodeMix'); rnd.data_type = 'RGBA'; ci = n.new('ShaderNodeMath'); ci.operation = 'MULTIPLY'
    # Yüksekliğe göre açık/koyu: zemin = açık karın, üst = koyu sırt.
    l.new(geo.outputs['Position'], sep.inputs['Vector'])
    ramp = gp; ramp.color_ramp.elements[0].position = 0.12; ramp.color_ramp.elements[1].position = 0.55
    ramp.color_ramp.elements[0].color = lin(0xc8996c); ramp.color_ramp.elements[1].color = lin(0x7d4f2b)
    l.new(sep.outputs['Z'], ramp.inputs['Fac'])
    # Kök-uç geçişi.
    rp.color_ramp.elements[0].color = (0.45, 0.45, 0.45, 1); rp.color_ramp.elements[1].color = (0.95, 0.95, 0.95, 1)
    l.new(hi.outputs['Intercept'], rp.inputs['Fac'])
    mul = n.new('ShaderNodeMix'); mul.data_type = 'RGBA'; mul.blend_type = 'MULTIPLY'; mul.inputs['Factor'].default_value = 1.0
    l.new(ramp.outputs['Color'], mul.inputs['A']); l.new(rp.outputs['Color'], mul.inputs['B'])
    # Tüy tek tek hafif değişsin.
    rn = n.new('ShaderNodeMix'); rn.data_type = 'RGBA'; rn.blend_type = 'MULTIPLY'; rn.inputs['Factor'].default_value = 0.6
    rr = n.new('ShaderNodeValToRGB'); rr.color_ramp.elements[0].color = (0.6, 0.6, 0.6, 1); rr.color_ramp.elements[1].color = (1.15, 1.15, 1.15, 1)
    l.new(hi.outputs['Random'], rr.inputs['Fac'])
    l.new(mul.outputs['Result'], rn.inputs['A']); l.new(rr.outputs['Color'], rn.inputs['B'])
    l.new(rn.outputs['Result'], hb.inputs['Color']); l.new(hb.outputs['BSDF'], out.inputs['Surface'])
    ob.data.materials.append(m)
    # İki tüy sistemi: yoğun kısa alt tüy + uzun üst tüy.
    st = hair(ob, 70000, 0.032, 'tuy1', None, children=16, clump=0.45)
    ps2 = ob.modifiers.new('tuy2', 'PARTICLE_SYSTEM'); st2 = ob.particle_systems[-1].settings
    st2.type = 'HAIR'; st2.count = 22000; st2.hair_length = 0.045; st2.child_type = 'INTERPOLATED'; st2.child_percent = 3; st2.rendered_child_count = 10
    st2.clump_factor = 0.7; st2.roughness_1 = 0.1; st2.root_radius = 0.0020; st2.tip_radius = 0.0004; st2.hair_step = 5; st2.child_radius = 0.05
    for ps in ob.particle_systems:
        ps.settings.material = len(ob.data.materials)  # tüy malzemesi 2. yuva
    objs = [ob]

    # Gözler: koyu, parlak, nemli.
    eye = principled('goz', (0.01, 0.008, 0.008, 1), 0.04, coat_weight=1.0, coat_roughness=0.02)
    for s in (-1, 1):
        e = add_sphere('goz', 0.046, (s * 0.145, -0.68, 0.49), (1, 0.75, 1.1), eye, 48, 32); objs.append(e)
    nose = principled('burun', (0.02, 0.012, 0.01, 1), 0.28, coat_weight=0.8, coat_roughness=0.08)
    objs.append(add_sphere('burun', 0.05, (0, -0.945, 0.38), (1.7, 0.65, 1.0), nose, 48, 32))
    # Örgü atkı: kabartmalı kırmızı kumaş.
    scarf = principled('atki', lin(0x9c1f24), 0.85, sheen_weight=0.8)
    noise_bump(scarf, 170, 0.9, 2)
    objs.append(add_torus('atki', 0.215, 0.05, (0, -0.30, 0.34), scarf, (math.radians(80), 0, 0), 96, 24))
    # Anahtarlık: halka ve zincir, parlak çelik.
    steel = principled('celik', lin(0xcfd4da), 0.16, 1.0)
    objs.append(add_torus('halka', 0.07, 0.011, (0, 0.34, 0.63), steel, (math.radians(90), 0, 0), 48, 12))
    for i in range(3):
        rot = (math.radians(90), 0, 0) if i % 2 == 0 else (0, 0, math.radians(90))
        objs.append(add_torus('zincir', 0.028, 0.0065, (0, 0.34, 0.76 + i * 0.047), steel, rot, 32, 10))
    return objs, 0.34, 4.4



def emissive(name, color, strength):
    m, n, l, b = new_mat(name)
    for x in list(n):
        if x.type != 'OUTPUT_MATERIAL': n.remove(x)
    em = n.new('ShaderNodeEmission'); em.inputs['Color'].default_value = color; em.inputs['Strength'].default_value = strength
    l.new(em.outputs['Emission'], n['Material Output'].inputs['Surface'])
    return m


def point(name, loc, power, color, radius=0.02):
    d = bpy.data.lights.new(name, 'POINT'); d.energy = power; d.color = color; d.shadow_soft_size = radius
    ob = link_obj(bpy.data.objects.new(name, d)); ob.location = loc
    return ob


def box(name, size, loc, mat, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    ob = bpy.context.active_object; ob.name = name; ob.scale = size
    bpy.ops.object.transform_apply(scale=True); ob.data.materials.append(mat)
    return ob


def cylinder(name, r, h, loc, mat, seg=48, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    ob = bpy.context.active_object; ob.name = name; bpy.ops.object.shade_smooth(); ob.data.materials.append(mat)
    return ob


def cone(name, r1, r2, h, loc, mat, seg=48):
    bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r1, radius2=r2, depth=h, location=loc)
    ob = bpy.context.active_object; ob.name = name; bpy.ops.object.shade_smooth(); ob.data.materials.append(mat)
    return ob


# ---------------------------------------------------------------------- mum
def build_mum():
    objs = []
    gold = principled('altin', lin(0xd9a53f), 0.24, 1.0); noise_bump(gold, 400, 0.06, 4)
    dgold = principled('ic-altin', lin(0xa87a2c), 0.4, 1.0)
    objs.append(lathe('kutu', smooth_profile([(0, 0), (0.49, 0), (0.515, 0.02), (0.525, 0.07), (0.525, 0.35), (0.53, 0.385), (0.515, 0.405), (0.495, 0.395), (0.485, 0.37), (0.485, 0.09), (0, 0.09)], 5), gold))
    wax = principled('balmumu', lin(0xf5e6c6), 0.38, 0.0, subsurface_weight=0.9, subsurface_scale=0.12, coat_weight=0.15)
    wax.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1.0, 0.55, 0.3)
    noise_bump(wax, 14, 0.04, 3)
    objs.append(lathe('mum', smooth_profile([(0, 0.30), (0.47, 0.30), (0.475, 0.345), (0.43, 0.352), (0.3, 0.346), (0.17, 0.335), (0.09, 0.322), (0.0, 0.318)], 6), wax))
    pool = principled('erime', lin(0xf0d9a6), 0.05, 0.0, subsurface_weight=1.0, subsurface_scale=0.1, coat_weight=0.6, coat_roughness=0.02)
    objs.append(lathe('erime', smooth_profile([(0.0, 0.318), (0.10, 0.321), (0.16, 0.335), (0.17, 0.337)], 6), pool))
    wick = principled('fitil', (0.02, 0.015, 0.012, 1), 0.9)
    objs.append(cylinder('fitil', 0.007, 0.07, (0, 0, 0.352), wick, 12))
    objs.append(cylinder('fitil-uc', 0.0075, 0.04, (0.012, 0, 0.405), wick, 12, rot=(0, math.radians(20), 0)))
    fm = emissive('alev', (1.0, 0.62, 0.2, 1), 30)
    flame = lathe('alev', smooth_profile([(0, 0.415), (0.012, 0.425), (0.022, 0.45), (0.024, 0.48), (0.017, 0.52), (0.008, 0.555), (0, 0.585)], 6), fm, 32)
    flame.visible_shadow = False
    objs.append(flame)
    objs.append(point('alev-isik', (0.0, 0.0, 0.50), 220, (1.0, 0.68, 0.35), 0.03))
    # Kutunun etrafında, yerde: tarçın deste, portakal dilimi, yıldız anason (hepsi 0.9 yarıçap içinde, dönüş tam kutu merkezinden).
    bark = principled('tarcin', lin(0x8b4a24), 0.8); noise_bump(bark, 60, 0.7, 6)
    for dx, dy, rz in [(0.0, 0.0, 0.0), (0.03, 0.062, 0.08), (-0.01, -0.058, -0.06)]:
        objs.append(cylinder('tarcin', 0.028, 0.46, (0.66 + dx, -0.52 + dy, 0.03), bark, 24, rot=(0, math.radians(90), math.radians(35) + rz)))
    twine = principled('ip', lin(0xc9a36a), 0.95); noise_bump(twine, 250, 1.0, 2)
    objs.append(add_torus('ip', 0.058, 0.007, (0.66, -0.52, 0.03), twine, (0, math.radians(90), math.radians(35)), 48, 8))
    pulp = principled('portakal', lin(0xf08a1c), 0.25, 0.0, transmission_weight=0.6, subsurface_weight=0.8, subsurface_scale=0.1)
    pulp.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value = (1.0, 0.4, 0.1)
    rind = principled('kabuk', lin(0xd86a10), 0.5)
    pith = principled('beyaz-zar', lin(0xfff0d8), 0.7)
    cx, cy, cz = -0.72, -0.40, 0.012
    objs.append(cylinder('dilim', 0.13, 0.016, (cx, cy, cz), pulp, 64))
    objs.append(add_torus('kabuk', 0.13, 0.011, (cx, cy, cz), rind, ms=64, mi=10))
    for k in range(10):
        ang = k * math.pi / 5
        objs.append(box('zar', (0.12, 0.004, 0.017), (cx + 0.06 * math.cos(ang), cy + 0.06 * math.sin(ang), cz), pith, (0, 0, ang)))
    anise = principled('anason', lin(0x5c3015), 0.5, coat_weight=0.4); noise_bump(anise, 120, 0.5, 4)
    import bmesh
    for (ax, ay, arot) in [(0.30, -0.80, 0.4), (-0.30, 0.78, 1.1), (0.68, 0.45, 0.2)]:
        bm = bmesh.new()
        for k in range(8):
            ang = k * math.pi / 4
            pts = [(0, 0), (0.05 * math.cos(ang - 0.45), 0.05 * math.sin(ang - 0.45)), (0.15 * math.cos(ang), 0.15 * math.sin(ang)), (0.05 * math.cos(ang + 0.45), 0.05 * math.sin(ang + 0.45))]
            bm.faces.new([bm.verts.new((x, y, 0)) for x, y in pts])
        me = bpy.data.meshes.new('anason'); bm.to_mesh(me); bm.free()
        an = link_obj(bpy.data.objects.new('anason', me)); an.location = (ax, ay, 0.02); an.rotation_euler = (0, 0, arot)
        mo = an.modifiers.new('k', 'SOLIDIFY'); mo.thickness = 0.04
        bv = an.modifiers.new('b', 'BEVEL'); bv.width = 0.008; bv.segments = 2
        an.data.materials.append(anise); objs.append(an)
    return objs, 0.22, 4.5, 0.0


# --------------------------------------------------------------- kar küresi
def build_kure():
    objs = []
    navy = principled('lacivert', lin(0x16204f), 0.22, 0.0, coat_weight=1.0, coat_roughness=0.05)
    gold = principled('altin', lin(0xe0b040), 0.22, 1.0); noise_bump(gold, 500, 0.04, 4)
    objs.append(lathe('kaide', smooth_profile([(0, 0), (0.72, 0), (0.76, 0.03), (0.76, 0.10), (0.72, 0.17), (0.66, 0.23), (0.61, 0.27), (0.60, 0.31), (0.64, 0.335), (0.64, 0.355), (0.60, 0.37), (0, 0.37)], 5), navy))
    objs.append(add_torus('halka', 0.60, 0.022, (0, 0, 0.31), gold, ms=128, mi=16))
    objs.append(add_torus('halka2', 0.745, 0.016, (0, 0, 0.10), gold, ms=128, mi=14))
    objs.append(add_torus('halka3', 0.645, 0.014, (0, 0, 0.352), gold, ms=128, mi=14))
    objs.append(cylinder('anahtar', 0.015, 0.14, (0, 0.80, 0.16), gold, 16, rot=(math.radians(90), 0, 0)))
    objs.append(box('anahtar-kanat', (0.16, 0.02, 0.07), (0, 0.88, 0.16), gold))
    snow = principled('kar', lin(0xf4f7fc), 0.85, 0.0, subsurface_weight=0.35, subsurface_scale=0.05, sheen_weight=0.4)
    noise_bump(snow, 90, 0.5, 5)
    objs.append(lathe('zemin', smooth_profile([(0, 0.37), (0.56, 0.37), (0.55, 0.40), (0.48, 0.45), (0.32, 0.48), (0.12, 0.505), (0, 0.51)], 6), snow))
    wall = principled('duvar', lin(0xf6e6c8), 0.85); noise_bump(wall, 300, 0.3, 4)
    roof = principled('cati', lin(0xa8322d), 0.6); noise_bump(roof, 120, 0.6, 3)
    wood = principled('odun', lin(0x5b3a1e), 0.7)
    glow = emissive('pencere', (1.0, 0.75, 0.35, 1), 3.5)
    z0 = 0.51
    objs.append(box('ev', (0.30, 0.22, 0.20), (0, 0, z0 + 0.10), wall))
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.27, radius2=0.0, depth=0.18, location=(0, 0, z0 + 0.29), rotation=(0, 0, math.pi / 4))
    cr = bpy.context.active_object; cr.name = 'cati'; cr.scale = (1.0, 0.78, 1.0); bpy.ops.object.transform_apply(scale=True, rotation=True); cr.data.materials.append(roof); objs.append(cr)
    ck = cone('cati-kar', 0.19, 0.0, 0.11, (0, 0, z0 + 0.315), snow, 4); ck.rotation_euler = (0, 0, math.pi / 4); ck.scale = (1, 0.78, 1); objs.append(ck)
    objs.append(box('baca', (0.05, 0.05, 0.12), (0.09, 0.03, z0 + 0.34), wood))
    objs.append(box('pencere', (0.08, 0.012, 0.08), (0.06, -0.112, z0 + 0.12), glow))
    objs.append(box('pencere2', (0.08, 0.012, 0.08), (-0.07, -0.112, z0 + 0.12), glow))
    objs.append(box('kapi', (0.06, 0.014, 0.12), (0.0, -0.112, z0 + 0.06), wood))
    objs.append(point('ev-isik', (0.0, -0.20, z0 + 0.14), 1.2, (1.0, 0.72, 0.4), 0.05))
    pine = principled('cam-yesil', lin(0x24593a), 0.8); noise_bump(pine, 140, 1.0, 6)
    for x, y, sc in [(-0.27, 0.07, 1.0), (0.27, -0.07, 0.85), (0.15, 0.25, 0.62), (-0.13, -0.27, 0.55)]:
        objs.append(cylinder('govde', 0.016 * sc, 0.07 * sc, (x, y, z0 + 0.03 * sc), wood, 12))
        for i, (rr, h) in enumerate([(0.15, 0.17), (0.115, 0.16), (0.075, 0.15)]):
            objs.append(cone('dal', rr * sc, 0.0, h * sc, (x, y, z0 + (0.11 + i * 0.09) * sc), pine, 40))
            objs.append(cone('dal-kar', rr * sc * 0.68, 0.0, h * sc * 0.5, (x, y, z0 + (0.165 + i * 0.09) * sc), snow, 40))
    gl, n, l, b = new_mat('cam')
    b.inputs['Base Color'].default_value = (1, 1, 1, 1); b.inputs['Roughness'].default_value = 0.0; b.inputs['Transmission Weight'].default_value = 1.0; b.inputs['IOR'].default_value = 1.5
    dome = add_sphere('cam', 0.56, (0, 0, 0.92), (1, 1, 1), gl, 128, 80)
    so = dome.modifiers.new('k', 'SOLIDIFY'); so.thickness = 0.012; so.offset = -1
    dome.visible_shadow = False
    objs.append(dome)
    flake = principled('tane', (1, 1, 1, 1), 0.5, 0.0, emission_strength=1.5)
    flake.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = (1, 1, 1, 1)
    for _ in range(170):
        while True:
            x, y, z = random.uniform(-.46, .46), random.uniform(-.46, .46), random.uniform(0.62, 1.38)
            if x * x + y * y + (z - 0.92) ** 2 < 0.46 ** 2: break
        objs.append(add_sphere('tane', random.uniform(0.006, 0.013), (x, y, z), (1, 1, 1), flake, 8, 6))
    return objs, 0.75, 4.4


BUILD = {'pelus': build_pelus, 'mum': build_mum, 'kure': build_kure}

# -------------------------------------------------------------------- çalıştır
bpy.ops.wm.read_factory_settings(use_empty=True)
objs, tz, dist, *rest = BUILD[KIND]()
px = rest[0] if rest else 0.0
spin = setup_scene(tz, dist, px=px, elev=(16 if KIND == 'mum' else 10))
parent_all(spin, objs)
# Kar küresinde yalnız içindeki manzara (ev, çamlar) döner; kaide, cam kubbe ve zemin sabit kalır.
if KIND == 'kure':
    for o in objs:
        if o.name.split('.')[0] in ('kaide', 'halka', 'halka2', 'halka3', 'anahtar', 'anahtar-kanat', 'zemin', 'cam', 'tane'):
            o.parent = None
os.makedirs(OUT, exist_ok=True)
sc = bpy.context.scene
# Yalnız nesnenin olduğu bölge render edilir (boş yerler saydam kalır): süre kısalır, görüntü aynı. Değerler 640px karede piksel (sol, üst, sağ, alt).
BORDER = {'kure': (60, 90, 610, 640), 'pelus': (0, 140, 640, 530)}
if KIND in BORDER and not os.environ.get('HEDIYE_NOBORDER'):
    bx0, by0, bx1, by1 = BORDER[KIND]
    sc.render.use_border = True; sc.render.use_crop_to_border = False
    sc.render.border_min_x = bx0 / 640; sc.render.border_max_x = bx1 / 640
    sc.render.border_min_y = 1 - by1 / 640; sc.render.border_max_y = 1 - by0 / 640
for i in range(int(os.environ.get('HEDIYE_START', '0')) if not (os.environ.get('HEDIYE_META') or os.environ.get('HEDIYE_GUI')) else FRAMES, FRAMES):
    ang = math.radians(30) if FRAMES == 1 else 2 * math.pi * i / FRAMES
    spin.rotation_euler = (0, 0, ang)
    sc.render.filepath = os.path.join(OUT, '%03d.png' % i)
    if os.path.exists(sc.render.filepath) and os.path.getsize(sc.render.filepath) > 1000:
        continue  # kaldığı yerden devam (elektrik kesintisine karşı)
    bpy.ops.render.render(write_still=True)
    print('KARE', i, flush=True)

# Ekran konumları (alev ve kubbe): tarayıcıdaki kar ve alev ışıması için, render yapmadan.
if os.environ.get('HEDIYE_META'):
    import json
    from bpy_extras.object_utils import world_to_camera_view
    cam = sc.camera
    def shot(p):
        v = world_to_camera_view(sc, cam, p)
        return [round(v.x, 4), round(1 - v.y, 4)]
    meta = {'n': FRAMES}
    flame = bpy.data.objects.get('alev'); dome = bpy.data.objects.get('cam')
    fl, dm, rr = [], None, None
    for i in range(FRAMES):
        spin.rotation_euler = (0, 0, 2 * math.pi * i / FRAMES)
        bpy.context.view_layer.update()
        if flame: fl.append(shot(flame.matrix_world @ Vector((0, 0, 0.47))))
        if dome and dm is None:
            dm = shot(Vector((0, 0, 0.92)))
            rr = abs(shot(Vector((0.56, 0, 0.92)))[0] - dm[0])
    if flame: meta['flame'] = fl
    if dome: meta['dome'] = {'x': dm[0], 'y': dm[1], 'r': round(rr, 4)}
    with open(os.path.join(OUT, 'meta.json'), 'w') as f: json.dump(meta, f)
    print('META yazildi')

# Pencereli Blender'da canlı izleme: HEDIYE_GUI=1 ile açılınca sahne kurulur, görünüm Cycles önizlemesine geçer, tur oynatılabilir.
if os.environ.get('HEDIYE_GUI'):
    sc.cycles.preview_samples = 48
    sc.cycles.use_preview_denoising = True
    sc.frame_start, sc.frame_end = 1, max(2, FRAMES)
    spin.rotation_euler = (0, 0, 0)
    spin.keyframe_insert('rotation_euler', frame=1)
    spin.rotation_euler = (0, 0, 2 * math.pi * (FRAMES - 1) / FRAMES)
    spin.keyframe_insert('rotation_euler', frame=FRAMES)
    spin.rotation_euler = (0, 0, 0)
    for win in bpy.context.window_manager.windows:
        for area in win.screen.areas:
            if area.type == 'VIEW_3D':
                sp = area.spaces[0]
                sp.shading.type = 'RENDERED'
                sp.region_3d.view_perspective = 'CAMERA'

# Bölüm 1 planları. Her plan sahneyi kurar ve t (saniye) alan bir işlev döndürür.
def gece_masasi(duvarli=True):
    dunya('#1B2A66', 0.10, 0.028)
    tahta = ahsap()
    for i in range(9):
        kutu('tahta', (14, 1.18, 0.3), (0, -4.4 + i * 1.2, -0.15), tahta, 0.03)
    if not duvarli:
        return  # kamera dönerken duvarın kenarı görünmesin
    duvar = mat('duvar', '#26305F', 0.9)
    kutu('duvar', (22, 0.2, 14), (0, 7.5, 5), duvar, 0)


def kopya_lamba(at=(0, 0, 4.1)):
    l = bos('lamba', (at[0], at[1], at[2] + 5))
    dis = mat('emaye', '#A8231C', 0.25, 0.8)
    ic = mat('emaye-ic', '#FFE9C2', 0.4, 0.2)
    torna('abajur', [(0.16, 0.95), (0.2, 0.9), (0.42, 0.72), (0.95, 0.42), (1.25, 0.05), (1.28, 0.0)], dis, 96, l, (0, 0, -5))
    torna('abajur-ic', [(1.27, 0.0), (1.23, 0.05), (0.93, 0.4), (0.4, 0.69), (0.1, 0.8)], ic, 96, l, (0, 0, -5))
    torna('kablo', [(0.03, 0.9), (0.03, 8)], mat('kablo', '#15151A', 0.6), 12, l, (0, 0, -5))
    amp = torna('ampul', [(0.001, 0.02), (0.2, 0.08), (0.27, 0.25), (0.2, 0.45), (0.1, 0.6)], mat('ampul', '#FFD08A', 0.5, isilti=28), 32, l, (0, 0, -5))
    amp.visible_shadow = False
    d = bpy.data.lights.new('ampul', 'SPOT')
    d.energy, d.color, d.spot_size, d.spot_blend, d.shadow_soft_size = 900, lin('#FFC27A')[:3], math.radians(96), 0.35, 0.22
    o = bpy.data.objects.new('ampul', d)
    sc_ = bpy.context.scene.collection
    sc_.objects.link(o)
    o.parent, o.location = l, (0, 0, -4.7)
    return l


def yazi(metin, at, boy, m, don=(math.pi / 2, 0, 0), hiza='CENTER'):
    c = bpy.data.curves.new('yazi', 'FONT')
    c.body, c.size, c.align_x, c.extrude = metin, boy, hiza, 0.002
    c.font = bpy.data.fonts.load(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', 'segoeuib.ttf'), check_existing=True)
    c.materials.append(m)
    o = bpy.data.objects.new('yazi', c)
    o.location, o.rotation_euler = at, don
    bpy.context.scene.collection.objects.link(o)
    return o


# 1: gece, lambanın altında sahipsiz kupa. Kupa durur, kamera kulptan yazıya süzülür.
def plan_a():
    gece_masasi(duvarli=False)
    l = kopya_lamba((0, 0.3, 3.7))
    alan((-5, 4, 4), (0, 0, 0.6), (3, 4), 130, '#6F8BFF')
    on = alan((0, -6, 3.4), (0, 0, 0.5), (2.4, 2.0), 210, '#FFD9AE')
    kupa()
    toz = [(kutu('toz', (0.006,) * 3, (0, 0, 0), mat('toz', '#FFE3B0', 0.5, isilti=0.7), 0), random.Random(i)) for i in range(46)]
    toz = [(o, r.uniform(-1.6, 1.6), r.uniform(-1.5, 1.5), r.uniform(0.3, 3.4), r.uniform(0, 6)) for o, r in toz]
    kam = Kamera(50, 1.5)

    def kos(t):
        a = math.radians(-88 + 88 * ara(t, -1.6, 4.0))
        u = 8.0 - 2.0 * ara(t, -0.5, 5.6)
        l.rotation_euler = (0, 0.045 * math.sin(t * 1.7) * math.exp(-t * 0.1), 0)
        on.location = (6 * math.sin(a * 0.75), -6 * math.cos(a * 0.75), 3.4)
        on.rotation_euler = (Vector((0, 0, 0.5)) - on.location).to_track_quat('-Z', 'Y').to_euler()
        for o, x, y, z, f in toz:
            o.location = (x + 0.12 * math.sin(t * 0.5 + f), y + 0.1 * math.cos(t * 0.4 + f), z - 0.05 * t)
        kam.kur((u * math.sin(a), -u * math.cos(a), 1.35 + 1.5 * (1 - ara(t, -1, 5))), (0, 0, 0.98), (0.35 * math.sin(a), -0.35 * math.cos(a), 0.5), t=t)
    return kos


# 2: el kupayı kutuya bırakır, kamera boş etikete iner.
def plan_c():
    gece_masasi()
    kopya_lamba((0, 0.6, 6.2))
    alan((-2.5, -6, 6), (0, 0, 0.6), (3, 3), 430, '#FFD9AE')
    alan((-6, 3, 4), (0, 0, 0.6), (3, 4), 170, '#6F8BFF')
    kr, kr2 = desen(mat('karton', '#B98350', 0.85), '#A9733F', '#C58E59', 9, 0.12, esnet=(1, 1, 14)), mat('karton-ic', '#8F6238', 0.9)
    x, y, h, d = 1.05, 0.95, 1.55, 0.05
    kutu('on', (2 * x, d, h), (0, -y, h / 2), kr, 0.01)
    kutu('arka', (2 * x, d, h), (0, y, h / 2), kr, 0.01)
    kutu('sol', (d, 2 * y, h), (-x, 0, h / 2), kr, 0.01)
    kutu('sag', (d, 2 * y, h), (x, 0, h / 2), kr, 0.01)
    kutu('dip', (2 * x, 2 * y, d), (0, 0, 0.03), kr2, 0)
    for sx in (-1, 1):
        kutu('kapak', (0.9, 2 * y, 0.035), (sx * (x + 0.40), 0, h + 0.17), kr, 0.01, don=(0, sx * math.radians(-24), 0))
    kutu('kapak-a', (2 * x, 0.85, 0.035), (0, y + 0.34, h + 0.24), kr, 0.01, don=(math.radians(36), 0, 0))
    kutu('kapak-o', (2 * x, 0.75, 0.035), (0, -y - 0.13, h - 0.34), kr, 0.01, don=(math.radians(72), 0, 0))
    kg, rnd = mat('kagit', '#EBDCC0', 0.9), random.Random(4)
    for i in range(150):
        kutu('serit', (rnd.uniform(0.4, 0.8), 0.045, 0.008), (rnd.uniform(-0.55, 0.55), rnd.uniform(-0.45, 0.45), rnd.uniform(0.2, 0.62)), kg, 0, don=(rnd.uniform(-0.9, 0.9), rnd.uniform(-0.7, 0.7), rnd.uniform(0, 3.1)))
    # Etiket: adı ve adresi boş.
    ez, koyu, kir = 0.52, mat('murekkep', '#1C2145', 0.8), mat('kirmizi', '#C22A22', 0.7)
    kutu('etiket', (1.36, 0.012, 0.80), (0, -y - 0.035, ez), mat('etiket', '#FBFAF6', 0.7), 0.004)
    kutu('serit-k', (1.36, 0.014, 0.13), (0, -y - 0.037, ez + 0.335), kir, 0)
    for z, s in ((0.13, 'KİME'), (-0.13, 'ADRES')):
        yazi(s, (-0.60, -y - 0.046, ez + z - 0.03), 0.105, koyu, hiza='LEFT')
        kutu('cizgi', (0.80, 0.004, 0.009), (0.22, -y - 0.044, ez + z - 0.045), koyu, 0)
    kutu('cizgi', (1.2, 0.004, 0.009), (0, -y - 0.044, ez - 0.31), koyu, 0)
    p = bos('tut')
    kupa(p)
    e = Kavrayan('el', math.radians(34), p, kol='#2C3A8C')
    kam = Kamera(44, 1.8)

    def kos(t):
        # El kupayı kutunun ağzında bırakır; kupa kâğıtların üstüne düşüp hafifçe yaylanır.
        ez_ = 2.55 - 0.75 * ara(t, -0.4, 1.0)
        d = max(0, t - 1.12)
        z = max(0.43, ez_ - 9.5 * d * d)
        if z == 0.43:
            z += 0.07 * abs(math.sin((d - 0.38) * 11)) * math.exp(-(d - 0.38) * 7)
        p.location, p.rotation_euler = (0, 0, z), (math.radians(-4 * ara(t, 1.12, 1.45)), 0, 0)
        e.koy(Matrix.Translation((0, 0, ez_)), ara(t, 0.95, 1.15), 0.7 * ara(t, 1.12, 1.5), 4.5 * ara(t, 1.3, 2.2), 1.5 * ara(t, 0.95, 1.6))
        k = ara(t, 1.7, 3.6)
        kam.kur((0.5 - 0.5 * k, -8.2 + 1.9 * k, 5.0 - 3.6 * k), (0, -0.2 * k, 1.45 - 0.62 * k), (0, -0.5 - 0.5 * k, 1.5 - 0.98 * k), t=t)
    return kos


def pencere(at, gok1, gok2, guc, cerceve, en=4.2, boy=4.6):
    """Arkada ışıklı pencere: yukarıdan aşağı renk geçişli gök."""
    m = mat('gok', gok1, 1)
    t, b = m.node_tree, bsdf(m)
    kor, sep, r = t.nodes.new('ShaderNodeTexCoord'), t.nodes.new('ShaderNodeSeparateXYZ'), t.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = lin(gok2), lin(gok1)
    t.links.new(kor.outputs['Generated'], sep.inputs[0]); t.links.new(sep.outputs[2], r.inputs[0])
    t.links.new(r.outputs[0], b.inputs['Emission Color'])
    b.inputs['Emission Strength'].default_value = guc
    b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    x, y, z = at
    kutu('cam', (en, 0.02, boy), at, m, 0)
    c = mat('cerceve', cerceve, 0.5, 0.2)
    for dx in (-en / 2, 0, en / 2):
        kutu('dik', (0.2, 0.22, boy + 0.2), (x + dx, y - 0.08, z), c, 0.02)
    for dz in (-boy / 2, boy * 0.12, boy / 2):
        kutu('yatay', (en + 0.2, 0.2, 0.18), (x, y - 0.08, z + dz), c, 0.02)


# 3: akşam sofrası; el fazla tabağı boş sandalyenin önüne koyar, sonra kupayı yanına.
def plan_d():
    dunya('#FFB27A', 0.22, 0.012)
    kutu('duvar', (26, 0.2, 16), (0, 8.2, 4), mat('duvar', '#8E3A26', 0.95), 0)
    pencere((0, 8.0, 5.0), '#F7A04A', '#FFE0A0', 1.9, '#5A2415', 5.2, 5.2)
    pr = mat('perde', '#F2DCC0', 0.95)
    for s in (-1, 1):
        for i in range(7):
            torna('kivrim', [(0.17, 0), (0.15, 3), (0.12, 6)], pr, 16, None, (s * (2.3 + i * 0.24), 7.6 - 0.09 * (i % 2), 2.2))
    ort = desen(mat('ortu', '#3E6470', 0.95), '#38596A', '#47707B', 70, 0.35)
    kutu('masa', (11, 13.4, 0.24), (0, -2.4, -0.12), ort, 0.05)
    serit = mat('ortu-serit', '#EADFC8', 0.95)
    for x in (-3.5, -3.3, 3.3, 3.5):
        kutu('s', (0.07, 13.4, 0.004), (x, -2.4, 0.002), serit, 0)
    # Boş sandalye.
    ah = ahsap('sandalye', '#4A2110', '#7A3D20')
    for x in (-1.05, 1.05):
        kutu('ayak', (0.17, 0.17, 5.2), (x, 5.0, 0.3), ah, 0.05)
    for z in (2.75, 1.2):
        kutu('kusak', (2.2, 0.13, 0.36), (0, 5.0, z), ah, 0.05)
    for x in (-0.6, -0.2, 0.2, 0.6):
        kutu('cubuk', (0.12, 0.09, 1.5), (x, 5.0, 2.0), ah, 0.03)
    por = mat('porselen', '#F7F3EC', 0.16, 0.7)
    corba = mat('corba', '#D9742A', 0.25, 0.4)
    gm = mat('celik', '#D8D8DC', 0.2, metal=1)
    for x in (-2.7, 2.7):
        tabak(por, at=(x, 0.4, 0))
        torna('kase', [(0.001, 0.1), (0.34, 0.1), (0.4, 0.06), (0.62, 0.22), (0.78, 0.5), (0.8, 0.53), (0.77, 0.53), (0.6, 0.27), (0.001, 0.2)], por, 96, None, (x, 0.4, 0))
        torna('corba', [(0.001, 0.42), (0.72, 0.42)], corba, 64, None, (x, 0.4, 0))
        kutu('kasik', (0.055, 0.95, 0.02), (x + 1.42, 0.2, 0.03), gm, 0.01)
        torna('kasik-bas', [(0.001, 0.02), (0.13, 0.035), (0.15, 0.05)], gm, 32, None, (x + 1.42, 0.75, 0.0)).scale = (0.9, 1.5, 1)
    ana((0.5, 6.8, 6.4), (0, 0, 0), 900, '#FFB05E', 95, 1.2)
    alan((-3.5, -6, 5), (0, 0, 0.4), (4, 3), 380, '#FFD8B8')
    bm = buhar_mat()
    b1, b2 = buhar((-2.7, 0.4, 0.5), bm, 16, 1.5, 3), buhar((2.7, 0.4, 0.5), bm, 16, 1.5, 9)
    tp = bos('tabak-tut')
    tabak(por, tp)
    # Tabağı kenarından tutar: parmaklar altta, başparmak üstte (`ara-tabak`).
    e = el('el', [(16, -12, 0), (18, -14, 0), (20, -18, 2), (18, -12, -2)], (24, 62, 44), karsi=True, kol='#6F8052')
    p = bos('tut')
    kupa(p)
    e2 = Kavrayan('el2', math.radians(30), p, z=0.58, egim=math.radians(-2), kol='#6F8052')
    kam = Kamera(36, 1.8)

    def kos(t):
        # 1. hamle: tabak iner. 2. hamle: kupa tabağın yanına konur.
        g, c = ara(t, -0.5, 2.3), ara(t, 2.25, 3.1)
        # Tabak uzak kenarından masaya değer; el çekilince eli tarafı da iner. Parmaklar masaya girmez.
        f = math.radians(34)
        d = Vector((math.sin(f), -math.cos(f), 0))
        def yatir(aci):
            return Matrix.Translation(d * -0.7) @ Matrix.Rotation(aci, 4, d.cross(Vector((0, 0, 1)))) @ Matrix.Translation(d * 0.7)
        yer0 = Matrix.Translation((0.9 * (1 - g), 1.05 - 3.4 * (1 - g), 0.9 * (1 - g)))
        aci = math.radians(12)
        tp.matrix_basis = yer0 @ yatir(aci * (1 - ara(t, 2.55, 2.75)))
        e.matrix_basis = Matrix.Translation((0, 0, 2.4 * max(0, c - 0.5))) @ yer0 @ yatir(aci) @ Matrix.Translation(d * 7 * c ** 1.3) @ Matrix.Rotation(f, 4, 'Z') @ Matrix.Translation((0, -1.615, -0.18)) @ Matrix.Rotation(math.pi, 4, 'Y')
        g2 = ara(t, 4.1, 5.5)
        p.location = (0.05 + 1.6 * (1 - g2), 1.05 - 8.6 * (1 - g2), 0.056 + 1.3 * (1 - g2))
        e2.koy(p.matrix_basis, ara(t, 5.6, 5.85), 0.6 * ara(t, 5.8, 6.2), 6 * ara(t, 6.0, 7.0), 1.3 * ara(t, 5.55, 6.5))
        b1(t), b2(t + 3)
        k = ara(t, -1, 8.5)
        kam.kur((-0.9 + 0.9 * k, -9.6 + 2.0 * k, 5.2 - 1.6 * k), (0, 1.2, 1.35), (0, 1.0, 0.4), t=t)
    return kos


# 4: gece çalışan öğrenci; kupayı masadan alıp yudumlamak için kaldırır.
def plan_e():
    dunya('#22307A', 0.16, 0.016)
    kutu('duvar', (26, 0.2, 16), (0, 6.4, 4), mat('duvar', '#2B3777', 0.95), 0)
    pencere((-2.5, 6.2, 5.0), '#0B1238', '#31459C', 1.5, '#1B2557', 3.2, 4.4)
    rnd = random.Random(2)
    yil = mat('yildiz', '#FFFFFF', 1, isilti=9)
    for i in range(16):
        kutu('y', (0.035,) * 3, (-2.5 + rnd.uniform(-1.4, 1.4), 6.1, 5.0 + rnd.uniform(-0.8, 2)), yil, 0)
    sehir = mat('sehir', '#FFC56B', 1, isilti=4)
    for i in range(26):
        kutu('s', (0.07, 0.02, 0.09), (-2.5 + rnd.uniform(-1.5, 1.5), 6.1, 2.95 + rnd.uniform(0, 0.75)), sehir, 0)
    # Takvim: üstü çizili günler.
    kutu('takvim', (2.5, 0.05, 2.7), (2.0, 6.2, 5.1), mat('t', '#F4F1E8', 0.8), 0.01)
    kutu('takvim-b', (2.5, 0.07, 0.5), (2.0, 6.18, 6.2), mat('tk', '#C22A22', 0.8), 0.01)
    lac, km = mat('lac', '#1C2145', 0.8), mat('kr', '#D8342A', 0.7)
    for i in range(19):
        x, z = 1.05 + 0.475 * (i % 5), 5.62 - 0.46 * (i // 5)
        for s in (-1, 1):
            kutu('x', (0.36, 0.02, 0.05), (x, 6.14, z), lac, 0, don=(0, s * 0.78, 0))
    h = torna('halka', [(0.2, -0.02), (0.245, -0.02), (0.245, 0.02), (0.2, 0.02)], km, 48, None, (1.05 + 0.475 * 4, 6.13, 5.62 - 0.46 * 3))
    h.rotation_euler = (math.pi / 2, 0, 0)
    tahta = ahsap('masa', '#5A2E18', '#A0643A')
    for i in range(8):
        kutu('tahta', (14, 1.46, 0.3), (0, -6.36 + i * 1.48, -0.15), tahta, 0.03)
    # Kitaplar, açık defter, kalem.
    for i, (r, w) in enumerate((('#B7382B', 2.0), ('#E8B034', 1.85), ('#3E8C6B', 1.95), ('#2D4A9B', 1.7), ('#E9E4D6', 1.8))):
        kutu('kitap', (w, 1.35, 0.26), (-2.75 + 0.07 * (i % 3), 2.2, 0.13 + i * 0.27), mat('k%d' % i, r, 0.7), 0.025, don=(0, 0, 0.09 * (-1) ** i))
        kutu('sayfa', (w - 0.06, 1.33, 0.2), (-2.72 + 0.07 * (i % 3), 2.17, 0.13 + i * 0.27), mat('syf', '#EFE8D8', 0.9), 0, don=(0, 0, 0.09 * (-1) ** i))
    df = mat('defter', '#F6F2E7', 0.85)
    for s in (-1, 1):
        kutu('d', (1.42, 2.0, 0.06), (-1.15 + s * 0.71, -0.75, 0.035), df, 0.02, don=(0, s * -0.03, 0))
        for i in range(11):
            kutu('satir', (rnd.uniform(0.6, 1.12), 0.022, 0.004), (-1.15 + s * 0.71 - rnd.uniform(0, 0.1), 0.05 - i * 0.155, 0.078), mat('ink', '#34407F', 0.9), 0, don=(0, s * -0.03, 0))
    kl = torna('kalem', [(0.001, 0), (0.05, 0.16), (0.05, 1.5), (0.001, 1.5)], mat('kalem', '#E8A21E', 0.35, 0.4), 6, None, (-0.7, -1.2, 0.13))
    kl.rotation_euler = (math.radians(90), 0, math.radians(-138))
    # Masa lambası.
    em, icm = mat('l', '#E0A017', 0.3, 0.6), mat('li', '#FFF0CC', 0.5, isilti=5)
    torna('taban', [(0.001, 0.12), (0.5, 0.1), (0.55, 0.0)], em, 48, None, (2.9, 2.5, 0))
    kutu('kol1', (0.09, 0.09, 2.9), (2.9, 2.5, 1.5), em, 0.03, don=(0, 0.10, 0))
    kutu('kol2', (0.09, 0.09, 1.7), (2.45, 2.35, 3.3), em, 0.03, don=(0, -1.0, 0.2))
    bas_ = bos('bas', (1.85, 2.1, 3.6))
    bas_.rotation_euler = (math.radians(-14), math.radians(20), 0)
    torna('b', [(0.1, 0.5), (0.3, 0.42), (0.7, -0.25), (0.72, -0.27)], em, 64, bas_)
    torna('bi', [(0.001, 0.2), (0.4, 0.15), (0.68, -0.25)], icm, 64, bas_).visible_shadow = False
    spot((1.75, 1.95, 3.3), (0.6, -0.4, 0.2), 620, '#FFCB85', 112, 0.6, 0.3)
    alan((-5, -3, 5), (0, 0, 0.4), (3, 3), 170, '#8AA0FF')
    alan((2.5, -6, 3.5), (0.4, 0, 0.5), (2.5, 2), 240, '#FFD9AE')
    p = bos('tut')
    kupa(p)
    bh = buhar((0.75, 0, 0.9), buhar_mat(), 26, 1.7, 5)
    e = Kavrayan('el', math.radians(34), p, kol='#39457F')
    kam = Kamera(38, 1.5)

    def kos(t):
        g = ara(t, 1.4, 2.6)
        k = ara(t, 3.5, 5.4)
        p.location = (0.75 - 0.35 * k, -1.5 * k, 1.35 * k)
        p.rotation_euler = (math.radians(-6 * k), 0, 0)
        x, y, z = p.location
        e.koy(p.matrix_basis, 1 - ara(t, 2.85, 3.15), 0.6 * (1 - ara(t, 2.4, 2.9)), 5 * (1 - g), 0.25 * (1 - g))
        bh(t, 1.0, (x, y, z + 0.9))
        m = ara(t, -1, 7.4)
        kam.kur((-1.5 + 1.7 * m, -9.4 + 1.2 * m, 3.7 - 0.7 * m), (0.2, 0.3, 1.45 + 0.35 * k), (x, y - 0.4, z + 0.5), t=t)
    return kos


# 5: sabah avlusu; tepsi dolaşır, bardaklar birer birer alınır, son boşluğa kupa konur.
def plan_f():
    dunya('#FFD9B8', 0.45, 0.0025)
    tas = desen(mat('tas', '#CDB79C', 0.85), '#B9A287', '#D8C5AC', 3, 0.2)
    for i in range(11):
        for j in range(9):
            kutu('z', (3.1, 3.1, 0.3), (-16 + 3.2 * i, -3 + 3.2 * j, -4.2), tas, 0.04)
    kutu('derz', (60, 60, 0.2), (0, 10, -4.42), mat('derz', '#5E4C3C', 0.95), 0)  # karo aralarından gök ışığı sızmasın
    su = mat('sutun', '#E6D6BE', 0.7)
    for i in range(7):
        x = -12 + 4 * i
        torna('sutun', [(0.62, 0), (0.62, 0.3), (0.42, 0.5), (0.38, 6.2), (0.62, 6.6), (0.62, 6.9)], su, 40, None, (x, 17, -4))
        v = [(x + 2 + 2 * math.cos(math.radians(a)) * 0.98, 17, 2.9 + 2.25 * math.sin(math.radians(a))) for a in range(0, 181, 9)]
        for q, w in zip(v, v[1:]):
            o_ = kutu('kemer', (math.dist(q, w) + 0.06, 0.8, 0.42), ((q[0] + w[0]) / 2, 17, (q[2] + w[2]) / 2), su, 0, don=(0, -math.atan2(w[2] - q[2], w[0] - q[0]), 0))
    kutu('ust', (34, 0.8, 2.2), (0, 17.1, 6.55), su, 0)
    kutu('ic', (34, 0.3, 12), (0, 23, 1), mat('ic', '#7C5A44', 0.95), 0)
    for i in range(7):
        k_ = torna('kubbe', [(2.0 * math.cos(math.radians(a)), 1.7 * math.sin(math.radians(a))) for a in range(0, 91, 9)], mat('kursun', '#8FA0A6', 0.6), 48, None, (-12 + 4 * i + 2, 19, 7.6))
    kutu('gok', (90, 0.2, 60), (0, 45, 10), mat('gok', '#FFCF9E', 1, isilti=1.1), 0)
    ana((-9, 8, 9), (0, 1, 0), 5400, '#FFC078', 100, 0.8)
    alan((4, -7, 6), (0, 0, 0.3), (4, 3), 460, '#FFF0E0')
    ts = bos('tepsi')
    ce = mat('tepsi', '#D9DDE0', 0.24, metal=1)
    torna('t', [(0.001, 0.02), (1.95, 0.02), (2.1, 0.06), (2.22, 0.2), (2.26, 0.2), (2.14, 0.02), (2.0, -0.03), (0.001, -0.03)], ce, 128, ts)
    cay_, cam_ = mat('cay', '#8A1503', 0.08, 0.4), mat('cam', '#FFFFFF', 0.03, cam=0.0)
    bsdf(cam_).inputs['Alpha'].default_value = 0.10
    cam_.surface_render_method = 'BLENDED'
    yer = [(-1.18, 0.62), (1.18, 0.62), (-0.85, -0.85), (0.85, -0.85), (0, 1.3)]
    bl = [bardak(ts, (x, y, -0.02), cay_, cam_) for x, y in yer]
    bh = buhar((0, 0.2, 0.9), buhar_mat(), 24, 1.6, 7)
    # Tutuşlar `ara-tepsi` ve `ara-bardak` ile hesaplandı: parmaklar yüzeyde durur, içine girmez.
    s, z_ = (el(ad, [(12, -10, 2), (14, -12, 2), (14, -12, 2), (14, -12, 2)], (14, 64, 34), karsi=True, kol='#5D4636', ten='#B97A56', yon=y) for ad, y in (('sag', 1), ('sol', -1)))
    alan_el = [el(ad, [(64, 20, 52), (66, 22, 58), (54, 26, 50), (34, 8, 48)], (10, 2, 66), karsi=True, kol=k, yon=y) for ad, k, y in (('al0', '#35606A', 1), ('al1', '#A9502F', -1))]
    ayna = Matrix.Diagonal((-1, 1, 1, 1))

    def koy(e, m, y):
        e.matrix_basis = m if y > 0 else ayna @ m
    p = bos('tut')
    kupa(p)
    ke = Kavrayan('kupa-el', math.radians(34), p, z=0.58, egim=math.radians(-2), kol='#C9B79A')
    kam = Kamera(34, 2.0)
    # Kim hangi bardağı ne zaman alır: (bardak, an, yön, kolun açısı)
    al = [(1, 1.5, 1, 96), (0, 2.2, -1, 96), (3, 2.95, 1, 28), (2, 3.6, -1, 28), (4, 4.3, 1, 112)]

    def kos(t):
        ts.location = (0.05 * math.sin(t * 2.1), 0, 0.05 * math.sin(t * 4.2))
        ts.rotation_euler = (0.012 * math.sin(t * 2.1 + 1), 0.014 * math.sin(t * 2.1), 0)
        tx, ty, tz = ts.location
        for e, y in ((s, 1), (z_, -1)):
            w = Matrix.Rotation(math.radians(70), 4, 'Z') @ Matrix.Translation((0, -2.61, -0.195)) @ Matrix.Rotation(math.pi, 4, 'Y')
            koy(e, ts.matrix_basis @ (w if y > 0 else ayna @ w), 1)
        for e in alan_el:
            e.location = (0, 60, 0)
        for b, an, yon, aci in al:
            x, y = yer[b]
            f = math.radians(aci)
            kx, ky = math.sin(f), -math.cos(f)
            # Önce kalkar, sonra kolun geldiği yöne gider; kimseye ve tepsiye çarpmaz.
            kalk, git = ara(t, an, an + 0.4), ara(t, an + 0.2, an + 0.85)
            bl[b].location = (x + yon * kx * 6.5 * git, y + ky * 6.5 * git, -0.02 + 0.85 * kalk + 0.5 * git)
            if an - 0.62 < t < an + 0.9:
                in_, yan = ara(t, an - 0.36, an - 0.04), ara(t, an - 0.62, an - 0.2)
                bx, by, bz = ts.matrix_basis @ bl[b].location
                w = Matrix.Translation((yon * bx + kx * 5 * (1 - yan), by + ky * 5 * (1 - yan), bz + 1.15 * (1 - in_))) @ Matrix.Rotation(f, 4, 'Z') @ Matrix.Translation((0.5, -0.735, 0.80)) @ tut_m(0, 0, 0, 0, EGIM)
                koy(alan_el[0 if yon > 0 else 1], w, yon)
        gg = ara(t, 5.5, 6.7)
        p.location = (tx, ty + 0.1 + 0.0 * gg, tz + 0.03 + 2.9 * (1 - gg))
        p.rotation_euler = (0, 0, 0)
        x, y, z = p.location
        p.location.x += 3.2 * (1 - gg)
        x = p.location.x
        if t < 4.9:
            p.location.y = 60
        ke.koy(p.matrix_basis, ara(t, 6.72, 6.95), 0.6 * ara(t, 6.9, 7.25), 6 * ara(t, 7.05, 7.85), 1.2 * ara(t, 6.68, 7.5))
        bh(t, 1.0 - ara(t, 3.5, 5.2), (tx, ty + 0.2, tz + 0.85))
        m = ara(t, -1, 8.5)
        kam.kur((0.35 * math.sin(t * 0.5), -8.4 + 0.9 * m, 4.9 - 0.9 * m), (0, 0.9, 0.75), (0, 0, 0.5), t=t, el_titre=0.03)
    return kos


# 6: seçim; kupa ortada, üç ihtimal önünde sırayla aydınlanır.
def plan_g():
    gece_masasi()
    l = kopya_lamba((0, 0.5, 4.9))
    alan((-5, 4, 4), (0, 0, 0.6), (3, 4), 150, '#6F8BFF')
    alan((0, -6.5, 3.6), (0, 0, 0.6), (2.6, 2.0), 230, '#FFD9AE')
    p = bos('tut', (0, 0.5, 0))
    kupa(p)
    por = mat('porselen', '#F7F3EC', 0.16, 0.7)
    tb = tabak(por, at=(-1.22, -1.55, 0), s=0.44)
    gm = mat('celik', '#D8D8DC', 0.2, metal=1)
    kutu('sap', (0.045, 0.6, 0.02), (-0.60, -1.7, 0.02), gm, 0.01)
    torna('kb', [(0.001, 0.015), (0.09, 0.03), (0.1, 0.04)], gm, 24, None, (-0.60, -1.32, 0)).scale = (0.9, 1.5, 1)
    for i, r in enumerate(('#B7382B', '#E8B034', '#3E8C6B')):
        kutu('kt', (0.86, 0.6, 0.13), (0.0, -1.6, 0.065 + 0.135 * i), mat('kt%d' % i, r, 0.7), 0.015, don=(0, 0, 0.12 * (-1) ** i))
        kutu('sy', (0.83, 0.62, 0.09), (0.0, -1.61, 0.065 + 0.135 * i), mat('sy', '#EFE8D8', 0.9), 0, don=(0, 0, 0.12 * (-1) ** i))
    kl = torna('kalem', [(0.001, 0), (0.028, 0.08), (0.028, 0.75), (0.001, 0.75)], mat('kalem', '#E8A21E', 0.35, 0.4), 6, None, (-0.33, -1.8, 0.435))
    kl.rotation_euler = (math.radians(90), 0, math.radians(-118))
    cam_ = mat('cam', '#FFFFFF', 0.03)
    bsdf(cam_).inputs['Alpha'].default_value = 0.10
    cam_.surface_render_method = 'BLENDED'
    bardak(None, (1.18, -1.55, 0), mat('cay', '#8A1503', 0.08, 0.4), cam_, por).scale = (0.88,) * 3
    isik = [spot((x * 0.8, -3.2, 5.2), (x, -1.55, 0.1), 0, '#FFE2B0', 17, 0.8, 0.12, golge=False) for x in (-1.2, 0.05, 1.18)]
    bh, bh2 = buhar((0, 0.5, 0.9), buhar_mat(), 24, 1.6, 7), buhar((1.18, -1.55, 0.75), buhar_mat(), 12, 0.7, 3)
    kam = Kamera(42, 2.6)

    def kos(t):
        l.rotation_euler = (0, 0.02 * math.sin(t * 1.2), 0)
        # Seslenilen sırayla: anne 2.8, öğrenci 3.8, amca 5.0. Sonra hepsi birden yanar.
        for i, (o, an) in enumerate(zip(isik, (2.75, 3.75, 4.95))):
            o.data.energy = 620 * ara(t, an - 0.12, an + 0.25) * (1 if t > 5.9 or i == 2 else 1 - 0.75 * ara(t, an + 0.9, an + 1.3) * (1 - ara(t, 5.5, 5.9)))
        p.rotation_euler = (0, 0, math.radians(-150 * (1 - ara(t, -0.6, 2.4)) + 5 * math.sin(max(0, t - 2.4) * 0.8)))
        bh(t), bh2(t + 2)
        # Adı söylenenin eşyasına kesme; sonra kupaya uzun, yavaş yaklaşma.
        if 2.73 <= t < 3.71:
            u = t - 2.73
            kam.kur((-1.75 + 0.25 * u, -4.9 + 0.25 * u, 1.35), (-1.05, -1.5, 0.62), (-1.2, -1.75, 0.06), t=t)
        elif 3.71 <= t < 4.92:
            u = t - 3.71
            kam.kur((0.55 - 0.25 * u, -4.7 + 0.2 * u, 1.3), (-0.02, -1.55, 0.74), (-0.05, -1.85, 0.35), t=t)
        elif 4.92 <= t < 6.36:
            u = t - 4.92
            kam.kur((1.75 - 0.2 * u, -4.9 + 0.2 * u, 1.35), (1.15, -1.5, 0.82), (1.18, -1.75, 0.4), t=t)
        elif t >= 6.36:
            s = ara(t, 6.0, 14.6)
            kam.kur((0.9 - 0.75 * s, -8.0 + 3.1 * s, 3.0 - 1.35 * s), (0.08 * (1 - s), -0.3 + 0.7 * s, 0.85 + 0.12 * s), (0, -0.6 + 0.6 * s, 0.5), t=t)
        else:
            m = ara(t, 1.6, 4.0)
            kam.kur((0.5 * math.sin(t * 0.22), -7.6 - 1.1 * m, 2.3 + 1.0 * m), (0, -0.2 * m, 0.95 - 0.05 * m), (0, 0.1 - 1.0 * m, 0.5), t=t)
    return kos


PLANLAR = {'a': plan_a, 'c': plan_c, 'd': plan_d, 'e': plan_e, 'f': plan_f, 'g': plan_g}

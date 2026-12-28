"""Effets visuels réutilisables. EFFETS[type](params, scene) -> fonction (t, f)."""
from base import *

CYAN, OR = "#25E6D2", "#FFB52E"


def _visible(t, p):
    return p.get("t", 0) <= t <= p.get("fin", 1e9)


def portail(p, S):
    x, y, z = p.get("pos", [0, 10.1, 3.7])
    R, c = p.get("rayon", 3.1), p.get("couleur", CYAN)
    piv = empty("portail", (x, y, z))
    piv.rotation_euler.x = math.pi / 2
    m = bpy.data.materials.new("vortex")
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes.new, nt.links.new
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    b.inputs["Base Color"].default_value = (0, 0, 0, 1)
    tc, ln, rot, nz, ramp, mul = N("ShaderNodeTexCoord"), N("ShaderNodeVectorMath"), N("ShaderNodeVectorRotate"), N("ShaderNodeTexNoise"), N("ShaderNodeValToRGB"), N("ShaderNodeMath")
    ang = N("ShaderNodeMath")
    ln.operation, mul.operation = "LENGTH", "MULTIPLY_ADD"
    L(tc.outputs["Object"], ln.inputs[0])
    L(ln.outputs["Value"], mul.inputs[0])
    mul.inputs[1].default_value = -2.2 / R * 2.2                               # torsion : angle selon la distance au centre
    L(tc.outputs["Object"], rot.inputs["Vector"])
    rot.rotation_type = "Z_AXIS"
    L(mul.outputs[0], rot.inputs["Angle"])
    mp = N("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1, .28, 1)
    L(rot.outputs[0], mp.inputs[0])
    L(mp.outputs[0], nz.inputs["Vector"])
    nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 1.5, 6
    L(nz.outputs[0], ramp.inputs[0])
    k = rgb(c)
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = .40, (k[0] * .02, k[1] * .03, k[2] * .06, 1)
    e[1].position, e[1].color = .72, (.85, 1, 1, 1)
    q = e.new(.57)
    q.color = (*k, 1)
    L(ramp.outputs[0], b.inputs["Emission Color"])
    b.inputs["Emission Strength"].default_value = p.get("force", 2.6)
    bm = bmesh.new()
    bmesh.ops.create_circle(bm, cap_ends=True, segments=64, radius=R)
    from base import _obj
    ech = p.get("echelle", [[0, 1]])
    dedans = [_obj("vortex", bm, m, piv, 0)]
    dedans += [torus("anneau", (0, 0, .02), R, .07, mat("anneau", c, emit=9), piv)]
    n = 22
    boxes("cadre", [((math.cos(a) * (R + .42), math.sin(a) * (R + .42), .1), (.75, .98, .7), (0, 0, a)) for a in [2 * math.pi * i / n for i in range(n)]],
          mat("cadre", "#3A3644", .7, bump=.9, scale=6, vary=.4), piv, .06)
    boxes("runes", [((math.cos(a) * (R + .42), math.sin(a) * (R + .42), .46), (.1, .4, .03), (0, 0, a + (i % 3) * .6)) for i, a in enumerate([2 * math.pi * i / n for i in range(n)])], mat("runes", c, emit=7), piv, 0)
    li = light("AREA", (x, y - .5, z), p.get("lumiere", 1100), c, R * 1.6, (x, y - 6, 1))

    def a(t, f):
        mul.inputs[2].default_value = t * 1.5
        mul.inputs[2].keyframe_insert("default_value", frame=f)
        i = max([k for k, q in enumerate(ech) if q[0] <= t + 1e-6] or [0])          # ouverture / fermeture : echelle [[t, taille], ...] interpolée
        e = ech[i][1] if i + 1 >= len(ech) else ech[i][1] + (ech[i + 1][1] - ech[i][1]) * smooth((t - ech[i][0]) / (ech[i + 1][0] - ech[i][0]))
        for o in dedans:
            o.scale = (max(.001, e),) * 3
            key(o, f, "scale")
        li.data.energy = p.get("lumiere", 1100) * e * (1 + .1 * math.sin(t * 9))
        li.data.keyframe_insert("energy", frame=f)
    return a


def particules(p, S):
    """braises / poussière montante autour d'un point ou d'un personnage"""
    rnd = random.Random(p.get("graine", 5))
    zone, h, v = p.get("zone", [7, 12]), p.get("hauteur", 5), p.get("vitesse", .5)
    m, L = mat("braise", p.get("couleur", OR), emit=p.get("force", 14)), []
    x0, y0 = p.get("pos", [0, 1])
    for i in range(p.get("nombre", 45)):
        o = boxes("br", [((0, 0, 0), (1, 1, 1))], m, None, 0)
        L.append((o, rnd.uniform(-.5, .5), rnd.uniform(-.5, .5), rnd.random(), rnd.uniform(.6, 1.4), rnd.uniform(.4, 1.3) * p.get("taille", .035)))
    suivi = S.persos.get(p.get("suivre"))

    def a(t, f):
        cx, cy = suivi.pos(t) if suivi else (x0, y0)
        on = _visible(t, p)
        for o, x, y, ph, k, s in L:
            z = (ph + t * v * k / h) % 1
            o.location = (cx + x * zone[0] + .25 * math.sin(t * 2 * k + ph * 20), cy + y * zone[1] + .2 * math.cos(t * 1.7 + ph * 9), z * h)
            o.rotation_euler = (t * 3 * k, t * 2, ph * 6)
            o.scale = (s * on * math.sin(math.pi * z) ** .5,) * 3
            key(o, f)
    return a


def onde(p, S):
    """onde de choc au sol + débris projetés"""
    rnd = random.Random(2)
    m, (x, y) = mat("onde", p.get("couleur", CYAN), emit=10), p.get("pos", [0, 0])
    R = [torus("onde", (x, y, .08 + i * .05), 1, .035 - i * .01, m) for i in range(3)]
    dm = mat("debris", "#4A4C5C", .8, bump=.6, vary=.4)
    D = []
    for _ in range(p.get("debris", 26)):
        a_, v_ = rnd.uniform(0, 6.28), rnd.uniform(1.5, 5)
        s = rnd.uniform(.08, .3)
        D.append((boxes("deb", [((0, 0, 0), (s, s * .8, s * .7))], dm, None, .015), math.cos(a_) * v_, math.sin(a_) * v_, rnd.uniform(3, 7.5), s))
    li = light("POINT", (x, y - .5, 1), 0, p.get("couleur", CYAN), .6)

    def a(t, f):
        u = t - p.get("t", 0)
        for i, o in enumerate(R):
            r = max(.001, (u - i * .07) * 11) if 0 < u < 1.1 else .001
            o.scale = (r, r, 1 if r > .01 else .001)
            key(o, f, "scale")
        for o, vx, vy, vz, s in D:
            w = max(0, u)
            z = vz * w - 4.9 * 1.6 * w * w
            if z < 0:                                                      # retombe au sol et s'arrête
                w = vz / 7.84
                z = 0
            o.location = (x + vx * w, y + vy * w, z + (s * .35 if u > 0 else -2))
            o.rotation_euler = (w * vx * 2, w * vy * 2, w * 3)
            key(o, f, "location", "rotation_euler")
        li.data.energy = 900 * math.exp(-u * 5) if u > 0 else 0
        li.data.keyframe_insert("energy", frame=f)
    return a


def aura(p, S):
    """colonne d'énergie : éclats montants, anneaux et lumière qui suivent un personnage"""
    c, P = p.get("couleur", OR), S.persos[p["suivre"]]
    piv = empty("aura")
    m = mat("aura", c, emit=9)
    A = [torus("aura", (0, 0, .06), .75 + .25 * i, .018, m, piv, 48) for i in range(3)]
    li = light("POINT", (0, -.9, .7), 0, c, .5, parent=piv)
    li2 = light("POINT", (0, .9, 1.9), 0, c, .4, parent=piv)
    rnd = random.Random(9)
    E = [(spikes("eclat", [((0, 0, 0), (0, 0, 1), rnd.uniform(.35, .9), .02)], m, piv, 4, 0), rnd.uniform(0, 6.28), rnd.uniform(.65, 1.2), rnd.random(), rnd.uniform(1, 2)) for _ in range(26)]

    def a(t, f):
        u = t - p.get("t", 0)
        k = smooth(u / .25) if u > 0 else 0
        piv.location = (*P.pos(t), P.z)
        key(piv, f, "location")
        for i, o in enumerate(A):
            z = (t * .9 + i / 3) % 1
            o.location.z, o.scale = .05 + z * .9, ((1 - z * .5) * k + .001,) * 3
            key(o, f, "location", "scale")
        for l, e in ((li, 90), (li2, 120)):
            l.data.energy = e * k * (1 + .2 * math.sin(t * 31))
            l.data.keyframe_insert("energy", frame=f)
        for o, an, r, ph, v in E:
            z = (ph + t * v) % 1
            o.location = (math.cos(an + t) * r, math.sin(an + t) * r, z * 2.6)
            s = k * math.sin(math.pi * z)
            o.scale = (s + .001,) * 3
            key(o, f, "location", "scale")
    return a


def eclairs(p, S):
    """arcs électriques autour d'un personnage, redessinés toutes les 2 images"""
    P, m, rnd = S.persos[p["suivre"]], mat("eclair", p.get("couleur", OR), emit=25), random.Random(11)
    piv, V = empty("eclairs"), []
    for i in range(8):
        a, z, q, pts = rnd.uniform(0, 6.28), rnd.uniform(.1, .6), rnd.uniform(-1, 1), []
        for k in range(8):
            r = .78 + rnd.uniform(-.1, .22)
            pts.append(Vector((math.cos(a + k * .16 * q) * r, math.sin(a + k * .16 * q) * r, z + k * .19 + rnd.uniform(-.06, .06))))
        it = [((u + v) / 2, (.014, .014, (v - u).length), tuple((v - u).to_track_quat("Z", "Y").to_euler())) for u, v in zip(pts, pts[1:])]
        V.append(boxes("arc", it, m, piv, 0))

    def a(t, f):
        piv.location = (*P.pos(t), 0)
        key(piv, f, "location")
        on = _visible(t, p)
        for i, o in enumerate(V):
            o.scale = (1.,) * 3 if on and int(t * 12) % 4 == i % 4 else (.0001,) * 3
            key(o, f, "scale")
    return a


def panneau(p, S):
    """fenêtre du Registre (interface de jeu) face caméra : etiquette, titre, sous-titre, lignes [[nom, valeur], ...]"""
    c = p.get("couleur", OR)
    piv = empty("panneau", p["pos"])
    piv.rotation_euler = (math.pi / 2, 0, math.radians(p.get("angle", 0)))
    lig = p.get("lignes", [])
    W, H = 2.0, 1.3 + .34 * len(lig)
    boxes("fond", [((0, -H / 2, -.03), (W, H, .02))], mat("fond", "#04050A", 1.), piv, .02)
    g = mat("bord", c, emit=1.8)
    boxes("bord", [((0, 0, 0), (W, .025, .03)), ((0, -H, 0), (W, .025, .03)), ((W / 2, -H / 2, 0), (.025, H, .03)), ((-W / 2, -H / 2, 0), (.025, H, .03)), ((0, -.13, -.01), (W, .26, .02))], g, piv, 0)
    font = bpy.data.fonts.load(FONT, check_existing=True)

    def txt(s, x, y, sz, m, al="LEFT"):
        cu = bpy.data.curves.new("t", "FONT")
        cu.body, cu.font, cu.size, cu.align_x = str(s), font, sz, al
        cu.materials.append(m)
        o = bpy.data.objects.new("t", cu)
        bpy.context.scene.collection.objects.link(o)
        o.parent, o.location = piv, (x, y, .015)
    w = mat("blanc_ui", "#FFFFFF", emit=1.15)
    txt(p.get("etiquette", "REGISTRE"), -W / 2 + .1, -.2, .19, mat("noir_ui", "#050507"))
    txt(p["titre"], -W / 2 + .1, -.78, .5, w)
    txt(p.get("sous", ""), -W / 2 + .1, -1.1, min(.23, 3.6 / max(1, len(p.get("sous", "")))), w)
    for i, (a_, b_) in enumerate(lig):
        y = -1.48 - .34 * i
        txt(a_, -W / 2 + .1, y, .26, w)
        txt(b_, W / 2 - .1, y, .28, g, "RIGHT")

    def a(t, f):
        u = t - p.get("t", 0)
        k = smooth(u / .16) * (1 + .12 * math.sin(min(1, u / .3) * math.pi)) if u > 0 else 0
        s = p.get("taille", 1)
        piv.scale = (max(.001, k) * s, max(.001, smooth(u / .24)) * s, s)
        piv.location.z = p["pos"][2] + .03 * math.sin(t * 2)
        key(piv, f, "scale", "location")
    return a


def poing(p, S):
    """Écho : poing géant d'énergie qui part de A et traverse B entre t et t+duree"""
    c = p.get("couleur", OR)
    piv = empty("poing", p["de"])
    m = mat("echo", "#6B3A06", .3, emit=0, cracks=(c, 9))
    g = mat("echo2", c, emit=4)
    boxes("poing", [((0, 0, 0), (1.3, 1.1, 1.3))] + [((x * .33 - .5, -.62, -.12), (.29, .5, .9)) for x in range(4)] + [((.72, -.2, .1), (.3, .8, .4)), ((0, .9, 0), (.95, .8, .95))], m, piv, .1, 3)
    for y, r in ((1.45, .62), (1.8, .48), (2.2, .33)):                       # anneaux de sillage + traînées
        torus("sillage", (0, y, 0), r, .035, g, piv, 40, (math.pi / 2, 0, 0))
    rnd = random.Random(4)
    spikes("trainee", [((rnd.uniform(-.5, .5), 1.2, rnd.uniform(-.5, .5)), (0, 1, 0), rnd.uniform(1, 2.4), .035) for _ in range(16)], g, piv, 5, 0)
    a_, b_ = Vector(p["de"]), Vector(p["vers"])
    piv.rotation_euler = (b_ - a_).to_track_quat("-Y", "Z").to_euler()
    li = light("POINT", (0, -1.2, .6), 0, c, .6, parent=piv)

    def a(t, f):
        u = (t - p.get("t", 0)) / p.get("duree", .35)
        k = max(0, min(1, u))
        piv.location = a_.lerp(b_, k ** 1.6)
        s = p.get("taille", 1.6) * (smooth((t - p.get("t", 0) + .3) / .3)) * (1 - smooth((u - 1.4) / .8))
        piv.scale = (max(.001, s),) * 3
        key(piv, f, "location", "scale")
        li.data.energy = 500 * min(1, max(0, s))
        li.data.keyframe_insert("energy", frame=f)
    return a


def flash(p, S):
    """éclat de lumière bref (impact, révélation)"""
    li = light("POINT", p["pos"], 0, p.get("couleur", "#FFFFFF"), .5)

    def a(t, f):
        u = t - p.get("t", 0)
        li.data.energy = p.get("force", 1500) * math.exp(-u * p.get("chute", 7)) if u >= 0 else 0
        li.data.keyframe_insert("energy", frame=f)
    return a


def rayons(p, S):
    """gerbe de lames de lumière tournant derrière un sujet"""
    piv = empty("rayons", p["pos"])
    n = 14
    boxes("rayon", [((math.cos(a) * 2.6, 0, math.sin(a) * 2.6), (.05 + .06 * (i % 3), .01, 3.6), (0, math.pi / 2 - a, 0)) for i, a in enumerate([2 * math.pi * i / n for i in range(n)])], mat("rayon", p.get("couleur", OR), emit=p.get("force", 4)), piv, 0)

    def a(t, f):
        k = smooth((t - p.get("t", 0)) / .25) + .001
        piv.scale, piv.rotation_euler = (k * p.get("taille", 1),) * 3, (0, t * .5, 0)
        key(piv, f, "scale", "rotation_euler")
    return a


EFFETS = dict(poing=poing, flash=flash, rayons=rayons, portail=portail, particules=particules, onde=onde, aura=aura, eclairs=eclairs, panneau=panneau)

"""Couche de détails des décors : appelée à la fin de chaque décor. Milliers de petites pièces fusionnées par matériau (rapide à rendre)."""
import numpy as np
from base import *

COINS = np.array([(x, y, z) for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)])
FACES = np.array([(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)])


def masse(name, items, m, bevel=.015, seg=1):
    """comme boxes(), mais tient des milliers de pièces"""
    if not items:
        return
    V, F = [], []
    for i, it in enumerate(items):
        p = COINS * np.array(it[1])
        if len(it) > 2:
            (a, b, c) = it[2]
            R = Matrix.Rotation(c, 3, "Z") @ Matrix.Rotation(b, 3, "Y") @ Matrix.Rotation(a, 3, "X")
            p = p @ np.array(R).T
        V.append(p + np.array(it[0]))
        F.append(FACES + 8 * i)
    me = bpy.data.meshes.new(name)
    me.from_pydata(np.concatenate(V).tolist(), [], np.concatenate(F).tolist())
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if bevel:
        b = o.modifiers.new("b", "BEVEL")
        b.width, b.segments, b.limit_method = bevel, seg, "ANGLE"
    return o


def lueur(name, c, f):
    """émissif décoratif : brille, sans coûter comme une vraie lampe"""
    m = mat(name, c, emit=f)
    m.cycles.emission_sampling = "NONE"
    return m


def roche(name, c, mousse=None, taux=.5, rough=.85, joint=2.2):
    """pierre travaillée : grandes taches, grain, fissures creusées, mousse ou poussière sur les faces du dessus"""
    m = mat(name, c, rough, bump=.8, scale=7, vary=.35)
    nt = m.node_tree
    N, L = nt.nodes.new, nt.links.new
    b = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    tc, bp = N("ShaderNodeTexCoord"), next(n for n in nt.nodes if n.type == "BUMP")
    vo, mr = N("ShaderNodeTexVoronoi"), N("ShaderNodeMapRange")
    vo.feature = "DISTANCE_TO_EDGE"
    vo.inputs["Scale"].default_value = joint
    L(tc.outputs["Object"], vo.inputs["Vector"])
    L(vo.outputs[0], mr.inputs[0])
    for i, v in ((1, 0), (2, .035), (3, 0), (4, 1)):
        mr.inputs[i].default_value = v
    b2 = N("ShaderNodeBump")
    b2.inputs["Strength"].default_value, b2.inputs["Distance"].default_value = .7, .05
    L(mr.outputs[0], b2.inputs["Height"])
    L(bp.outputs[0], b2.inputs["Normal"])
    L(b2.outputs[0], b.inputs["Normal"])
    if mousse:
        src = b.inputs["Base Color"].links[0].from_socket
        g, sep, nz, mu, r2, mx = N("ShaderNodeNewGeometry"), N("ShaderNodeSeparateXYZ"), N("ShaderNodeTexNoise"), N("ShaderNodeMath"), N("ShaderNodeMapRange"), N("ShaderNodeMix")
        nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = 1.7, 6
        L(tc.outputs["Object"], nz.inputs["Vector"])
        L(g.outputs["Normal"], sep.inputs[0])
        mu.operation = "MULTIPLY_ADD"
        L(sep.outputs[2], mu.inputs[0])
        mu.inputs[1].default_value = .22
        L(nz.outputs[0], mu.inputs[2])
        L(mu.outputs[0], r2.inputs[0])
        for i, v in ((1, 1.02 - taux * .5), (2, 1.12 - taux * .5), (3, 0), (4, .9)):
            r2.inputs[i].default_value = v
        mx.data_type = "RGBA"
        L(r2.outputs[0], mx.inputs[0])
        L(src, mx.inputs[6])
        mx.inputs[7].default_value = (*rgb(mousse), 1)
        L(mx.outputs[2], b.inputs["Base Color"])
    return m


def rayon(items, c, force=.05):
    """faisceaux de lumière poussiéreuse : [(haut, bas, largeur)]"""
    m = bpy.data.materials.new("faisceau")
    m.use_nodes = True
    nt = m.node_tree
    N, L = nt.nodes.new, nt.links.new
    out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
    e, t, a = N("ShaderNodeEmission"), N("ShaderNodeBsdfTransparent"), N("ShaderNodeAddShader")
    e.inputs[0].default_value, e.inputs[1].default_value = (*rgb(c), 1), force
    lw, pw, mu = N("ShaderNodeLayerWeight"), N("ShaderNodeMath"), N("ShaderNodeMath")       # bords fondus
    pw.operation, mu.operation = "POWER", "MULTIPLY"
    iv = N("ShaderNodeMath")
    iv.operation = "SUBTRACT"
    iv.inputs[0].default_value = 1
    L(lw.outputs["Facing"], iv.inputs[1])
    L(iv.outputs[0], pw.inputs[0])
    pw.inputs[1].default_value, mu.inputs[1].default_value = 2.5, force
    L(pw.outputs[0], mu.inputs[0])
    L(mu.outputs[0], e.inputs[1])
    L(e.outputs[0], a.inputs[0])
    L(t.outputs[0], a.inputs[1])
    L(a.outputs[0], out.inputs[0])
    m.cycles.emission_sampling = "NONE"
    for h, b, w in items:
        h, b = Vector(h), Vector(b)
        o = spikes("faisceau", [(b, h - b, (h - b).length, w)], m, None, 32, 0)
        o.data.shade_smooth()
        o.visible_shadow = o.visible_diffuse = o.visible_glossy = False


def texte(tx, loc, rot, taille, m, ep=.03):
    c = bpy.data.curves.new("txt", "FONT")
    c.body, c.size, c.align_x, c.align_y, c.extrude = tx, taille, "CENTER", "CENTER", ep
    c.font = bpy.data.fonts.load(FONT, check_existing=True)
    c.materials.append(m)
    o = bpy.data.objects.new("txt", c)
    bpy.context.scene.collection.objects.link(o)
    o.location, o.rotation_euler = loc, rot


def ciel(rnd, n=260, y=(30, 60), z=(6, 45), c="#DCE6FF"):
    masse("etoiles", [((rnd.uniform(-45, 45), rnd.uniform(*y), rnd.uniform(*z)), [rnd.choice((.06, .08, .1, .17))] * 3, (.7, .7, 0)) for _ in range(n)], lueur("etoile", c, 5), 0)


GLYPHES = ([(0, 0, 1.1, 0), (.22, .22, .6, .8), (.22, -.12, .6, -.8)], [(-.2, 0, .95, .45), (.2, 0, .95, -.45), (0, -.42, .3, 1.57)], [(0, .1, .8, 0), (-.24, .3, .55, -.8), (.24, .3, .55, .8), (0, -.42, .16, 0)],
           [(-.18, .2, .6, .8), (.18, .2, .6, -.8), (-.18, -.2, .6, -.8), (.18, -.2, .6, .8)], [(-.25, 0, 1, 0), (.02, .1, .75, .8), (.28, -.18, .55, 0)], [(0, 0, 1.1, .5), (.05, .28, .5, -1), (-.05, -.28, .5, -1)], [(0, .32, .5, .8), (.0, -.05, .55, -.8), (0, -.4, .5, .8)])


def glyphe(i, p, s, axe):
    """rune originale (traits inclinés) posée sur un plan : axe 'x' (mur latéral), 'y' (mur de face), 'z' (sol)"""
    R = []
    for u, v, h, a in GLYPHES[i % len(GLYPHES)]:
        u, v, h, e = u * s, v * s, h * s, .1 * s
        R.append(((p[0], p[1] + u, p[2] + v), (.03, e, h), (-a, 0, 0)) if axe == "x" else ((p[0] + u, p[1], p[2] + v), (e, .03, h), (0, a, 0)) if axe == "y" else ((p[0] + u, p[1] + v, p[2]), (e, h, .02), (0, 0, -a)))
    return R


# ------------------------------------------------------------------ DONJON
def donjon(o, anim):
    rnd = random.Random(21)
    U = rnd.uniform
    casse = {(c[0], c[1]) for c in o.get("casse", [])}
    st = roche("statue", "#6A6878", "#4C6A46", .55)
    pi = roche("ornement", "#625E6E", "#456040", .5)
    fer = mat("fer_vieux", "#3A302C", .45, .85, bump=.6, scale=18, vary=.3)
    bronze = mat("bronze", "#A9763A", .38, .95, bump=.5, scale=14, vary=.25)
    bois = mat("bois", "#5E3E28", .8, bump=.9, scale=16, vary=.35)
    os_ = mat("os", "#D9CDB2", .7, bump=.4, scale=14, vary=.15)
    rune, feu = lueur("rune", o.get("runes", "#2FE8D4"), 5), lueur("flamme_b", "#FFB04A", 14)
    P, FE, BR, BO, OS, RU, ST, FL, CI = [], [], [], [], [], [], [], [], []
    # colonnes : pilastres d'angle, cerclages rivetés, consoles sculptées, runes
    for y in (-7, -3.2, .6, 4.4, 8.2):
        for s in (1, -1):
            x = s * 4.3
            for a in range(8):
                q = a * math.pi / 4
                P.append(((x + math.cos(q) * .74, y + math.sin(q) * .74, 6.02), (.24, .24, .42), (0, 0, q)))
                P.append(((x + math.cos(q) * .82, y + math.sin(q) * .82, .72), (.2, .2, .26), (0, 0, q)))
            if (s, y) in casse:
                continue
            for dx in (1, -1):
                for dy in (1, -1):
                    P.append(((x + dx * .47, y + dy * .47, 3.4), (.2, .2, 4.9)))
            for z in (1.55, 4.9):
                BR += [((x, y, z), (1.2, 1.2, .16))] + [((x + math.cos(q) * .61, y + math.sin(q) * .61, z), (.1, .1, .1), (0, 0, q)) for q in [k * math.pi / 2 for k in range(4)]]
                BR += [((x + dx * .61, y + d, z), (.06, .08, .08)) for dx in (1, -1) for d in (-.4, -.2, .2, .4)] + [((x + d, y + dx * .61, z), (.08, .06, .08)) for dx in (1, -1) for d in (-.4, -.2, .2, .4)]
            for k, z in enumerate((2.2, 3.0, 3.8)):
                RU += glyphe(k + int(y * 3) + (s > 0), (x - s * .5, y, z), .3, "x") + glyphe(k + 2 + int(y), (x, y - .5, z), .3, "y")
    # arches : clé sculptée + dents
    for y in (-7, -3.2, .6, 4.4, 8.2):
        P += [((0, y - .1, 9.45), (.8, 1.1, 1.3)), ((0, y - .72, 9.4), (.5, .16, .7))]
        RU += glyphe(int(y) + 3, (0, y - .82, 9.4), .34, "y")
        for k in range(1, 12):
            a = math.pi * k / 12
            P.append(((math.cos(a) * 3.52, y - .3, 6.9 + math.sin(a) * 1.95), (.16, .2, .3), (0, -a, 0)))
    # murs : corniches, niches avec gardiens de pierre, meurtrières
    for s in (1, -1):
        P += [((s * 5.85, k * .8 - 11, z), (.34, .74, .24)) for k in range(29) for z in (6.9, .5)] + [((s * 5.75, k * .8 - 11, 7.2), (.24, .3, .34)) for k in range(29)]
        for y in (-5.1, 2.5):
            x = s * 5.35
            P += [((x, y, .35), (1.25, 1.5, .7)), ((x, y, .78), (1.05, 1.25, .2))] + [((s * 5.8, y + d, 3.2), (.5, .24, 5)) for d in (.95, -.95)] + [((s * 5.75, y + math.cos(a) * .95, 5.7 + math.sin(a) * .8), (.5, .3, .42), (a - math.pi / 2, 0, 0)) for a in [math.pi * k / 6 for k in range(7)]]
            ST += [((x, y + d * .27, 1.45), (.42, .4, 1.2)) for d in (1, -1)] + [((x, y + d * .27, 1.0), (.56, .44, .26)) for d in (1, -1)]
            ST += [((x, y, 2.75), (.6, 1.05, 1.4)), ((x - s * .08, y, 2.95), (.62, .7, .7)), ((x, y, 2.05), (.64, 1.1, .22)), ((x, y, 4.0), (.62, .64, .7)), ((x, y, 4.42), (.7, .72, .16)), ((x, y, 4.7), (.5, .12, .5)), ((x - s * .3, y, 3.92), (.08, .12, .5))]
            ST += [((x, y + d * .72, 3.32), (.7, .5, .42)) for d in (1, -1)] + [((x - s * .12, y + d * .66, 2.7), (.32, .3, .95), (d * .25, 0, 0)) for d in (1, -1)] + [((x - s * .34, y + d * .2, 2.28), (.3, .34, .28)) for d in (1, -1)]
            FE += [((x - s * .46, y, 1.55), (.1, .3, 1.7)), ((x - s * .46, y, 2.44), (.16, .86, .14)), ((x - s * .46, y, 2.7), (.12, .14, .4))]
            RU += [((x - s * .32, y + d * .15, 4.02), (.03, .14, .07)) for d in (1, -1)] + [((x - s * .52, y, 1.55), (.02, .07, 1.3))]
        for y in (-8.9, -1.3, 6.3):
            RU += [((s * 5.99, y, 8.1), (.05, .16, 1.1))]
    # cages suspendues : le Portier enferme
    for i, (x, y, z, r) in enumerate(((-3.15, 1.9, 5.0, .2), (3.2, -1.5, 5.6, -.15), (3.05, 6.2, 4.7, .3), (-3.2, -5.3, 5.8, .1), (-2.9, 7.6, 6.1, -.3))):
        for k in range(12):
            a = k * math.pi / 6
            FE.append(((x + math.cos(a) * .5, y + math.sin(a) * .5, z), (.055, .055, 1.35), (0, 0, a)))
            FE.append(((x + math.cos(a) * .26, y + math.sin(a) * .26, z + .86), (.05, .05, .62), (0, -.9 * math.cos(a), 0) if abs(math.cos(a)) > .5 else (.9 * math.sin(a), 0, 0)))
            for q in (-.62, 0, .62):
                FE.append(((x + math.cos(a) * .52, y + math.sin(a) * .52, z + q), (.07, .3, .09), (0, 0, a)))
        FE += [((x, y, z - .7), (.95, .95, .09), (0, 0, r)), ((x, y, z + 1.1), (.24, .24, .2))] + [((x, y, z + 1.25 + k * .15), (.08 if k % 2 else .03, .03 if k % 2 else .08, .17)) for k in range(int((9.4 - z) / .15) - 5)]
        OS += [((x + U(-.25, .25), y + U(-.25, .25), z - .6), (.09, .4, .09), (0, 0, U(0, 3))) for _ in range(4)]
        if i % 2 == 0:
            FL += [((x, y, z - .1), (.16, .16, .24), (.5, .5, 0))]
    # sol : grand cercle gravé, runes, rigole de bronze, fissures
    for R, w in ((2.75, .07), (2.45, .035), (1.5, .05)):
        for k in range(72):
            a = k * math.pi / 36
            if rnd.random() > .1:
                BR.append(((math.cos(a) * R, 1 + math.sin(a) * R, .005), (w, R * .089, .025), (0, 0, a)))
    for k in range(16):
        a = k * math.pi / 8
        if k % 5:
            RU += glyphe(k, (math.cos(a) * 2.1, 1 + math.sin(a) * 2.1, .012), .3, "z")
    BR += [((s * 3.05, k * .82 - 11, .006), (.12, .7, .03)) for s in (1, -1) for k in range(28) if rnd.random() > .15]
    # objets : tonneaux, caisses, coffres, armes, ossements, bougies, livres
    for x, y in ((-5.2, -1.7), (-5.35, -.85), (5.3, 6.0), (5.2, -1.0), (-5.2, 6.7)):
        for k in range(12):
            a = k * math.pi / 6
            BO.append(((x + math.cos(a) * .4, y + math.sin(a) * .4, .62), (.09, .22, 1.2), (0, 0, a)))
            FE += [((x + math.cos(a) * .445, y + math.sin(a) * .445, z), (.04, .25, .09), (0, 0, a)) for z in (.25, .98)]
        BO.append(((x, y, 1.16), (.7, .7, .06)))
    for x, y, z, t, r in ((5.25, -.05, .4, .8, .2), (5.35, .05, 1.1, .6, -.3), (-5.2, .9, .42, .84, -.15), (-5.3, 5.6, .4, .8, .3), (5.2, 7.2, .45, .9, .1), (-3.4, -8.6, .4, .8, .4)):
        BO += [((x, y, z), (t * .92, t * .92, t * .92), (0, 0, r))] + [((x + (math.cos(r) * a - math.sin(r) * b) * t * .46, y + (math.sin(r) * a + math.cos(r) * b) * t * .46, z), (.12, .12, t), (0, 0, r)) for a in (1, -1) for b in (1, -1)]
        BO += [((x, y, z + q * t * .45), (t, t, .1), (0, 0, r)) for q in (1, -1)]
    for x, y, r in ((3.35, 2.4, .5), (-3.4, 3.1, 1.1), (3.4, -5.0, -.4)):
        BO += [((x, y, .28), (.95, .6, .5), (0, 0, r)), ((x, y, .6), (.95, .62, .22), (-.0, 0, r))]
        BR += [((x + math.cos(r) * d, y + math.sin(r) * d, .4), (.09, .66, .74), (0, 0, r)) for d in (-.36, 0, .36)] + [((x + U(-.5, .5), y + U(-.6, .6), .05), (.1, .1, .03), (U(-.3, .3), 0, U(0, 3))) for _ in range(26)]
    for _ in range(16):                                                     # épées et lances abandonnées
        s, y = rnd.choice((1, -1)), U(-8, 8.5)
        x, i, r = s * U(2.75, 3.7), U(-.35, .35), U(0, 3)
        FE += [((x, y, .62), (.05, .15, 1.2), (i, i * .6, r)), ((x - .0, y, 1.2), (.09, .5, .09), (i, i * .6, r))]
        BO.append(((x + i * .1, y - i * .3, 1.42), (.07, .07, .36), (i, i * .6, r)))
    for _ in range(9):                                                      # crânes et os
        s, y = rnd.choice((1, -1)), U(-7, 8)
        x, r = s * U(2.7, 5.2), U(-1, 1)
        OS += [((x, y, .2), (.32, .3, .28), (0, 0, r)), ((x, y - .05, .07), (.22, .24, .12), (0, 0, r))] + [((x + U(-.5, .5), y + U(-.5, .5), .06), (.08, U(.25, .5), .08), (0, 0, U(0, 3))) for _ in range(5)]
        FE += [((x + d * math.cos(r) + .15 * math.sin(r), y + d * math.sin(r) - .15 * math.cos(r), .22), (.08, .03, .09), (0, 0, r)) for d in (.08, -.08)]
    for bx, by in ((-3.35, -2.3), (3.35, -4.1), (-3.3, .1), (3.3, 1.2), (-3.3, 5.3), (3.35, 5.4), (-2.9, 8.7), (2.9, 8.7), (-3.4, -6.0), (3.4, -7.8)):
        for _ in range(9):
            x, y, h = bx + U(-.32, .32), by + U(-.32, .32), U(.1, .5)
            CI.append(((x, y, h / 2), (.12, .12, h), (0, 0, U(0, 1))))
            CI.append(((x, y, .02), (.22, .2, .03), (0, 0, U(0, 1))))
            FL.append(((x, y, h + .07), (.045, .045, .12), (0, 0, .7)))
    # éboulis, dalles soulevées, cailloux
    G = [((s * abs(rnd.gauss(4.6, 1.0)), U(-9, 9.5), .05), (U(.05, .22), U(.05, .22), U(.05, .18)), (U(0, 3), U(0, 3), U(0, 3))) for s in (1, -1) for _ in range(330)] + [((U(-2.6, 2.6), U(-9, 9), .015), [U(.03, .08)] * 3, (U(0, 3), U(0, 3), 0)) for _ in range(170)]
    G += [((s * U(3, 3.6), U(-8, 9), .06), (U(.5, .9), U(.5, .9), .16), (U(-.2, .2), U(-.2, .2), U(0, 2))) for s in (1, -1) for _ in range(9)]
    # fond : statues-colonnes autour du portail + frise
    for s in (1, -1):
        P += [((s * (4.05 + k * .02), 9.85, .6 + k * .62), (.62 - (k % 3 == 0) * -.16, .7, .58)) for k in range(12)]
        FL += [((s * 4.05, 9.4, 4.0), (.16, .1, .3))]
    for k in range(25):
        a = math.pi * k / 24
        P.append(((math.cos(a) * 3.72, 10.05, 3.7 + math.sin(a) * 3.72), (.36, .5, .44), (0, -a, 0)))
        if k % 3 == 1:
            RU += [((math.cos(a) * 4.2, 9.98, 3.7 + math.sin(a) * 4.2), (.26, .06, .08), (0, -a, 0))]
    # ruines lointaines et ciel
    T, TF = [], []
    for x, y, h, w in ((-9, 24, 19, 3), (-4.6, 30, 24, 2.6), (6.5, 26, 21, 3), (12, 32, 27, 4), (-15, 34, 28, 4), (1.5, 38, 29, 3)):
        T += [((x, y, h / 2), (w, w, h)), ((x, y, h), (w * 1.3, w * 1.3, .8))] + [((x + math.cos(a) * w * .56, y + math.sin(a) * w * .56, h + .8), (.5, .5, 1.1)) for a in [k * math.pi / 4 for k in range(8)]]
        TF += [((x + U(-.3, .3) * w, y - w * .51, U(.55, .95) * h), (.28, .06, .7)) for _ in range(6)]
    masse("tours", T, mat("tour", "#262C48", .9, bump=.5, scale=3, vary=.2), .04)
    masse("tours_f", TF, lueur("tour_f", "#FFB765", 3), 0)
    ciel(rnd)
    ball("lune", (-7.5, 52, 34), (7, .4, 7), lueur("lune", "#C9D8FF", 2.2))
    # lierre qui descend des arches et des murs
    V = []
    for _ in range(46):
        s = rnd.choice((1, -1))
        x, y, z = (s * 5.85, U(-9, 9), U(6, 8.6)) if rnd.random() < .5 else (s * U(3.6, 4.6), rnd.choice((-7, -3.2, .6, 4.4, 8.2)) - .5, U(6.2, 7))
        for k in range(int(U(8, 26))):
            V.append(((x + math.sin(k * .7) * .08 + U(-.06, .06), y + U(-.1, .1), z - k * .13), (U(.08, .17), U(.08, .17), .035), (U(-.9, .9), U(-.9, .9), U(0, 3))))
    for _ in range(420):
        s = rnd.choice((1, -1))
        V.append(((s * U(2.9, 5.8), U(-9, 9.5), .06), (.035, .035, U(.1, .28)), (U(-.4, .4), U(-.4, .4), 0)))
    masse("lierre", V, mat("lierre", "#4F7A3E", .75, vary=.35, bump=.2), 0)
    for n, it, m, b in (("ornements", P, pi, .03), ("statues", ST, st, .04), ("ferraille", FE, fer, .012), ("bronzes", BR, bronze, .01), ("bois", BO, bois, .015), ("os", OS, os_, .03), ("runes", RU, rune, 0), ("feux", FL, feu, 0), ("cire", CI, mat("cire", "#E9DCC0", .5), .015), ("eboulis", G, pi, .012)):
        masse(n, it, m, b)
    rayon([((-1.5, 1, 11), (-3.4, 4.5, 0), 1.3), ((1.8, 4, 11), (2.6, 7.5, 0), 1.0), ((.5, -4, 11), (3.0, -1.5, 0), .9)], "#8FB4FF", .045)
    for x, y in ((-3.3, -2.3), (3.3, 1.2), (-3.3, 5.3)):
        light("POINT", (x, y, .8), 45, "#FFA850", .2)
    light("POINT", (-3.15, 1.9, 5), 50, "#FFB868", .2)


# ------------------------------------------------------------------ VILLE
def ville(o, anim):
    rnd = random.Random(33)
    U = rnd.uniform
    fer = mat("fer_n", "#2B2E38", .4, .8, bump=.3, vary=.2)
    beton, bois = mat("beton", "#8A8782", .8, bump=.6, scale=9, vary=.2), mat("bois", "#7A5232", .7, bump=.6, scale=14, vary=.3)
    vert = mat("plante", "#4E8A46", .75, bump=.3, vary=.4)
    F, B, W, V, N, A, C = [], [], [], [], [], [], []
    X = 7.25                                                                # plan des façades
    for s in (1, -1):
        for y in range(-12, 27, 3):
            for z in (5.2, 8.6, 12.0):                                      # balcons fleuris / escaliers de secours / climatiseurs
                k = rnd.random()
                yy = y + U(-.4, .4)
                if k < .38:
                    B.append(((s * (X - .4), yy, z - .9), (1.0, 2.0, .14)))
                    F += [((s * (X - .86), yy + d * .2 - .9, z - .5), (.045, .045, .72)) for d in range(10)] + [((s * (X - .86), yy, z - .14), (.08, 2.0, .07))] + [((s * (X - .4), yy + d, z - .14), (.95, .07, .07)) for d in (.97, -.97)]
                    W += [((s * (X - .7), yy + d, z - .68), (.3, .6, .26)) for d in (-.55, .4)]
                    V += [((s * (X - .72) + U(-.18, .18), yy + rnd.choice((-.55, .4)) + U(-.3, .3), z - .4 + U(-.12, .3)), [U(.1, .24)] * 3, (U(0, 1), U(0, 1), 0)) for _ in range(18)]
                elif k < .62:
                    B.append(((s * (X - .2), yy, z - .55), (.55, .9, .6)))
                    F += [((s * (X - .49), yy + d * .11 - .33, z - .55), (.03, .05, .48)) for d in range(7)]
                elif k < .85:
                    F += [((s * (X - .5), yy, z - 1), (1.05, 2.4, .07)), ((s * (X - 1.0), yy, z - .45), (.06, 2.4, .06)), ((s * (X - 1.0), yy, z - .7), (.05, 2.4, .05))] + [((s * (X - 1.0), yy + d, z - .7), (.06, .06, .62)) for d in (-1.15, -.4, .4, 1.15)]
                    F += [((s * (X - .72), yy - 1.1 + i * .22, z - 1 + i * .31), (.5, .22, .05)) for i in range(10)] + [((s * (X - q), yy, z + .42), (.05, .08, 3.7), (.617, 0, 0)) for q in (.47, .97)]
        # tuyaux, gouttières, corniches denses
        F += [((s * (X - .08), y, 7), (.14, .14, 13)) for y in range(-11, 27, 5)]
        # rez-de-chaussée : étals, jardinières, bancs, poubelles, bornes
        for y in range(-11, 26, 4):
            W += [((s * 5.6, y + 1.2, .5), (.8, .8, .6))]
            F += [((s * 5.6, y + 1.2, .84), (.9, .9, .1))]
            bois_h = U(1.6, 2.2)
            C.append(((s * 5.6, y + 1.2, .8 + bois_h / 2), (.18, .18, bois_h)))
            V += [((s * 5.6 + U(-.75, .75), y + 1.2 + U(-.75, .75), 1.2 + bois_h + U(-.45, .7)), [U(.25, .6)] * 3, (U(0, 1), U(0, 1), U(0, 1))) for _ in range(26)]
            if y % 3 == 0:
                C += [((s * 5.75, y - .6, z), (.12 if z > .8 else .16, 1.7, .1)) for z in (.62, .95, 1.15)] + [((s * (5.55 - d), y - .6, .62), (.13, 1.7, .07)) for d in (0, .17, .34)]
                F += [((s * 5.55, y - .6 + d, .4), (.5, .08, .4)) for d in (-.7, .7)]
            else:
                F += [((s * 5.0, y - .7, .62), (.5, .5, .85)), ((s * 5.0, y - .7, 1.08), (.58, .58, .1))]
                A += [((s * 5.0 + U(-.5, .5), y - .7 + U(-.5, .5), .25), (.18, .22, .02), (U(-.3, .3), U(-.3, .3), U(0, 3))) for _ in range(4)]
        for y in range(-13, 27, 2):
            F.append(((s * 4.62, y, .5), (.13, .13, .6)))
        N += [((s * 4.62, y, .82), (.15, .15, .05)) for y in range(-13, 27, 2)]
    # vitrines : étagères et marchandises
    PR = {i: [] for i in range(5)}
    for s in (1, -1):
        for y in range(-12, 26):
            C += [((s * 7.15, y, z), (.24, .98, .05)) for z in (.8, 1.5, 2.15)]
            for z in (.83, 1.53):
                for d in range(5):
                    h = U(.14, .42)
                    PR[rnd.randrange(5)].append(((s * 7.12, y - .4 + d * .2, z + h / 2), (.15, .14, h)))
    for i, c in enumerate(("#D8453E", "#F0B43A", "#3E8ED0", "#F2EDE0", "#48A56A")):
        masse("produits", PR[i], mat("prod%d" % i, c, .5), .01)
    # enseignes verticales au néon (noms inventés)
    for i, (s, y, tx, c, z) in enumerate(((1, -3.4, "GUILDE", "#FFB52E", 5.4), (-1, -1.4, "RAMEN", "#FF4F6D", 5.0), (1, 3.4, "ARMES", "#38E1C8", 5.8), (-1, 5.2, "HÔTEL", "#7C8BFF", 6.2), (1, 9.6, "CAFÉ", "#FF8A3C", 5.2), (-1, 11.6, "POTIONS", "#C46BFF", 6.4), (-1, -7.6, "CHASSE", "#38E1C8", 5.2), (1, -8.6, "24 / 7", "#FF4F6D", 5.2))):
        n, m = len(tx), lueur("neon_t%d" % i, c, 7)
        h = n * .56 + .4
        F.append(((s * 6.35, y, z), (1.0, .22, h)))
        F.append(((s * 6.95, y, z + h * .3), (.5, .1, .1)))
        for k, ch in enumerate(tx):
            texte(ch, (s * 6.35, y - .13, z + (n - 1) * .28 - k * .56), (math.pi / 2, 0, 0), .56, m, .02)
        masse("cadre_neon", [((s * 6.35 + d * .5, y - .12, z), (.05, .05, h)) for d in (1, -1)] + [((s * 6.35, y - .12, z + d * h / 2), (1.0, .05, .05)) for d in (1, -1)], m, 0)
    # câbles, guirlandes, feux tricolores, lanternes
    L = []
    for y, z in ((-8, 7.4), (-4.5, 8.6), (-.5, 7.2), (4, 8.8), (8, 7.6), (15, 9)):
        for q in (0, .35):
            pts = [(-7.2 + k * .6, y + q + (k - 12) * .05, z + q - 1.3 * (1 - ((k - 12) / 12) ** 2)) for k in range(25)]
            for (x0, y0, z0), (x1, y1, z1) in zip(pts, pts[1:]):
                F.append((((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), (.63, .035, .035), (0, -math.atan2(z1 - z0, x1 - x0), 0)))
            if q == 0:
                for k in range(2, 24, 3):
                    L.append(((pts[k][0], pts[k][1], pts[k][2] - .2), (.2, .2, .27)))
    masse("lanternes", L, lueur("lanterne", "#FFA24A", 5), .05, 2)
    for s, y in ((1, -4.2), (-1, 7.6)):
        F += [((s * 4.55, y, 2.4), (.14, .14, 4.6)), ((s * 3.6, y, 4.6), (2.0, .1, .1)), ((s * 2.75, y, 4.2), (.4, .3, 1.05))]
        for k, c in enumerate(("#FF3B30", "#5A3A10", "#103A20")):
            masse("feu_t", [((s * 2.75, y - .16, 4.52 - k * .32), (.22, .05, .22))], lueur("ft%d" % k, c, 9 if k == 0 else .5), .03)
    # chaussée : passages piétons, plaques, flaques, fissures, débris
    masse("passage", [((i * .85 - 3.4, y, .012), (.5, 2.2, .012)) for i in range(9) for y in (-6.6, 5.2)], mat("blanc", "#C9C7BC", .7, bump=.5, scale=20, vary=.2), 0)
    F += [((x, y, .012), (.8, .8, .025), (0, 0, .3)) for x, y in ((1.6, -3), (-1.9, 1.2), (2.2, 8.3))]
    masse("flaques", [((U(-3.8, 3.8), U(-10, 14), .008), (U(.5, 1.7), U(.4, 1.5), .004), (0, 0, U(0, 3))) for _ in range(26)], mat("flaque", "#0C1220", .03, .4), 0)
    fi = []
    for _ in range(16):
        x, y, a = U(-3, 3), U(-6, 15), U(0, 6)
        for _ in range(9):
            a += U(-.7, .7)
            fi.append(((x, y, .009), (.42, .045, .01), (0, 0, a)))
            x, y = x + math.cos(a) * .38, y + math.sin(a) * .38
    masse("fissures", fi, mat("fissure", "#0A0B10", .9), 0)
    masse("papiers", A + [((U(-4, 4), U(-9, 14), .03), (.16, .22, .01), (U(-.4, .4), U(-.4, .4), U(0, 3))) for _ in range(24)], mat("papier", "#C9C2AE", .8), 0)
    masse("gravillons", [((U(-4.2, 4.2), U(-10, 16), .03), [U(.02, .07)] * 3, (U(0, 3), U(0, 3), 0)) for _ in range(300)], beton, .008)
    # le Seuil a soulevé la rue
    masse("souleve", [((math.cos(a) * r, 11.2 + math.sin(a) * r * .5, U(.1, .5)), (U(.5, 1.3), U(.5, 1.2), .3), (U(-.6, .6), U(-.6, .6), a)) for a, r in ((U(0, 6.28), U(2.4, 4.6)) for _ in range(46))], roche("bitume_c", "#3A3D48"), .03)
    # toits et ligne d'horizon
    T, TF, TB = [], [], []
    for _ in range(60):
        x, y, h = U(-34, 34), U(30, 62), U(14, 38)
        w = U(3, 6)
        if abs(x) < 4.5 and y < 44:
            continue
        T += [((x, y, h / 2), (w, w, h)), ((x, y, h + .6), (w * .5, w * .5, 1.2)), ((x, y, h + 2.6), (.12, .12, 3.4))]
        TB.append(((x, y, h + 4.4), (.3, .3, .3)))
        TF += [((x + (i + .5) * w / 5 - w / 2, y - w / 2 - .02, 2 + j * 1.3), (.5, .05, .75)) for i in range(5) for j in range(int(h / 1.3) - 1) if rnd.random() < .4]
    masse("horizon", T, mat("horizon", "#28304E", .8), .03)
    masse("horizon_f", TF, lueur("horizon_f", "#FFCB86", 1.8), 0)
    masse("horizon_b", TB, lueur("balise", "#FF3B30", 8), 0)
    ciel(rnd, 200, (60, 80), (14, 60))
    for n, it, m, b in (("fers", F, fer, .012), ("betons", B, beton, .02), ("bacs", W, mat("bac", "#7A4A3A", .8, bump=.5, vary=.3), .03), ("bois_v", C, bois, .015), ("verdure", V, vert, .03), ("bornes", N, lueur("borne", "#FFD08A", 6), 0)):
        masse(n, it, m, b)


# ------------------------------------------------------------------ CÉRÉMONIE
def ceremonie(o, anim):
    rnd = random.Random(12)
    U = rnd.uniform
    or_ = mat("or_d", "#D9A441", .25, 1., bump=.15, scale=20)
    bois = mat("noyer", "#4A2A1E", .4, bump=.5, scale=14, vary=.25)
    marbre = mat("statuaire", "#D8D0C4", .35, bump=.3, scale=5, vary=.08)
    O, B, M, FL, CI, LU = [], [], [], [], [], []
    LV = {i: [] for i in range(6)}
    # bibliothèques du Registre le long des murs latéraux, entre les vitraux et le sol
    for s in (1, -1):
        for y in (-10.2, -5.75, -1.25, 3.25, 7.4):
            x = s * 7.62
            B += [((x, y + d, 1.35), (.72, .12, 2.5)) for d in (-1.6, -.55, .55, 1.6)] + [((x, y, z), (.74, 3.3, .09)) for z in (.12, .72, 1.32, 1.92, 2.56)] + [((x, y, 2.68), (.86, 3.5, .14))]
            O += [((x - s * .4, y, 2.68), (.05, 3.5, .06)), ((x - s * .4, y, .12), (.05, 3.4, .05))]
            for z in (.17, .77, 1.37, 1.97):
                q = -1.5
                while q < 1.5:
                    w, h = U(.07, .15), U(.32, .48)
                    if min(abs(q - d) for d in (-.55, .55)) > .1:
                        LV[rnd.randrange(6)].append(((x - s * .12, y + q, z + h / 2), (.46, w * .92, h), (U(-.07, .07), 0, 0)))
                        if rnd.random() < .5:
                            O.append(((x - s * .355, y + q, z + h * .72), (.012, w * .8, .03)))
                    q += w
            # vitraux : meneaux, arc brisé, rosace
        for y in range(4):
            yy = y * 4.5 - 5.75
            O += [((s * 7.93, yy + d, 4.8), (.1, .07, 4.7)) for d in (-.92, -.3, .3, .92)] + [((s * 7.93, yy, z), (.1, 1.9, .06)) for z in (2.42, 3.2, 4.0, 4.8, 5.6, 6.4, 7.2)]
            O += [((s * 7.93, yy + d * (.92 - k * .23), 7.3 + k * .26), (.12, .3, .1), (d * -.85, 0, 0)) for d in (1, -1) for k in range(4)]
    for i, c in enumerate(("#7A2430", "#274B78", "#2F6148", "#B58A3C", "#5A3A6E", "#D6C7A4")):
        masse("livres", LV[i], mat("livre%d" % i, c, .6, bump=.2), .008)
    # colonnes : cannelures, chapiteaux à volutes, guirlandes
    for y in (-8, -3.5, 1, 5.5):
        for s in (1, -1):
            x = s * 6
            for d in (-.3, 0, .3):
                O += [((x - s * .47, y + d, 4.2), (.035, .05, 6.4)), ((x + d, y - .47, 4.2), (.05, .035, 6.4))]
            for k in range(8):
                a = k * math.pi / 4
                O += [((x + math.cos(a) * .72, y + math.sin(a) * .72, 7.45), (.2, .26, .3), (0, 0, a)), ((x + math.cos(a) * .8, y + math.sin(a) * .8, 7.2), (.12, .16, .2), (0, 0, a))]
            O += [((x - s * .6, y, 3.4), (.2, .16, .5)), ((x - s * .75, y, 3.68), (.14, .62, .07))]
            CI += [((x - s * .75, y + d, 3.82), (.09, .09, .22)) for d in (-.25, 0, .25)]
            FL += [((x - s * .75, y + d, 4.0), (.05, .05, .13)) for d in (-.25, 0, .25)]
            # bannières de rang
    BA = {"#7A1626": (-5.75, 3.25), "#1F3F77": (-1.25,)}
    # plafond à caissons
    for i in range(9):
        for j in range(17):
            x, y = i * 1.8 - 7.2, j * 1.7 - 13
            O += [((x, y, 9.86), (.34, .34, .1)), ((x, y, 9.8), (.16, .16, .1))]
            B += [((x + .9, y, 9.8), (.14, 1.6, .22)), ((x, y + .85, 9.8), (1.7, .14, .22))]
    # médaillon du sol + marqueterie
    for R, w in ((2.6, .1), (2.3, .04), (1.1, .06)):
        O += [((math.cos(a) * R, -2.8 + math.sin(a) * R, .026), (w, R * .1, .012), (0, 0, a)) for a in [k * math.pi / 32 for k in range(64)]]
    O += [((math.cos(a) * 1.7, -2.8 + math.sin(a) * 1.7, .026), (1.0 if k % 2 else .7, .07, .012), (0, 0, a)) for k, a in enumerate(q * math.pi / 8 for q in range(16))]
    # allée : candélabres, cordons, vases fleuris
    V, R_ = [], []
    for y in (-10.5, -7.4, -4.3, -1.2):
        for s in (1, -1):
            x = s * 1.95
            O += [((x, y, .1), (.5, .5, .12)), ((x, y, .22), (.34, .34, .12)), ((x, y, 1.1), (.09, .09, 1.8)), ((x, y, .95), (.18, .18, .16)), ((x, y, 1.95), (.75, .09, .08)), ((x, y, 1.95), (.09, .75, .08))]
            for dx, dy, h in ((0, 0, .2), (.34, 0, .08), (-.34, 0, .08), (0, .34, .08), (0, -.34, .08)):
                CI.append(((x + dx, y + dy, 2.08 + h), (.1, .1, .26)))
                FL.append(((x + dx, y + dy, 2.28 + h), (.055, .055, .14)))
            if y > -10:
                R_ += [((x, y - 3.1 * (k + .5) / 12, 1.15 - .42 * math.sin(math.pi * (k + .5) / 12)), (.09, .28, .09), (-.42 * math.cos(math.pi * (k + .5) / 12), 0, 0)) for k in range(12)]
    for s in (1, -1):
        for x, y in ((s * 3.3, 4.6), (s * 4.9, 8.2), (s * 2.9, 1.0)):
            z = .4 if y == 4.6 else 0
            M += [((x, y, z + .3), (.6, .6, .6)), ((x, y, z + .85), (.36, .36, .5)), ((x, y, z + 1.15), (.52, .52, .14))]
            V += [((x + U(-.38, .38), y + U(-.38, .38), z + 1.45 + U(-.15, .38)), [U(.09, .2)] * 3, (U(0, 1), U(0, 1), 0)) for _ in range(46)]
    masse("cordons", R_, mat("velours", "#8E1B2E", .9), .03, 2)
    masse("bouquets", V, mat("bouquet", "#EADFD0", .7, vary=.35, bump=.2), .03)
    # deux fondateurs de marbre encadrent le Registre
    for s in (1, -1):
        x, y = s * 2.75, 8.3
        M += [((x, y, .5), (1.3, 1.1, 1.0)), ((x, y, 1.05), (1.1, .95, .16)), ((x, y, 2.1), (.85, .6, 2.0)), ((x, y, 3.3), (1.0, .6, .9)), ((x, y, 4.12), (.6, .56, .62)), ((x, y, 4.5), (.72, .66, .2))] + [((x + d * .62, y - .06, 3.2), (.32, .4, 1.1), (0, d * -.12, 0)) for d in (1, -1)]
        M += [((x + d * .26 - .0, y - .32, 2.0), (.12, .1, 1.9)) for d in (-1, 0, 1)]
        O += [((x, y - .5, 2.9), (.62, .12, .46)), ((x, y - .33, 3.9 + .75), (.5, .08, .12)), ((x, y - .57, .55), (.7, .04, .3))]
        LU += [((x, y - .57, 2.9), (.4, .02, .05))]
    # lustres : pampilles et second anneau
    for y in (-7, 0, 6):
        for R, z, n in ((1.3, 8.0, 20), (.75, 8.75, 12)):
            for k in range(n):
                a = k * 2 * math.pi / n
                LU += [((math.cos(a) * R, y + math.sin(a) * R, z - q * .13), (.06, .06, .1), (0, .78, a)) for q in range(1 + (k % 3))]
                O.append(((math.cos(a) * R, y + math.sin(a) * R, z + .22), (.06, R * 6.3 / n, .07), (0, 0, a)))
        O += [((math.cos(a) * .65, y + math.sin(a) * .65, 8.5), (1.3, .05, .06), (0, .5, a)) for a in [k * math.pi / 3 for k in range(6)]] + [((0, y, 9.2), (.12, .12, 1.3))]
        FL += [((math.cos(a) * .75, y + math.sin(a) * .75, 9.1), (.06, .06, .16)) for a in [k * math.pi / 4 for k in range(8)]]
    # le Registre : engrenages, chiffres gravés autour de l'anneau
    for k in range(48):
        a = k * math.pi / 24
        O.append(((math.cos(a) * 2.72, 8.92, 5.4 + math.sin(a) * 2.72), (.16, .12, .14), (0, -a, 0)))
    for k in range(12):
        a = k * math.pi / 6 + .26
        LU += glyphe(k, (math.cos(a) * 1.56, 8.9, 5.4 + math.sin(a) * 1.56), .22, "y")
    # runes flottantes autour de la pierre
    e = empty("orbite", (0, 2.2, 1.7))
    ob = masse("runes_o", [((math.cos(a) * .95 + p[0], math.sin(a) * .95, p[2] + .12 * math.sin(a * 3)), d, r) for k, a in enumerate(q * math.pi / 4 for q in range(8)) for p, d, r in glyphe(k, (0, 0, 0), .2, "y")], lueur("rune_o", "#A8E2FF", 6), 0)
    ob.parent = e

    def tourne(t, f):
        e.rotation_euler.z = t * .8
        key(e, f, "rotation_euler")
    anim.append(tourne)
    rayon([((s * 7.7, y, 6.4), (s * 2.6, y - .8, 0), .95) for s in (1, -1) for y in (-5.75, -1.25, 3.25)], "#FFDFA8", .03)
    for n, it, m, b in (("ors", O, or_, .01), ("noyers", B, bois, .015), ("marbres", M, marbre, .05), ("bougies_c", CI, mat("cire_c", "#F2E6CC", .5), .01), ("flammes_c", FL, lueur("flamme_c", "#FFC870", 14), 0), ("eclats", LU, lueur("eclat", "#CFEAFF", 4), 0)):
        masse(n, it, m, b)


# ------------------------------------------------------------------ VIDE
def vide(o, anim):
    rnd = random.Random(9)
    U = rnd.uniform
    c = o.get("couleur", "#6F8FFF")
    ciel(rnd, 420, (16, 50), (1, 34))
    S = [((rnd.choice((1, -1)) * U(2.6, 9), U(2, 14), U(.6, 10)), (U(.1, .5), U(.1, .5), U(.3, 1.3)), (U(-.7, .7), U(-.7, .7), U(0, 3))) for _ in range(120)]
    masse("eclats", S, mat("eclat_v", "#34406C", .15, .3, bump=.3, scale=6, vary=.4), .03)
    R = []
    for r, n, w in ((5.6, 90, .1), (5.0, 80, .04), (3.9, 64, .06)):
        R += [((math.cos(a) * r, 11, 4.4 + math.sin(a) * r), (w, .06, r * 6.3 / n * .82), (0, -a, 0)) for a in [k * 2 * math.pi / n for k in range(n)] if rnd.random() > .08]
    for k in range(24):
        a = k * math.pi / 12
        R += glyphe(k, (math.cos(a) * 4.45, 11, 4.4 + math.sin(a) * 4.45), .5, "y")
    masse("cercle", R, lueur("cercle_v", c, 2.2), 0)
    masse("dalles", [((x * 1.5, y * 1.5 - 5, .004), (1.46, .02, .01)) for x in range(-8, 9) for y in range(14)] + [((x * 1.5 + .75, y * 1.5 - 4.25, .004), (.02, 1.46, .01)) for x in range(-8, 9) for y in range(14)], lueur("trame", c, .5), 0)


# ------------------------------------------------------------------ COLLINE
def colline(o, anim):
    rnd, nuit = random.Random(14), o.get("tombe")
    U = rnd.uniform
    P, B, FE = [], [], []
    # reliefs lointains, forêt, village
    for i, (y, h, c) in enumerate(((60, 15, "#27365E" if nuit else "#C98A62"), (46, 9, "#1F2D4C" if nuit else "#B5793F"), (34, 5, "#1A2A3A" if nuit else "#8F8A3E"))):
        masse("monts", [((k * 3.2 - 48, y + U(-2, 2), -2), (3.4, 3.4, (h * (.55 + .45 * math.sin(k * .55 + i * 2) + U(-.1, .25)) + 3) * 2)) for k in range(31)], mat("mont%d" % i, c, .95, bump=.4, scale=2, vary=.12), .15)
    F1, F2, TR = [], [], []
    for _ in range(46):
        x, y, h = U(-17, 17), U(13, 27), U(1.8, 3.6)
        if not nuit and -8 < x < 2 and y < 24:
            continue
        TR.append(((x, y, h / 2 - .3), (.34, .34, h)))
        for _ in range(7):
            rnd.choice((F1, F2)).append(((x + U(-.8, .8), y + U(-.6, .6), h + U(-.3, 1.3)), [U(.7, 1.4)] * 3, (0, 0, U(0, 1.5))))
    for i, F in enumerate((F1, F2)):
        masse("foret%d" % i, F, mat("foret%d" % i, (("#21402F", "#2C4F3C") if nuit else ("#D98B34", "#B9A03E"))[i], .85, bump=.6, scale=6, vary=.25), .08)
    masse("feuilles_arbre", [((3.4 + rnd.gauss(0, 1.5), 6 + rnd.gauss(0, 1.1), 5.1 + rnd.gauss(0, .8)), (U(.12, .3), U(.12, .3), .06), (U(-1, 1), U(-1, 1), U(0, 3))) for _ in range(900)], mat("petites_f", "#35573F" if nuit else "#F0B04A", .8, vary=.4, bump=.2), 0)
    masse("feuilles_sol", [((U(-6, 7), U(-4, 11), U(.06, .12)), (U(.08, .18), U(.08, .18), .015), (U(-.4, .4), U(-.4, .4), U(0, 3))) for _ in range(420)], mat("tombees", "#4A5B3A" if nuit else "#D9822E", .8, vary=.4, bump=.2), 0)
    ro = roche("rocher", "#6E7484" if nuit else "#A39A88", "#3C5A3C" if nuit else "#8CA04A", .6)
    masse("rochers", [((x, y, .1), (U(.2, .8), U(.2, .7), U(.2, .6)), (U(-.4, .4), U(-.4, .4), U(0, 3))) for x, y in ((rnd.choice((1, -1)) * U(2.2, 7), U(-2, 12)) for _ in range(42))] + [((U(-7, 7), U(-4, 12), .06), [U(.05, .16)] * 3, (U(0, 1), U(0, 1), 0)) for _ in range(160)], ro, .05)
    masse("chemin", [((.3 * math.sin(k * .5) - 1.9 + U(-.1, .1), 1.5 + k * .62, .05), (U(.6, .9), .5, .1), (0, 0, U(-.3, .3))) for k in range(26)], ro, .04)
    for i, c in enumerate(("#3A6244", "#2C4C38") if nuit else ("#A9C95A", "#7DA045")):
        masse("gazon%d" % i, [((x, y, U(.04, .09)), (.03, .02, U(.1, .26)), (U(-.5, .5), U(-.5, .5), U(0, 3))) for x, y in ((U(-5, 5), U(-5, 7)) for _ in range(3200)) if not (nuit and abs(x) < 1.25 and .6 < y < 2.4)], mat("gazon%d" % i, c, .85, vary=.3, bump=.1), 0)
    TR += [((x * 1.3 - 9, 9.44, 1.5), (.24, .24, .1)) for x in range(15)] + [((3.0, 5.7, .15), (1.0, .3, .3), (0, .3, .5)), ((3.9, 5.6, .15), (1.0, .3, .3), (0, -.3, -.6))]
    masse("troncs", TR, mat("tronc", "#4A3428", .9, bump=.9, scale=9, vary=.3), .03)
    if nuit:
        pi = roche("stele", "#8D93A6", "#4A6A4C", .6)
        for x, y in ((-2.6, 3.4), (2.6, 3.6), (-4.4, 5.0), (4.4, 5.6), (-3.4, 8), (0, 6), (2.0, 8.6), (-6.2, 7.6), (6.4, 7.6)):
            k = rnd.random()
            P += [((x, y, .1), (1.1, .7, .24))] + ([((x, y, .95), (.24, .22, 1.6)), ((x, y, 1.25), (.85, .2, .24))] if k < .45 else [((x, y, .75), (.8, .24, 1.2)), ((x, y, 1.42), (.6, .24, .22)), ((x, y - .14, .9), (.5, .03, .06)), ((x, y - .14, .75), (.4, .03, .05))])
        P += [((0, 1.5, -.02), (2.4, 1.6, .16)), ((-.72, 1.7, .55), (.18, .4, .9)), ((.72, 1.7, .55), (.18, .4, .9)), ((0, 1.7, 1.98), (.5, .3, .16))]
        masse("steles", P, pi, .035)
        FE = [((k * .3 - 9, 10.6, 1.0), (.06, .06, 2.0)) for k in range(61)] + [((k * .3 - 9, 10.6, 2.05), (.13, .05, .13), (0, .78, 0)) for k in range(61)] + [((0, 10.6, z), (18, .07, .07)) for z in (.4, 1.7)]
        FE += [((x, 2.4, 1.3), (.09, .09, 2.6)) for x in (-1.9, 2.3)] + [((x, 2.4, 2.75), (.42, .42, .08)) for x in (-1.9, 2.3)] + [((x, 2.4, 2.3), (.4, .4, .06)) for x in (-1.9, 2.3)] + [((x + a * .17, 2.4 + b * .17, 2.5), (.04, .04, .42)) for x in (-1.9, 2.3) for a in (1, -1) for b in (1, -1)]
        masse("grille", FE, mat("grille", "#1C212C", .4, .8), .01)
        masse("lampes", [((x, 2.4, 2.5), (.2, .2, .3)) for x in (-1.9, 2.3)], lueur("lampe_t", "#FFC06A", 9), .03)
        for x in (-1.9, 2.3):
            light("POINT", (x, 2.0, 2.5), 60, "#FFB65E", .2)
        bq = [((U(-.5, .5), .95 + U(-.12, .15), .3 + U(-.05, .16)), [U(.07, .13)] * 3, (U(0, 1), U(0, 1), 0)) for _ in range(60)]
        masse("fleurs_t", bq[:40], mat("fl_t", "#F2EEF8", .7), .02)
        masse("fleurs_t2", bq[40:], mat("fl_t2", "#F2B632", .7), .02)
        ciel(rnd, 300, (64, 80), (8, 55))
        ball("lune", (10, 70, 30), (9, .4, 9), lueur("lune", "#D6E2FF", 2.4))
    else:
        V, T, FN = [], [], []
        for x, y in ((-9.5, 19), (-7.4, 21), (-11.6, 22), (6.5, 20), (9, 18.5), (-5.6, 23.5)):
            V += [((x, y, .9), (1.7, 1.5, 2.2)), ((x + .5, y, 3.1), (.3, .3, 1))]
            T += [((x + d * .5, y, 2.35), (1.35, 1.8, .16), (0, d * .7, 0)) for d in (1, -1)]
            FN += [((x + d * .4, y - .77, 1.0), (.34, .04, .42)) for d in (1, -1)]
        masse("maisons", V, mat("crepi", "#EAD3AC", .8, bump=.4, vary=.1), .04)
        masse("toits", T, mat("tuile", "#A4482E", .8, bump=.6, vary=.2), .03)
        masse("fen_m", FN, lueur("fen_m", "#FFE09A", 3), 0)
        N = [((cx + U(-3, 3), 50 + U(-1, 1), cz + U(-.5, .7)), (U(2, 4), 1.5, U(.8, 1.7))) for cx, cz in ((-20, 21), (-6, 25), (9, 20), (22, 26), (2, 31)) for _ in range(7)]
        masse("nuages", N, lueur("nuage", "#FFD9A8", .75), .3, 3)
        # balançoire à l'arbre + panier et livre du souvenir
        B += [((2.0 + d * .32, 5.7, 2.2), (.04, .04, 2.6)) for d in (1, -1)] + [((2.0, 5.7, .9), (.85, .34, .08))]
        masse("balancoire", B, mat("corde", "#B98A52", .9), .01)


DETAILS = dict(donjon=donjon, ville=ville, ceremonie=ceremonie, vide=vide, colline=colline)

"""Décors générés par code. DECORS[nom](options) construit le décor, ses lumières, et renvoie une liste de fonctions (t, f) à animer."""
from base import *
from details import DETAILS, roche


def torche(x, y, z, sens, fer, anim, i):
    boxes("torche", [((x, y, z), (.12, .12, .55), (0, -sens * .35, 0)), ((x - sens * .2, y, z - .1), (.4, .08, .08))], fer, None, .02)
    e = empty("flamme", (x + sens * .1, y, z + .32))
    spikes("flamme", [((0, 0, 0), (0, 0, 1), .5, .13), ((.05, .03, 0), (.15, 0, 1), .34, .09), ((-.05, -.03, 0), (-.18, 0, 1), .3, .08)], mat("feu", "#FF7A18", emit=12), e, 6, 0)
    l = light("POINT", (x + sens * .35, y, z + .6), 130, "#FF8A3C", .15)

    def a(t, f):
        k = 1 + .12 * math.sin(t * 17 + i * 2) + .08 * math.sin(t * 29 + i)
        e.scale = (1, 1, k)
        key(e, f, "scale")
        l.data.energy = 130 * k
        l.data.keyframe_insert("energy", frame=f)
    anim.append(a)


def donjon(o):
    """Grande salle : dalles, deux rangées de colonnes, arches, chaînes, torches ; mur du fond percé pour un portail (centre 0, 10, 3.7)."""
    rnd, anim = random.Random(o.get("graine", 4)), []
    dalle = roche("dalle", "#4E5062", "#3F5A44", .42, .45, 1.5)
    pierre = roche("pierre", "#5A5666", "#4A6646", .4)
    sombre = roche("sombre", "#35334A", "#33503F", .5)
    fer = mat("fer", "#2A2320", .4, .9, bump=.4)
    boxes("fond_sol", [((0, 2, -.3), (18, 30, .3))], sombre, None, 0)
    boxes("sol", [((x + (.6 if j % 2 else 0), j * 1.2 - 11, -.1 + rnd.uniform(-.02, .0)), (1.15, 1.15, .2), (rnd.uniform(-.008, .008), rnd.uniform(-.008, .008), 0))
                  for j in range(19) for x in [i * 1.2 - 6.6 for i in range(12)]], dalle, None, .035)
    col, cha = [], []
    casse = {(c[0], c[1]): c[2] for c in o.get("casse", [])}                  # colonnes détruites : [[côté, y, instant], ...]
    vol = []
    for y in (-7, -3.2, .6, 4.4, 8.2):
        for s in (1, -1):
            x = s * 4.3
            col += [((x, y, .2), (1.5, 1.5, .4)), ((x, y, .5), (1.25, 1.25, .25)), ((x, y, 6.3), (1.3, 1.3, .3)), ((x, y, 6.65), (1.6, 1.6, .4))]
            fut = [((x + rnd.uniform(-.03, .03), y, .95 + k * .72), (.98, .98, .69), (0, 0, rnd.uniform(-.05, .05))) for k in range(8)]
            if (s, y) in casse:
                for c, d, _ in fut[:7]:
                    for q in (-.25, .25):
                        for q2 in (-.25, .25):
                            vol.append((boxes("bloc", [((0, 0, 0), (.48, .48, .66))], pierre, None, .05), Vector((c[0] + q, c[1] + q2, c[2])),
                                        Vector((rnd.uniform(-3.5, 1.5), rnd.uniform(1.5, 7), rnd.uniform(-.5, 4))), Vector((rnd.uniform(-5, 5), rnd.uniform(-5, 5), 2)), casse[(s, y)]))
            else:
                col += fut
            cha += [((s * 3.3 + rnd.uniform(-.01, .01), y + 1.6, 8 - k * .13), (.07 if k % 2 else .02, .02 if k % 2 else .07, .15)) for k in range(int(rnd.uniform(14, 28)))]
        n = 13                                                              # arche transversale
        for k in range(n):
            a = math.pi * k / (n - 1)
            col.append(((math.cos(a) * 4.2, y, 6.9 + math.sin(a) * 2.6), (.62, .8, 1.15), (0, -a, 0)))
    boxes("colonnes", col, pierre, None, .05)
    boxes("chaines", cha, mat("chaine", "#8A7660", .35, .9), None, .01, 1)
    mur = []
    for s in (1, -1):
        for j in range(12):
            for i in range(19):
                mur.append(((s * (6.3 + rnd.uniform(0, .12)), i * 1.25 - 11 + (.6 if j % 2 else 0), .35 + j * .75), (.6, 1.2, .71)))
    for j in range(15):
        for i in range(13):
            x, z = i * 1.05 - 6.3 + (.5 if j % 2 else 0), .35 + j * .72
            if math.hypot(x, z - 3.7) > 3.5:
                mur.append(((x, 10.4 + rnd.uniform(0, .15), z), (1.01, .6, .68)))
    boxes("murs", mur, sombre, None, .04)
    boxes("alcove", [((i * 1.3 - 4.5 + (.6 if j % 2 else 0), 12 + rnd.uniform(0, .2), .4 + j * .8), (1.25, .5, .75)) for i in range(8) for j in range(10)], sombre, None, .05)
    boxes("gravats", [((s * rnd.uniform(2.3, 5.4), rnd.uniform(-6, 9), .1), (rnd.uniform(.1, .5), rnd.uniform(.1, .5), rnd.uniform(.1, .4)), (rnd.random(), rnd.random(), rnd.random() * 3))
                      for s in (1, -1) for _ in range(38)], pierre, None, .03)
    boxes("marches", [((0, 9.5 - k * .45, .1 + (2 - k) * .1), (7.4 - k * .1 + k * .6, .5, .2 + (2 - k) * .2)) for k in range(3)], pierre, None, .04)
    ban = mat("banniere", "#5C1220", .9, bump=.4, scale=40)
    or_ = mat("or", "#C99A3C", .35, .9)
    for y in (-1.3, 2.5, 6.3):
        for s in (1, -1):
            boxes("banniere", [((s * 5.9, y, 4.3), (.05, 1.1, 2.8))], ban, None, .01)
            boxes("sceau", [((s * 5.86, y, 4.6), (.05, .5, .08)), ((s * 5.86, y, 4.6), (.05, .08, .7)), ((s * 5.88, y, 5.7), (.12, 1.3, .1)), ((s * 5.88, y, 2.92), (.07, 1.12, .08))], or_, None, .01)
    if vol:
        def exploser(t, f):
            for b, p0, v, w, t0 in vol:
                u = max(0, t - t0)
                p = p0 + v * u + Vector((0, 0, -4.9 * u * u))
                if p.z < .25:
                    d = v.z * v.z + 4 * 4.9 * (p0.z - .25)
                    u = (v.z + math.sqrt(max(0, d))) / 9.8
                    p = p0 + v * u
                    p.z = .25
                b.location, b.rotation_euler = p, w * u
                key(b, f, "location", "rotation_euler")
        anim.append(exploser)
    for i, (x, y) in enumerate(((3.72, -3.2), (-3.72, -3.2), (3.72, 4.4), (-3.72, .6), (3.72, .6), (-3.72, 4.4))):
        torche(x, y, 2.5, -1 if x > 0 else 1, fer, anim, i)
    light("AREA", (-3, -9, 7), o.get("lune", 900), "#7E9BFF", 5, (0, 1, 1))
    return anim


def ville(o):
    """Rue moderne la nuit : immeubles aux fenêtres allumées, voitures, lampadaires, chaussée humide. Portail conseillé en (0, 11, 5)."""
    rnd, anim = random.Random(o.get("graine", 8)), []
    boxes("route", [((0, 6, -.1), (9, 44, .2))], mat("bitume", "#23252E", .28, bump=.25, scale=14), None, 0)
    boxes("lignes", [((0, y * 2.4 - 14, .005), (.16, 1.2, .01)) for y in range(17)] + [((x, 6, .005), (.1, 44, .01)) for x in (-4.1, 4.1)], mat("ligne", "#D9D6C8", .6), None, 0)
    boxes("trottoir", [((s * 5.9, y * 1.5 - 14, .08), (2.8, 1.46, .28)) for s in (1, -1) for y in range(27)], mat("trottoir", "#6A6A74", .7, bump=.5, scale=8, vary=.25), None, .03)
    teintes = [mat("mur%d" % i, c, .85, bump=.6, scale=7, vary=.15) for i, c in enumerate(("#6B4A4A", "#4C5670", "#77705E", "#3E4858"))]
    chaud, froid, eteint = mat("fen_c", "#FFC271", emit=3), mat("fen_f", "#8FD3FF", emit=2), mat("fen_n", "#141A26", .12)
    cadre, F = mat("cadre", "#23232B", .5), {0: [], 1: [], 2: []}
    corn, enseignes = [], []
    for s in (1, -1):
        y = -13.
        while y < 27:
            w, h, d = rnd.uniform(4, 6), rnd.uniform(9, 20), rnd.uniform(0, .5)
            x = s * (9.4 + d)
            boxes("immeuble", [((x, y + w / 2, h / 2), (4.2, w - .1, h))], rnd.choice(teintes), None, .05)
            f = x - s * 2.1
            corn += [((f - s * .08, y + w / 2, z), (.3, w, .16)) for z in (3.1, h - .1)]
            for j in range(int((h - 4) / 1.7)):
                for i in range(int(w / 1.3)):
                    p = (f - s * .02, y + .85 + i * 1.3, 4.3 + j * 1.7)
                    corn += [((p[0] - s * .05, p[1], p[2] - .58), (.18, .95, .09)), ((p[0] - s * .04, p[1], p[2]), (.05, .05, 1.1))]
                    F[rnd.choices((0, 1, 2), (5, 2, 5))[0]].append((p, (.08, .8, 1.1)))
            F[rnd.choice((0, 0, 1))].append(((f - s * .02, y + w / 2, 1.5), (.08, w * .7, 1.9)))
            enseignes.append((s, f, y + w / 2, w))
            y += w
    for k, m in ((0, chaud), (1, froid), (2, eteint)):
        boxes("fenetres", F[k], m, None, 0)
    boxes("cadres", corn, cadre, None, .01, 1)
    for i, (s, f, y, w) in enumerate(enseignes):
        c = rnd.choice(("#FF4F6D", "#38E1C8", "#FFB52E", "#6C7BFF"))
        boxes("enseigne", [((f - s * .25, y, 2.8), (.1, w * .55, .3))], mat("neon%d" % i, c, emit=3.5), None, .03)
        boxes("auvent", [((f - s * .55, y, 2.55), (1.1, w * .8, .08), (0, s * .2, 0))], rnd.choice(teintes), None, .02)
    fer = mat("fer", "#1C1E26", .4, .8)
    for y in (-6, 1.5, 9):
        for s in (1, -1):
            boxes("lampadaire", [((s * 4.9, y, 2.3), (.12, .12, 4.4)), ((s * 4.9, y, .3), (.26, .26, .4)), ((s * 4.4, y, 4.5), (1.1, .1, .1)), ((s * 4.0, y, 4.42), (.45, .24, .12))], fer, None, .02)
            boxes("ampoule", [((s * 4.0, y, 4.34), (.36, .18, .05))], mat("amp", "#FFD9A0", emit=14), None, 0)
            light("SPOT", (s * 4.0, y, 4.3), 260, "#FFC98A", .15, (s * 3.8, y, 0)).data.spot_size = 2.1
    for x, y, a, c in ((3.1, -2.5, 0, "#B8323A"), (-3.1, 3.5, .05, "#D8D8DE"), (3.0, 6.5, -.12, "#2F5FA8"), (-3.2, -4.5, 0, "#3C3F4A")):
        e = empty("voiture", (x, y, 0))
        e.rotation_euler.z = a
        boxes("caisse", [((0, 0, .5), (1.6, 3.4, .5)), ((0, .15, .95), (1.4, 1.8, .5))], mat("auto", c, .25, .3), e, .12, 3)
        boxes("vitres", [((0, .15, .97), (1.44, 1.5, .34)), ((0, .15, .97), (1.2, 1.86, .34))], eteint, e, .03)
        boxes("roues", [((sx * .75, sy * 1.05, .28), (.24, .56, .56)) for sx in (1, -1) for sy in (1, -1)], cadre, e, .16, 3)
        boxes("feux", [((sx * .55, 1.71, .55), (.3, .04, .13)) for sx in (1, -1)], mat("feu_ar", "#FF2A2A", emit=6), e, 0)
        boxes("phares", [((sx * .55, -1.71, .55), (.3, .04, .13)) for sx in (1, -1)], mat("phare", "#FFF2D0", emit=8), e, 0)
    light("AREA", (-4, -12, 14), o.get("lune", 900), "#7E9BFF", 7, (0, 3, 0))
    return anim


def ceremonie(o):
    """Grande salle claire de La Balance : pierre du Registre au centre (0, 2.2), estrade, colonnes dorées, vitraux, grand anneau."""
    rnd, anim = random.Random(2), []
    marbre = mat("marbre", "#CFC6B8", .22, bump=.08, scale=4, vary=.12)
    marbre2 = mat("marbre2", "#5B2A3C", .25, bump=.08, scale=4, vary=.15)
    mur = mat("mur", "#8C7C86", .8, bump=.4, scale=6, vary=.12)
    or_ = mat("or", "#D9A441", .28, 1.)
    A, B = [], []
    for j in range(24):
        for i in range(12):
            (A if (i + j) % 2 else B).append(((i * 1.4 - 7.7, j * 1.4 - 14, -.1), (1.38, 1.38, .2)))
    boxes("sol", A, marbre, None, .012, 1)
    boxes("sol2", B, marbre2, None, .012, 1)
    boxes("estrade", [((0, 3, .1 + k * .2), (7.6 - k * .8, 5 - k * .7, .2)) for k in range(2)], marbre, None, .03)
    boxes("filets", [((0, .48 + k * .35, .2 + k * .2), (7.62 - k * .8, .05, .04)) for k in range(2)], or_, None, .005)
    boxes("tapis", [((0, -6, .012), (2.2, 13, .02))], mat("tapis", "#7A1626", .95, bump=.4, scale=50), None, 0)
    boxes("tapis_or", [((x, -6, .02), (.1, 13, .02)) for x in (-1, 1)], or_, None, 0)
    P, O = [], []
    for y in (-8, -3.5, 1, 5.5):
        for s in (1, -1):
            x = s * 6
            P += [((x, y, 4.2), (.9, .9, 7.4)), ((x, y, .3), (1.5, 1.5, .6)), ((x, y, 8.1), (1.5, 1.5, .5))] + [((x + dx * .5, y + dy * .5, 4.2), (.16, .16, 7.2)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            O += [((x, y, .7), (1.2, 1.2, .16)), ((x, y, 7.7), (1.25, 1.25, .18)), ((x, y, 4.2), (1.02, 1.02, .1))]
    boxes("colonnes", P, mur, None, .05)
    boxes("murs", [((s * 8.3, 1, 5), (.5, 30, 10)) for s in (1, -1)] + [((0, 9.3, 5), (17, .5, 10))], mur, None, 0)
    boxes("plafond", [((0, 1, 10.1), (17, 30, .3))] + [((0, y, 9.7), (17, .7, .6)) for y in (-8, -3.5, 1, 5.5)] + [((x, 1, 9.75), (.5, 30, .5)) for x in (-3, 3)], mur, None, .03)
    boxes("dorures", O + [((s * 8, 1, z), (.12, 30, .14)) for s in (1, -1) for z in (1.4, 7.6)] + [((0, 9.0, z), (17, .12, .16)) for z in (1.2, 8.2)], or_, None, .02)
    # boiseries : soubassement, panneaux moulurés, pilastres et tentures du mur du fond
    bois = mat("boiserie", "#5A2E2A", .45, bump=.35, scale=12, vary=.2)
    X = [-7.2, -5.4, -3.6, 3.6, 5.4, 7.2]
    boxes("soubassement", [((x, 9.0, .62), (1.5, .16, .95)) for x in X + [-1.8, 0, 1.8]] + [((s * 8.0, y * 1.9 - 12, .62), (.16, 1.6, .95)) for s in (1, -1) for y in range(12)], bois, None, .05)
    boxes("cimaise", [((x, 8.92, z), (1.2, .05, .04)) for x in X + [-1.8, 0, 1.8] for z in (.32, .92)] + [((x + d * .6, 8.92, .62), (.04, .05, .64)) for x in X + [-1.8, 0, 1.8] for d in (1, -1)], or_, None, .008)
    boxes("moulures", [((x, 8.98, z), (1.35, .08, .06)) for x in X for z in (1.7, 7.2)] + [((x + d * .67, 8.98, 4.45), (.06, .08, 5.5)) for x in X for d in (1, -1)], or_, None, .012)
    tent = mat("tenture", "#7A1626", .9, bump=.5, scale=30, vary=.12)
    boxes("tentures", [((x + d * .16, 8.95 - .05 * (d % 2), 4.7), (.17, .1, 4.2)) for x in (-5.4, 5.4) for d in range(-3, 4)], tent, None, .05, 3)
    boxes("glands", [((x, 8.88, 6.85), (1.35, .16, .16)) for x in (-5.4, 5.4)] + [((x, 8.85, 4.9), (.5, .04, .08)) for x in (-5.4, 5.4)] + [((x, 8.85, 4.9), (.08, .04, .6)) for x in (-5.4, 5.4)], or_, None, .02)
    for x in (-3.6, 3.6):
        boxes("applique", [((x, 8.85, 3.5), (.16, .2, .5)), ((x, 8.7, 3.78), (.5, .16, .06))], or_, None, .02)
        boxes("flammes", [((x + d * .18, 8.7, 3.95), (.08, .08, .24)) for d in (-1, 0, 1)], mat("cierge", "#FFD890", emit=9), None, .02)
        light("POINT", (x, 8.3, 4.0), 60, "#FFC27A", .2)
    vit = [mat("vit%d" % i, c, emit=2.6) for i, c in enumerate(("#FFD58A", "#6FC8FF", "#FF9A7A"))]
    for i, m in enumerate(vit):
        boxes("vitraux", [((s * 8.0, y * 4.5 - 5.75 + dy, z), (.06, .5, .72)) for s in (1, -1) for y in range(4) for dy in (-.6, 0, .6) for k, z in enumerate((2.8, 3.6, 4.4, 5.2, 6.0, 6.8)) if (k + int(dy * 2) + y) % 3 == i], m, None, 0)
    # grand anneau du Registre au mur
    torus("anneau", (0, 8.95, 5.4), 2.5, .16, or_, None, 64, (math.pi / 2, 0, 0))
    torus("anneau", (0, 8.95, 5.4), 1.9, .07, or_, None, 64, (math.pi / 2, 0, 0))
    boxes("rayons", [((math.cos(a) * 2.2, 8.95, 5.4 + math.sin(a) * 2.2), (.12, .1, .6), (0, math.pi / 2 - a, 0)) for a in [i * math.pi / 8 for i in range(16)]], or_, None, .02)
    lu = mat("registre", o.get("couleur", "#8FD8FF"), emit=5)
    boxes("lueur", [((math.cos(a) * 1.2, 8.95, 5.4 + math.sin(a) * 1.2), (.1, .06, .5), (0, math.pi / 2 - a, 0)) for a in [i * math.pi / 4 for i in range(8)]], lu, None, 0)
    # pierre du Registre : socle + cristal gravé, couleur animable [[t, couleur, force], ...]
    boxes("socle", [((0, 2.2, .55), (1.3, 1, .3)), ((0, 2.2, .85), (1, .75, .4)), ((0, 2.2, 1.08), (1.15, .9, .1))], marbre, None, .04)
    boxes("socle_or", [((0, 2.2, .7), (1.05, .8, .06))], or_, None, .01)
    cri = mat("cristal", "#BFE6FF", .08, emit=1.)
    b = next(n for n in cri.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    spikes("cristal", [((0, 2.2, 1.6), (0, 0, 1), 1.1, .36), ((0, 2.2, 1.62), (0, 0, -1), .5, .36)], cri, None, 6, .02)
    li = light("POINT", (0, 1.4, 1.8), 0, "#FFFFFF", .3)
    piste = o.get("cristal", [[0, "#8FD8FF", 2]])

    def cristal(t, f):
        i = max(k for k, p in enumerate(piste) if p[0] <= t + 1e-6)
        k = smooth((t - piste[i][0]) / .15)
        a, z = piste[max(0, i - 1)], piste[i]
        fo = (a[2] * (1 - k) + z[2] * k) * (1 + .1 * math.sin(t * 13))
        co = [p * (1 - k) + q * k for p, q in zip(rgb(a[1]), rgb(z[1]))]
        b.inputs["Emission Color"].default_value, b.inputs["Emission Strength"].default_value = (*co, 1), fo
        li.data.color, li.data.energy = co, fo * 45
        for q in ("Emission Color", "Emission Strength"):
            b.inputs[q].keyframe_insert("default_value", frame=f)
        li.data.keyframe_insert("color", frame=f)
        li.data.keyframe_insert("energy", frame=f)
    anim.append(cristal)
    for y in (-7, 0, 6):
        e = empty("lustre", (0, y, 8.2))
        torus("lustre", (0, 0, 0), 1.3, .06, or_, e, 32)
        boxes("bougies", [((math.cos(a) * 1.3, math.sin(a) * 1.3, .2), (.09, .09, .26)) for a in [i * math.pi / 5 for i in range(10)]], mat("bougie", "#FFE2A8", emit=12), e, .01)
    light("AREA", (0, -4, 8.8), o.get("lustres", 900), "#FFD9A6", 6, (0, 1, 0))
    light("AREA", (-7, -9, 6), 500, "#9FC4FF", 4, (0, 1, 1.5))
    return anim


def vide(o):
    """Espace noir symbolique à sol miroir, piliers lointains : plans de concept (Marque, rangs)."""
    rnd = random.Random(6)
    boxes("sol", [((0, 4, -.1), (60, 60, .2))], mat("miroir", "#10131F", .12, bump=.03, scale=3), None, 0)
    boxes("piliers", [((rnd.choice((1, -1)) * rnd.uniform(3, 11), rnd.uniform(5, 22), 4), (rnd.uniform(.4, 1.3), rnd.uniform(.4, 1.3), rnd.uniform(4, 16))) for _ in range(26)], mat("pilier", "#2A3354", .6, bump=.6, scale=5, vary=.4), None, .05)
    c = o.get("couleur", "#5A7BFF")
    light("AREA", (0, 9, 6), o.get("contre", 900), c, 6, (0, 0, 1.2))
    light("AREA", (-3, -4, 4), 140, "#FFE0C0", 2, (0, 0, 1.3))
    return []


def colline(o):
    """Colline aux herbes hautes, grand arbre et clôture. Jour doré (souvenir) ou nuit (option tombe)."""
    rnd, nuit = random.Random(4), o.get("tombe")
    herbe = mat("herbe", "#2B4634" if nuit else "#7FA046", .9, bump=.6, scale=9, vary=.2)
    boxes("sol", [((x * 2.4, y * 2.4 - 4, -.35 - .02 * (x * x) + .05 * math.sin(x + y * 2)), (2.38, 2.38, .8)) for x in range(-7, 8) for y in range(12)], herbe, None, .05)
    for i, c in enumerate(("#355C40", "#24402F") if nuit else ("#9CBF52", "#6E9440")):
        spikes("brins", [((x, y, 0), (rnd.uniform(-.3, .3), rnd.uniform(-.3, .3), 1), rnd.uniform(.12, .34), .03) for x, y in ((rnd.uniform(-8, 8), rnd.uniform(-5, 16)) for _ in range(900)) if abs(x) > .9 or y > 1.2], mat("brin%d" % i, c, .8), None, 3, 0)
    if not nuit:
        for i, c in enumerate(("#F4F1E8", "#F2A71B", "#E4788C")):
            boxes("fleurs", [((x, y, .22), (.09, .09, .07)) for x, y in ((rnd.uniform(-6, 6), rnd.uniform(-3, 12)) for _ in range(45)) if abs(x) > .9], mat("fleur%d" % i, c, .7), None, .02)
    bois = mat("ecorce", "#4A3428", .9, bump=.9, scale=9, vary=.2)
    boxes("arbre", [((3.4, 6, 1.8), (.8, .8, 4)), ((2.7, 6, 3.6), (1.8, .36, .36), (0, .5, 0)), ((4.2, 6.1, 3.7), (1.6, .34, .34), (0, -.6, 0))], bois, None, .08)
    for i, c in enumerate(("#23402F", "#1B3226", "#2C4C36") if nuit else ("#E0983A", "#C9772B", "#EDB64C")):
        boxes("feuillage", [((3.4 + rnd.uniform(-2.3, 2.3), 6 + rnd.uniform(-1.6, 1.6), 5 + rnd.uniform(-.9, 1.4)), [rnd.uniform(.9, 1.7)] * 3, (0, 0, rnd.uniform(0, 1.5))) for _ in range(9)], mat("feuille%d" % i, c, .8, bump=.7, scale=7, vary=.2), None, .12)
    boxes("cloture", [((x * 1.3 - 9, 9.5, .7), (.16, .16, 1.5)) for x in range(15)] + [((0, 9.5, z), (19, .08, .14)) for z in (.6, 1.1)], bois, None, .02)
    if nuit:
        pierre = mat("pierre", "#8D93A6", .75, bump=.6, scale=8, vary=.15)
        boxes("tombe", [((0, 1.6, .12), (1.7, .9, .3)), ((0, 1.7, .95), (1.25, .32, 1.5)), ((0, 1.7, 1.78), (.95, .32, .3))], pierre, None, .06, 3)
        boxes("tombes", [((x, y, .55), (.8, .25, 1.2), (0, rnd.uniform(-.1, .1), 0)) for x, y in ((-3, 4.5), (-5, 6.5), (1.4, 7.5), (-1.6, 7), (5.8, 4))], pierre, None, .06)
        for tx, z, s in (("LYS", 1.12, .5), ("grande soeur de Nael", .8, .155)):
            c = bpy.data.curves.new("txt", "FONT")
            c.body, c.size, c.align_x, c.extrude = tx.replace("oe", "\u0153"), s, "CENTER", .012
            c.font = bpy.data.fonts.load(FONT, check_existing=True)
            c.materials.append(mat("grave", "#20242F", .6))
            q = bpy.data.objects.new("txt", c)
            bpy.context.scene.collection.objects.link(q)
            q.location, q.rotation_euler = (0, 1.53, z), (math.pi / 2, 0, 0)
        boxes("bougies", [((x, 1.0, .2), (.13, .13, .3)) for x in (-.95, .98)], mat("cire", "#EFE6D2", .5), None, .03)
        boxes("flammes", [((x, 1.0, .43), (.06, .06, .13)) for x in (-.95, .98)], mat("flamme", "#FFC25A", emit=14), None, .02)
        for x in (-.95, .98):
            light("POINT", (x, .85, .6), 26, "#FFB45A", .1)
        light("AREA", (-6, 8, 11), 1500, "#7E9BFF", 5, (0, 1, .5))
        light("AREA", (4, -6, 7), 260, "#9FB4FF", 4, (0, 1, .8))
    else:
        ball("soleil", (-3.2, 26, 5.2), (4, .2, 4), mat("soleil", "#FFD27A", emit=9))
        light("AREA", (-5, 13, 8), 2600, "#FFB45E", 5, (0, 0, 1))
        light("AREA", (4, -6, 6), 420, "#FFE0B8", 4, (0, 0, 1.2))
    return []


def complet(nom, f):
    def decor(o):
        anim = f(o)
        DETAILS[nom](o, anim)
        return anim
    return decor


DECORS = {f.__name__: complet(f.__name__, f) for f in (colline, donjon, ville, ceremonie, vide)}

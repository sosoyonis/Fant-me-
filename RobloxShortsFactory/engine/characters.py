"""Personnages en blocs articulés (originaux, générés par code). Repère : face vers -Y à l'angle 0, 2,2 unités de haut."""
import json, math, os, random
from base import *
from animations import HUSS

EXPR = {  # ouverture des yeux, taille iris, sourcils (hauteur, inclinaison), bouche ouverte (l, h), courbe (-1 triste .. 1 sourire)
    "neutre": (1, 1, 0, 0, 0, 0, .15), "peur": (1.3, .6, .05, -.35, .10, .07, 0), "surpris": (1.35, .75, .07, -.1, .09, .12, 0),
    "determine": (.72, 1, -.03, .38, 0, 0, -.35), "cri": (.8, .9, -.03, .45, .17, .13, 0), "sourire": (.85, 1, .02, 0, 0, 0, 1),
    "triste": (.75, 1, 0, -.35, 0, 0, -1), "blase": (.42, .9, .01, 0, 0, 0, -.12), "malin": (.7, 1, .03, .22, 0, 0, 1.15), "parle": (.95, 1, .03, .05, .13, .1, 0), "crie": (.85, .95, .02, .3, .17, .15, 0),
    "huss": (.85, .95, .02, .3, .17, .15, 0), "ferme": (.08, 1, -.01, 0, 0, 0, 0), "rire": (.1, 1, .05, 0, .16, .12, 0)}
PEAUX = ("#F0C9A4", "#C98A62", "#8A5636", "#5A3622", "#E0AE84")
CHEVEUX = ("#1E1714", "#5A3420", "#8C5A2C", "#B9472A", "#D8C08A", "#3A3A46")
HAUTS = ("#8C3B4A", "#3E6B5C", "#C08A3A", "#4A5C8C", "#7A4B8C", "#9A9488", "#B0563A")
COUPES = ("piques", "lisse", "court", "long", "chignon")


class Perso:
    def __init__(self, pid, modele, sc={}):
        self.id = pid
        d = json.load(open(os.path.join(ROOT, "assets", "characters", modele + ".json"), encoding="utf-8"))
        d.update({k: sc[k] for k in ("echelle", "coiffure", "sac") if k in sc})
        c = d["couleurs"]
        if d.get("variantes"):                                              # figurants : tirage reproductible selon "var"
            r = random.Random(sc.get("var", 0) * 7919 + 13)
            t = dict(peau=r.choice(PEAUX), cheveux=r.choice(CHEVEUX), haut=r.choice(HAUTS))
            t["meche"] = t["cheveux"]
            c.update({k: v for k, v in t.items() if k in d.get("varier", t)})
            d["coiffure"], d["graine"] = sc.get("coiffure", r.choice(COUPES)), sc.get("var", 0)
        c.update(sc.get("couleurs", {}))
        self.d, self.s, self.c = d, d.get("echelle", 1.), c
        self.pts, self.tr, self.ch = 0, [], []
        r = self.root = empty(pid)
        r.scale = (self.s,) * 3
        J = self.J = {"bassin": empty("bassin", (0, 0, .8), r)}
        J["torse"] = empty("torse", (0, 0, 0), J["bassin"])
        J["tete"] = empty("tete", (0, 0, .82), J["torse"])
        for s, x in (("g", 1), ("d", -1)):          # g = main gauche du personnage (x>0 quand il regarde -Y)
            J["bras_" + s] = empty("bras", (x * .6, 0, .68), J["torse"])
            J["coude_" + s] = empty("coude", (0, 0, -.38), J["bras_" + s])
            J["jambe_" + s] = empty("jambe", (x * .205, 0, 0), J["bassin"])
            J["genou_" + s] = empty("genou", (0, 0, -.4), J["jambe_" + s])
        self.visage = self.marque = self.lattes = None
        getattr(self, "_" + d["type"])(random.Random(d.get("graine", 1)))

    # ---- modèles
    def _corps(self, haut, bas, peau, botte, semelle):
        J = self.J
        boxes("torse", [((0, 0, .4), (.8, .42, .82))], haut, J["torse"], .06, 3)
        for s in "gd":
            boxes("bras", [((0, 0, -.13), (.36, .38, .5))], haut, J["bras_" + s], .06, 3)
            boxes("avant", [((0, 0, -.12), (.35, .37, .36))], haut, J["coude_" + s], .05, 3)
            boxes("main", [((0, 0, -.39), (.29, .31, .2)), ((-.05 if s == "g" else .05, -.17, -.37), (.1, .1, .14))], peau, J["coude_" + s], .045, 3)
            boxes("cuisse", [((0, 0, -.17), (.39, .4, .5))], bas, J["jambe_" + s], .05, 3)
            boxes("tibia", [((0, 0, -.13), (.37, .38, .34))], bas, J["genou_" + s], .05, 3)
            boxes("botte", [((0, -.02, -.26), (.4, .46, .2))], botte, J["genou_" + s], .04, 3)
            boxes("semelle", [((0, -.03, -.37), (.42, .5, .06))], semelle, J["genou_" + s], .015)

    def _humain(self, rnd):
        c, J = self.c, self.J
        tissu = mat("tissu", c["haut"], .85, bump=.25, scale=90)
        bas = mat("bas", c["bas"], .85, bump=.25, scale=90)
        peau = mat("peau", c["peau"], .42)
        cuir = mat("cuir", c["cuir"], .45, bump=.2, scale=40)
        metal = mat("metal", c.get("metal", "#C9A45A"), .28, 1.)
        acc = mat("accent", c["accent"], .8, bump=.3, scale=70)
        noir, blanc = mat("noir", "#08080C", .25), mat("blanc", "#FAFAFA", .3)
        self._corps(tissu, bas, peau, cuir, mat("semelle", c.get("semelle", "#D8D2C4"), .7))
        t = J["torse"]
        self.pans, self.echarpe = [], []
        if self.d.get("leger"):
            boxes("details", [((0, -.222, .42), (.1, .03, .78)), ((0, -.225, .74), (.5, .03, .12)), ((0, 0, .04), (.83, .45, .08))], acc, t, .012)
        else:
            self._tenue(c, J, t, acc, cuir, metal, tissu)
        if self.d.get("armure"):
            boxes("plastron", [((0, -.2, .5), (.62, .12, .5)), ((0, .2, .5), (.62, .1, .5))], metal, t, .04)
            for s, x in (("g", 1), ("d", -1)):
                boxes("epauliere", [((x * .05, 0, .08), (.5, .5, .2), (0, x * .2, 0)), ((x * .07, 0, -.06), (.44, .46, .1), (0, x * .2, 0))], metal, J["bras_" + s], .035)
        if self.d.get("sac"):
            sac = mat("sac", "#6B5536", .9, bump=.6, scale=30, vary=.3)
            boxes("sac", [((0, .55, .55), (.95, .62, 1.15)), ((0, .52, 1.25), (.8, .5, .34)), ((.56, .5, .4), (.24, .42, .5)), ((-.56, .5, .4), (.24, .42, .5))], sac, t, .09, 3)
            boxes("sangles", [((x * .27, -.23, .5), (.1, .04, .66)) for x in (1, -1)] + [((x * .25, .87, .55), (.08, .03, 1.18)) for x in (1, -1)] + [((0, .5, 1.5), (1.15, .22, .2))], cuir, t, .015)
        self._tete(c, J, noir, blanc, peau, acc, rnd)
        if c.get("lame"):
            boxes("lame", [((0, -.62, -.42), (.035, .8, .12))], mat("lame", c["lame"], .15, 1.), J["coude_d"], .015)
            boxes("garde", [((0, -.2, -.42), (.09, .06, .3)), ((0, -.05, -.42), (.07, .3, .07))], metal, J["coude_d"], .015)

    def _tenue(self, c, J, t, acc, cuir, metal, tissu):
        # manteau : col, bords, ceinture, sangle, poches, boutons
        boxes("details", [((x * .13, -.222, .42), (.07, .03, .78)) for x in (1, -1)] + [((x * .27, -.225, .2), (.17, .03, .16)) for x in (1, -1)], acc, t, .012)
        boxes("cuirs", [((0, 0, .06), (.84, .46, .09)), ((0, -.232, .45), (.09, .03, .98), (0, .7, 0)), ((0, .232, .45), (.09, .03, .98), (0, -.7, 0)),
                        ((.36, -.2, .02), (.16, .14, .18))], cuir, t, .015)
        boxes("boucles", [((0, -.245, .06), (.13, .03, .12)), ((-.17, -.255, .63), (.1, .03, .1), (0, .7, 0))] + [((.0, -.228, z), (.035, .03, .035)) for z in (.2, .34, .48)], metal, t, .008)
        for s in "gd":
            boxes("manche", [((0, 0, -.27), (.39, .41, .07))], acc, J["coude_" + s], .015)
            boxes("epaule", [((0, 0, .1), (.39, .41, .08))], cuir, J["bras_" + s], .02)
            boxes("lacets", [((0, -.262, -.22), (.2, .02, .03)), ((0, -.262, -.28), (.2, .02, .03))], metal, J["genou_" + s], .005)
        self.pans = []
        for x, y, w, dy in ((.24, -.2, .3, -1), (-.24, -.2, .3, -1), (.22, .2, .38, 1), (-.22, .2, .38, 1)):
            e = empty("pan", (x, y, .04), t)
            boxes("pan", [((0, 0, -.27), (w, .045, .56))], tissu, e, .02)
            boxes("ourlet", [((0, 0, -.53), (w + .01, .055, .05))], acc, e, .01)
            self.pans.append((e, dy, x))
        # écharpe
        if d_ech := c.get("echarpe"):
            ec = mat("echarpe", d_ech, .9, bump=.45, scale=60)
            boxes("echarpe", [((0, -.02, .83), (.62, .56, .13), (.08, 0, .06)), ((0, 0, .75), (.68, .58, .1), (-.06, 0, -.05))], ec, t, .045, 3)
            for x in (.14, -.1):
                p = empty("ech", (x, .27, .8), t)
                for i in range(6):
                    boxes("ech", [((0, .085, 0), (.17 - i * .008, .19, .035))], ec, p, .012)
                    self.echarpe.append((p, i, x))
                    p = empty("ech", (0, .17, 0), p)

    def _tete(self, c, J, noir, blanc, peau, acc, rnd):
        h = J["tete"]
        boxes("tete", [((0, 0, .3), (.6, .56, .58))], peau, h, .11, 5)
        boxes("oreilles", [((x * .31, .02, .28), (.06, .12, .15)) for x in (1, -1)] + [((0, -.285, .25), (.05, .04, .06))], peau, h, .02, 3)
        iris = mat("iris", c["yeux"], .2, emit=c.get("yeux_force", .6))
        self.yeux, self.iris, self.sourcils = [], [], []
        cheveux = mat("cheveux", c["cheveux"], .5, bump=.3, scale=25)
        for x in (.135, -.135):
            e = empty("oeil", (x, -.278, .31), h)
            ball("sclere", (0, 0, 0), (.145, .03, .19), blanc, e)
            i = empty("iris", (0, -.012, 0), e)
            ball("iris", (0, 0, 0), (.095, .022, .135), iris, i)
            ball("pupille", (0, -.008, 0), (.05, .02, .08), noir, i)
            ball("reflet", (-.022, -.016, .035), (.03, .012, .038), mat("reflet", "#FFFFFF", emit=2), i)
            self.yeux.append(e)
            self.iris.append(i)
            b = empty("sourcil", (x, -.288, .455), h)
            boxes("sourcil", [((0, 0, 0), (.17, .035, .035))], cheveux, b, .012)
            self.sourcils.append((b, 1 if x > 0 else -1))
        self.bouche = ball("bouche", (0, -.276, .13), (0, .02, 0), mat("bouche", "#3A0A10", .5), h)
        self.trait = empty("trait", (0, -.284, .13), h)
        pts = [(-1 + i / 4) for i in range(9)]
        boxes("trait", [((p * .075, 0, .03 * (p * p - .5)), (.026, .014, .018), (0, -p * .55, 0)) for p in pts], noir, self.trait, .004, 1)
        self.visage = True
        boxes("calotte", [((0, .05, .54), (.65, .54, .16)), ((0, .24, .36), (.65, .14, .42))], cheveux, h, .06, 3)
        cp = self.d.get("coiffure", "piques")
        if cp != "piques":
            B = [((0, -.02, .63), (.67, .6, .14)), ((0, .27, .42), (.66, .14, .46)), ((.32, .08, .47), (.07, .42, .28)), ((-.32, .08, .47), (.07, .42, .28))]
            if cp in ("lisse", "chignon"):
                B += [((x, -.24, .62), (.2, .2, .2), (.35, .25, 0)) for x in (-.21, -.02, .18)] + [((.03, .02, .73), (.5, .46, .1), (-.1, 0, 0))]
            if cp == "long":
                B += [((0, .3, .1), (.68, .16, .7)), ((.33, .14, .18), (.1, .3, .62)), ((-.33, .14, .18), (.1, .3, .62)), ((0, -.28, .58), (.6, .08, .14))]
            if cp == "chignon":
                B += [((0, .26, .8), (.3, .3, .28))]
            boxes("cheveux", B, cheveux, h, .05, 3)
            if cp == "lisse":
                boxes("meche", [((-.12, -.27, .68), (.16, .2, .12), (.35, .3, 0))], mat("meche", c["meche"], .5), h, .04)
        else:
            self._piques(c, h, cheveux, rnd)
        self.marque = mat("marque", c["marque"], .3, emit=6)                  # marque du Registre sur la main droite
        boxes("marque", [((-.152, 0, -.38), (.012, .13, .025)), ((-.152, 0, -.38), (.012, .025, .13)), ((0, .162, -.38), (.15, .012, .03)), ((0, .162, -.38), (.03, .012, .15))], self.marque, J["coude_d"], 0)

    def _piques(self, c, h, cheveux, rnd):
        sp, meche = [], []
        for ring, n, z, ln, r in ((.27, 11, .55, .34, .13), (.17, 8, .6, .42, .13), (.05, 4, .62, .46, .13)):
            for i in range(n):
                a = 2 * math.pi * i / n + rnd.uniform(-.15, .15)
                x, y = math.cos(a) * ring, math.sin(a) * ring + .02
                front = y < -.12
                d_ = (x * 2.4, y * 2 + .28, .35 if front else .75)
                (meche if (front and x < -.05 and ring > .2 and not meche) else sp).append(((x, y, z), d_, ln * rnd.uniform(.8, 1.2) * (.75 if front else 1), r))
        for x in (-.23, -.11, .02, .14, .24):                               # frange
            sp.append(((x, -.24, .6), (x * .5 + .08, -.42, -.75), rnd.uniform(.2, .28), .085))
        spikes("cheveux", sp, cheveux, h)
        spikes("meche", meche + [((-.17, -.25, .62), (-.12, -.45, -.75), .36, .075)], mat("meche", c["meche"], .5), h)

    def _colosse(self, rnd):
        c, J = self.c, self.J
        roc = mat("roc", c["corps"], .8, bump=.9, scale=9, vary=.5, cracks=(c["lueur"], 2.2))
        plaque = mat("plaque", c["plaque"], .45, .6, bump=.6, scale=14, vary=.35)
        glow = mat("lueur", c["lueur"], emit=7)
        bois = mat("bois", "#3A2418", .7, bump=.7, scale=18, vary=.4)
        t = J["torse"]
        boxes("torse", [((0, 0, .32), (.86, .56, .66)), ((0, .02, .74), (1.16, .68, .36)), ((0, .1, .95), (.8, .5, .2))], roc, t, .05)
        # la porte dans la poitrine, sa lumière filtre par les jointures
        self.fente = mat("fente", c["lueur"], emit=7)
        boxes("fente", [((0, -.29, .44), (.5, .04, .64))], self.fente, t, 0)
        self.lattes = []
        for x in (-.18, -.06, .06, .18):
            e = empty("latte", (x, -.335, .44), t)
            boxes("porte", [((0, 0, .15), (.1, .05, .29)), ((0, 0, -.15), (.1, .05, .29))], bois, e, .01)
            self.lattes.append((e, x))
        self.oeil = empty("oeil", (0, -.315, .44), t)
        ball("sclere", (0, 0, 0), (.2, .02, .24), mat("sclere", "#F4EFE4", .25, emit=.35), self.oeil)
        ball("iris", (0, -.008, 0), (.12, .02, .15), mat("iris_or", "#FFB62E", .2, emit=2.2), self.oeil)
        ball("pupille", (0, -.014, 0), (.055, .018, .09), mat("pupille", "#050508", .2), self.oeil)
        self.doigts = empty("doigts", (.0, -.33, .44), t)
        peau_ = mat("peau_lys", "#C98A62", .42)
        boxes("doigts", [((-.055, -.06, z), (.115, .055, .042), (0, 0, .12)) for z in (.085, .03, -.025, -.08)], peau_, self.doigts, .014, 3)
        boxes("doigts2", [((-.107, -.035, z), (.045, .07, .042)) for z in (.085, .03, -.025, -.08)], peau_, self.doigts, .014, 3)
        boxes("ferrures", [((0, -.365, z), (.5, .03, .055)) for z in (.24, .64)] + [((x * .285, -.33, .44), (.07, .1, .74)) for x in (1, -1)] + [((0, -.33, .81), (.64, .1, .08)), ((0, -.33, .09), (.64, .1, .08))], plaque, t, .012)
        for s, x in (("g", 1), ("d", -1)):
            boxes("bras", [((x * .04, 0, -.15), (.4, .42, .5))], roc, J["bras_" + s], .05)
            boxes("epauliere", [((x * .08, 0, .12), (.56, .6, .2), (0, x * .25, 0)), ((x * .13, 0, -.06), (.46, .52, .12), (0, x * .2, 0))], plaque, J["bras_" + s], .03)
            spikes("pointes", [((x * .1 + dx, dy, .2), (x * .5 + dx, dy, 1), .3, .07) for dx, dy in ((-.1, -.15), (.1, 0), (-.1, .17))], plaque, J["bras_" + s], 4)
            boxes("avant", [((x * .04, 0, -.18), (.48, .5, .5))], roc, J["coude_" + s], .05)
            boxes("bracelet", [((x * .04, 0, -.06), (.54, .56, .1)), ((x * .04, 0, -.3), (.54, .56, .08))], plaque, J["coude_" + s], .02)
            boxes("poing", [((x * .04, -.02, -.52), (.42, .44, .24))] + [((x * .04 + dx, -.25, -.55), (.085, .1, .2)) for dx in (-.15, -.05, .05, .15)], roc, J["coude_" + s], .03)
            boxes("cuisse", [((0, 0, -.18), (.4, .46, .46))], roc, J["jambe_" + s], .05)
            boxes("tibia", [((0, 0, -.14), (.42, .46, .34)), ((0, -.04, -.33), (.46, .58, .14))], roc, J["genou_" + s], .04)
            boxes("genouillere", [((0, -.22, .0), (.34, .12, .24))], plaque, J["genou_" + s], .03)
        h = J["tete"]
        boxes("tete", [((0, -.12, .2), (.44, .44, .3)), ((0, -.1, .02), (.36, .4, .1))], roc, h, .04)
        boxes("casque", [((0, -.1, .38), (.5, .5, .1)), ((0, -.35, .25), (.07, .07, .3))], plaque, h, .02)
        ball("oeil", (.12, -.34, .22), (.12, .05, .06), glow, h)
        ball("oeil", (-.12, -.34, .22), (.12, .05, .06), glow, h)
        spikes("dents", [((x * .055, -.33, .08), (0, -.1, -1), .1, .025) for x in range(-3, 4)], mat("os", "#CFC6AE", .5), h, 4, 0)
        cornes = []
        for x in (1, -1):                                                 # cornes courbes en 3 segments
            p, d = Vector((x * .2, -.05, .38)), Vector((x, 0, .35))
            for i, ln in enumerate((.26, .24, .34)):
                cornes.append((p, d, ln * 1.15, .11 - i * .028))
                p, d = p + d.normalized() * ln * .85, d + Vector((-x * .45, -.18, .75))
        spikes("cornes", cornes, mat("corne", "#1A1518", .35, bump=.5, scale=20), h, 7)
        self.pans, self.echarpe = [], []

    # ---- animation
    def pos(self, t):
        T = self.tr
        for a, b in zip(T, T[1:]):
            if t <= b[0]:
                k = (t - a[0]) / max(1e-6, b[0] - a[0])
                k = max(0., k)
                k = smooth(k) if self.lisse else k
                return a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k
        return T[-1][1], T[-1][2]

    def tete(self, t, z=1.12):
        """centre du visage (z=1.12 depuis le bassin) en coordonnées monde, approché : sert de cible aux caméras"""
        x, y = self.pos(t)
        return Vector((x, y, self.z + (.8 + z) * self.s))

    def prepare(self, sc):
        self.lisse, self.z = sc.get("lisse", False), sc.get("z", 0)
        self.tr = [tuple(p) for p in sc.get("trajet", [[0, *sc.get("pos", [0, 0])]])]
        self.angle = sc.get("angle", [[0, 0]])
        self.angle = self.angle if isinstance(self.angle, list) else [[0, self.angle]]
        self.act = sc.get("actions", [[0, "attendre"]])
        self.ex = sc.get("expressions", [[0, "neutre"]])
        self.regard = sc.get("regard", [0, 0])
        self.vent = sc.get("vent", .35)
        self.pm = sc.get("marque", [[0, 3]])                                  # intensité de la marque : [[t, force], ...]
        self.pf = sc.get("fissure", [[0, 0]])                                 # ouverture de la porte du Portier 0..1
        self.oeil_on = sc.get("oeil", False)
        self.pd = sc.get("doigts")                                            # doigts qui sortent de la porte : [[t, 0..1], ...]

    @staticmethod
    def _piste(piste, t, f, fondu):
        """valeur d'une piste [[t, x], ...] avec fondu enchaîné entre deux entrées"""
        i = max([k for k, p in enumerate(piste) if p[0] <= t + 1e-6] or [0])
        v = f(piste[i])
        if i and t - piste[i][0] < fondu:
            k = smooth((t - piste[i][0]) / fondu)
            v = {n: f(piste[i - 1]).get(n, 0) * (1 - k) + v.get(n, 0) * k for n in set(v) | set(f(piste[i - 1]))}
        return v

    def poser(self, t, f):
        from animations import POSES
        J, S = self.J, self.d.get("fondu", .22)
        p = self._piste(self.act, t, lambda a: POSES[a[1]](t - a[0]), S)
        g = lambda k: p.get(k, 0.)
        for s in "gd":
            sg = 1 if s == "g" else -1
            J["bras_" + s].rotation_euler = (-g("bras_" + s), -sg * (.07 + g("ecart_" + s)), 0)
            J["coude_" + s].rotation_euler = (-g("coude_" + s), 0, -sg * g("rentre_" + s))
            J["jambe_" + s].rotation_euler = (-g("jambe_" + s), -sg * (.03 + g("ouvre")), 0)
            J["genou_" + s].rotation_euler = (g("genou_" + s), 0, 0)
        J["torse"].rotation_euler = (g("penche"), g("roulis"), g("vrille"))
        J["tete"].rotation_euler = (g("tete"), g("tete_roulis"), g("tete_vrille"))
        # ancrage au sol : la jambe la plus basse touche toujours z=0
        bas = .23
        for s in "gd":
            a = g("jambe_" + s) - g("bascule")
            b = a - g("genou_" + s)
            bas = max(bas, .4 * math.cos(a) + .4 * math.cos(b) + .2 * abs(math.sin(b)))
        J["bassin"].location = (0, 0, bas + g("saut"))
        J["bassin"].rotation_euler = (g("bascule"), 0, 0)
        x, y = self.pos(t)
        self.root.location = (x, y, self.z)
        a = self._piste(self.angle, t, lambda q: {"a": math.radians(q[1])}, .35)["a"]
        self.root.rotation_euler = (0, 0, a)
        key(self.root, f, "location", "rotation_euler")
        key(J["bassin"], f, "location", "rotation_euler")
        for n, j in J.items():
            if n != "bassin":
                key(j, f, "rotation_euler")
        v = self.vent + abs(g("jambe_g")) * .4
        for e, dy, x0 in self.pans:
            e.rotation_euler = (dy * (.1 + v * .35 + .12 * v * math.sin(t * 7 + x0 * 9)) - g("penche") * .8, 0, 0)
            key(e, f, "rotation_euler")
        for e, i, x0 in self.echarpe:
            repos = -.95 if i == 0 else -.06
            e.rotation_euler = (repos * (1 - min(1, v * 1.1)) + math.sin(t * 8 - i * .9 + x0 * 7) * (.1 + .16 * v), 0, math.sin(t * 5 - i * .7) * .1)
            key(e, f, "rotation_euler")
        if self.visage:
            self._visage(t, f)
            e = next(n for n in self.marque.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]
            e.default_value = self._piste(self.pm, t, lambda a: {"a": a[1]}, .12)["a"]
            e.keyframe_insert("default_value", frame=f)
        if self.lattes:
            k = self._piste(self.pf, t, lambda a: {"a": a[1]}, .1)["a"]
            for i, (e, x0) in enumerate(self.lattes):
                s = -1 if x0 < 0 else 1
                e.location = (x0 + s * .07 * k, -.335 - .05 * k * (i % 2 + .4), .44)
                e.rotation_euler = (.12 * k * (i % 2), s * (.3 if abs(x0) < .1 else .1) * k, 0)
                key(e, f, "location", "rotation_euler")
            g_ = self._piste(self.pd, t, lambda a: {"a": a[1]}, .16)["a"] if self.pd else 0
            self.doigts.scale = (max(.001, g_),) * 3
            self.doigts.location = (-.02, -.3 - .1 * g_, .37)
            key(self.doigts, f, "scale", "location")
            self.oeil.scale = (1, 1, 1 if (t % 1.9) > .12 else .1) if self.oeil_on else (.001,) * 3
            key(self.oeil, f, "scale")
            e = next(n for n in self.fente.node_tree.nodes if n.type == "BSDF_PRINCIPLED").inputs["Emission Strength"]
            e.default_value = .5 if self.oeil_on else 7 + 25 * min(k, .5)
            e.keyframe_insert("default_value", frame=f)

    def _visage(self, t, f):
        q = self._piste(self.ex, t, lambda e: dict(enumerate(EXPR[e[1]])), .12)
        nom = [e for e in self.ex if e[0] <= t + 1e-6 or e is self.ex[0]][-1][1]
        if nom in ("parle", "crie"):                                         # la bouche articule
            m = abs(math.sin(t * 15.5)) * (.65 + .35 * math.sin(t * 6.3 + 1))
            q = dict(q)
            q[4], q[5] = q[4] * (.7 + .3 * m), q[5] * (.25 + .95 * m)
        if nom == "huss":                                                    # bouche ouverte sur chaque « huss »
            m = max([max(0, 1 - abs(t - b - .06) / .13) for b in (.1,) + HUSS])
            q = dict(q)
            q[4], q[5] = q[4] * (.75 + .25 * m), q[5] * (.2 + 1.0 * m)
        cl = (t + .1) % 2.8                                                  # clignement
        o = q[0] * (abs(cl - .08) / .08 if cl < .16 else 1)
        for e in self.yeux:
            e.scale = (1, 1, max(.06, o))
            key(e, f, "scale")
        for i in self.iris:
            i.scale = (q[1], 1, q[1])
            i.location = (self.regard[0] * .02, -.012, self.regard[1] * .02)
            key(i, f, "scale", "location")
        for b, sg in self.sourcils:
            b.location.z = .455 + q[2]
            b.rotation_euler = (0, -sg * q[3], 0)
            key(b, f, "location", "rotation_euler")
        self.bouche.scale = (max(.001, q[4]) * 1.5, .02, max(.001, q[5]) * 1.4)
        k = 0 if q[4] > .02 else 1
        self.trait.scale = (k, k, k * (q[6] or .05))
        key(self.bouche, f, "scale")
        key(self.trait, f, "scale")

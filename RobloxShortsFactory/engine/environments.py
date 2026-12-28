"""Décors générés par code. DECORS[nom](options) construit le décor, ses lumières, et renvoie une liste de fonctions (t, f) à animer."""
from base import *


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
    dalle = mat("dalle", "#4A4C5C", .5, bump=.7, scale=5, vary=.45)
    pierre = mat("pierre", "#54505E", .8, bump=.9, scale=6, vary=.4)
    sombre = mat("sombre", "#2A2835", .85, bump=.9, scale=6, vary=.4)
    fer = mat("fer", "#2A2320", .4, .9, bump=.4)
    boxes("fond_sol", [((0, 2, -.3), (18, 30, .3))], sombre, None, 0)
    boxes("sol", [((x + (.6 if j % 2 else 0), j * 1.2 - 11, -.1 + rnd.uniform(-.02, .0)), (1.15, 1.15, .2), (rnd.uniform(-.008, .008), rnd.uniform(-.008, .008), 0))
                  for j in range(19) for x in [i * 1.2 - 6.6 for i in range(12)]], dalle, None, .035)
    col, cha = [], []
    for y in (-7, -3.2, .6, 4.4, 8.2):
        for s in (1, -1):
            x = s * 4.3
            col += [((x, y, .2), (1.5, 1.5, .4)), ((x, y, .5), (1.25, 1.25, .25)), ((x, y, 6.3), (1.3, 1.3, .3)), ((x, y, 6.65), (1.6, 1.6, .4))]
            col += [((x + rnd.uniform(-.03, .03), y, .95 + k * .72), (.98, .98, .69), (0, 0, rnd.uniform(-.05, .05))) for k in range(8)]
            cha += [((s * 2.9 + rnd.uniform(-.02, .02), y + 1.6, 8 - k * .17), (.1 if k % 2 else .03, .03 if k % 2 else .1, .2)) for k in range(int(rnd.uniform(9, 20)))]
        n = 13                                                              # arche transversale
        for k in range(n):
            a = math.pi * k / (n - 1)
            col.append(((math.cos(a) * 4.2, y, 6.9 + math.sin(a) * 2.6), (.62, .8, 1.15), (0, -a, 0)))
    boxes("colonnes", col, pierre, None, .05)
    boxes("chaines", cha, fer, None, .01, 1)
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
    boxes("gravats", [((s * rnd.uniform(2.3, 5.4), rnd.uniform(-6, 9), .1), (rnd.uniform(.1, .5), rnd.uniform(.1, .5), rnd.uniform(.1, .4)), (rnd.random(), rnd.random(), rnd.random() * 3))
                      for s in (1, -1) for _ in range(38)], pierre, None, .03)
    boxes("marches", [((0, 9.5 - k * .45, .1 + (2 - k) * .1), (7.4 - k * .1 + k * .6, .5, .2 + (2 - k) * .2)) for k in range(3)], pierre, None, .04)
    ban = mat("banniere", "#5C1220", .9, bump=.4, scale=40)
    or_ = mat("or", "#C99A3C", .35, .9)
    for y in (-1.3, 2.5, 6.3):
        for s in (1, -1):
            boxes("banniere", [((s * 5.9, y, 4.3), (.05, 1.1, 2.8))], ban, None, .01)
            boxes("sceau", [((s * 5.86, y, 4.6), (.05, .5, .08)), ((s * 5.86, y, 4.6), (.05, .08, .7)), ((s * 5.88, y, 5.7), (.12, 1.3, .1)), ((s * 5.88, y, 2.92), (.07, 1.12, .08))], or_, None, .01)
    for i, (x, y) in enumerate(((3.72, -3.2), (-3.72, -3.2), (3.72, 4.4), (-3.72, .6), (3.72, .6), (-3.72, 4.4))):
        torche(x, y, 2.5, -1 if x > 0 else 1, fer, anim, i)
    light("AREA", (-3, -9, 7), o.get("lune", 900), "#7E9BFF", 5, (0, 1, 1))
    return anim


DECORS = {"donjon": donjon}

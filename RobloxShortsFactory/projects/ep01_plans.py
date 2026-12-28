"""Découpage de l'épisode 1 (version racontée par Nael) : écrit projects/ep01v2.json. Les débuts de plans viennent des temps de la voix."""
import json, os
Z = []
OR, CY, RO, GR = "#FFB52E", "#25E6D2", "#FF3B30", "#B9C4D6"


def p(id, modele, pos=(0, 0), angle=0, act="attendre", ex="neutre", **k):
    d = dict(id=id, modele=modele, angle=angle, actions=act if isinstance(act, list) else [[0, act]], expressions=ex if isinstance(ex, list) else [[0, ex]], **k)
    if "trajet" not in k: d["pos"] = list(pos)
    return d


def nael(pos=(0, 0), angle=0, act="attendre", ex="neutre", **k): return p("nael", "nael", pos, angle, act, ex, **k)
def portier(pos=(0, 0), angle=0, act="attendre", **k): return p("portier", "portier", pos, angle, act, **k)
def foule(L, act, ex, **k): return [p("f%d" % i, "figurant", (x, y), a, [[-i * .37, act]], ex, var=v, **k) for i, (x, y, a, v) in enumerate(L)]
def lum(pos, vers, f, c, t=1.5): return dict(pos=pos, vers=vers, force=f, couleur=c, taille=t)
def part(c=CY, n=35, **k): return dict(type="particules", couleur=c, nombre=n, **k)
def pan(titre, pos, t=.15, **k): return dict(type="panneau", titre=titre, pos=pos, t=t, **k)


def plan(debut, decor, persos, cam, effets=(), lum=(), sons=(), **k):
    Z.append(dict(id="p%02d" % (len(Z) + 1), debut=debut, decor=decor, persos=persos, camera=cam, effets=list(effets), lumieres=list(lum), sons=[list(s) for s in sons], **k))


FACE = lambda y, z=0, f=1.: [lum([2.2, y - 2.8, 3.2 + z], [0, y, 1.6 + z], 120 * f, "#FFE3C4", 1.4), lum([-2.2, y + 1.6, 2.8 + z], [0, y, 1.7 + z], 110 * f, "#7FC8FF", .8)]
PORTE = dict(type="portail")
SEUIL = dict(type="portail", pos=[0, 12, 4.6], rayon=4)

EQ = lambda y, act, ex, dy=0, d=1, a=0, **k: [p("c%d" % i, "chasseur", var=v, trajet=[[0, x, y + yy], [d, x, y + yy + dy]], angle=a, act=[[-i * .25, act]], ex=ex, **k) for i, (x, yy, v) in enumerate([(-1.25, 0, 1), (0.05, -.7, 4), (1.35, .1, 6)])]
FO = [(-2.3, .2, 5, 2), (-1.15, .7, 0, 7), (0, .3, 0, 11), (1.15, .8, -5, 5), (2.3, .2, -5, 14), (-1.7, 2.0, 0, 17), (-.5, 2.1, 0, 19), (.6, 2.0, 0, 23), (1.8, 2.1, 0, 26)]

SOL = lambda x=0, y=0, f=1.: [lum([x + 2.4, y - 3.2, 3.4], [x, y, 1.6], 170 * f, "#FFE3C4", 1.6), lum([x - 2.4, y + 1.8, 3], [x, y, 1.7], 130 * f, "#7FC8FF", 1)]
CHO = "#FFB070"
ELITE = dict(haut="#F0EDE4", accent="#FFD36A", cheveux="#F2F0EA", meche="#F2F0EA", metal="#F4CF7A", lame="#BFE6FF")
ROUGE = dict(lueur=RO, corps="#2A2024")

# --- HOOK : « ton rang décide si tu vis... ou si tu meurs »
plan(0, "donjon", [p("e", "chasseur", angle=180, trajet=[[0, .5, -4.6], [.75, .3, -.4], [2.96, .3, -.2]], act=[[-.1, "courir"], [.42, "coup"], [1.7, "garde"]], ex="cri", var=8, vent=1, couleurs=ELITE, coiffure="long"),
     portier(trajet=[[0, 0, 3.0], [.85, 0, 3.0], [1.8, 0, 7.5]], act=[[-.3, "rugir"], [.88, "projete"]], couleurs=ROUGE)],
     dict(type="contre_plongee", cible=[.1, 1.4, 2.4], dist=8.6, haut=.6, cote=-20, focale=33, ouverture=5, secousses=[[.88, .4], [1.9, .15]]),
     [dict(type="flash", pos=[.2, .8, 2.8], t=.86, couleur="#9FD0FF", force=6000, chute=5), dict(type="onde", t=.88, pos=[.2, .2], couleur="#9FD0FF", debris=26), part(RO, 45)],
     [lum([-3, -5, 5], [0, 1, 2.5], 750, "#FFD0A0", 2), lum([3, 7, 7], [0, 2, 3], 1300, RO, 3)], [(0, "rugir", 1), (.62, "souffle", 1), (.88, "boum", 1)])
plan(2.96, "donjon", [p("v", "figurant", (.1, -1.9), 180, [[0, "peur"]], "peur", var=4), portier([0, 1.6], 0, [[-.12, "marteler"]], couleurs=ROUGE)],
     dict(type="contre_plongee", cible=[0, .2, 3.0], dist=8.2, haut=.5, cote=14, focale=28, ouverture=5, secousses=[[.58, .5]]), [dict(type="onde", t=.58, pos=[0, -1.5], couleur=RO, debris=40), dict(type="flash", pos=[0, -1.4, 1], t=.58, couleur=RO, force=2500, chute=5)],
     [lum([-3, -4, 5], [0, 2, 3], 650, CHO, 2), lum([3, 6, 7], [0, 2, 4], 1200, RO, 3)], [(.2, "souffle", 1), (.42, "boum", 1)])
plan(4.32, "vide", [nael([0, 0], 0, [[0, "attendre"], [1.0, "pointer"]], [[0, "malin"], [.9, "parle"], [2.1, "malin"]], vent=.7)], dict(type="gros_plan", cible=[0, 0, 2.45], dist=6.9, cote=-9, focale=48),
     [pan("RANG ???", [0, .5, 4.15], .55, couleur=GR, sous="Introuvable."), part(GR, 20, pos=[0, 1], zone=[5, 4], hauteur=4)], FACE(0), [(.55, "interface", .8)])
# --- LE MONDE
plan(6.8, "ville", foule([(-1.4, 0, 180, 1), (1.2, 1.4, 170, 4), (.1, 3.4, 185, 9)], "attendre", "neutre"), dict(type="travelling", de=[.5, -9, 1.5], vers=[.3, -5.4, 1.0], cible=[0, 9, 4.0], focale=30, ouverture=5.6, secousses=[[.7, .1]]),
     [dict(SEUIL, echelle=[[0, 0], [.45, 0], [1.2, 1]]), dict(type="flash", pos=[0, 9, 5], t=.5, couleur=CY, force=4000)], sons=[(.1, "ouverture", 1)])
plan(8.6, "ville", [p("f%d" % i, "figurant", var=v, trajet=[[0, x, y], [1.8, x * 1.1, y - 6.5]], act=[[-i * .3, "courir"]], ex="peur") for i, (x, y, v) in enumerate([(-1.5, 3, 1), (1.3, 4, 4), (-.1, 6, 9), (2.3, 6.5, 12)])],
     dict(type="contre_plongee", cible=[0, 6, 3.2], dist=13, haut=.7, cote=4, focale=34, ouverture=5.6, main=.05), [SEUIL, part(n=30, pos=[0, 5], zone=[9, 14])], [lum([3, -7, 4], [0, 0, 1.4], 350, "#FFD0A0", 2)], [(0, "foule_peur", .6)])
plan(10.4, "ville", [p("m%d" % i, "portier", trajet=[[0, x, y], [1.84, x * 1.15, y - 2.8]], act=[[-i * .5, "pas_lourd"]], echelle=e, couleurs=ROUGE) for i, (x, y, e) in enumerate([(0, 6, 2.5), (-2.9, 8, 1.8), (2.9, 8.6, 2.0)])],
     dict(type="contre_plongee", cible=[0, 5, 3.0], dist=12, haut=.45, cote=-7, focale=36, ouverture=5.6, secousses=[[.3, .08], [1.0, .1], [1.6, .1]]), [dict(SEUIL, couleur="#FF4A3A"), part(RO, 40, pos=[0, 3], zone=[9, 12])], sons=[(0, "rugir", .9), (.3, "pas", .8), (1.0, "pas", .9)])
plan(12.24, "ceremonie", foule([(-2.2, -3.2, 180, 2), (-.9, -3.6, 180, 7), (.9, -3.4, 180, 11), (2.2, -3.0, 180, 5)], "attendre", "neutre") + [p("g", "figurant", (0, 1.3), 180, "toucher", var=21, z=.4)],
     dict(type="revelation", de=[0, -6.2, 1.5], vers=[0, -9.8, 3.6], cible=[0, 4, 3.5], focale=30, ouverture=5.6), [dict(type="flash", pos=[0, 1.2, 2.2], t=1.55, couleur="#9FD0FF", force=700, chute=2.5)], sons=[(1.5, "brillance", .7)], options_decor=dict(cristal=[[0, "#8FD8FF", 2], [1.55, "#BFE6FF", 14]]))
plan(14.48, "vide", [p("g", "chasseur", (0, 0), 0, [[-.35, "pouvoir"]], "determine", var=8, vent=1, couleurs=dict(ELITE, lame=None), coiffure="long")],
     dict(type="contre_plongee", cible=[0, 0, 2.45], dist=7.2, haut=.5, cote=-12, focale=42, ouverture=3), [pan("ASTRE", [0, .7, 4.35], 0, couleur="#9FD0FF", etiquette="RANG 7 / 7", sous="Une légende."), dict(type="rayons", pos=[0, 1.6, 1.6], couleur="#9FD0FF", force=3), dict(type="aura", suivre="g", couleur="#9FD0FF", t=-.5)], FACE(0), [(0, "interface", .8)])
# --- MOI, C'EST NAEL
plan(15.84, "ville", [nael(trajet=[[0, 0, 1.2], [.5, 0, .2], [1.28, 0, .1]], act=[[0, "marcher"], [.4, "fier"]], ex=[[0, "parle"], [.95, "sourire"]], vent=1)], dict(type="zoom_dramatique", cible=[0, .1, 2.35], dist=7.4, dist2=6.0, cote=12, haut=-.9, focale=42, ouverture=2.4, secousses=[[.45, .08]]),
     [pan("NAEL", [0, 1.2, 4.0], .42, couleur=OR, sous="16 ans"), part(OR, 26, pos=[0, 1], zone=[4, 3])], SOL(0, .1, 1.2), [(.42, "interface", .8), (.42, "impact", .6)])
plan(17.12, "ceremonie", [nael([0, -4], 0, [[0, "biceps"]], [[0, "crie"], [.95, "triste"]], vent=.3)], dict(type="gros_plan", cible=[0, -4, 1.75], dist=6.3, cote=-6, focale=46, ouverture=2.6), lum=SOL(0, -4), sons=[(.2, "gresille", .4)])
VENT = [part("#FFE0A0", 40, pos=[0, 1], zone=[7, 6], vitesse=.5, taille=.03)]
plan(18.54, "colline", [nael([-.5, 0], 62, [[0, "attendre"]], [[0, "surpris"], [.6, "sourire"]], echelle=.72, vent=.6, regard=[0, .9]), p("lys", "lys", (.48, .05), -66, [[-.3, "offrir"]], "sourire", vent=.7, regard=[0, -.7])],
     dict(type="rotation", cible=[0, 0, 1.6], cote=-12, tour=18, dist=6.4, dist2=5.6, haut=-.2, focale=44, ouverture=2.4), VENT, [lum([1.5, -4.5, 3], [0, 0, 1.4], 260, "#FFE6C0", 2)], [(0, "brillance", .5)], ambiance="#FF9A5C", ambiance_force=.75, brume=.14, brume_couleur="#FF9E5E")
plan(20.06, "ville", [nael([0, 0], 14, [[-.15, "echarpe"]], [[0, "triste"]], vent=.5, regard=[0, -.8])], dict(type="zoom_dramatique", cible=[0, -.1, 1.75], dist=4.6, dist2=3.9, cote=-10, focale=52, ouverture=1.8), [part("#7FC8FF", 26, pos=[0, 1], zone=[4, 3], vitesse=-.4, taille=.03)],
     [lum([1.8, -3, 3], [0, 0, 1.7], 110, "#FFE0B8", 1), lum([-2.2, 1.6, 3], [0, 0, 1.8], 170, "#7FA8FF", 1)], [(0, "vent", .5)], ambiance_force=.35)
# --- LA CÉRÉMONIE
plan(21.6, "ceremonie", [p("ilan", "ilan", (0, 1.25), 180, [[.5, "toucher"]], "determine", z=.4)] + foule([(3.6, 2.6, -100, 2), (3.9, 4.0, -110, 7)], "attendre", "neutre"),
     dict(type="rotation", cible=[0, 1.6, 1.9], cote=-62, tour=24, dist=5.4, haut=.2, focale=38, ouverture=2.8), [dict(type="flash", pos=[0, 1.2, 2.2], t=2.0, couleur=OR, force=500, chute=3)], sons=[(.4, "suspense", .7), (2.0, "brillance", 1)], options_decor=dict(cristal=[[0, "#8FD8FF", 2], [2.0, OR, 16]]), lum=[lum([-3.5, -1.5, 3.5], [0, 1.3, 1.8], 160, "#FFE3C4")])
plan(23.84, "ceremonie", [p("ilan", "ilan", (0, -1.2), 0, "celebrer", "cri", marque=[[0, 12]])] + foule([(-2.4, .6, 10, 2), (2.4, .6, -10, 7), (-3.4, 1.6, 10, 11), (3.4, 1.6, -10, 14)], "acclamer", "rire"), dict(type="contre_plongee", cible=[0, -1.2, 2.5], dist=7.2, haut=.6, cote=8, focale=40, ouverture=3.5, secousses=[[0, .08]]),
     [pan("RANG OR", [0, -.4, 4.5], 0, etiquette="REGISTRE", sous="Ilan. Puissance 280."), dict(type="rayons", pos=[0, .6, 1.8]), part(OR, 60, pos=[0, -1], zone=[6, 4], vitesse=-1.6, taille=.05)], FACE(-1.2), [(0, "interface", 1), (0, "foule_joie", 1)])
plan(24.85, "ceremonie", [nael([0, -4], 6, "attendre", "blase", vent=.2, regard=[.8, 0])], dict(type="zoom_dramatique", cible=[0, -4, 1.85], dist=4.4, dist2=4.0, cote=-4, focale=52, ouverture=2), lum=SOL(0, -4))
plan(25.68, "ceremonie", [p("ilan", "ilan", (0, -4), 20, [[0, "fier"], [.75, "celebrer"]], [[0, "malin"], [.8, "rire"]], vent=.8)], dict(type="rotation", cible=[0, -4, 2.05], cote=-36, tour=44, dist=4.3, dist2=3.7, haut=.25, focale=50, ouverture=2),
     [part(OR, 45, pos=[0, -4], zone=[2, 1.6], hauteur=3.4, taille=.03), dict(type="rayons", pos=[0, -2.8, 2.0], force=2)], SOL(0, -4, 1.2), [(.05, "brillance", 1), (.8, "brillance", .7)])
plan(27.36, "ceremonie", [nael(trajet=[[0, 0, -2.6], [1.36, 0, -.6]], angle=180, act="marcher", vent=.4)] + foule([(-2.3, -1.6, 90, 2), (-2.4, -.2, 90, 7), (2.3, -1.5, -90, 11), (2.4, -.1, -90, 5)], "attendre", "neutre"), dict(type="poursuite", cible="nael", decalage=[.9, -4.6, .5], focale=34, ouverture=3.5), lum=[lum([0, -6, 5], [0, -1, 1.5], 260, "#FFE3C4", 2)], sons=[(0, "pas_leger", .8)])
CR = [[0, "#8FD8FF", 1], [.25, OR, 12], [1.1, OR, 3], [1.3, OR, 11], [1.5, OR, 2], [1.72, OR, 9], [1.95, OR, 1.5], [2.15, "#46506A", .05]]
plan(28.72, "ceremonie", [nael([0, 1.25], 180, [[-.4, "toucher"]], [[0, "surpris"], [2.2, "peur"]], z=.4)], dict(type="rotation", cible=[0, 1.7, 2.0], cote=-68, tour=20, dist=4.8, dist2=4.1, haut=.15, focale=42, ouverture=2.4),
     [dict(type="flash", pos=[0, 1.2, 2.2], t=.25, couleur=OR, force=260, chute=2)], [lum([-3.2, -1.2, 3.4], [0, 1.4, 1.9], 120, "#FFE3C4")], [(.2, "brillance", 1), (1.1, "gresille", .8), (1.6, "gresille", .8), (2.12, "extinction", 1)], options_decor=dict(cristal=CR))
plan(31.6, "ceremonie", [nael([0, -3], 0, "attendre", "surpris", marque=[[0, 0]])], dict(type="zoom_dramatique", cible=[0, -3, 2.55], dist=7.6, dist2=6.2, cote=0, focale=44, ouverture=2.5, secousses=[[0, .1]]),
     [pan("RANG ZÉRO", [0, -2.4, 4.25], 0, couleur=GR, sous="Aucune puissance.")], FACE(-3, 0, .8), [(0, "grave", 1), (0, "interface", .8)], ambiance_force=.25)
plan(32.72, "ceremonie", foule([(x, y - 6, a, v) for x, y, a, v in FO], "rire", "rire"), dict(type="contre_plongee", cible=[0, -5.6, 1.7], dist=5.9, haut=.8, cote=-14, focale=34, ouverture=3.5, main=.05), lum=[lum([-2.5, -11, 4], [0, -5.5, 1.6], 320, "#FFC8A0", 2.5)], sons=[(0, "foule_rire", 1)])
plan(34.88, "ceremonie", [nael([1.25, 1.5], -42, "attendre", "blase", z=.4, regard=[-.8, .2], marque=[[0, 0]])], dict(type="gros_plan", cible=[.62, 1.75, 2.05], dist=5.0, cote=-4, focale=44, ouverture=2.8, secousses=[[.1, .04], [.35, .04], [.6, .04], [.85, .04]]), lum=[lum([2.6, -2.2, 3.4], [.6, 1.6, 1.9], 170, "#FFE3C4")], sons=[(.05, "foule_rire", .5)],
     options_decor=dict(cristal=[[i * .13, "#FFB52E" if i % 2 else "#FF7A5A", 9 if i % 2 else 1.5] for i in range(10)]))
# --- LE BOULOT
plan(36.16, "ville", [nael([0, 0], 0, [[0, "porter"], [.55, "fier"]], [[0, "triste"], [.5, "parle"], [1.2, "sourire"]], sac=True, vent=.4)], dict(type="gros_plan", cible=[0, 0, 1.75], dist=6.4, cote=22, focale=42, ouverture=2.8), [part(n=14, pos=[0, 3], zone=[6, 6])], SOL(0, 0, 1.2), [(0, "pas_leger", .6)])
plan(37.76, "ville", EQ(4.2, "marcher", "determine", -1.6, 2.16) + [nael(trajet=[[0, -.55, 1.0], [2.16, -.55, -.7]], act="porter", ex="blase", sac=True)], dict(type="travelling", de=[1.7, -5.6, 1.0], vers=[.6, -6.4, 1.4], cible=[.1, 1.4, 1.75], focale=36, ouverture=4),
     [SEUIL, part(n=24, pos=[0, 3], zone=[8, 10])], [lum([3, -3, 4], [0, 2.5, 1.5], 330, "#FFD0A0", 2)], [(0, "pas_leger", .8)])
plan(39.92, "donjon", EQ(1.2, "marcher", "determine", -1.0, 1) + [nael(trajet=[[0, .72, 2.6], [1, .72, 1.6]], act="porter", ex="peur", sac=True)], dict(type="revelation", de=[1.8, -5.5, .8], vers=[.8, -7.2, 1.7], vise_de=[0, 1, 2.2], cible=[0, 1.2, 1.9], focale=32, ouverture=4.5), [PORTE, part(n=30)], [lum([2.5, -5, 4], [0, .5, 1.5], 300, "#FFD0A0", 2)], [(0, "vent", 1)])
plan(40.88, "donjon", EQ(.6, "surpris", "peur", 0, 1, 0) + [nael([-.62, -1.5], 0, "peur", "peur", sac=True)], dict(type="plan_large", cible=[0, .8, 1.7], dist=7.6, haut=.2, cote=8, focale=36, ouverture=4, secousses=[[.05, .22], [.5, .25], [.9, .2]]),
     [PORTE, part("#8A8078", 60, pos=[0, .5], zone=[7, 6], vitesse=-3, taille=.09, force=0, hauteur=6)], [lum([2.5, -5, 4], [0, .5, 1.5], 260, "#FFD0A0", 2)], [(0, "tremblement", 1)])
plan(42.0, "donjon", [p("c%d" % i, "chasseur", var=v, angle=a, trajet=[[0, x, y], [.7, x, y], [2.24, x * .7, y + 9]], act=[[0, "surpris"], [.62, "courir"]], ex=[[0, "peur"], [.62, "cri"]]) for i, (x, y, v, a) in enumerate([(-1.7, -.4, 1, [[0, 0], [.55, 180]]), (.6, -.8, 4, [[0, 10], [.65, 180]]), (1.9, .3, 6, [[0, 0], [.5, 180]])])] + [nael([-.5, -1.6], [[0, 0], [1.0, 60]], [[0, "attendre"], [1.1, "surpris"]], [[0, "peur"], [1.2, "blase"]], sac=True)],
     dict(type="travelling", de=[1.0, -7.2, 1.5], vers=[.5, -6.0, 1.7], cible=[0, 1, 1.75], focale=34, ouverture=4, main=.04), [PORTE], [lum([-2.5, -5, 4], [0, 0, 1.5], 280, "#FFD0A0", 2)], [(.6, "course", .9), (0, "tremblement", .4)])
plan(44.24, "donjon", [nael(trajet=[[0, 0, -.4], [1.3, 0, 4.2]], angle=180, act=[[0, "courir"], [1.32, "pointer"]], vent=1)], dict(type="poursuite", cible="nael", decalage=[.7, -5.4, .3], focale=34, ouverture=4), [dict(PORTE, echelle=[[0, 1], [.4, .95], [1.4, 0]]), dict(type="flash", pos=[0, 9, 3.7], t=1.36, couleur=CY, force=1500)], [lum([-2.5, -4, 4], [0, 1, 1.5], 200, "#FFD0A0", 2)], [(0, "course", .7), (.45, "fermeture", 1), (1.4, "impact", .9)])
plan(45.76, "donjon", [nael([0, 0], 0, "attendre", "blase", vent=.1)], dict(type="gros_plan", cible=[0, 0, 1.8], dist=4.6, cote=5, focale=50, ouverture=2), lum=SOL(0, 0, .8), sons=[(.1, "gresille", .3)], ambiance_force=.3)
# --- LE PORTIER
plan(46.58, "donjon", [nael([-.55, -2.2], 0, "peur", [[0, "blase"], [.55, "peur"]], vent=.2, regard=[.7, .3]), portier(trajet=[[0, .7, 4.6], [2.08, .6, 3.2]], act="pas_lourd")], dict(type="zoom_dramatique", cible=[.05, -1.2, 2.5], dist=6.6, dist2=5.6, cote=0, haut=-.9, focale=36, ouverture=4.5, secousses=[[.8, .06], [1.6, .1]]),
     [part("#8A8078", 20, vitesse=-.4, force=0)], [lum([1.2, -5, 2.4], [-.5, -2.2, 1.7], 90, "#FFE0B8", 1), lum([0, 8, 7], [0, 3, 4], 700, CY, 3)], [(0, "respiration", 1), (.8, "pas", .6), (1.6, "pas", .8)], ambiance_force=.2)
plan(48.66, "donjon", [nael([.9, -2.6], 180, "surpris", vent=.8), portier([0, 3.2], 0, [[-.15, "rugir"]])], dict(type="contre_plongee", cible=[0, 1.6, 3.3], dist=9.4, haut=.7, cote=-12, focale=30, ouverture=5, secousses=[[.1, .25]]), [part(CY, 40)], [lum([-3, -4, 5], [0, 3, 3.5], 700, CHO, 2), lum([0, 8, 7], [0, 3, 4], 1400, CY, 3)], [(0, "rugir", 1), (0, "grave", 1)])
plan(49.7, "donjon", [portier([0, 3], 0, "attendre")], dict(type="rotation", cible=[0, 2.4, 4.75], cote=-28, tour=24, dist=6.6, dist2=5.6, haut=-1.2, focale=44, ouverture=2.8), [part(CY, 25, pos=[0, 1], zone=[6, 5], hauteur=8)], [lum([-3, -2, 6], [0, 3, 5.6], 500, CHO, 1.5), lum([3, 6, 7], [0, 3, 5.6], 900, CY, 2)], [(0, "chaines", .8)])
KN = [[0, 0]] + [q for t in (1.0, 1.35, 1.7) for q in ([t, .42], [t + .1, 0])]
plan(51.14, "donjon", [portier([0, 3], 0, "attendre", fissure=KN)], dict(type="zoom_dramatique", cible=[0, 2.05, 3.35], dist=6.4, dist2=3.2, cote=-10, focale=44, ouverture=2.5, secousses=[[1.0, .07], [1.35, .07], [1.7, .09]]), [part(CY, 30, pos=[0, 1], zone=[4, 2.5], hauteur=6, taille=.022)], [lum([-2.4, -1.5, 4.6], [0, 2.4, 3.4], 200, CHO, 1.2)], [(0, "suspense", 1), (1.0, "toc", 1), (1.35, "toc", 1), (1.7, "toc", 1)])
CL = [lum([-3, -5, 5], [0, 1, 2.5], 700, CHO, 2), lum([3, 7, 7], [0, 2, 3], 1300, CY, 3)]
plan(53.3, "donjon", [nael(angle=180, trajet=[[0, 0, -1.6], [.3, 0, -1.6], [.62, 1.9, -1.9], [1.6, 2.0, -1.9]], act=[[0, "garde"], [.3, "esquive"], [1.25, "garde"]], ex="determine", vent=1), portier([0, 1.8], 0, [[.05, "frapper"]])],
     dict(type="contre_plongee", cible=[.3, .2, 2.6], dist=9.0, haut=.7, cote=-24, focale=30, ouverture=5, secousses=[[.6, .35]]), [dict(type="onde", t=.6, pos=[-.2, -1.4], debris=30)], CL, [(.3, "souffle", 1), (.42, "boum", .8)])
plan(54.9, "donjon", [nael(angle=[[0, 0], [.35, 0]], trajet=[[0, .3, -1.7], [.3, .3, -1.7], [.65, -1.3, -3.0], [1.44, -1.4, -3.1]], act=[[0, "garde"], [.28, "esquive"], [1.1, "garde"]], ex=[[0, "peur"], [1.0, "malin"]], vent=1), portier([0, 1.6], 0, [[0, "balayer"]])],
     dict(type="rotation", cible=[-.3, -1.2, 2.2], cote=16, tour=-34, dist=8.2, dist2=6.6, haut=-1.2, focale=32, ouverture=4.5, secousses=[[.52, .16]]), [part("#A89C90", 35, pos=[0, -1.5], zone=[6, 4], taille=.05, force=0)], CL, [(.3, "souffle", 1), (.95, "colonne", .6)], options_decor=dict(casse=[[1, -.6, .62]]))
plan(56.34, "donjon", [nael([0, -1.7], 0, [[0, "garde"], [.45, "surpris"]], [[0, "malin"], [.4, "surpris"], [.8, "peur"]], vent=.6, regard=[0, .9]), portier([0, 1.9], 0, [[.2, "marteler"]])], dict(type="zoom_dramatique", cible=[0, -1.8, 2.0], dist=5.6, dist2=4.4, cote=4, haut=-1.0, focale=36, ouverture=4), lum=[lum([1.6, -4.4, 1.2], [0, -1.7, 1.8], 90, "#FFE0B8", 1), lum([0, 6, 7], [0, 1.5, 4], 1100, CY, 3)], sons=[(.3, "montee", 1)])
plan(57.36, "donjon", [nael([0, -1.7], 180, "encaisser", vent=1), portier([0, 1.9], 0, [[-.42, "marteler"]])], dict(type="contre_plongee", cible=[0, .6, 3.0], dist=8.4, haut=.6, cote=-20, focale=30, ouverture=5, secousses=[[.28, .5]]), [dict(type="onde", t=.28, pos=[0, -1.2], debris=40), dict(type="flash", pos=[0, -1.3, 1.6], t=.28, couleur="#FFFFFF", force=3000, chute=6)], [lum([-3, -4, 5], [0, 2, 3], 600, CHO, 2)], [(0, "souffle", .8), (.12, "boum", 1)])
plan(58.4, "donjon", [nael([0, -1.5], 25, "au_sol", "ferme", vent=.2)], dict(type="travelling", de=[1.9, -5.4, .5], vers=[1.3, -4.4, .8], cible=[0, -1.8, 1.05], focale=42, ouverture=2.2), [part("#A89C90", 60, pos=[0, -1.5], zone=[5, 4], vitesse=-.5, taille=.05, force=0, hauteur=3)], [lum([-1.5, -1, 5], [0, -1.5, .8], 300, "#BFD0FF", .8), lum([2, -4.6, 2.2], [0, -1.6, 1], 130, "#FFD0A0", 1)], [(0, "acouphene", .7)], ambiance_force=.3)
BAT = [[0, .2]] + [q for t in (.45, .72, 1.3, 1.57) for q in ([t, 22], [t + .14, 1])]
plan(60.48, "donjon", [nael([0, -1.5], 12, "au_sol", [[0, "ferme"], [1.15, "surpris"]], vent=.3, marque=BAT)], dict(type="zoom_dramatique", cible=[0, -1.9, 1.15], dist=3.6, dist2=2.9, cote=-6, haut=.1, focale=48, ouverture=2), [part(OR, 26, pos=[0, -1.7], zone=[2.4, 1.6], hauteur=2.4, taille=.02)], [lum([1.8, -4.2, 1.6], [0, -1.7, 1.2], 90, "#FFD0A0", .9), lum([-1.8, .4, 3], [0, -1.6, 1.2], 170, "#9FB8FF", .9)], [(.42, "coeur", 1), (1.27, "coeur", 1)], ambiance_force=.25)
plan(62.16, "donjon", [nael([0, -1.5], 0, [[0, "au_sol"], [.7, "relever"]], [[0, "surpris"]], regard=[0, .9], vent=.5, marque=[[0, 1], [1.8, 14]])], dict(type="gros_plan", cible=[0, -1.5, 2.45], dist=7.6, cote=-10, haut=-.6, focale=42, ouverture=2.8, secousses=[[1.84, .1]]),
     [pan("COUP MÉMORISÉ", [0, -.7, 4.2], 1.8, etiquette="ÉCHO 1 / 1", sous="Le Portier. Force 220."), part(OR, 26, pos=[0, -1.5], zone=[4, 3])], FACE(-1.5), [(1.75, "interface", 1), (1.8, "impact", .8)])
plan(65.44, "donjon", [nael([0, -1.5], 0, [[0, "voir_main"], [1.3, "serrer"]], [[0, "surpris"], [.55, "parle"], [1.5, "malin"]], vent=.5, marque=[[0, 10], [1.3, 26]])], dict(type="zoom_dramatique", cible=[-.1, -1.7, 1.85], dist=4.5, dist2=3.5, cote=-9, focale=48, ouverture=2), [part(OR, 30, pos=[0, -1.6], zone=[3, 2], hauteur=3, taille=.025)], FACE(-1.5, 0, .7), [(1.3, "energie", .7)])
# --- LA RÉPLIQUE : vocal « huss » fourni par l'utilisateur, un coup de poing par « huss »
HUSS = (.43, .66, .85, 1.42, 1.64, 1.83)
plan(67.52, "donjon", [nael([0, -1.5], 15, [[-.15, "relever"]], "determine", vent=.8), portier([0, 5], 0, "attendre")], dict(type="contre_plongee", cible=[0, -1.5, 1.65], dist=5.6, haut=.4, cote=14, focale=36, ouverture=2.6), [part("#A89C90", 30, pos=[0, -1.5], zone=[5, 4], taille=.04, force=0)], FACE(-1.5), [(.1, "montee", .7)])
plan(68.48, "donjon", [nael([0, -1.5], -8, [[-.1, "echarpe"]], "determine", vent=1)], dict(type="zoom_dramatique", cible=[0, -1.6, 1.75], dist=3.9, dist2=3.3, cote=10, focale=52, ouverture=1.8), [part(OR, 20, pos=[0, -1.6], zone=[3, 2], hauteur=3, taille=.02)], FACE(-1.5, 0, .8), [(.35, "souffle", .4)])
plan(69.84, "donjon", [nael([0, -3], 180, "attendre", vent=1), portier([0, 3], 0, [[0, "attendre"], [1.2, "rugir"]])], dict(type="revelation", de=[.9, -6.6, .7], vers=[1.5, -9.2, 1.5], vise_de=[0, -2, 1.6], cible=[0, 1, 3.3], focale=32, ouverture=5), [part(CY, 40), part(OR, 20, pos=[0, -3], zone=[3, 3])], CL, [(0, "pas", .7), (1.2, "respiration", 1)])
plan(72.26, "donjon", [nael([0, -1.5], 0, "attendre", [[0, "determine"], [.62, "parle"], [1.0, "determine"], [1.45, "malin"]], vent=1)], dict(type="zoom_dramatique", cible=[0, -1.8, 1.92], dist=4.4, dist2=2.35, cote=4, focale=52, ouverture=1.8), [part(OR, 20, pos=[0, -1.8], zone=[3, 1.5], hauteur=3, taille=.02)], [lum([1.6, -3.8, 1.2], [0, -1.6, 1.9], 90, OR, .8), lum([-1.8, -.5, 3], [0, -1.6, 1.9], 110, CY, .8)], [(.75, "aspiration", .8)])
plan(74.15, "donjon", [nael([0, -1.5], 0, "huss", [[0, "huss"], [2.1, "malin"]], vent=1, marque=[[0, 30]])], dict(type="rotation", cible=[0, -1.5, 2.0], cote=-26, tour=44, dist=6.0, dist2=4.0, haut=-.9, focale=40, ouverture=3, secousses=[[t, .1 if t < 1 else .17] for t in HUSS]),
     [dict(type="rayons", pos=[0, .9, 2.0], couleur=OR, force=2.2), part(OR, 60, pos=[0, -1], zone=[5, 4], vitesse=1.6, taille=.045), dict(type="flash", pos=[0, .5, 2.6], t=1.42, couleur=OR, force=900, chute=3)], FACE(-1.5, 0, 1.1), [(t, "impact", .22 if t < 1 else .35) for t in HUSS])
plan(76.5, "donjon", [nael([0, -1.5], 0, [[-.2, "pouvoir"]], "cri", vent=1)], dict(type="rotation", cible=[0, -1.2, 2.4], cote=-30, tour=50, dist=7, dist2=6.2, haut=-1.2, focale=36, ouverture=3.5, secousses=[[0, .08], [.5, .15]]),
     [dict(type="aura", suivre="nael", t=-.5), dict(type="eclairs", suivre="nael"), dict(type="onde", t=.1, pos=[0, -1.5], couleur=OR, debris=22), part(OR, 45, pos=[0, -1], zone=[6, 5], vitesse=1.6)], FACE(-1.5, 0, .6), [(0, "energie", 1), (.1, "montee", 1)])
plan(77.35, "donjon", [nael([0, -4.2], 180, "coup", "cri", vent=1), portier([0, 3.4], 0, [[0, "surpris"], [.75, "projete"]])], dict(type="contre_plongee", cible=[0, .4, 2.9], dist=9.4, haut=.9, cote=-19, focale=32, ouverture=5, secousses=[[.72, .45]]),
     [dict(type="poing", t=.42, de=[0, -3.4, 2.6], vers=[0, 3.0, 3.2], duree=.3, taille=1.25), dict(type="onde", t=.42, pos=[0, -4], couleur=OR, debris=12), dict(type="flash", pos=[0, 1, 3.3], t=.72, couleur=OR, force=5000, chute=5), dict(type="aura", suivre="nael", t=-1)], [lum([-4, -5, 5], [0, 1, 2.5], 600, "#FFD0A0", 2)], [(.3, "souffle", 1), (.5, "boum", 1)])
plan(78.7, "donjon", [portier(trajet=[[0, 3.6, -4], [1.5, 3.7, 9.2]], act=[[-.1, "projete"], [1.6, "vaincu"]])], dict(type="travelling", de=[-2.6, -7.2, 2.0], vers=[-1.6, -3.4, 2.4], cible=[3.4, 3.6, 2.8], focale=28, ouverture=5.6, secousses=[[.42, .2], [.86, .22], [1.3, .3]]),
     [dict(type="flash", pos=[2.4, y, 3], t=t, couleur=OR, force=1600, chute=8) for y, t in ((-.4, .42), (3.4, .86), (7, 1.3))], [lum([-3, -6, 6], [3, 3, 2.5], 1100, "#FFD0A0", 3)], [(.3, "colonne", 1), (.74, "colonne", 1), (1.15, "colonne", 1)], options_decor=dict(casse=[[1, .6, .4], [1, 4.4, .84], [1, 8.2, 1.28]]))
plan(80.4, "donjon", [nael([0, -2], 0, [[0, "danse"]], [[0, "rire"], [1.9, "surpris"]], vent=.6), portier([1.6, 5], 0, "vaincu")], dict(type="travelling", de=[-.6, -7.8, 1.3], vers=[.4, -7.0, 1.5], cible=[.1, -1.5, 1.7], focale=38, ouverture=3.5), [part(OR, 45, pos=[0, -2], zone=[5, 4], vitesse=-1.4, taille=.05), dict(type="rayons", pos=[0, .2, 1.8], force=2)], SOL(0, -2, 1.3), [(0, "victoire", .8)])
# --- CLIFFHANGER
FI = [lum([-2.6, .5, 4], [0, 4.6, 2.1], 260, "#BFD0FF", 1.2)]
plan(82.56, "donjon", [portier([0, 5], 0, "vaincu", fissure=[[0, 0], [.55, .4], [.7, .3], [.95, 1]])], dict(type="zoom_dramatique", cible=[0, 4.5, 1.9], dist=5.4, dist2=3.9, cote=-8, haut=.9, focale=42, ouverture=2.5, secousses=[[.55, .08], [.95, .12]]), [part("#8A8078", 30, pos=[0, 3], zone=[4, 3], vitesse=-.6, taille=.04, force=0)], FI, [(.5, "craque", .9), (.9, "craque", 1)])
plan(84.2, "donjon", [nael(trajet=[[0, .2, -.6], [2.2, .1, 1.0]], angle=180, act="marcher", vent=.3), portier([0, 5], 0, "vaincu", fissure=[[0, 1]])], dict(type="travelling", de=[1.5, -5.4, 1.5], vers=[1.1, -3.9, 1.7], cible=[0, 3, 1.95], focale=36, ouverture=3.5), [part(CY, 20, pos=[0, 3], zone=[4, 4])], FI, [(0, "suspense", 1), (0, "pas_leger", .4)], ambiance_force=.3)
OE = [lum([-1.5, 2, 3.2], [0, 4.6, 2.1], 45, "#FFE0B0", .6)]
plan(86.4, "donjon", [portier([0, 5], 0, "vaincu", fissure=[[0, 1]], oeil=True)], dict(type="zoom_dramatique", cible=[0, 4.45, 2.2], dist=4.4, dist2=2.5, cote=0, haut=.8, focale=50, ouverture=2.8), [part(OR, 20, pos=[0, 3.6], zone=[3, 1.5], taille=.015, vitesse=.25)], OE, [(.1, "coeur", 1), (1.1, "coeur", 1)], ambiance_force=.25)
plan(88.5, "donjon", [nael([0, 0], 0, "attendre", [[0, "surpris"], [1.2, "triste"]], regard=[0, -.3], vent=.3)], dict(type="zoom_dramatique", cible=[0, -.2, 1.85], dist=4.2, dist2=3.0, cote=-8, focale=52, ouverture=1.8), [part(CY, 20, pos=[0, 0], zone=[3, 3], hauteur=3, taille=.02)], [lum([1.4, -3, 1.2], [0, 0, 1.8], 70, OR, .8), lum([-2, 1.4, 3], [0, 0, 1.8], 120, "#7FC8FF", .8)], [(.3, "coeur", 1), (1.3, "coeur", 1)])
plan(90.6, "colline", [p("lys", "lys", (0, 0), [[0, 60], [.15, 60], [.6, 8]], "attendre", [[0, "neutre"], [.5, "sourire"]], vent=1)], dict(type="zoom_dramatique", cible=[0, 0, 1.8], dist=5.0, dist2=4.2, cote=-6, focale=50, ouverture=2), VENT, [lum([1.5, -4.5, 3], [0, 0, 1.6], 240, "#FFE6C0", 2)], [(0, "brillance", .5)], ambiance="#FF9A5C", ambiance_force=.75, brume=.14, brume_couleur="#FF9E5E")
plan(92.1, "colline", [nael([-1.05, -.1], 162, [[0, "attendre"]], "triste", vent=.7)], dict(type="revelation", de=[.7, -3.6, 1.5], vers=[.9, -5.0, 1.9], cible=[-.15, 1.4, 1.2], focale=38, ouverture=4), [part("#9FB4E8", 90, pos=[0, 0], zone=[8, 7], vitesse=-5, taille=.02, force=0, hauteur=6)], sons=[(0, "vent", 1), (.1, "grave", .8)], options_decor=dict(tombe=True), ambiance_force=.6, lum=[lum([2.4, -2.6, 3.4], [0, 1.6, 1], 330, "#BFD0FF", 1.2)])
plan(94.1, "donjon", [portier([0, 5], 0, "vaincu", fissure=[[0, 1]], oeil=True, doigts=[[0, 0], [.35, 1]])], dict(type="zoom_dramatique", cible=[0, 4.45, 2.2], dist=3.1, dist2=2.5, cote=0, haut=.8, focale=50, ouverture=3.2, secousses=[[.35, .1]]), [part(OR, 20, pos=[0, 3.6], zone=[3, 1.5], taille=.015, vitesse=.25)], [lum([-1.5, 1.6, 3.4], [0, 4.6, 2.1], 90, "#FFE0B0", .6)], [(.33, "toc", 1), (.4, "grave", 1)], ambiance_force=.25)

FIN = 95.5
for a, b in zip(Z, Z[1:] + [dict(debut=FIN)]):
    a["duree"] = round(b["debut"] - a["debut"], 3)
R = os.path.dirname(os.path.abspath(__file__))
json.dump(dict(id="ep01v2", titre="Rang Zéro", audio=dict(voix="assets/audio/voix/ep01_nael.mp3", mots="univers/ep01_mots.json", musique="assets/audio/ep01_musique.mp3", replique=[74.1, 76.7],
    volume_musique=[[0, 1], [44.2, .8], [57.6, .35], [65.4, .9], [72.9, .12], [74.15, .1], [76.5, 1.25], [82.4, .4], [84.2, .3], [94.1, 1.2]], extraits=[dict(fichier="assets/audio/voix/huss.mp3", t=74.2, remplace=[74.1, 77.2])], volume_voix=[[0, 1], [86.2, 2.1], [88.4, 1.25], [92.2, 1.7]],
    importants=["vis", "meurs", "seuils", "monstres", "rang", "nael", "or", "zéro", "sœur", "portier", "enferme", "esquive", "troisième", "mémorisé", "rendre", "relève", "écharpe", "colonnes", "fissurée", "enterrée", "voix"]), scenes=Z),
    open(os.path.join(R, "ep01v2.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(Z), "plans, moyenne %.2f s" % (FIN / len(Z)))

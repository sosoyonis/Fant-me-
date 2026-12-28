"""Découpage de l'épisode 1 : écrit projects/ep01.json. Les débuts de plans viennent des temps de la voix."""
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

# --- HOOK
plan(0, "donjon", [nael([0, -1.5], 180, [[0, "attendre"], [1.5, "surpris"]], vent=.7), portier(trajet=[[0, 0, 8.4], [3.04, 0, 4.6]], act="pas_lourd")],
     dict(type="revelation", de=[1.3, -5.4, .7], vers=[1.0, -8.8, 2.2], vise_de=[0, -1.5, 1.5], cible=[0, 3, 2.9], focale=32, ouverture=4, secousses=[[.75, .06], [1.55, .08], [2.35, .1]]),
     [PORTE, part(n=45)], [lum([-2.6, -3.6, 3.6], [0, -1.5, 1.4], 260, "#FFB878", 1), lum([3, -3, 5], [0, 5, 3.5], 700, "#9FB4FF", 3)], [(0, "grave", 1), (.75, "pas", .8), (1.55, "pas", .9), (2.35, "pas", 1)])
plan(3.04, "vide", [nael([0, 0], 0, "voir_main", [[0, "neutre"], [1.1, "triste"]], marque=[[0, 6], [1.2, .3]])], dict(type="gros_plan", cible=[0, 0, 2.35], dist=7.4, cote=-8, focale=48),
     [pan("RANG ???", [0, .5, 4.15], .3, couleur=GR, sous="Introuvable dans le Registre."), part(GR, 20, pos=[0, 1], zone=[5, 4], hauteur=4)], FACE(0), [(.3, "interface", .8), (1.2, "extinction", .7)])
# --- INTRODUCTION
plan(5.6, "ville", foule([(-1.4, 0, 180, 1), (1.2, 1.4, 170, 4), (.1, 3.4, 185, 9)], "attendre", "neutre"), dict(type="travelling", de=[.5, -9, 1.5], vers=[.3, -5.2, 1.0], cible=[0, 9, 4.0], focale=30, ouverture=5.6, secousses=[[.9, .08]]),
     [dict(SEUIL, echelle=[[0, 0], [.7, 0], [1.6, 1]]), dict(type="flash", pos=[0, 9, 5], t=.75, couleur=CY, force=4000)], sons=[(.5, "ouverture", 1)])
plan(8.8, "ville", [p("f%d" % i, "figurant", var=v, trajet=[[0, x, y], [1.84, x * 1.1, y - 6.5]], act=[[-i * .3, "courir"]], ex="peur") for i, (x, y, v) in enumerate([(-1.5, 3, 1), (1.3, 4, 4), (-.1, 6, 9), (2.3, 6.5, 12)])],
     dict(type="contre_plongee", cible=[0, 6, 3.2], dist=13, haut=.7, cote=4, focale=34, ouverture=5.6, main=.05), [SEUIL, part(n=30, pos=[0, 5], zone=[9, 14])], [lum([3, -7, 4], [0, 0, 1.4], 350, "#FFD0A0", 2)], [(0, "foule_peur", .6)])
plan(10.64, "ville", [p("m%d" % i, "portier", trajet=[[0, x, y], [2.32, x * 1.15, y - 3]], act=[[-i * .5, "pas_lourd"]], echelle=e, couleurs=dict(lueur=RO, corps="#2A2024")) for i, (x, y, e) in enumerate([(0, 6, 2.5), (-2.9, 8, 1.8), (2.9, 8.6, 2.0)])],
     dict(type="contre_plongee", cible=[0, 5, 3.0], dist=12, haut=.45, cote=-7, focale=36, ouverture=5.6, secousses=[[.4, .07], [1.2, .09], [2.0, .09]]), [dict(SEUIL, couleur="#FF4A3A"), part(RO, 40, pos=[0, 3], zone=[9, 12])], sons=[(.1, "rugir", .9), (.4, "pas", .8), (1.2, "pas", .9)])
plan(12.96, "ceremonie", [nael(trajet=[[0, -.75, -4.2], [1.92, -.75, -6]], act="marcher", ex="sourire"), p("ilan", "ilan", trajet=[[0, .75, -4.2], [1.92, .75, -6]], act=[[-.2, "marcher"]], ex="sourire")],
     dict(type="travelling", de=[.4, -9.6, 1.9], vers=[.3, -11.2, 1.9], cible=[0, -5.4, 1.75], doux=False, focale=40, ouverture=2.8), lum=[lum([2.5, -9.5, 3.6], [0, -5.5, 1.6], 200, "#FFE3C4", 2)], sons=[(0, "pas_leger", .5)])
plan(14.88, "vide", [nael([0, 0], 0, [[-.35, "voir_main"]], "surpris", marque=[[0, 0], [.45, 14]])], dict(type="gros_plan", cible=[-.4, -.45, 1.72], dist=3.1, cote=-20, focale=58, ouverture=2.2),
     [dict(type="flash", pos=[-.5, -1.1, 1.6], t=.45, couleur=OR, force=60, chute=1.5), part(OR, 26, pos=[-.4, -.4], zone=[1.6, 1.2], hauteur=3, taille=.02, t=.45)], FACE(0, 0, .7), [(.4, "brillance", 1)])
plan(16.32, "ceremonie", foule([(-2.2, -3.2, 180, 2), (-.9, -3.6, 180, 7), (.9, -3.4, 180, 11), (2.2, -3.0, 180, 5)], "attendre", "neutre") + [p("g", "figurant", (0, 1.3), 180, "toucher", var=21, z=.4)],
     dict(type="revelation", de=[0, -6.5, 1.6], vers=[0, -9.5, 3.4], cible=[0, 4, 3.5], focale=30, ouverture=5.6), sons=[(0, "choeur", .7)], options_decor=dict(cristal=[[0, "#8FD8FF", 3]]))
plan(18.26, "vide", [p("g", "figurant", (0, 0), 0, "peur", "triste", var=3, coiffure="court")], dict(type="gros_plan", cible=[0, 0, 2.3], dist=7.2, cote=10, focale=48), [pan("ARGILE", [0, .5, 4.1], .05, couleur="#B07A52", etiquette="RANG 1 / 7", sous="Faible.")], FACE(0, 0, .8), [(.05, "interface", .8)], options_decor=dict(couleur="#8A5A3A", contre=500))
plan(20.18, "vide", [p("g", "chasseur", (0, 0), 0, "pouvoir", "determine", var=8, couleurs=dict(haut="#F0EDE4", accent="#FFD36A", cheveux="#F2F0EA", meche="#F2F0EA", metal="#F4CF7A"), coiffure="long")],
     dict(type="contre_plongee", cible=[0, 0, 2.45], dist=7.2, haut=.5, cote=-12, focale=42, ouverture=3), [pan("ASTRE", [0, .7, 4.35], .05, couleur="#9FD0FF", etiquette="RANG 7 / 7", sous="Légende."), dict(type="rayons", pos=[0, 1.6, 1.6], couleur="#9FD0FF", force=3), dict(type="aura", suivre="g", couleur="#9FD0FF", t=0)], FACE(0), [(.05, "interface", .8), (.6, "montee", .8)])
# --- LA CEREMONIE
plan(22.26, "ceremonie", [p("ilan", "ilan", (0, 1.25), 180, [[.2, "toucher"]], "determine", z=.4)] + foule([(3.6, 2.6, -100, 2), (3.9, 4.0, -110, 7)], "attendre", "neutre"),
     dict(type="rotation", cible=[0, 1.6, 1.9], cote=-62, tour=22, dist=5.4, haut=.2, focale=38, ouverture=2.8), [dict(type="flash", pos=[0, 1.2, 2.2], t=1.75, couleur=OR, force=500, chute=3)], sons=[(.2, "suspense", .7), (1.75, "brillance", 1)], options_decor=dict(cristal=[[0, "#8FD8FF", 2], [1.75, OR, 16]]), lum=[lum([-3.5, -1.5, 3.5], [0, 1.3, 1.8], 160, "#FFE3C4")])
plan(24.58, "ceremonie", [p("ilan", "ilan", (0, -1.2), 0, "celebrer", "cri", marque=[[0, 12]])], dict(type="contre_plongee", cible=[0, -1.2, 2.5], dist=7, haut=.6, cote=10, focale=42, ouverture=3),
     [pan("RANG OR", [0, -.4, 4.5], 0, etiquette="REGISTRE", sous="Ilan. Puissance 280."), dict(type="rayons", pos=[0, .6, 1.8]), part(OR, 40, pos=[0, -1], zone=[5, 4], vitesse=-1.6, taille=.05)], FACE(-1.2), [(0, "interface", 1), (0, "victoire", .8)])
FO = [(-2.3, .2, 5, 2), (-1.15, .7, 0, 7), (0, .3, 0, 11), (1.15, .8, -5, 5), (2.3, .2, -5, 14), (-1.7, 2.0, 0, 17), (-.5, 2.1, 0, 19), (.6, 2.0, 0, 23), (1.8, 2.1, 0, 26)]
plan(25.7, "ceremonie", foule([(x, y - 6, a, v) for x, y, a, v in FO], "acclamer", "rire"), dict(type="travelling", de=[-1.6, -11.4, 1.5], vers=[1.4, -10.8, 1.8], cible=[0, -5.4, 1.75], focale=36, ouverture=3.5), [part(OR, 60, pos=[0, -6], zone=[7, 6], vitesse=-1.8, taille=.055, hauteur=4.5)],
     [lum([2.5, -11, 4], [0, -5.5, 1.6], 320, "#FFE3C4", 2.5)], [(0, "foule_joie", 1)])
plan(27.62, "ceremonie", [nael([-.75, -4], 12, "attendre", [[0, "peur"], [1.1, "sourire"]], regard=[.6, 0]), p("ilan", "ilan", (.75, -3.9), -25, [[0, "acclamer"], [.6, "pointer"]], "sourire")],
     dict(type="gros_plan", cible=[0, -4, 1.7], dist=5.4, cote=6, focale=44, ouverture=2.2), lum=[lum([2.2, -7, 3.4], [0, -4, 1.6], 170, "#FFE3C4", 1.6)], sons=[(0, "pas_leger", .3)])
plan(29.86, "ceremonie", [nael([0, -3], 0, [[-.4, "voir_main"]], [[0, "surpris"], [1.5, "peur"]], marque=[[0, 12], [.55, 1], [.7, 12], [.95, .6], [1.1, 9], [1.3, 1], [1.45, 5], [1.7, 0]])],
     dict(type="zoom_dramatique", cible=[-.35, -3.4, 1.75], dist=3.6, dist2=2.8, cote=-18, focale=54, ouverture=2), lum=[lum([2, -5.6, 3], [0, -3, 1.6], 90, "#FFE3C4")], sons=[(.55, "gresille", .7), (1.1, "gresille", .7), (1.7, "extinction", 1)])
plan(32.42, "ceremonie", [nael([0, -3], 0, "attendre", "surpris", marque=[[0, 0]])], dict(type="zoom_dramatique", cible=[0, -3, 2.55], dist=7.6, dist2=6.6, cote=0, focale=44, ouverture=2.5),
     [pan("RANG ZÉRO", [0, -2.4, 4.25], 0, couleur=GR, sous="Aucune puissance détectée.")], FACE(-3, 0, .8), [(0, "grave", 1), (0, "interface", .8)], ambiance_force=.25)
plan(33.4, "ceremonie", foule([(x, y - 6, a, v) for x, y, a, v in FO], "rire", "rire"), dict(type="contre_plongee", cible=[0, -5.6, 1.7], dist=5.6, haut=.8, cote=-12, focale=34, ouverture=3.5, main=.04), lum=[lum([-2.5, -11, 4], [0, -5.5, 1.6], 300, "#FFC8A0", 2.5)], sons=[(0, "foule_rire", 1)])
plan(34.6, "ceremonie", [nael([0, -3], 0, "attendre", [[0, "triste"], [.8, "ferme"]], marque=[[0, 0]])] + foule([(-2.0, -1.9, 40, 2), (-2.6, -3.6, 80, 7), (2.0, -1.8, -40, 5), (2.6, -3.5, -80, 14), (-.8, -.9, 12, 17), (.9, -.8, -12, 23)], "rire", "rire"),
     dict(type="rotation", cible=[0, -3, 1.6], cote=-14, tour=24, dist=7.2, dist2=6.2, haut=.9, focale=42, ouverture=2), lum=[lum([0, -6, 5], [0, -3, 1.5], 200, "#A8C4FF", 1)], sons=[(0, "foule_rire", .8)])
# --- L'ABANDON
plan(35.86, "ville", [nael([.6, -3.2], 180, [[0, "attendre"], [1.2, "surpris"]], vent=.8)], dict(type="travelling", de=[-.8, -8.6, 1.1], vers=[-.4, -7.2, 1.5], cible=[0, 8, 3.6], focale=30, ouverture=5.6, secousses=[[1.0, .09]]),
     [dict(SEUIL, echelle=[[0, 0], [.8, 0], [1.5, 1]]), dict(type="flash", pos=[0, 9, 5], t=.85, couleur=CY, force=4000)], [lum([-3, -6, 4], [.6, -3, 1.4], 160, "#FFC890", 1.2)], [(.6, "ouverture", 1)])
EQ = lambda y, act, ex, dy=0, d=1, a=0, **k: [p("c%d" % i, "chasseur", var=v, trajet=[[0, x, y + yy], [d, x, y + yy + dy]], angle=a, act=[[-i * .25, act]], ex=ex, **k) for i, (x, yy, v) in enumerate([(-1.25, 0, 1), (0.05, -.7, 4), (1.35, .1, 6)])]
plan(38.02, "ville", EQ(4.2, "marcher", "determine", -1.8, 2.96) + [nael(trajet=[[0, -.55, .9], [2.96, -.55, -.9]], act="porter", ex="triste", sac=True)], dict(type="travelling", de=[1.7, -5.6, 1.0], vers=[.6, -6.4, 1.4], cible=[.1, 1.4, 1.75], focale=36, ouverture=4),
     [SEUIL, part(n=24, pos=[0, 3], zone=[8, 10])], [lum([3, -3, 4], [0, 2.5, 1.5], 330, "#FFD0A0", 2)], [(0, "pas_leger", .7)])
plan(40.98, "donjon", EQ(.6, "surpris", "peur", 0, 1, 0) + [nael([-.3, 2.6], 0, "peur", "peur", sac=True)], dict(type="plan_large", cible=[0, .8, 1.7], dist=7.6, haut=.2, cote=8, focale=36, ouverture=4, secousses=[[.05, .2], [.6, .22], [1.2, .25]]),
     [PORTE, part("#8A8078", 60, pos=[0, .5], zone=[7, 6], vitesse=-3, taille=.09, force=0, hauteur=6)], [lum([2.5, -5, 4], [0, .5, 1.5], 260, "#FFD0A0", 2)], [(0, "tremblement", 1)])
plan(42.74, "donjon", EQ(1.5, "courir", "cri", 7.5, 1.2, 180) + [nael([-1.5, -.6], 180, "surpris", "surpris", sac=True)], dict(type="travelling", de=[1.0, -6.4, 1.2], vers=[.7, -5.6, 1.4], cible=[0, 2, 1.8], focale=34, ouverture=4, main=.05), [PORTE], [lum([-2.5, -5, 4], [0, 0, 1.5], 260, "#FFD0A0", 2)], [(0, "course", .8), (.1, "tremblement", .5)])
plan(43.94, "donjon", [nael(trajet=[[0, 0, 0], [1.4, 0, 4.4]], angle=180, act=[[0, "courir"], [1.45, "pointer"]], vent=1)], dict(type="poursuite", cible="nael", decalage=[.7, -5.4, .3], focale=34, ouverture=4), [dict(PORTE, echelle=[[0, 1], [.5, .95], [1.55, 0]]), dict(type="flash", pos=[0, 9, 3.7], t=1.5, couleur=CY, force=1500)], [lum([-2.5, -4, 4], [0, 1, 1.5], 200, "#FFD0A0", 2)], [(0, "course", .7), (.6, "fermeture", 1), (1.55, "impact", .9)])
# --- LE PORTIER
plan(46.18, "donjon", [nael([0, 0], 0, "regarder", "peur")], dict(type="revelation", de=[0, -4.5, 1.6], vers=[1.5, -8.5, 6.2], cible=[0, .5, 1.0], focale=34, ouverture=5), [part("#8A8078", 20, vitesse=-.4, force=0)], [lum([0, -1, 8], [0, 0, 0], 420, "#A8C4FF", .6)], [(0, "vent", .8)], ambiance_force=.25)
plan(47.46, "donjon", [nael([.9, -2.6], 180, "surpris", vent=.8), portier([0, 3.2], 0, "rugir")], dict(type="contre_plongee", cible=[0, 1.6, 3.3], dist=9.4, haut=.7, cote=-12, focale=30, ouverture=5, secousses=[[.35, .16]]), [part(CY, 40)], [lum([-3, -4, 5], [0, 3, 3.5], 700, "#FFB070", 2), lum([0, 8, 7], [0, 3, 4], 1400, CY, 3)], [(.2, "rugir", 1), (0, "grave", 1)])
plan(49.46, "donjon", [portier([0, 3], 0, "attendre")], dict(type="rotation", cible=[0, 2.4, 4.75], cote=-28, tour=24, dist=6.6, dist2=5.6, haut=-1.2, focale=44, ouverture=2.8), [part(CY, 25, pos=[0, 1], zone=[6, 5], hauteur=8)], [lum([-3, -2, 6], [0, 3, 5.6], 500, "#FFB070", 1.5), lum([3, 6, 7], [0, 3, 5.6], 900, CY, 2)], [(0, "respiration", .9)])
plan(51.22, "donjon", [nael([.5, -1.6], 180, "peur", vent=.4), portier(trajet=[[0, 0, 4.4], [2.16, 0, 3.0]], act="pas_lourd")], dict(type="zoom_dramatique", cible=[0, 2.5, 3.1], dist=9.2, dist2=6.8, haut=-.8, cote=-8, focale=38, ouverture=3.5, secousses=[[.7, .1], [1.5, .12]]), [], [lum([-3, -3, 5], [0, 3, 3.5], 600, "#FFB070", 2)], [(.7, "pas", 1), (1.5, "pas", 1), (1.2, "chaines", .7)])
plan(53.38, "donjon", [portier([0, 3], 0, "attendre")], dict(type="zoom_dramatique", cible=[0, 2.05, 3.35], dist=6.4, dist2=3.4, cote=-10, focale=44, ouverture=2.5), [part(CY, 30, pos=[0, 1], zone=[4, 2.5], hauteur=6, taille=.022)], [lum([-2.4, -1.5, 4.6], [0, 2.4, 3.4], 200, "#FFB070", 1.2)], [(0, "suspense", 1)])
KN = [[0, 0]] + [q for t in (.12, .48, .84) for q in ([t, .42], [t + .1, 0])]
plan(55.98, "donjon", [portier([0, 3], 0, "attendre", fissure=KN)], dict(type="gros_plan", cible=[0, 2.05, 3.35], dist=3.2, cote=8, focale=50, ouverture=2.5, secousses=[[.12, .07], [.48, .07], [.84, .09]]), [], [lum([-2.4, -1.5, 4.6], [0, 2.4, 3.4], 170, "#FFB070", 1.2)], [(.12, "toc", 1), (.48, "toc", 1), (.84, "toc", 1)])
# --- LE COUP
plan(57.26, "donjon", [nael([0, -1.7], 180, "encaisser", vent=1), portier([0, 1.9], 0, [[-.2, "marteler"]])], dict(type="contre_plongee", cible=[0, .6, 3.0], dist=8.4, haut=.6, cote=-20, focale=30, ouverture=5, secousses=[[.5, .35]]), [dict(type="onde", t=.5, pos=[0, -1.2], debris=36)], [lum([-3, -4, 5], [0, 2, 3], 600, "#FFB070", 2)], [(.15, "souffle", 1), (.5, "boum", 1)])
plan(58.54, "donjon", [nael([0, -1.5], 25, "au_sol", "ferme", vent=.2)], dict(type="travelling", de=[1.7, -4.9, .5], vers=[1.3, -4.4, .8], cible=[0, -1.8, 1.05], focale=42, ouverture=2.2), [part("#A89C90", 60, pos=[0, -1.5], zone=[5, 4], vitesse=-.5, taille=.05, force=0, hauteur=3)], [lum([-1.5, -1, 5], [0, -1.5, .8], 300, "#BFD0FF", .8), lum([2, -4.6, 2.2], [0, -1.6, 1], 130, "#FFD0A0", 1)], [(0, "acouphene", .6)], ambiance_force=.3)
plan(60.3, "donjon", [nael([0, -1.5], 15, "relever", [[0, "ferme"], [.55, "determine"]], vent=.8), portier([0, 5], 0, "attendre")], dict(type="contre_plongee", cible=[0, -1.5, 1.65], dist=5.6, haut=.4, cote=14, focale=36, ouverture=2.4), [part("#A89C90", 30, pos=[0, -1.5], zone=[5, 4], taille=.04, force=0)], FACE(-1.5), [(.1, "montee", .7)])
plan(61.5, "donjon", [nael([0, -1.5], 0, "attendre", [[0, "surpris"], [1.6, "determine"]], regard=[0, .9], vent=.6, marque=[[0, 0], [1.4, 10]])], dict(type="gros_plan", cible=[0, -1.5, 2.6], dist=7.4, cote=-10, haut=-.6, focale=44, ouverture=2.6),
     [pan("ANALYSE...", [0, -.8, 4.35], .6, etiquette="REGISTRE", sous="Erreur : cible toujours en vie.", lignes=[["CORPS", "4 > 6"], ["NIVEAU", "1 > 2"]]), part(OR, 20, pos=[0, -1.5], zone=[4, 3])], FACE(-1.5), [(.6, "interface", 1), (1.4, "brillance", .6)])
plan(64.46, "donjon", [nael([-.1, -1.5], 0, "voir_main", "determine", vent=.8, marque=[[0, 14]])], dict(type="zoom_dramatique", cible=[0, -1.3, 2.7], dist=7.6, dist2=6.4, cote=6, haut=-.7, focale=44, ouverture=2.6), [pan("ÉCHO 1/1", [0, -.8, 4.3], 0, etiquette="COUP MÉMORISÉ", sous="Le Portier. Force : 220."), part(OR, 30, pos=[0, -1.5], zone=[4, 3])], FACE(-1.5), [(0, "interface", 1), (0, "impact", .7)])
# --- LA RIPOSTE
plan(65.82, "donjon", [nael([0, -1.5], 0, "serrer", "determine", vent=1, marque=[[0, 14], [.6, 30]])], dict(type="zoom_dramatique", cible=[-.25, -1.9, 1.75], dist=4.4, dist2=3.4, cote=-16, focale=46, ouverture=2.2, secousses=[[.6, .05], [1.1, .07]]), [dict(type="aura", suivre="nael", t=.4), part(OR, 40, pos=[0, -1.5], zone=[3, 2], vitesse=1.5)], FACE(-1.5, 0, .7), [(.2, "montee", 1)])
plan(67.58, "donjon", [nael([0, -1.5], 0, [[-.6, "pouvoir"]], "cri", vent=1)], dict(type="rotation", cible=[0, -1.2, 2.3], cote=-34, tour=60, dist=7, dist2=6.2, haut=-1.1, focale=36, ouverture=3.5, secousses=[[0, .06], [.9, .12]]),
     [dict(type="aura", suivre="nael", t=-.5), dict(type="eclairs", suivre="nael"), dict(type="poing", t=2.6, de=[0, .6, 3.9], vers=[0, -3, 3.5], duree=1, taille=.001), dict(type="onde", t=.1, pos=[0, -1.5], couleur=OR, debris=22), part(OR, 45, pos=[0, -1], zone=[6, 5], vitesse=1.6)], FACE(-1.5, 0, .6), [(.05, "impact", 1), (0, "energie", 1)])
plan(69.58, "donjon", [nael([0, -1.5], 0, "garde", [[0, "ferme"], [.3, "determine"]], vent=1)], dict(type="zoom_dramatique", cible=[0, -1.75, 1.93], dist=3.4, dist2=2.3, cote=6, focale=56, ouverture=1.8), [part(OR, 30, pos=[0, -1.8], zone=[3, 1.5], hauteur=3, vitesse=1.2, taille=.022)], [lum([1.6, -3.6, 1.0], [0, -1.6, 1.9], 80, OR, .8), lum([-1.8, -.5, 3], [0, -1.6, 1.9], 100, CY, .8)], [(0, "aspiration", 1)])
plan(70.7, "donjon", [nael([0, -4.2], 180, "coup", "cri", vent=1), portier([0, 3.4], 0, [[0, "surpris"], [.75, "projete"]])], dict(type="contre_plongee", cible=[0, .4, 2.9], dist=9.4, haut=.9, cote=-19, focale=32, ouverture=5, secousses=[[.72, .35]]),
     [dict(type="poing", t=.42, de=[0, -3.4, 2.6], vers=[0, 3.0, 3.2], duree=.3, taille=1.25), dict(type="onde", t=.42, pos=[0, -4], couleur=OR, debris=12), dict(type="flash", pos=[0, 1, 3.3], t=.72, couleur=OR, force=5000, chute=5), dict(type="aura", suivre="nael", t=-1)], [lum([-4, -5, 5], [0, 1, 2.5], 600, "#FFD0A0", 2)], [(.3, "souffle", 1), (.72, "boum", 1)])
plan(72.14, "donjon", [portier(trajet=[[0, 3.6, -4], [1.5, 3.7, 9.2]], act=[[-.1, "projete"], [1.6, "vaincu"]])], dict(type="travelling", de=[-2.6, -7.2, 2.0], vers=[-1.6, -3.4, 2.4], cible=[3.4, 3.6, 2.8], focale=28, ouverture=5.6, secousses=[[.42, .2], [.86, .22], [1.3, .3]]),
     [dict(type="flash", pos=[2.4, y, 3], t=t, couleur=OR, force=1600, chute=8) for y, t in ((-.4, .42), (3.4, .86), (7, 1.3))], [lum([-3, -6, 6], [3, 3, 2.5], 1100, "#FFD0A0", 3)], [(.42, "colonne", 1), (.86, "colonne", 1), (1.3, "boum", 1)], options_decor=dict(casse=[[1, .6, .4], [1, 4.4, .84], [1, 8.2, 1.28]]))
# --- CLIFFHANGER
FI = [lum([-2.6, .5, 4], [0, 4.6, 2.1], 260, "#BFD0FF", 1.2)]
plan(74.3, "donjon", [portier([0, 5], 0, "vaincu", fissure=[[0, 0], [.35, .4], [.5, .3], [.8, 1]])], dict(type="zoom_dramatique", cible=[0, 4.5, 1.9], dist=5.4, dist2=3.9, cote=-8, haut=.9, focale=42, ouverture=2.5, secousses=[[.35, .06], [.8, .1]]), [part("#8A8078", 30, pos=[0, 3], zone=[4, 3], vitesse=-.6, taille=.04, force=0)], FI, [(.35, "craque", .8), (.8, "craque", 1)])
plan(76.06, "donjon", [nael(trajet=[[0, .2, -.6], [2.1, .1, .9]], angle=180, act="marcher", vent=.3), portier([0, 5], 0, "vaincu", fissure=[[0, 1]])], dict(type="travelling", de=[1.5, -5.4, 1.5], vers=[1.1, -3.9, 1.7], cible=[0, 3, 1.95], focale=36, ouverture=3.5), [part(CY, 20, pos=[0, 3], zone=[4, 4])], FI, [(0, "suspense", 1), (0, "pas_leger", .4)], ambiance_force=.3)
plan(78.2, "donjon", [portier([0, 5], 0, "vaincu", fissure=[[0, 1]], oeil=True)], dict(type="zoom_dramatique", cible=[0, 4.45, 2.2], dist=2.7, dist2=2.3, cote=0, haut=.8, focale=50, ouverture=2.8), [dict(type="flash", pos=[-.3, 3.4, 2.4], t=0, couleur=OR, force=40, chute=.3)], [lum([-1.5, 2, 3.2], [0, 4.6, 2.1], 45, "#FFE0B0", .6)], [(.1, "coeur", 1)], ambiance_force=.25)
plan(79.18, "donjon", [nael([0, 0], 0, "attendre", [[0, "surpris"], [.9, "triste"]], regard=[0, -.3], vent=.3)], dict(type="zoom_dramatique", cible=[0, -.2, 1.85], dist=4.2, dist2=3.3, cote=-8, focale=52, ouverture=1.8), [part(CY, 20, pos=[0, 0], zone=[3, 3], hauteur=3, taille=.02)], [lum([1.4, -3, 1.2], [0, 0, 1.8], 70, OR, .8), lum([-2, 1.4, 3], [0, 0, 1.8], 120, "#7FC8FF", .8)], [(.2, "coeur", 1), (1.0, "coeur", 1)])
plan(80.94, "donjon", [portier([0, 5], 0, "vaincu", fissure=[[0, 1]], oeil=True)], dict(type="zoom_dramatique", cible=[0, 4.45, 2.2], dist=4.8, dist2=1.9, cote=0, haut=.8, focale=50, ouverture=2.8), [part(OR, 20, pos=[0, 3.6], zone=[3, 1.5], taille=.015, vitesse=.25)], [lum([-1.5, 2, 3.2], [0, 4.6, 2.1], 45, "#FFE0B0", .6)], [(.1, "coeur", .9), (.9, "coeur", 1), (1.7, "coeur", 1), (2.5, "grave", 1)], ambiance_force=.25)

FIN = 84.3
for a, b in zip(Z, Z[1:] + [dict(debut=FIN)]):
    a["duree"] = round(b["debut"] - a["debut"], 3)
R = os.path.dirname(os.path.abspath(__file__))
json.dump(dict(id="ep01", titre="Le rang qui n'existe pas", audio=dict(voix="assets/audio/voix/ep01.mp3", mots="univers/ep01_mots.json",
    importants=["pire", "rang", "seuils", "monstres", "marque", "registre", "argile", "astre", "légende", "or", "zéro", "naël", "portier", "pire", "enferme", "frappe", "mourir", "relève", "mémorisé", "force", "puissance", "colosse", "fissure", "six"],
    intensite=[[0, .7], [5.6, .4], [10.6, .7], [13, .35], [24.5, .7], [27.6, .2], [32.4, .45], [36, .5], [41, .8], [46.2, .15], [47.4, .75], [53.4, .3], [57.2, .9], [58.5, .05], [60.3, .4], [65.8, .8], [69.5, .3], [70.7, 1], [74.3, .3], [78.2, .1], [81, .4]]),
    scenes=Z), open(os.path.join(R, "ep01.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(Z), "plans, moyenne %.2f s" % (FIN / len(Z)))

"""Bibliothèque d'animations : POSES[nom](t) -> angles (radians, positif = vers l'avant). Pures, sans Blender, réutilisables par tous."""
from math import sin, cos, pi, exp


def _s(x):
    x = max(0., min(1., x))
    return x * x * (3 - 2 * x)


def attendre(t):
    b = sin(t * 2.2)
    return dict(penche=.02 + .02 * b, bras_g=.06, bras_d=.04, coude_g=.25 + .03 * b, coude_d=.22, tete=-.02 * b, ouvre=.05)


def cycle(t, v, amp, pli, pen, bras, coude, saut):
    a = t * v
    s = sin(a)
    return dict(jambe_g=amp * s + .1, jambe_d=-amp * s + .1, genou_g=.15 + pli * max(0, cos(a)), genou_d=.15 + pli * max(0, -cos(a)),
                bras_g=-bras * s, bras_d=bras * s, coude_g=coude, coude_d=coude, penche=pen, vrille=.1 * s, tete=-pen * .6, saut=saut * abs(cos(a)))


def surpris(t):
    k = _s(t / .14) * (1 - .35 * _s((t - .3) / .4))
    return dict(penche=-.28 * k, bras_g=.7 * k, bras_d=.7 * k, coude_g=1.2 * k, coude_d=1.2 * k, ecart_g=.7 * k, ecart_d=.7 * k, tete=-.1 * k,
                jambe_d=-.3 * k, genou_d=.15 * k, saut=.12 * sin(min(1, t / .3) * pi))


def peur(t):
    v = sin(t * 38) * .022
    return dict(penche=.14 + v, bras_g=1.15 + v, bras_d=1.2 - v, coude_g=1.75, coude_d=1.7, rentre_g=.3, rentre_d=.3, ecart_g=-.22, ecart_d=-.22, tete=-.22 + v, tete_vrille=v,
                jambe_g=.22, genou_g=.4, jambe_d=.05, genou_d=.35)


def regarder(t):
    return dict(attendre(t), tete_vrille=.7 * sin(t * 2.4), vrille=.15 * sin(t * 2.4), coude_g=.4)


def celebrer(t):
    j = abs(sin(t * 6))
    return dict(bras_g=2.9, bras_d=2.9, coude_g=.3 * j, coude_d=.3 * j, ecart_g=.2, ecart_d=.2, saut=.3 * j, tete=-.25, genou_g=.5 * j, genou_d=.5 * j)


def pointer(t):
    k = _s(t / .2)
    return dict(attendre(t), bras_d=1.5 * k, coude_d=.6 * (1 - k), penche=.1 * k, vrille=.22 * k, jambe_g=.2 * k, genou_g=.2 * k)


def pouvoir(t):
    """charge (bras bas, poings serrés) puis bras droit tendu vers le haut"""
    k, l, v = _s(t / .3), _s((t - .7) / .16), sin(t * 45) * .012
    return dict(penche=.2 * k - .38 * l + v, bras_g=-.35 * k, bras_d=-.3 * k + 2.95 * l, coude_g=1.0 * k, coude_d=1.1 * k - .75 * l, ecart_g=.55 * k, ecart_d=.5 * k - .3 * l,
                jambe_g=.5 * k, genou_g=.55 * k, jambe_d=-.35 * k, genou_d=.2 * k, tete=.18 * k - .45 * l, ouvre=.1 * k)


def garde(t):
    b = sin(t * 3) * .03
    return dict(penche=.2 + b, bras_g=1.0, coude_g=1.35, rentre_g=.4, bras_d=.55 + b, coude_d=1.5, jambe_g=.5, genou_g=.5, jambe_d=-.35, genou_d=.25, vrille=-.25, tete=-.12, tete_vrille=.2)


def sauter(t):
    p, a = _s(t / .18), max(0, min(1, (t - .18) / .62))
    acc = p * (1 - _s((t - .18) / .1)) + _s((t - .8) / .06) * (1 - _s((t - .9) / .25))
    return dict(genou_g=1.3 * acc + .5 * sin(a * pi), genou_d=1.3 * acc + .9 * sin(a * pi), jambe_g=.7 * acc + .3 * sin(a * pi), jambe_d=.7 * acc + .7 * sin(a * pi),
                penche=.4 * acc, bras_g=-.8 * acc + 2.2 * sin(a * pi), bras_d=-.8 * acc + 2.2 * sin(a * pi), coude_g=.4, coude_d=.4, saut=4 * a * (1 - a) * 1.1)


def tomber(t):
    k = _s(t / .45) ** 2
    return dict(bascule=-1.45 * k, bras_g=1.6 * _s(t / .2), bras_d=1.2 * _s(t / .2), ecart_g=.6 * k, ecart_d=.6 * k, jambe_g=.3 * k, genou_g=.6 * k, tete=.3 * k)


def rugir(t):
    k, v = _s(t / .3), sin(t * 50) * .015
    return dict(penche=.12 * (1 - k) - .3 * k + v, bras_g=.3 * k, bras_d=.3 * k, ecart_g=.85 * k, ecart_d=.85 * k, coude_g=.9 * k, coude_d=.9 * k, tete=-.3 * k + v,
                jambe_g=.25, genou_g=.3, jambe_d=-.2, genou_d=.2, ouvre=.15)


def marteler(t):
    """arme les deux poings (0-0,55 s) puis frappe le sol : impact à 0,70 s"""
    a, b = _s(t / .5), _s((t - .55) / .15) ** 2
    return dict(bras_g=2.9 * a - 2.05 * b, bras_d=2.9 * a - 2.05 * b, coude_g=.5 * a - .35 * b, coude_d=.5 * a - .35 * b, penche=-.3 * a + 1.25 * b, tete=-.1 - .55 * b,
                jambe_g=.35 + .35 * b, genou_g=.35 + .6 * b, jambe_d=-.2 + .4 * b, genou_d=.2 + .75 * b, ouvre=.15)


def rire(t):
    s = sin(t * 17) * .05
    return dict(penche=.18 + .16 * sin(t * 2.6) + s, tete=-.15 + s, bras_g=.75 + s, coude_g=1.75, rentre_g=.7, bras_d=1.35 + s, coude_d=.25, jambe_g=.12, genou_g=.15)


def acclamer(t):
    j = abs(sin(t * 7))
    return dict(bras_g=2.7 + .2 * j, bras_d=2.7 - .2 * j, coude_g=.5 * j, coude_d=.4 * j, ecart_g=.25, ecart_d=.25, saut=.2 * j, tete=-.2, genou_g=.35 * j, genou_d=.35 * j)


def toucher(t):
    k = _s(t / .45)
    return dict(attendre(t), bras_d=1.55 * k, coude_d=.35 * (1 - k) + .05, penche=.14 * k, jambe_g=.25 * k, genou_g=.25 * k, tete=-.1 * k)


def voir_main(t):
    """lève la main droite devant soi et la regarde"""
    k = _s(t / .3)
    return dict(attendre(t), bras_d=1.0 * k, coude_d=1.35 * k, rentre_d=.45 * k, tete=.22 * k, tete_vrille=-.18 * k)


def serrer(t):
    k, v = _s(t / .3), sin(t * 42) * .014 * _s((t - .3) / .4)
    return dict(voir_main(t), penche=.12 * k + v, bras_d=1.05 * k + v, coude_d=1.5 * k, bras_g=-.2 * k, coude_g=.9 * k, jambe_g=.35 * k, genou_g=.35 * k, jambe_d=-.25 * k, genou_d=.15 * k)


def porter(t):
    d = cycle(t, 6, .4, .6, .3, 0, 0, 0)
    d.update(bras_g=.75, bras_d=.75, coude_g=2.0, coude_d=2.0, rentre_g=.3, rentre_d=.3)
    return d


def au_sol(t):
    b = sin(t * 5) * .03
    return dict(jambe_g=1.5, genou_g=1.55, jambe_d=-.05, genou_d=1.5, penche=.62 + b, bras_g=.9, coude_g=.35, bras_d=.35, coude_d=.1, tete=.35)


def relever(t):
    a, b, k = au_sol(t), attendre(t), _s((t - .15) / .7)
    b.update(penche=-.04, tete=-.12, bras_g=-.05, bras_d=-.05, ecart_g=.2, ecart_d=.2, coude_g=.5, coude_d=.5)
    return {n: a.get(n, 0) * (1 - k) + b.get(n, 0) * k for n in set(a) | set(b)}


def coup(t):
    """arme (0-0,35 s) puis frappe du poing droit : impact à 0,45 s"""
    a, b = _s(t / .32), _s((t - .35) / .1)
    return dict(vrille=-.6 * a + 1.15 * b, penche=.1 * a + .22 * b, bras_d=-.55 * a + 2.05 * b, coude_d=1.9 * a - 1.85 * b, bras_g=.9 * a - 1.2 * b, coude_g=1.3 * a - .3 * b,
                jambe_g=.35 * a + .35 * b, genou_g=.4 * a + .15 * b, jambe_d=-.3 * a - .3 * b, genou_d=.35 * a - .15 * b, tete=-.1, tete_vrille=.5 * a - .9 * b)


def encaisser(t):
    v = sin(t * 60) * .02 * exp(-t * 2)
    return dict(garde(t), bras_g=1.6 + v, bras_d=1.6 - v, coude_g=1.5, coude_d=1.5, rentre_g=.75, rentre_d=.75, penche=.25 + v, vrille=0, tete=.25, tete_vrille=0)


def projete(t):
    k = _s(t / .2)
    return dict(bascule=-.75 * k - .5 * t, bras_g=1.7 * k, bras_d=1.7 * k, ecart_g=.3 * k, ecart_d=.3 * k, jambe_g=1.0 * k, jambe_d=.8 * k, genou_g=.4 * k, genou_d=.5 * k, tete=.4 * k, saut=.6 * sin(min(1, t / 1.1) * pi))


def vaincu(t):
    b = sin(t * 2) * .02
    return dict(bascule=-.35, jambe_g=1.02, jambe_d=.92, genou_g=.05, genou_d=.15, ouvre=.42, bras_g=-.1, bras_d=.1, ecart_g=.45, ecart_d=.4, coude_g=.3, coude_d=.3, tete=.55 + b, penche=b)


POSES = dict(vaincu=vaincu, rire=rire, acclamer=acclamer, toucher=toucher, voir_main=voir_main, serrer=serrer, porter=porter, au_sol=au_sol, relever=relever, coup=coup, encaisser=encaisser, projete=projete,
             attendre=attendre, surpris=surpris, peur=peur, regarder=regarder, celebrer=celebrer, pointer=pointer, pouvoir=pouvoir, garde=garde, sauter=sauter,
             tomber=tomber, rugir=rugir, marteler=marteler,
             marcher=lambda t: cycle(t, 7, .5, .7, .06, .45, .35, 0), courir=lambda t: cycle(t, 13, .95, 1.35, .32, 1.0, 1.5, .1),
             pas_lourd=lambda t: cycle(t, 4, .4, .55, .16, .3, .5, 0))

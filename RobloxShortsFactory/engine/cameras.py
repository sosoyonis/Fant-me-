"""Caméras réutilisables. Chaque fonction : (u 0..1, t, cible Vector, params) -> (position, point visé, focale).
Params communs : cible (id perso ou [x,y,z]), dist, haut, cote (degrés, 0 = face au personnage côté -Y), focale."""
from base import *


def _orb(c, dist, deg, h):
    a = math.radians(deg - 90)
    return c + Vector((math.cos(a) * dist, math.sin(a) * dist, h))


def gros_plan(u, t, c, p):
    return _orb(c, p.get("dist", 3.2) * (1 - .1 * u), p.get("cote", 15), p.get("haut", 0)), c, p.get("focale", 85)


def plan_large(u, t, c, p):
    return _orb(c, p.get("dist", 11), p.get("cote", 0), p.get("haut", 1)), c, p.get("focale", 35)


def travelling(u, t, c, p):
    a, b = Vector(p["de"]), Vector(p["vers"])
    return a.lerp(b, smooth(u) if p.get("doux", True) else u), c, p.get("focale", 40)


def zoom_dramatique(u, t, c, p):
    """la caméra recule pendant que la focale serre (effet vertige) ou fonce sur le sujet"""
    k = smooth(u)
    d0, d1 = p.get("dist", 6), p.get("dist2", 3)
    f = p.get("focale", 40)
    return _orb(c, d0 + (d1 - d0) * k, p.get("cote", 10), p.get("haut", 0)), c, f if not p.get("vertige") else f * (d0 + (d1 - d0) * k) / d0


def rotation(u, t, c, p):
    a = p.get("cote", -50) + p.get("tour", 100) * (u if p.get("lineaire") else smooth(u))
    return _orb(c, p.get("dist", 5) + (p.get("dist2", p.get("dist", 5)) - p.get("dist", 5)) * u, a, p.get("haut", .3)), c, p.get("focale", 45)


def poursuite(u, t, c, p):
    return c + Vector(p.get("decalage", [.8, -4, .7])), c, p.get("focale", 35)


def contre_plongee(u, t, c, p):
    q = _orb(c, p.get("dist", 6) * (1 - .12 * u), p.get("cote", 10), 0)
    q.z = p.get("haut", .35)
    return q, c, p.get("focale", 28)


def revelation(u, t, c, p):
    """part du bas/près puis monte et recule pour dévoiler l'échelle"""
    k = smooth(u)
    a, b = Vector(p["de"]), Vector(p["vers"])
    va = Vector(p.get("vise_de", c))
    return a.lerp(b, k), va.lerp(c, k), p.get("focale", 30)


CAMERAS = dict(gros_plan=gros_plan, plan_large=plan_large, travelling=travelling, zoom_dramatique=zoom_dramatique, rotation=rotation,
               poursuite=poursuite, contre_plongee=contre_plongee, revelation=revelation)


def installer(p, S, duree):
    d = bpy.data.cameras.new("cam")
    o = bpy.data.objects.new("cam", d)
    bpy.context.scene.collection.objects.link(o)
    bpy.context.scene.camera = o
    o.rotation_mode = "QUATERNION"
    d.dof.use_dof = True
    d.dof.aperture_fstop = p.get("ouverture", 2.0)
    etat = {}

    def a(t, f):
        ci = p.get("cible", [0, 0, 1.5])
        P = S.persos.get(ci) if isinstance(ci, str) else None
        c = P.tete(t, p.get("vise", 1.12)) if P else Vector(ci)
        pos, vise, foc = CAMERAS[p["type"]](t / duree, t, c, p)
        h = p.get("main", .012)                                             # caméra portée
        pos = pos + Vector((math.sin(t * 1.9), math.sin(t * 2.7 + 1), math.sin(t * 2.3 + 2))) * h
        for t0, force in p.get("secousses", []):
            if t >= t0:
                k = force * math.exp(-(t - t0) * 5)
                pos = pos + Vector((math.sin(t * 71), 0, math.sin(t * 93 + 1))) * k
        q = (vise - pos).to_track_quat("-Z", "Y")
        if "q" in etat:
            q.make_compatible(etat["q"])
        etat["q"] = q
        o.location, o.rotation_quaternion, d.lens = pos, q, foc
        fo = p.get("mise_au_point")
        d.dof.focus_distance = ((S.persos[fo].tete(t) if fo else c) - pos).length
        key(o, f, "location", "rotation_quaternion")
        d.keyframe_insert("lens", frame=f)
        d.dof.keyframe_insert("focus_distance", frame=f)
    return a

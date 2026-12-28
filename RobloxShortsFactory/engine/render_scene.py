"""Exécuté par le Python de Blender : construit UNE scène du JSON et rend les images manquantes (reprise automatique)."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from base import *
from characters import Perso
from environments import DECORS
from effects import EFFETS
import cameras


def moteur(sc, q):
    """GPU détecté : Eevee ou Cycles GPU. Sinon Cycles CPU (mesuré plus rapide qu'Eevee logiciel)."""
    gpu = None
    try:
        pref = bpy.context.preferences.addons["cycles"].preferences
        for k in ("OPTIX", "CUDA", "HIP", "METAL", "ONEAPI"):
            try:
                pref.compute_device_type = k
                pref.get_devices()
                if any(d.type == k for d in pref.devices):
                    for d in pref.devices:
                        d.use = d.type == k
                    gpu = k
                    break
            except TypeError:
                pass
    except KeyError:
        pass
    if gpu and q.get("eevee_si_gpu"):
        sc.render.engine = "BLENDER_EEVEE"
        sc.eevee.taa_render_samples, sc.eevee.use_raytracing = q["samples"] * 2, True
        return "EEVEE/" + gpu
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.device = "GPU" if gpu else "CPU"
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = q["samples"], True, q.get("seuil", .05)
    c.use_denoising, c.denoiser = True, "OPENIMAGEDENOISE"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = q["rebonds"], q["rebonds"], 2, 2
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    sc.render.use_persistent_data = True
    return "CYCLES/" + (gpu or "CPU")


class Scene:
    def __init__(self, s, q):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.edit.keyframe_new_interpolation_type = "LINEAR"
        sc = self.sc = bpy.context.scene
        w = sc.world = bpy.data.worlds.new("w")
        w.use_nodes = True
        bg = w.node_tree.nodes["Background"]
        bg.inputs[0].default_value, bg.inputs[1].default_value = (*rgb(s.get("ambiance", "#2C3A86")), 1), s.get("ambiance_force", .5)
        self.nom = moteur(sc, q)
        r = sc.render
        r.resolution_x, r.resolution_y, r.fps = *q["taille"], q["fps"]
        r.use_motion_blur, r.motion_blur_shutter = q["flou"], .45
        r.image_settings.file_format = "PNG"
        sc.view_settings.view_transform = "AgX"
        sc.view_settings.look = "AgX - Punchy"
        sc.view_settings.exposure = s.get("exposition", .85)
        self.persos = {p["id"]: Perso(p["id"], p["modele"], p) for p in s.get("persos", [])}
        for p in s.get("persos", []):
            self.persos[p["id"]].prepare(p)
        A = DECORS[s["decor"]](s.get("options_decor", {}))
        for l in s.get("lumieres", []):
            light("AREA", l["pos"], l["force"], l["couleur"], l.get("taille", 1.5), l.get("vers", [0, 0, 1.3]))
        A += [EFFETS[e["type"]](e, self) for e in s.get("effets", [])]
        A += [p.poser for p in self.persos.values()]
        A.append(cameras.installer(s["camera"], self, s["duree"]))
        self.n = s.get("_n") or round(s["duree"] * q["fps"])
        for f in range(-1, self.n + 1):
            t = f / q["fps"]
            for a in A:
                a(max(0, t), f)
        import grade
        if not grade.compositor(haze=(9., 32., s.get("brume", .32)), haze_color=s.get("brume_couleur", "#16384A"), bloom=.4, vignette=.4, sat=1.15, contrast=0):
            raise SystemExit("etalonnage impossible")


def main():
    a = json.loads(sys.argv[-1])
    s = a["scene"]
    t0 = time.time()
    S = Scene(s, a["qualite"])
    print("PRET", S.nom, "construction %.1fs" % (time.time() - t0), flush=True)
    os.makedirs(a["dossier"], exist_ok=True)
    for f in a.get("images") or range(S.n):
        out = os.path.join(a["dossier"], "%04d.png" % f)
        if os.path.exists(out):
            continue
        t = time.time()
        S.sc.frame_set(f)
        S.sc.render.filepath = out[:-4] + "_tmp.png"
        bpy.ops.render.render(write_still=True)
        os.replace(out[:-4] + "_tmp.png", out)                             # écriture atomique : jamais d'image à moitié écrite
        print("IMAGE %d/%d %.1fs" % (f + 1, S.n, time.time() - t), flush=True)


main()

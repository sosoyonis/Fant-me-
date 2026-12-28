#!/usr/bin/env python3
"""Usine à Shorts. Exemples :
  python generate.py --story projects/proto.json --verifier          contrôle le scénario, estime le temps, ne rend rien
  python generate.py --story projects/proto.json --quality eco       aperçu
  python generate.py --story projects/proto.json --images 1          1 image par scène (contrôle visuel rapide)
  python generate.py --story projects/a.json projects/b.json --quality standard     file d'attente"""
import argparse, glob, hashlib, json, os, re, shutil, subprocess, sys, time
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.abspath(__file__))
QUALITE = {
    "brouillon": dict(taille=[540, 960], fps=12, samples=3, rebonds=1, flou=False, seuil=.3, eevee_si_gpu=True),
    "eco": dict(taille=[270, 480], fps=12, samples=10, rebonds=2, flou=False, seuil=.1, eevee_si_gpu=True),
    "standard": dict(taille=[1080, 1920], fps=24, samples=4, rebonds=2, flou=True, seuil=.2, eevee_si_gpu=True),
    "cinema": dict(taille=[1080, 1920], fps=30, samples=96, rebonds=5, flou=True, seuil=.02)}
VITESSES = os.path.join(ROOT, "cache", "vitesses.json")


def python_blender():
    """Python contenant bpy, ou exécutable Blender (variable BLENDER pour forcer)."""
    for c in (os.environ.get("BLENDER"), os.path.join(ROOT, ".venv", "bin", "python"), os.path.join(ROOT, ".venv", "Scripts", "python.exe"), "/opt/blender-venv/bin/python",
              shutil.which("blender"), *sorted(glob.glob(r"C:\Program Files\Blender Foundation\Blender 5*\blender.exe"), reverse=True), "/Applications/Blender.app/Contents/MacOS/Blender"):
        if c and os.path.exists(c):
            return [c, "-b", "-P"] if "blender" in os.path.basename(c).lower() else [c]
    sys.exit("Blender 5.x introuvable : voir README.md")


def controler(st):
    """Validation du scénario avant tout rendu coûteux."""
    sys.path.insert(0, os.path.join(ROOT, "engine"))
    from animations import POSES
    err = []
    src = {n: open(os.path.join(ROOT, "engine", n + ".py"), encoding="utf-8").read() for n in ("environments", "effects", "cameras", "characters")}
    for s in st["scenes"]:
        e = lambda m: err.append("scène %s : %s" % (s.get("id"), m))
        ids = [p["id"] for p in s.get("persos", [])]
        if 'def %s(' % s["decor"] not in src["environments"]: e("décor inconnu " + s["decor"])
        if 'def %s(' % s["camera"]["type"] not in src["cameras"]: e("caméra inconnue " + s["camera"]["type"])
        for f in s.get("effets", []):
            if 'def %s(' % f["type"] not in src["effects"]: e("effet inconnu " + f["type"])
            if f.get("suivre") and f["suivre"] not in ids: e("effet %s suit un personnage absent" % f["type"])
        for p in s.get("persos", []):
            if not os.path.exists(os.path.join(ROOT, "assets", "characters", p["modele"] + ".json")): e("personnage inconnu " + p["modele"])
            for a in p.get("actions", []):
                if a[1] not in POSES: e("animation inconnue " + a[1])
            for x in p.get("expressions", []):
                if '"%s":' % x[1] not in src["characters"]: e("expression inconnue " + x[1])
        if not 0 < s["duree"] <= 6: e("durée hors limites (0 à 6 s par plan)")
    if len({s["id"] for s in st["scenes"]}) != len(st["scenes"]): err.append("identifiants de scènes en double")
    return err


def cle(s, q):
    """L'empreinte change si la scène, ses personnages, la qualité ou le moteur changent : seules ces scènes sont refaites."""
    h = hashlib.sha1(json.dumps([s, q], sort_keys=True).encode())
    for f in sorted(glob.glob(os.path.join(ROOT, "engine", "*.py"))) + [os.path.join(ROOT, "assets", "characters", p["modele"] + ".json") for p in s.get("persos", [])]:
        h.update(open(f, "rb").read())
    return h.hexdigest()[:10]


def nb(s, q):
    """nombre d'images ; avec "debut", l'arrondi suit la voix sans dériver"""
    d = s.get("debut", 0)
    return round((d + s["duree"]) * q["fps"]) - round(d * q["fps"])


def run(c):
    return subprocess.run(c, capture_output=True, text=True, errors="replace")


def qc(mp4, duree, taille, audio=False):
    j = json.loads(run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height:format=duration", "-of", "json", mp4]).stdout or "{}")
    v = next((x for x in j.get("streams", []) if x["codec_type"] == "video"), None)
    noir = run(["ffmpeg", "-i", mp4, "-vf", "blackdetect=d=0.08:pix_th=0.03:pic_th=0.99", "-an", "-f", "null", "-"]).stderr
    gele = run(["ffmpeg", "-i", mp4, "-vf", "freezedetect=n=0.0005:d=0.5", "-an", "-f", "null", "-"]).stderr
    son = {}
    if audio:
        a = run(["ffmpeg", "-i", mp4, "-af", "ebur128=peak=true:framelog=quiet", "-vn", "-f", "null", "-"]).stderr
        i, p = re.findall(r"I:\s+(-?[\d.]+) LUFS", a), re.findall(r"Peak:\s+(-?[\d.]+) dBFS", a)
        son = {"narration et son (%s LUFS)" % (i[-1] if i else "?"): bool(i) and -16 <= float(i[-1]) <= -12.5, "pas de saturation": bool(p) and float(p[-1]) <= -.5}
    return {**son, "MP4 lisible": v is not None, "résolution": bool(v) and [v["width"], v["height"]] == taille,
            "durée": abs(float(j.get("format", {}).get("duration", 0)) - duree) < .15, "aucune image noire": "black_start" not in noir, "aucune image figée": "freeze_start" not in gele}


def produire(path, a):
    st = json.load(open(path, encoding="utf-8"))
    err = controler(st)
    if err:
        print("SCÉNARIO REFUSÉ\n - " + "\n - ".join(err))
        return False
    q = dict(QUALITE[a.quality])
    vit = json.load(open(VITESSES)) if os.path.exists(VITESSES) else {}
    duree = sum(nb(s, q) for s in st["scenes"]) / q["fps"]
    reste, plan = 0, []
    for s in st["scenes"]:
        d = os.path.join(ROOT, "cache", st["id"], "%s_%s_%s" % (s["id"], a.quality, cle(s, q)))
        n = nb(s, q)
        im = [int(n * (i + .5) / a.images) for i in range(a.images)] if a.images else list(range(n))
        manque = [i for i in im if not os.path.exists(os.path.join(d, "%04d.png" % i))]
        reste += len(manque)
        plan.append((s, d, im, manque))
    v = vit.get(a.quality)
    print("%s : %d scènes, %.1f s, %d images à rendre, temps estimé %s" % (st["id"], len(plan), duree, reste, "~%.0f min" % (reste * v / 60) if v else "inconnu (premier rendu)"))
    if a.verifier:
        print("Scénario valide.")
        return True
    faire = [x for x in plan if x[3] and (not a.scene or x[0]["id"] in a.scene)]
    procs, t0, fait = [], time.time(), [0]

    def un(x):
        s, d, im, manque = x
        if fait[0] < 0:
            return
        arg = json.dumps(dict(scene=dict(s, _n=nb(s, q)), qualite=q, dossier=d, images=manque))
        p = subprocess.Popen(python_blender() + [os.path.join(ROOT, "engine", "render_scene.py"), "--", arg], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, errors="replace")
        procs.append(p)
        log = []
        for l in p.stdout:
            log = (log + [l.rstrip()])[-25:]
            fait[0] += l.startswith("IMAGE") and fait[0] >= 0
        if fait[0] < 0:
            return
        if p.wait() or any(not os.path.exists(os.path.join(d, "%04d.png" % i)) for i in manque):
            fait[0] = -1
            print("ÉCHEC scène %s :\n%s" % (s["id"], "\n".join(log)), flush=True)
            return
        v = (time.time() - t0) / max(1, fait[0])
        print("[%s] fini ; %d/%d images, reste ~%.0f min" % (s["id"], fait[0], reste, (reste - fait[0]) * v / 60), flush=True)
    if faire:
        try:
            with ThreadPoolExecutor(a.paralleles) as ex:                    # plusieurs plans à la fois
                list(ex.map(un, faire))
        finally:
            for p in procs:
                if p.poll() is None:
                    p.terminate()
        if fait[0] < 0:
            return False
        if fait[0] > 20:
            vit[a.quality] = round((time.time() - t0) / fait[0], 2)
            json.dump(vit, open(VITESSES, "w"))
    if a.images or a.scene:
        print("Images :", *[os.path.join(d, "%04d.png" % i) for s, d, im, _ in plan if not a.scene or s["id"] in a.scene for i in im][:40], sep="\n ")
        return True
    os.makedirs(os.path.join(ROOT, "exports"), exist_ok=True)
    out = os.path.join(ROOT, "exports", "%s_%s.mp4" % (st["id"], a.quality))
    ent, lab = [], ""
    for i, (s, d, im, _) in enumerate(plan):
        ent += ["-framerate", str(q["fps"]), "-start_number", "0", "-i", os.path.join(d, "%04d.png")]
        lab += "[%d:v]" % i
    fini = [1080, 1920] if a.quality not in ("eco", "brouillon") else [540, 960]
    son, st_f = [], ""
    if st.get("audio"):
        base = os.path.join(ROOT, "cache", st["id"], "montage")
        r = run(python_blender() + [os.path.join(ROOT, "montage", "audio.py"), "--", os.path.abspath(path), base + ".wav"])
        if r.returncode or not os.path.exists(base + ".wav"):
            print("ÉCHEC audio :", (r.stderr or r.stdout)[-800:])
            return False
        sys.path.insert(0, os.path.join(ROOT, "montage"))
        from sous_titres import ass
        mots = json.load(open(os.path.join(ROOT, st["audio"]["mots"]), encoding="utf-8"))
        open(base + ".ass", "w", encoding="utf-8").write(ass(mots, st["audio"].get("importants", []), duree, special=st["audio"].get("replique")))
        e = lambda x: os.path.relpath(x, ROOT).replace(os.sep, "/")                    # chemins relatifs : évite les ':' de Windows dans les filtres
        st_f = ",ass=%s:fontsdir=assets/fonts" % e(base + ".ass")
        son = ["-i", base + ".wav"]
    r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *ent, *son, "-filter_complex", "%sconcat=n=%d:v=1,scale=%d:%d:flags=lanczos,unsharp=5:5:0.3%s,format=yuv420p[v]" % (lab, len(plan), *fini, st_f),
             "-map", "[v]", *(["-map", "%d:a" % len(plan), "-c:a", "aac", "-b:a", "192k"] if son else []), "-c:v", "libx264", "-crf", "17", "-preset", "medium", "-movflags", "+faststart", out], capture_output=True, text=True, errors="replace", cwd=ROOT)
    if r.returncode:
        print("ÉCHEC montage :", r.stderr[-800:])
        return False
    c = qc(out, duree, fini, bool(st.get("audio")))
    print("CONTRÔLE QUALITÉ :", ", ".join("%s %s" % (k, "OK" if v else "ÉCHEC") for k, v in c.items()))
    print("EXPORT", out)
    return all(c.values())


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--story", nargs="+", required=True)
    p.add_argument("--quality", choices=QUALITE, default="eco")
    p.add_argument("--scene", nargs="*")
    p.add_argument("--images", type=int, default=0)
    p.add_argument("--paralleles", type=int, default=2, help="plans rendus en même temps (1 avec une carte graphique)")
    p.add_argument("--verifier", action="store_true")
    a = p.parse_args()
    os.makedirs(os.path.join(ROOT, "cache"), exist_ok=True)
    ok = [(s, produire(s, a)) for s in a.story]
    sys.exit(0 if all(o for _, o in ok) else 1)

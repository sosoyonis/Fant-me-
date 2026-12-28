#!/usr/bin/env python3
"""Planche contact numérotée d'une vidéo : python scripts/planche.py projects/x.json qualite sortie.jpg [colonnes] [plans...]"""
import glob, json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
import generate as g
st, q, out, col = json.load(open(sys.argv[1], encoding="utf-8")), g.QUALITE[sys.argv[2]], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 11
E, F, n = [], "", 0
for s in st["scenes"]:
    if sys.argv[5:] and s["id"] not in sys.argv[5:]: continue
    im = sorted(i for i in glob.glob(os.path.join(g.ROOT, "cache", st["id"], "%s_%s_%s" % (s["id"], sys.argv[2], g.cle(s, q)), "*.png")) if "tmp" not in i)
    if not im: continue
    E += ["-i", im[len(im) // 2]]
    F += "[%d:v]scale=216:384,drawtext=fontfile=%s:text=%s:x=6:y=6:fontsize=26:fontcolor=white:borderw=3[a%d];" % (n, os.path.join(g.ROOT, "assets/fonts/Anton-Regular.ttf"), s["id"], n)
    n += 1
lay = "|".join("%d_%d" % (i % col * 216, i // col * 384) for i in range(n))
r = subprocess.run(["ffmpeg", "-v", "error", "-y", *E, "-filter_complex", F + "".join("[a%d]" % i for i in range(n)) + "xstack=inputs=%d:layout=%s:fill=black" % (n, lay), "-frames:v", "1", out], capture_output=True, text=True)
print(n, "plans", r.stderr[-300:])

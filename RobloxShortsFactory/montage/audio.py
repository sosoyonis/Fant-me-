"""python montage/audio.py -- projet.json sortie.wav : voix + musique (atténuée sous la voix) + bruitages calés sur les plans."""
import json, os, subprocess, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sons import SONS, SR, moyenne, musique, norme
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOL = dict(fanfare=.55, ouverture=.5, montee=.2, extinction=.2, tremblement=.3, boum=.85, colonne=.7, impact=.6, pas=.55, grave=.6, rugir=.5, toc=.75, foule_rire=.3, foule_joie=.3, foule_peur=.22, choeur=.25, acouphene=.2, coeur=.7, brillance=.25, interface=.25, pas_leger=.25, course=.35, victoire=.3, energie=.3, suspense=.3)


def lire(f, canaux=1, filtre="anull"):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f, "-af", filtre, "-ac", str(canaux), "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, canaux).T.astype(float)


def son(nom):
    """fichier assets/audio/sfx/<nom>.mp3 s'il existe, sinon synthèse"""
    f = os.path.join(ROOT, "assets", "audio", "sfx", nom + ".mp3")
    if not os.path.exists(f):
        return norme(SONS[nom]())
    x = lire(f)[0]
    k = int(.15 * SR)
    x[-k:] = x[-k:] * np.linspace(1, 0, k)
    return norme(x)


def mixer(st):
    fin = max(s["debut"] + s["duree"] for s in st["scenes"])
    n = int(fin * SR)
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, st["audio"]["voix"]), "-af", "highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=8:release=120,loudnorm=I=-16:TP=-2:LRA=7", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True)
    v = np.zeros(n)
    x = np.frombuffer(r.stdout, np.float32)[:n]
    v[:len(x)] = x
    vv = np.ones(n)                                                         # rehausse des passages chuchotés
    for a, w in st["audio"].get("volume_voix", []):
        vv[int(a * SR):] = w
    v = v * moyenne(vv, int(.1 * SR))
    ext = np.zeros(n)                                                       # vocaux insérés à la place d'un passage de la voix
    for e in st["audio"].get("extraits", []):
        a, b = (int(z * SR) for z in e["remplace"])
        g = np.ones(n)
        g[a:b] = 0
        v = v * moyenne(g, int(.02 * SR))
        y = lire(os.path.join(ROOT, e["fichier"]))[0]
        y = y * .16 / np.sqrt((y ** 2).mean()) * e.get("volume", 1)
        f = int(.03 * SR)
        y[-f:] = y[-f:] * np.linspace(1, 0, f)
        i = int(e["t"] * SR)
        y = y[:n - i]
        ext[i:i + len(y)] += y
    v = v + ext
    k = int(.12 * SR)
    pres = np.clip(moyenne(np.abs(v), k) * 14, 0, 1)      # présence de la voix
    pres = moyenne(pres, 2 * k)
    if st["audio"].get("musique"):
        x = lire(os.path.join(ROOT, st["audio"]["musique"]), 2, "loudnorm=I=-16:TP=-2:LRA=11")[:, :n]
        m = np.zeros((2, n))
        m[:, :x.shape[1]] = x
        vol = np.ones(n)
        for a, w in st["audio"].get("volume_musique", []):
            vol[int(a * SR):] = w
        m = m * moyenne(vol, int(.18 * SR)) * .62 * (1 - .62 * pres) * np.minimum(1, (fin - np.arange(n) / SR) / .5)
    else:
        m = musique(fin, st["audio"].get("intensite", [[0, .5]]))
        m = m / np.abs(m).max() * .43 * (1 - .5 * pres)
    fx, cache, rnd = np.zeros((2, n)), {}, np.random.default_rng(1)
    for s in st["scenes"]:
        for t, nom, vol in s.get("sons", []):
            if nom not in cache:
                cache[nom] = son(nom)
            y = cache[nom] * vol * VOL.get(nom, .4)
            a = int((s["debut"] + t) * SR)
            y = y[:n - a]
            p = .5 + rnd.uniform(-.14, .14)
            fx[0, a:a + len(y)] += y * np.sqrt(1 - p) * 1.4
            fx[1, a:a + len(y)] += y * np.sqrt(p) * 1.4
    if __debug__:
        rms = lambda q: 20 * np.log10(np.sqrt((q ** 2).mean()) + 1e-9)
        print('niveaux dB : voix %.1f, musique %.1f, bruitages %.1f' % (rms(v), rms(m), rms(fx)))
    return np.tanh((v + m + fx * .75 * (1 - .5 * pres)) * .9)


if __name__ == "__main__":
    st = json.load(open(sys.argv[-2], encoding="utf-8"))
    x = mixer(st).T.astype(np.float32).tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", "48000", sys.argv[-1]], input=x, check=True)

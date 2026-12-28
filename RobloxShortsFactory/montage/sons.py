"""Bruitages et musique synthétisés (numpy) : aucun fichier externe, libres de droits. SONS[nom]() -> signal mono 44,1 kHz."""
import numpy as np
SR = 44100
R = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
bruit = lambda d: R.standard_normal(int(d * SR))


def moyenne(x, k):
    """moyenne glissante centrée, rapide (somme cumulée)"""
    c = np.cumsum(np.concatenate([[0.], np.pad(x, (k // 2, k - k // 2 - 1), mode="edge")]))
    return (c[k:] - c[:-k]) / k


def filtre(x, bas=20, haut=18000):
    """passe-bande doux par FFT"""
    X, f = np.fft.rfft(x), np.fft.rfftfreq(len(x), 1 / SR) + 1e-9
    return np.fft.irfft(X / np.sqrt(1 + (bas / f) ** 4) / np.sqrt(1 + (f / haut) ** 4), len(x))


def env(d, a=.005, r=5):
    t = T(d)
    return np.minimum(1, t / a) * np.exp(-r * t / d) * np.minimum(1, (d - t) / .02)


def glisse(d, f0, f1, c=1.):
    t = T(d)
    return np.sin(2 * np.pi * np.cumsum(f1 + (f0 - f1) * np.exp(-t * c * 5 / d)) / SR)


def reverb(x, d=1.2, m=.3):
    k = filtre(bruit(d), 150, 5000) * np.exp(-T(d) * 5 / d)
    n = len(x) + len(k)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(k / np.sqrt((k ** 2).sum()), n), n)
    y[:len(x)] = y[:len(x)] * m + x
    y[len(x):] *= m
    return y


def norme(x, v=1.): return x / (np.abs(x).max() + 1e-9) * v
def sature(x, g=2): return np.tanh(x * g) / np.tanh(g)


def boum(): return reverb(sature(glisse(1.4, 150, 32) * env(1.4, .002, 4) + filtre(bruit(1.4), 40, 1800) * env(1.4, .001, 12) * .7, 3), 2, .35)
def impact(): return reverb(sature(glisse(.6, 220, 45) * env(.6, .001, 6) + filtre(bruit(.6), 200, 5000) * env(.6, .001, 16) * .5, 2.5), 1, .25)
def pas(): return reverb(sature(glisse(.7, 90, 34) * env(.7, .004, 5) + filtre(bruit(.7), 60, 700) * env(.7, .002, 9) * .6, 2), 1.4, .3)
def grave(): return reverb(sature(glisse(2.4, 75, 36, .5) * env(2.4, .01, 3.5), 2.5), 2, .4)


def pas_leger():
    x = np.zeros(int(2.4 * SR))
    for i in range(6):
        p = filtre(bruit(.09), 250, 2600) * env(.09, .002, 7) * R.uniform(.6, 1)
        a = int((.05 + i * .37) * SR)
        x[a:a + len(p)] += p
    return reverb(x, .7, .3)


def course():
    x = np.zeros(int(1.5 * SR))
    for i in range(16):
        p = filtre(bruit(.08), 150, 2200) * env(.08, .002, 7) * R.uniform(.5, 1)
        a = int((i * .085 + R.uniform(0, .03)) * SR)
        x[a:a + len(p)] += p
    return reverb(x, .9, .3)


def souffle():
    t = T(.55)
    return filtre(bruit(.55), 300, 3500) * np.sin(np.pi * t / .55) ** 3


def toc(): return reverb(sature((glisse(.3, 210, 95) + .5 * glisse(.3, 480, 300)) * env(.3, .001, 9) + filtre(bruit(.3), 300, 2500) * env(.3, .001, 26) * .8, 2), 1.6, .45)
def interface(): return reverb(sum(np.sin(2 * np.pi * f * T(.5)) * env(.5, .002, 7) * np.roll(np.concatenate([np.ones(int(.5 * SR))]), 0) * (T(.5) > d) for f, d in ((880, 0), (1320, .06), (1760, .12))) + filtre(bruit(.5), 4000, 12000) * env(.5, .002, 20) * .3, .8, .3)
def brillance(): return reverb(sum(np.sin(2 * np.pi * f * T(1.6) + i) * env(1.6, .01 + i * .04, 4) / (i + 1) ** .5 for i, f in enumerate((1046, 1318, 1568, 2093, 2637, 3136))), 1.8, .5)
def extinction(): return reverb(glisse(.9, 720, 90, .7) * env(.9, .01, 2.5) + .4 * filtre(bruit(.9), 200, 1500) * env(.9, .01, 4), 1, .35)


def gresille():
    n = int(.35 * SR)
    return filtre(bruit(.35) * (np.repeat(R.random(35), n // 35 + 1)[:n] > .5), 1500, 9000) * env(.35, .002, 3)


def montee():
    t = T(1.4)
    return (np.sin(2 * np.pi * np.cumsum(90 * 2 ** (t * 2.2)) / SR) * .5 + filtre(bruit(1.4), 500, 7000) * .5) * (t / 1.4) ** 2 * np.minimum(1, (1.4 - t) / .05)


def aspiration():
    t = T(1.1)
    return filtre(bruit(1.1), 200, 5000) * (t / 1.1) ** 3 * np.minimum(1, (1.1 - t) / .01)


def ouverture(): return reverb(sature(glisse(1.8, 45, 130, .4) * np.minimum(1, T(1.8) / .3) * env(1.8, .05, 2) + filtre(bruit(1.8), 200, 4500) * np.sin(np.pi * T(1.8) / 1.8) ** 2 * .7, 2), 2, .45)
def fermeture(): return reverb(sature(glisse(1.05, 160, 40, .4) * .7 + filtre(bruit(1.05), 200, 5000) * (T(1.05) / 1.05) ** 2, 1.5) * np.minimum(1, (1.05 - T(1.05)) / .01), 1.2, .3)


def rugir():
    t = T(1.7)
    f = 62 + 26 * np.sin(np.pi * t / 1.7) + 5 * np.sin(2 * np.pi * 23 * t)
    p = 2 * np.pi * np.cumsum(f) / SR
    x = sum(np.sin(p * k + k) / k ** .7 for k in range(1, 26)) + filtre(bruit(1.7), 100, 2500) * 1.6
    return reverb(sature(filtre(x, 60, 1100) * np.sin(np.pi * t / 1.7) ** .6, 1.6), 2.2, .5)


def respiration():
    t = T(1.7)
    return reverb(filtre(bruit(1.7), 90, 750) * np.sin(np.pi * t / 1.7) ** 2 * (1 + .5 * np.sin(2 * np.pi * 31 * t)), 1.6, .5)


def _voix(f0, d, syll, form, dec=0.):
    t = T(d)
    p = np.cumsum(f0 * (1 + .05 * np.sin(2 * np.pi * 5.3 * t + dec)) * (1 - .1 * t / d)) / SR
    x = 2 * (p % 1) - 1 + .25 * R.standard_normal(len(t))
    y = sum(filtre(x, f * .85, f * 1.15) * g for f, g in form)
    return y * (np.maximum(0, np.sin(2 * np.pi * syll * t + dec)) ** 1.5 if syll else 1)


def _foule(n, d, syll, form, att=.15):
    x = np.zeros(int(d * SR))
    for _ in range(n):
        f = R.uniform(120, 330)
        x += _voix(f, d, syll and syll * R.uniform(.85, 1.15), [(q * R.uniform(.9, 1.15), g) for q, g in form], R.uniform(0, 6.28)) * R.uniform(.4, 1)
    t = T(d)
    return reverb(x * np.minimum(1, t / att) * np.minimum(1, (d - t) / .4), 1.4, .4)


def foule_rire(): return _foule(16, 2.4, 4.8, [(750, 1), (1250, .7), (2600, .25)], .05)
def foule_joie(): return _foule(18, 2.3, 0, [(700, 1), (1150, .8), (2700, .3)]) + 0
def foule_peur(): return _foule(9, 1.7, 0, [(850, 1), (1500, .8), (3000, .4)])
def choeur(): return _foule(12, 1.9, 0, [(400, 1), (800, .4)], .5)


def victoire():
    d = 1.5
    t = T(d)
    x = sum(sum(np.sin(2 * np.pi * f * k * t) / k for k in range(1, 8)) * np.clip((t - a) / .03, 0, 1) for f, a in ((293.7, 0), (370, .1), (440, .2), (587.3, .3)))
    return reverb(filtre(x, 100, 3500) * env(d, .01, 2.2), 1.6, .4)


def suspense():
    t = T(2.4)
    return reverb(sum(np.sin(2 * np.pi * f * t * (1 + .004 * np.sin(2 * np.pi * 6 * t))) for f in (146.8, 155.6, 220, 233.1)) * (t / 2.4) ** 1.5 * np.minimum(1, (2.4 - t) / .1), 1.6, .5)


def tremblement(): return filtre(bruit(1.8), 25, 160) * np.minimum(1, T(1.8) / .15) * np.minimum(1, (1.8 - T(1.8)) / .4) * (1 + .5 * np.sin(2 * np.pi * 9 * T(1.8)))
def vent(): return filtre(bruit(1.6), 150, 700) * (.6 + .4 * np.sin(2 * np.pi * .8 * T(1.6))) * np.minimum(1, T(1.6) / .3) * np.minimum(1, (1.6 - T(1.6)) / .4)


def _grains(n, d, b, h, dg):
    x = np.zeros(int((d + .3) * SR))
    for _ in range(n):
        g = filtre(bruit(dg), b, h) * env(dg, .001, 8) * R.uniform(.2, 1)
        a = int(d * R.random() ** 1.6 * SR)
        x[a:a + len(g)] += g
    return x


def chaines(): return reverb(_grains(16, .9, 2200, 9000, .09), 1, .35)
def craque(): return reverb(sature(_grains(22, .3, 400, 5000, .05), 3), 1, .3)
def colonne(): x = reverb(sature(_grains(60, .8, 70, 1800, .16), 2.5), 1.4, .35); b = boum() * .9; n = min(len(x), len(b)); return x[:n] + b[:n]
def acouphene(): return np.sin(2 * np.pi * 3950 * T(1.7)) * np.exp(-T(1.7) * 1.8) * np.minimum(1, T(1.7) / .05) * .4 + filtre(bruit(1.7), 30, 220) * np.exp(-T(1.7) * 1.5)


def energie():
    t = T(2)
    return reverb(sature(sum(np.sin(2 * np.pi * f * t) for f in (55, 110.6, 165.9, 220)) * (.6 + .4 * np.sin(2 * np.pi * 14 * t)) * .4 + _grains(40, 1.75, 2500, 11000, .03)[:len(t)] * .8, 2) * np.minimum(1, (2 - t) / .3), 1, .25)


def coeur():
    x = np.zeros(int(.7 * SR))
    for a, v in ((0, 1), (.2, .7)):
        p = glisse(.25, 85, 42) * env(.25, .005, 6) * v
        i = int(a * SR)
        x[i:i + len(p)] += p
    return x


SONS = {k: v for k, v in globals().items() if callable(v) and getattr(v, "__module__", "") == __name__ and not k.startswith("_") and k not in ("filtre", "env", "glisse", "reverb", "norme", "sature", "bruit", "T", "musique", "moyenne")}


def musique(d, intensite):
    """nappe sombre en ré mineur, pulsation et tambours pilotés par la courbe d'intensité [[t, 0..1], ...]"""
    n = int(d * SR)
    t = np.arange(n) / SR
    I = np.zeros(n)
    for i, (a, v) in enumerate(intensite):
        I[int(a * SR):] = v
    k = int(.25 * SR)
    I = moyenne(I, k)
    L, Rr = np.zeros(n), np.zeros(n)
    bpm, ac = 100, [(73.4, 146.8, 174.6, 220), (58.3, 116.5, 146.8, 174.6), (87.3, 130.8, 174.6, 220), (65.4, 130.8, 164.8, 196)]
    mes = 240 / bpm
    for m in range(int(d / mes) + 1):                                       # une mesure = un accord, avec chevauchement
        a, b = int(m * mes * SR), min(n, int((m + 1.25) * mes * SR))
        if a >= n: break
        u = t[a:b] - t[a]
        e = np.minimum(1, u / .5) * np.minimum(1, np.maximum(0, (mes * 1.25 - u) / (mes * .25)))
        for j, f in enumerate(ac[m % 4]):
            for dt, C in ((-.0035, L), (.0035, Rr)):
                p = f * (1 + dt) * u
                C[a:b] += (filtre(2 * (p % 1) - 1, 40, 420 + 900 * I[a]) * .16) * e
    pas_, croche = 60 / bpm / 2, []
    basse = np.zeros(n)
    for i in range(int(d / pas_)):                                          # ostinato de croches
        a = int(i * pas_ * SR)
        f = ac[int(i * pas_ / mes) % 4][0] * (1 if i % 8 != 6 else 1.5)
        x = filtre(sum(np.sin(2 * np.pi * f * h * T(.26)) / h for h in range(1, 7)), 40, 900) * env(.26, .004, 5)
        x = x[:n - a]
        basse[a:a + len(x)] += x * max(0, I[a] - .25) * .7
        if i % 8 in (0, 3, 6) or (I[a] > .75 and i % 8 == 7):
            y = sature(glisse(.5, 130, 48) * env(.5, .002, 6) + filtre(bruit(.5), 80, 900) * env(.5, .001, 14) * .4, 2)[:n - a]
            basse[a:a + len(y)] += y * max(0, I[a] - .45) * 1.3
    fin = np.minimum(1, (d - t) / .6)
    return np.stack([L * (.35 + I * .6) + basse, Rr * (.35 + I * .6) + basse]) * fin

"""Cale le texte exact du script sur les temps reconnus : python montage/mots.py texte.txt reco.json sortie.json"""
import difflib, json, re, sys, unicodedata


def n(w):
    w = unicodedata.normalize("NFD", w.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in w if unicodedata.category(c) != "Mn"))


def caler(texte, reco, fin):
    S = [w for w in re.sub(r"\s+([!?:;])", r"\1", re.sub(r"\[[^\]]*\]", " ", texte)).split() if n(w)]
    a, b = [n(w) for w in S], [n(w[0]) for w in reco]
    T = [None] * len(S)
    for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if tag == "equal" or (tag == "replace" and i2 - i1 == j2 - j1):
            for i, j in zip(range(i1, i2), range(j1, j2)):
                T[i] = reco[j][1]
    k = 0
    while k < len(T):                                        # mots manquants : répartis entre leurs voisins
        if T[k] is None:
            e = k
            while e < len(T) and T[e] is None:
                e += 1
            t0, t1 = (T[k - 1] if k else 0.), (T[e] if e < len(T) else fin)
            for q in range(k, e):
                T[q] = t0 + (t1 - t0) * (q - k + 1) / (e - k + 1)
            k = e
        k += 1
    return [[w, round(t, 2), round(T[i + 1] if i + 1 < len(T) else fin, 2)] for i, (w, t) in enumerate(zip(S, T))]


if __name__ == "__main__":
    M = caler(open(sys.argv[1], encoding="utf-8").read(), json.load(open(sys.argv[2])), float(sys.argv[4]))
    json.dump(M, open(sys.argv[3], "w", encoding="utf-8"), ensure_ascii=False)
    print(len(M), "mots ;", [m for m in M if n(m[0]) in ("rang", "naël", "poing", "toute", "salle", "quelquun", "frappe", "entendue")])

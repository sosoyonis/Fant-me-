#!/usr/bin/env python3
"""Mémoire narrative locale (sans IA).
  python scripts/memoire.py verifier univers/ep01.json    cohérence avec les règles et les épisodes passés
  python scripts/memoire.py valider  univers/ep01.json    vérifie puis enregistre l'épisode (sauvegarde l'ancienne mémoire)
  python scripts/memoire.py resume                        état actuel, à coller dans une nouvelle conversation"""
import copy, json, os, shutil, sys
U = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "univers")
MEM = os.path.join(U, "memoire.json")
lire = lambda p: json.load(open(p, encoding="utf-8"))


def appliquer(m, ep):
    m, c = copy.deepcopy(m), ep["changements"]
    for pid, ch in c.get("personnages", {}).items():
        p = m["personnages"].setdefault(pid, {"nom": pid, "etat": "vivant", "rang": "Argile", "niveau": 1, "stats": {}, "competences": [], "objets": [], "relations": {}})
        for k, v in ch.items():
            if k.endswith("+"): p[k[:-1]] = p.get(k[:-1], []) + [x for x in v if x not in p.get(k[:-1], [])]
            elif isinstance(v, dict): p[k] = {**p.get(k, {}), **v}
            else: p[k] = v
    for i in c.get("indices", []):
        m["indices_donnes"].append([ep["episode"], i])
        if i not in m["mysteres_ouverts"]: m["mysteres_ouverts"].append(i)
    m["mysteres_ouverts"] = [i for i in m["mysteres_ouverts"] if i not in c.get("revelations", [])]
    m["evenements"] += [[ep["episode"], e] for e in c.get("evenements", [])]
    m["dernier_episode"] = ep["episode"]
    return m


def verifier(m, ep, b):
    E, n = [], ep["episode"]
    if n != m["dernier_episode"] + 1: E.append("épisode %d attendu, reçu %d" % (m["dernier_episode"] + 1, n))
    ap, myst = appliquer(m, ep), {x["id"]: x for x in b["mysteres"]}
    for pid, p in ap["personnages"].items():
        av = m["personnages"].get(pid)
        tot = sum(p["stats"].values())
        if p["rang"] not in b["rangs"]: E.append("%s : rang inconnu %s" % (pid, p["rang"]))
        elif pid != "nael" and tot > b["puissance_max"][p["rang"]]: E.append("%s : puissance %d au-dessus du plafond %s" % (pid, tot, p["rang"]))
        if av:
            gain, pts = p["niveau"] - av["niveau"], tot - sum(av["stats"].values())
            if gain < 0: E.append("%s perd des niveaux" % pid)
            if pts > 3 * max(0, gain): E.append("%s gagne %d points pour %d niveau(x) : 3 par niveau maximum" % (pid, pts, gain))
            if av["etat"] == "mort" and pid in ep["changements"].get("personnages", {}): E.append("%s est mort" % pid)
    for i in ep["changements"].get("indices", []) + ep["changements"].get("revelations", []):
        if i not in myst: E.append("mystère inconnu " + i)
    for i in ep["changements"].get("revelations", []):
        if i in myst and n < myst[i]["revelation"]: E.append("%s révélé trop tôt (prévu épisode %d)" % (i, myst[i]["revelation"]))
    sc = ep["scenario"]
    d = sum(s["duree"] for s in sc)
    if not 30 <= d <= 120: E.append("durée %d s hors de 30-120 s" % d)
    if sc[0]["role"] != "hook" or sc[-1]["role"] != "cliffhanger": E.append("il faut commencer par un hook et finir par un cliffhanger")
    for s in sc:
        r = len(s["narration"].split()) / s["duree"]
        if r > 3.6: E.append("« %s » : %.1f mots/s, trop rapide à lire" % (s["role"], r))
    return E, ap


def main():
    a = sys.argv[1:]
    if not a or a[0] not in ("verifier", "valider", "resume"): sys.exit(__doc__)
    m, b = lire(MEM), lire(os.path.join(U, "bible.json"))
    if a[0] == "resume":
        print("Univers %s, dernier épisode : %d" % (b["univers"], m["dernier_episode"]))
        for p in m["personnages"].values(): print("- %s : %s, niv. %d, puissance %d, %s" % (p["nom"], p["rang"], p["niveau"], sum(p["stats"].values()), ", ".join(p["competences"]) or "aucune compétence"))
        print("Mystères ouverts :", ", ".join(m["mysteres_ouverts"]) or "aucun")
        for e in m["evenements"][-8:]: print("  ép.%d %s" % tuple(e))
        return 0
    ep = lire(a[1])
    E, ap = verifier(m, ep, b)
    if E:
        print("REFUSÉ\n - " + "\n - ".join(E))
        return 1
    print("COHÉRENT : épisode %d, %d s, %d mots" % (ep["episode"], sum(s["duree"] for s in ep["scenario"]), sum(len(s["narration"].split()) for s in ep["scenario"])))
    if a[0] == "valider":
        shutil.copy(MEM, MEM + ".bak")
        json.dump(ap, open(MEM, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("Mémoire mise à jour.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

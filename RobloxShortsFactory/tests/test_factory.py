"""python -m unittest discover -s tests   (sans rendu, quelques secondes)"""
import copy, json, os, sys, unittest
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path[:0] = [R, os.path.join(R, "scripts"), os.path.join(R, "engine")]
import generate, memoire
from animations import POSES
J = lambda *p: json.load(open(os.path.join(R, *p), encoding="utf-8"))


class T(unittest.TestCase):
    def test_scenario_valide(self): self.assertEqual(generate.controler(J("projects", "proto.json")), [])
    def test_scenario_faux(self):
        s = J("projects", "proto.json"); s["scenes"][0]["decor"] = "x"; s["scenes"][1]["persos"][0]["actions"] = [[0, "voler"]]
        self.assertEqual(len(generate.controler(s)), 2)
    def test_cache_par_scene(self):
        s = J("projects", "proto.json")["scenes"]; q = generate.QUALITE["eco"]; k = generate.cle(s[0], q); s[1]["duree"] = 3
        self.assertEqual(k, generate.cle(s[0], q)); s[0]["duree"] = 1; self.assertNotEqual(k, generate.cle(s[0], q))
    def test_animations(self):
        for n, f in POSES.items():
            for i in range(60): self.assertTrue(all(abs(v) < 4 for v in f(i / 20).values()), n)
    def ep(self): return J("univers", "ep01.json")
    M = {"dernier_episode": 0, "personnages": {"nael": {"nom": "Nael", "etat": "vivant", "rang": "Zéro", "niveau": 1, "stats": {"force": 2, "corps": 4, "vitesse": 2, "volonté": 2}, "competences": []}}, "mysteres_ouverts": [], "indices_donnes": [], "evenements": []}
    def test_episode_1(self): self.assertEqual(memoire.verifier(self.M, self.ep(), J("univers", "bible.json"))[0], [])
    def test_memoire_refuse_triche(self):
        e = self.ep(); e["changements"]["personnages"]["nael"]["stats"]["force"] = 99; e["changements"]["revelations"] = ["M1"]
        self.assertEqual(len(memoire.verifier(self.M, e, J("univers", "bible.json"))[0]), 2)


unittest.main() if __name__ == "__main__" else None

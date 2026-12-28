# Architecture
```
generate.py             chef d'orchestre : contrôle, cache, file d'attente, montage, contrôle qualité
engine/render_scene.py  lancé dans Blender : construit une scène du JSON, rend les images manquantes
engine/base.py          matériaux, formes, lumières, clés    engine/characters.py    rig et visages
engine/animations.py    poses (sans Blender)                 engine/cameras.py       8 caméras
engine/environments.py  décors                               engine/effects.py       portail, onde, aura...
assets/characters/      un JSON par personnage (couleurs, échelle)
univers/                bible.json (règles), memoire.json (état), epNN.json (scénarios)
projects/               vidéos décrites en JSON       cache/, exports/   générés, hors git
montage/                mots.py (texte calé sur la voix), sous_titres.py, sons.py, audio.py (mixage)
scripts/                audit.py, memoire.py, planche.py (planche contact)          tests/             tests sans rendu
```
**Cache** : dossier `cache/<vidéo>/<scène>_<qualité>_<empreinte>`. L'empreinte couvre la scène, ses personnages, la qualité et le moteur : seule une scène modifiée est refaite. Une image écrite n'est jamais refaite, donc relancer la commande = reprise.
**Moteur** : GPU détecté → Eevee (eco, standard) ou Cycles GPU (cinema). Sans GPU → Cycles CPU.
**Format d'une scène** : voir `projects/proto.json`. Pistes `[[seconde, valeur], ...]` pour `actions`, `expressions`, `angle`, `trajet`. Angle 0 = face à la caméra (-Y), 180 = de dos.
**Étalonnage** : `grade.py` du skill `../.claude/skills/blender-3d-shorts` (MIT).

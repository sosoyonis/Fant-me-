# Usine à Shorts 3D
## Installation (une fois)
1. Python 3.13 et FFmpeg installés.
2. Dans ce dossier : `python -m venv .venv`, puis `.venv\Scripts\pip install "bpy==5.2.*"` (Windows) ou `.venv/bin/pip install "bpy==5.2.*"`. Autre choix : installer Blender 5.2 (gratuit), détecté automatiquement.
3. Linux seulement : `apt install libegl1`.
4. `python scripts/audit.py` affiche ce que contient l'ordinateur.

## Utilisation
```
python generate.py --story projects/proto.json --verifier            contrôle et temps estimé, sans rendu
python generate.py --story projects/proto.json --images 1            une image par scène
python generate.py --story projects/proto.json --quality eco         aperçu
python generate.py --story projects/proto.json --quality standard    vidéo (ou cinema)
python scripts/memoire.py verifier univers/ep01.json                 cohérence de l'histoire
```
Vidéos dans `exports/`. Interruption : relancer la même commande, elle reprend où elle s'est arrêtée.

Licences : police Anton (OFL), skill blender-3d-shorts (MIT), tout le reste est généré par le code du projet.

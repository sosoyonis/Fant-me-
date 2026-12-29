# Règles de l'usine à Shorts
Répondre en français, court. Clarifier ce que veut l'utilisateur avant une tâche ambiguë.

**Économie de tokens**
- Lire seulement `PROJECT_STATE.md`, puis le fichier concerné. Jamais tout le projet.
- Modifier par petites touches, réutiliser l'existant, pas de sous-agents, pas de logs longs.
- Contrôle visuel : `--images 1` ou `2` et UNE planche, jamais image par image.
- Une nouvelle vidéo = un JSON. Toucher à `engine/` invalide tout le cache de rendu.

**Qualité**
- Ne jamais déclarer une vidéo terminée sans MP4 produit et contrôle qualité OK.
- Valider le scénario (`--verifier`, `scripts/memoire.py verifier`) avant un rendu standard ou cinéma.
- Univers original : aucun nom, personnage ou pouvoir copié. Personnages en blocs génériques, sans logo ni ressource Roblox.
- Plans de 1,5 à 3 s, textes hors des 20 % du bas et 15 % de droite.

- **Décors : lire et appliquer `REGLES_DECORS.md` (12 règles obligatoires) avant de créer ou modifier un décor.** Images validées par l'utilisateur avant tout rendu long.

**Interdits** : dépense, API payante, publication automatique, suppression de fichiers personnels. Demander avant une grosse installation.

**Fin de tâche** : mettre à jour `PROJECT_STATE.md` et `TODO.md` (courts).

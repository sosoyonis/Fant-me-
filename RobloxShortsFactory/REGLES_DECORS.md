# Règles des décors et de l'image (demandées par l'utilisateur, obligatoires dès l'épisode 2)
Données à l'origine pour un jeu de voiture en three.js, à appliquer ici aux VIDÉOS (Blender). La voiture devient le héros, la route devient le décor.
Exigence : des décors **beaucoup, beaucoup plus détaillés** que la version `engine/details.py` du 29/12, jugée insuffisante. Elle ne sert que de base.
Les personnages gardent leur style cubique et leur apparence. Le détail porte sur le décor, les matières et la lumière.

| # | Règle | Dans nos vidéos | État au 29/12 |
|---|---|---|---|
| 1 | Bruit procédural à plusieurs échelles | Sols, murs, rochers, collines réellement déformés (grandes formes, bosses, grain). Plus aucune surface plate | à faire (relief simulé seulement) |
| 2 | Cartes de relief | Grain sur pierre, bitume, bois, tissu, métal, écorce, qui accroche la lumière rasante | partiel |
| 3 | Rugosité par matière | Métal poli, peinture vernie, pierre humide, tissu et terre mats, avec usure et traces | partiel |
| 4 | Occlusion ambiante | Creux, angles, dessous des arbres, des meubles et des personnages assombris | à faire |
| 5 | Ciel HDRI | Lumière et reflets venant d'un vrai ciel, soleil ou lune bas. Fichier libre de droits ou ciel généré | à faire |
| 6 | Ombres douces | Longues, nettes au contact, de plus en plus floues en s'éloignant | partiel |
| 7 | Réflexion | Eau, flaques, sols polis : vrai miroir déformé par les vagues | partiel (sols polis, flaques) |
| 8 | Translucidité | Feuilles, herbe, tissus, bannières traversés par la lumière à contre-jour | à faire |
| 9 | Particules | Poussière, feuilles, débris soulevés par les pas, courses, sauts et coups, davantage à l'impact | partiel |
| 10 | Lumière volumétrique | Vrais faisceaux dans la brume (portails, torches, vitraux, lune), coupés par les objets | à faire (faux faisceaux seulement) |
| 11 | Flou de mouvement | Le décor file, le héros reste net | partiel (pas de suivi du héros) |
| 12 | Étalonnage cinéma | Ombres froides, lumières chaudes, léger halo, bords assombris | partiel (ombres froides et lumières chaudes à activer dans `grade.py`) |

## Méthode
1. Avant tout rendu long : une image finale 1080p de CHAQUE décor, vérifiée avec les 12 règles, envoyée à l'utilisateur et validée par lui.
2. Mesurer le temps par image et l'annoncer. Ces règles rendent le calcul plus long.
3. Aucun objet ne cache un visage ou une action. Premier plan, plan moyen et arrière-plan détaillés dans chaque cadre.

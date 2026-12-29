# The Last Signal

Jeu d'horreur psychologique narratif, à la première personne, jouable dans le navigateur.
Jeudi 14 novembre 2019 : Camille arrive à Port-Hellac pour garder la maison d'Élise Kermadec. Élise répond aux messages. Élise ne vouvoie personne, d'habitude.

Six chapitres, cinq fins, une histoire et des personnages originaux.
Avertissement : le jeu aborde la disparition, l'enfermement et la noyade.

![Le salon de la maison](captures/salon.webp)

## Lancer le jeu

Il faut Node.js 20.19 ou plus récent et un navigateur avec WebGL 2 (Chrome, Edge, Firefox ou Safari récents).

```bash
cd the-last-signal
npm install        # installation
npm start          # construit le jeu puis l'ouvre dans le navigateur
```

| Commande | Effet |
|---|---|
| `npm run dev` | serveur de développement, http://127.0.0.1:5173 |
| `npm run build` | vérifie les types et construit `dist/` |
| `npm run preview` | sert `dist/` sur http://127.0.0.1:4173 |
| `npm test` | tests unitaires |
| `npm run test:e2e -- signal preuves` | un robot joue des parties complètes (demande Playwright, voir plus bas) |

`dist/` est un site statique à chemins relatifs : il se dépose tel quel chez n'importe quel hébergeur. Ouvrir `dist/index.html` par double-clic ne marche pas, il faut un serveur.

Si le jeu rame, passez en qualité « Faible » dans les paramètres, ou ajoutez `?q=low` à l'adresse.

## Commandes

| Touche | Action |
|---|---|
| ZQSD, WASD ou flèches | marcher |
| Souris | regarder |
| Maj | courir (souffle limité) |
| Ctrl ou C | s'accroupir |
| E ou clic gauche | agir ; maintenir pour les leviers et manivelles |
| F | lampe |
| Tab ou P | téléphone |
| J | carnet |
| G ou clic droit | poser l'objet tenu |
| Molette | régler le poste radio |
| Échap | pause, retour |

La partie se sauvegarde toute seule (position, portes, objets, messages, indices, décisions) dans le stockage local du navigateur.

## Organisation

```
src/core          boucle, entrées, réglages, physique, chronologie, événements
src/world         terrain, maison, station, hangar, météo, eau, matériaux, accessoires
src/player        déplacement, course, accroupi, marches, balancement
src/lighting      lampes, circuits électriques, lampe torche
src/effects       chaîne de rendu : AO, volumétrie, bloom, flou, exposition, ACES, grain
src/shaders       surfaces procédurales, ciel, post-traitement
src/audio         moteur spatialisé, ambiances, synthèse, musique
src/entities      personnages, machine à états, navigation, directeur d'horreur
src/interactions  visée, prise d'objets, tous les objets utilisables
src/narrative     textes et déroulé des six chapitres et des fins
src/ui            menus, sous-titres, téléphone
src/save          sauvegardes
public/           sons, textures de remplacement, transcodeur KTX2
tests, tools      tests unitaires et robot de bout en bout
```

La physique est écrite pour le jeu (boîtes orientées, terrain, lancer de rayons) au lieu de Rapier : déterministe, sans WebAssembly, et suffisante pour un personnage à pied.

## Textures

Dix-sept matériaux (pierre, ardoise, béton, asphalte, sol forestier, gravier, écorce, planchers, bois, rouille…) utilisent des photos PBR de [Poly Haven](https://polyhaven.com), recolorées pour le jeu. Les autres sont calculés au chargement par des shaders. Si un fichier manque, sa version calculée prend le relais.

Pour en changer :

- **Avec le script** : modifier la table `SETS` de `tools/textures.py`, puis lancer `python3 tools/textures.py` (demande Pillow et numpy).
- **À la main** : copier les images dans `public/textures/` et les déclarer dans `public/textures/manifest.json` :

```json
{ "tileKitchen": { "map": "carreaux_couleur.jpg", "normal": "carreaux_normale.jpg", "orm": "carreaux_orm.jpg", "repeat": 1 } }
```

`orm` contient l'occlusion (rouge), la rugosité (vert) et le métal (bleu) ; les fichiers « arm » de Poly Haven conviennent tels quels. Les normales sont au format OpenGL. JPG, PNG, WebP et KTX2 sont acceptés. Les noms de matériaux sont dans `src/world/materials.ts`.

## Crédits et licences

| Ressource | Origine |
|---|---|
| Histoire, textes, code, décors, personnages, affiches, textures calculées | création originale pour ce projet |
| Textures photographiées (`public/textures`) | Poly Haven, CC0 ; la liste exacte est dans `tools/textures.py` |
| Voix | voix de synthèse ElevenLabs |
| Bruitages (`public/audio/sfx`) | générés avec ElevenLabs pour ce jeu |
| Musique, sons électriques, horloge, respiration | synthétisés en temps réel par le jeu |
| three.js et transcodeur Basis Universal | MIT / Apache 2.0 |
| Vite, Vitest, TypeScript | MIT, MIT, Apache 2.0 |

Aucune ressource d'un autre jeu n'est utilisée. Les droits d'usage commercial des sons ElevenLabs dépendent de l'abonnement du compte qui les a générés : à vérifier avant une vente.

## Rapport de test (29 décembre 2026)

Machine de test : conteneur Linux, 4 cœurs, sans carte graphique (rendu logiciel SwiftShader dans Chromium).

| Vérification | Résultat |
|---|---|
| Types TypeScript stricts, construction Vite | sans erreur |
| Tests unitaires (sauvegardes, fins, réglages, chronologie, directeur, physique, navigation, contenu) | 22 sur 22 |
| Robot, parties complètes du menu au générique | 5 fins sur 5, aucune erreur en console |
| Pause, quitter, recharger la page, « Continuer » | position, porte, volet, lampe, objectif et messages retrouvés |
| Sons | 168 chargés, aucun manquant, signal mesuré en sortie |
| Images relues | six chapitres, trois personnages, menus, téléphone, qualités Faible, Moyen, Élevé et Ultra |

Le robot marche avec les vraies collisions, vise les objets et n'agit que s'ils sont à portée. Il prend trois raccourcis : il fixe lui-même la fréquence du poste radio, il éteint la lampe directement avant de se cacher dans le hangar, et il est prévu qu'il ouvre d'office une porte contre laquelle il resterait coincé (cela ne s'est pas produit lors des dernières parties).

Pour le relancer ailleurs : `npm i -D playwright && npx playwright install chromium`, puis `npm run build` et `npm run test:e2e`.

## Limites connues

- **Aucun humain n'a encore joué une partie entière.** Le robot, qui connaît tout le trajet, met environ 21 minutes. La durée visée de 45 à 75 minutes est une estimation pour quelqu'un qui cherche, lit et hésite.
- **Les 60 images par seconde ne sont pas mesurées** : il n'y avait pas de carte graphique. En vue ordinaire le jeu dessine 170 à 1 000 appels et 0,6 à 2,2 millions de triangles, ombres comprises. La résolution dynamique est active par défaut.
- **Testé seulement dans Chromium.** Firefox et Safari ne l'ont pas été.
- Les textures calculées (papier peint, enduit, tissus) sont moins fines que les photos quand on colle le nez dessus.
- Les personnages sont modelés par calcul : crédibles dans l'ombre et à quelques mètres, simples en gros plan. Leurs lèvres ne bougent pas.
- Clavier et souris uniquement : ni manette, ni mobile.
- Le jeu est en français seulement.
- Un tremblement ou un scintillement léger reste possible sur les rideaux et tissus vus de loin.

# The Last Signal

Jeu d'horreur psychologique narratif, à la première personne, jouable dans le navigateur.
Jeudi 14 novembre 2019 : Camille arrive à Port-Hellac pour garder la maison d'Élise Kermadec. Élise répond aux messages. Élise ne vouvoie personne, d'habitude.

Six chapitres, six fins (plus une secrète), une histoire et des personnages originaux.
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

Si le jeu rame, passez en qualité « Faible » ou « Console » dans les paramètres, ou ajoutez `?q=low` ou `?q=console` à l'adresse. Si la puce graphique plante, le jeu sauvegarde et redémarre seul dans un mode plus léger.

## Commandes

| Touche | Action |
|---|---|
| ZQSD, WASD ou flèches | marcher |
| Souris | regarder |
| Maj | courir (souffle limité) |
| Ctrl ou C | s'accroupir |
| E ou clic gauche | agir ; maintenir pour les leviers et manivelles |
| Espace (A à la manette) | sauter, pendant la course-poursuite |
| F | lampe |
| Tab ou P | téléphone |
| J | carnet |
| G ou clic droit | poser l'objet tenu |
| Molette | régler le poste radio |
| Échap | pause, retour |

### Manette

Xbox, PlayStation et compatibles. Appuyez sur un bouton : l'affichage s'adapte.

| Bouton (Xbox / PlayStation) | Action |
|---|---|
| Stick gauche, stick droit | marcher, regarder |
| Clic du stick gauche ou LT / L2 | courir |
| A / croix ou RT / R2 | agir ; maintenir pour les leviers et manivelles |
| B / rond | s'accroupir ; retour dans les menus et le téléphone |
| X / carré | lampe |
| Y / triangle | téléphone |
| Croix haut ou View / Share | carnet |
| Croix bas | revoir l'objectif (affiché en permanence par défaut) |
| Croix gauche, droite ou stick gauche | régler le poste radio |
| Menu / Options | pause |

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

Les textures sont livrées déjà calculées dans `public/textures/`, une planche par matériau (couleur, normale, puis occlusion/rugosité/métal, empilées de haut en bas). Dix-sept viennent de photos [Poly Haven](https://polyhaven.com) recolorées, les autres sont les surfaces originales du jeu.

Pour en changer :

- **Avec les scripts** : modifier `SETS` dans `tools/textures.py`, lancer `python3 tools/textures.py` (Pillow et numpy), puis `npm run dev` et `node tools/bake.mjs` (Playwright).
- **À la main** : copier trois images dans `public/textures/` et remplacer l'entrée du matériau dans `manifest.json` :

```json
{ "tileKitchen": { "map": "couleur.jpg", "normal": "normale.jpg", "orm": "arm.jpg", "repeat": 1 } }
```

Les fichiers « arm » de Poly Haven conviennent tels quels pour `orm`. Les normales sont au format OpenGL. JPG, PNG, WebP et KTX2 sont acceptés. Les noms sont dans `src/world/materials.ts`. Si un fichier manque, le jeu recalcule la surface au démarrage ; c'est lent sous Windows.

## Crédits et licences

| Ressource | Origine |
|---|---|
| Histoire, textes, code, décors, personnages, affiches, textures originales | création originale pour ce projet |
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
| Tests unitaires (sauvegardes, fins, réglages, chronologie, directeur, physique, navigation, contenu) | 28 sur 28 |
| Robot, parties complètes du menu au générique | 6 fins sur 6, aucune erreur en console |
| Pause, quitter, recharger la page, « Continuer » | position, porte, volet, lampe, objectif et messages retrouvés |
| Manette simulée (`node tools/pad.mjs`) | 17 points sur 17 : menus, marche, téléphone, documents, leviers, radio, Wi-Fi, vibrations |
| Reprise d'une partie (`node tools/resume.mjs`) | image visible à 26 étapes sur 26 |
| Plantage graphique provoqué | sauvegarde, redémarrage allégé et reprise |
| Sons | 168 chargés, aucun manquant, signal mesuré en sortie |
| Images relues | six chapitres, trois personnages, menus, téléphone, qualités Console, Faible, Moyen, Élevé et Ultra |

Le robot marche avec les vraies collisions, vise les objets et n'agit que s'ils sont à portée. Il prend trois raccourcis : il fixe lui-même la fréquence du poste radio, il éteint la lampe directement avant de se cacher dans le hangar, et il est prévu qu'il ouvre d'office une porte contre laquelle il resterait coincé (cela ne s'est pas produit lors des dernières parties).

Pour le relancer ailleurs : `npm i -D playwright && npx playwright install chromium`, puis `npm run build` et `npm run test:e2e`.

## Limites connues

- **Aucun humain n'a encore joué une partie entière.** Le robot, qui connaît tout le trajet, met environ 21 minutes. La durée visée de 45 à 75 minutes est une estimation pour quelqu'un qui cherche, lit et hésite.
- **Les 60 images par seconde ne sont pas mesurées** : il n'y avait pas de carte graphique. En vue ordinaire le jeu dessine 170 à 1 000 appels et 0,6 à 2,2 millions de triangles, ombres comprises. La résolution dynamique est active par défaut.
- **Testé seulement dans Chromium.** Firefox et Safari ne l'ont pas été.
- Les surfaces originales (papier peint, enduit, tissus) sont moins fines que les photos quand on colle le nez dessus.
- Les personnages sont modelés par calcul : crédibles dans l'ombre et à quelques mètres, simples en gros plan. Leurs lèvres ne bougent pas.
- **Manette** : testée avec une manette simulée, pas encore avec une vraie. Pas de version mobile.
- **Xbox** : le jeu démarre dans Edge, mais la puce graphique y a planté avant le mode Console. Ce mode n'a pas encore été confirmé sur une vraie console.
- Le jeu est en français seulement.
- Un tremblement ou un scintillement léger reste possible sur les rideaux et tissus vus de loin.

# Build Mechanics Simulator

Simulateur solo de build, edit et aim (Three.js). Non affilié à Epic Games.

- **Jouer** : ouvrir `jeu/simulateur.html`, ou `jeu/Jouer-sans-vsync.bat` sous Windows (coupe la VSync du navigateur).
- **Développer** : `npm install`, puis `npm run dev`. `npm run build` génère `dist/index.html`, à copier dans `jeu/simulateur.html`.
- **Tester** : `npm test` (ou `node tests/e2e.mjs build|edit|chain|config`), avec Playwright installé.

| Dossier | Rôle |
|---|---|
| `src/core` | configuration, entrées clavier / souris / manette, boucle de rendu |
| `src/build` | formes, grille et support, ciblage, édition, matériaux |
| `src/game` | joueur, armes, cibles, zones, sons |
| `src/ui` | HUD et menus |

## Différences connues avec Fortnite

- Souris : 0,005555° par count à 1 %, valeur mesurée par la communauté.
- Manette : la vitesse à 100 %, la courbe exponentielle exacte et le lissage ne sont pas publics. Valeurs réglables.
- Vitesses de déplacement, saut, dégâts et recul sont des approximations.
- Sols et cônes s'éditent en 2x2, murs et escaliers en 3x3, comme dans Fortnite. Les murs acceptent plus de motifs que Fortnite.
- Le choix de la case visée est une reconstruction du comportement, pas le code d'Epic.

Textures : [Poly Haven](https://polyhaven.com), licence CC0.

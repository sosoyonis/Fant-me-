# Fortnite Training OS

Coach d'entraînement Fortnite personnalisé : React, TypeScript, CSS, LocalStorage. Aucun serveur ni clé API.

```bash
npm install
npm run dev      # développement
npm test         # tests du moteur de recommandation
npm run build    # produit dist/index.html, un seul fichier à ouvrir ou à héberger
```

## Structure

- `src/engine/coach.ts` : analyse du profil, répartition exacte du temps, déroulé, entraînement d'équipe.
- `src/engine/provider.ts` : point d'extension pour une IA distante (`setRemoteCoach`). Un plan distant aux durées inexactes est refusé et le moteur local prend le relais.
- `src/data/` : compétences, maps, exercices, rangs. C'est ici que l'on ajoute du contenu.
- `src/store.tsx` : sauvegarde et chronomètre.
- `src/pages/`, `src/components/` : interface.

## Limites

Les données restent dans le navigateur. La team est locale : les coéquipiers ne sont pas connectés entre eux.
Projet de fan, sans lien avec Epic Games.

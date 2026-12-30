# VYRON

Copilote pour créer des vidéos TikTok autour de GTA VI : questionnaire, analyse, bibliothèque d'idées, scripts, calendrier, programme de 28 missions et assistant.

Next.js, TypeScript, Tailwind, Motion (ex Framer Motion), Supabase, API Claude.

## Lancer le site

```bash
npm install
npm run dev      # http://localhost:3000
```

Aucune clé n'est nécessaire. Sans configuration, les comptes et les données restent dans le navigateur, le paiement est simulé, et les textes « sans IA » viennent de modèles signalés comme tels. Sur `/connexion`, le compte d'exemple (Alex) montre un espace déjà rempli.

```bash
npm test             # tests des idées, de l'analyse, de la progression et des schémas
npm run typecheck
npm run build && npm start
```

Pour configurer, copie `.env.example` en `.env.local`, puis relance le site.

## Mode démonstration

`NEXT_PUBLIC_DEMO_MODE=false` retire les témoignages, statistiques et études de cas fictifs, et bloque le paiement simulé. Les vrais contenus se placent dans `src/config/social-proof.ts` (`REAL`). Les prix et la durée des offres sont dans `src/config/app.ts`. Cette variable est lue à la compilation : relance `npm run build` après l'avoir changée.

## Activer l'IA (Claude)

1. Crée une clé sur https://platform.claude.com et ajoute du crédit.
2. Mets-la dans `ANTHROPIC_API_KEY`. Elle reste sur le serveur.

`VYRON_AI_MODEL` change le modèle, `VYRON_AI_EFFORT` (low, medium, high) règle la profondeur de réflexion et donc le coût. Le modèle par défaut demande une conservation des données de 30 jours côté Anthropic. Si le modèle refuse une demande, l'API peut la confier à un autre modèle Claude.

**Avant de mettre une clé sur un site public, active Supabase.** Sans lui, il n'y a pas de comptes côté serveur : n'importe quel visiteur peut utiliser l'IA à tes frais. La limite de 20 demandes par minute est comptée par instance de serveur ; avec plusieurs instances, remplace-la par un compteur partagé (`src/lib/server/guard.ts`). Fixe aussi un plafond de dépenses dans la console Anthropic.

## Activer les comptes en ligne (Supabase)

1. Crée un projet Supabase.
2. Exécute `supabase/migrations/0001_init.sql` dans l'éditeur SQL.
3. Renseigne `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` et `SUPABASE_SERVICE_ROLE_KEY`.
4. Dans Authentication > URL Configuration, ajoute l'adresse du site et `/mot-de-passe`.

Chaque table est protégée par des règles : un utilisateur ne lit et ne modifie que ses lignes, et ne peut pas s'attribuer un abonnement. Les comptes de démo du navigateur ne sont pas transférés. Le catalogue d'idées vit dans le code, pas dans la base.

## Stripe

Le paiement réel n'est pas branché. Le point d'entrée est `src/app/api/checkout/route.ts` :

1. Installe `stripe`, crée les trois tarifs en mode test.
2. Quand `PAYMENT_PROVIDER=stripe`, crée une session Checkout et renvoie son URL.
3. Ajoute `/api/stripe/webhook`, vérifie la signature, puis enregistre `buildSubscription(plan, "stripe")` avec `adminClient()`.

N'active l'abonnement que depuis le webhook, jamais depuis la page de retour.

## Tendances

Sans source, la page affiche des suggestions éditoriales, signalées comme telles. `TRENDS_FEED_URL` accepte une adresse qui renvoie :

```json
{ "provider": "Nom", "updatedAt": "2026-12-30T10:00:00Z",
  "items": [{ "id": "1", "kind": "format", "title": "…", "why": "…", "how": "…", "category": "gameplay", "source": "…", "url": "https://…" }] }
```

`kind` : format, hook, montage ou concept. Les catégories sont dans `src/lib/labels.ts`. `TRENDS_FEED_TOKEN` est envoyé en `Authorization: Bearer`.

## Repères dans le code

| Dossier | Contenu |
| --- | --- |
| `src/app` | pages et routes API |
| `src/components` | interface (`landing`, `funnel`, `app`) |
| `src/data` | idées, missions, tendances |
| `src/lib/analysis.ts` | score, scénarios et hypothèses de la simulation |
| `src/lib/backend` | stockage local ou Supabase, même interface |

VYRON est un projet indépendant, sans lien avec Rockstar Games, Take-Two ou TikTok.

## Version artefact (claude.ai)

`npm run artifact` construit `artifact/dist`, une version sans serveur à publier comme artefact Claude. Elle réutilise toutes les pages de `src/` ; `artifact/` ne remplace que ce qui dépend du serveur :

- `router.tsx` : navigation par `#page` à la place du routeur Next.js ;
- `backend.ts` : données privées du visiteur dans la base de l'artefact, ou dans le navigateur si elle n'est pas disponible ;
- `server.ts` : mêmes réponses que les routes `/api`, l'IA passant par le compte Claude du visiteur.

Capacités à déclarer : `db`, `user`, `sample`, `downloads`.

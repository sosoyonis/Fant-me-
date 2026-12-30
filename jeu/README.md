# Astra Rupture

Jeu de combat 2.5D original pour navigateur : 10 combattants, 10 arènes, solo, deux joueurs sur le même appareil et combat en ligne.
Univers, personnages, techniques et musique sont propres au jeu. Il ne reprend aucun élément de Dragon Ball, qui est une œuvre protégée.

## Installer et lancer

Il faut Node.js 22.13 ou plus récent.

```
cd jeu
npm install
npm start
```

Ouvre ensuite `http://localhost:8080`. `npm test` lance les tests.

## Commandes

| Action | Clavier (AZERTY) | Manette |
|---|---|---|
| Déplacement, saut, accroupi | Q D, Z, S | Stick gauche |
| Léger / Moyen / Lourd | J / K / L | A / X / Y |
| Spéciale / Projectile | U / I | B / RB |
| Garde / Dash | O / E | LB / RT |
| Projection | R | A + X |
| Charge | T | LT |
| Éveil I, Éveil II, puis INFINI | Y | Y + B |
| Ultime | H | B + RB |

Tout se change dans Paramètres. Vol libre : saut deux fois. Sur téléphone, des commandes tactiles apparaissent ; joue à l'horizontale.

**Manette** : branche-la (USB ou Bluetooth), appuie sur un bouton, le jeu la reconnaît. En mode Deux joueurs, la manette va au joueur 2, ou une manette chacun s'il y en a deux.

## Inviter un ami

1. Vous ouvrez tous les deux la même adresse de serveur.
2. **Par code** : Multijoueur > Salon privé, puis donne le code à six caractères.
3. **Par la liste d'amis** : Amis > recherche son pseudo ou son identifiant > Ajouter. Une fois la demande acceptée, appuie sur Inviter.
4. Votez pour l'arène, choisissez PRÊT.

Même réseau Wi-Fi : ton ami ouvre `http://ADRESSE-IP-DE-TON-ORDI:8080`. À distance : il faut héberger le serveur.

## Héberger

Le serveur sert le jeu et les WebSockets sur un seul port. Un `Dockerfile` est fourni :

```
docker build -t astra .
docker run -p 8080:8080 -v astra:/data astra
```

Chez un hébergeur qui accepte Docker et les WebSockets : dossier racine `jeu`, port `8080` (ou variable `PORT`), disque persistant monté sur `/data`, contrôle de santé `/health`. Le HTTPS de l'hébergeur active `wss://` automatiquement. Garde **une seule instance** : les salons sont en mémoire.

## Voix et clé ElevenLabs

Les voix et sons sont déjà générés dans `client/assets`. Le jeu n'a donc besoin d'aucune clé pour fonctionner, et aucune clé n'est présente dans le code ou envoyée au navigateur. Si un fichier manque, un son de synthèse le remplace.

Pour changer la voix d'un combattant, depuis ton ordinateur ou ton serveur :

```
ELEVENLABS_API_KEY=ta_cle node tools/voix.mjs kaia VOICE_ID
```

Ne mets jamais la clé dans `client/` ni dans Git. N'utilise pas une voix clonée sans l'accord de la personne.

## Remplacer des ressources

- Musiques, sons, voix : même nom de fichier dans `client/assets`.
- Combattants (attaques, dégâts, textes) : `client/shared/fighters.js`. Apparence : `client/js/render/fighter3d.js`.
- Arènes : `client/js/render/arenas.js`.
- Portraits et vignettes : `node tools/studio.mjs portraits` et `node tools/studio.mjs arenas`.

## Fonctionnement du réseau

Chaque joueur envoie ses commandes. Le client prédit puis corrige (rollback, 10 images au plus). Le serveur rejoue tout le combat, compare régulièrement les états, renvoie l'état exact en cas d'écart et décide seul du résultat. Un joueur coupé a 15 secondes pour revenir, même en rechargeant la page.

## Ce qui est fait

- Moteur à 60 images par seconde : combos, annulations, gardes, parade et esquive parfaites, projections, vol, traque, duel de rayons, transformations, supers, ultimes.
- Ultime qui met K.O. : animation de 25 secondes propre à chaque combattant (`client/js/render/ult.js`). Les deux joueurs peuvent la passer.
- 10 combattants avec leur mécanique, 10 coups normaux, 6 spéciales, 2 supers, 1 ultime, 3 combos et 1 combo signature chacun. Deux disponibles au départ, huit à débloquer.
- 10 cinématiques d'ultime, 20 éveils (2 par combattant, avec un nouveau look chacun), 10 INFINI (une histoire d'une minute par combattant, K.O. si le coup touche), répliques japonaises sous-titrées.
- 10 arènes animées avec destruction progressive, dont une secrète.
- Techniques avec démonstration en direct, laboratoire, 14 leçons, 40 défis de combo.
- Lobby, amis, invitations, salons à code, salons publics, matchmaking, vote d'arène, reconnexion.
- Niveaux, rangs, succès, titres, défis du jour, historique, sauvegarde. Aucun achat.
- Clavier, manette, tactile, réglages d'image, de son et d'accessibilité.

## Ce qui a été vérifié

- Automatiquement : règles du moteur, déterminisme, les 40 combos, amis et invitation, combat avec latence simulée, reconnexion, tentative de triche.
- Dans Chromium : parcours des menus, combat en ligne entre deux navigateurs, rechargement en plein combat, abandon, manette simulée, écran de téléphone simulé.

## Limites connues et reste à faire

- **Pas encore hébergé publiquement** : le jeu en ligne fonctionne seulement quand quelqu'un lance le serveur.
- Non essayé sur un vrai téléphone, une vraie manette, ni entre deux connexions Internet réelles.
- La fluidité à 60 images par seconde n'a pas été mesurée sur une vraie carte graphique. La qualité baisse toute seule si l'appareil peine.
- Les voix ont été générées sans écoute humaine : à valider à l'oreille.
- Les vibrations n'ont pas été testées sur un vrai appareil. Elles marchent sur les manettes compatibles et les téléphones Android. L'iPhone et les ordinateurs ne vibrent pas : l'écran tremble à la place.
- L'équilibrage entre combattants reste à affiner avec de vrais joueurs.
- L'interface n'existe qu'en français.
- Niveau, succès et déblocages sont enregistrés dans le navigateur, donc modifiables par un joueur averti. Le serveur valide les combats en ligne et leur classement.
- Le compte est lié au navigateur : pas de mot de passe ni de récupération sur un autre appareil.
- Une seule instance de serveur, pas de spectateurs en ligne.

## Appareils et performances

- `client/js/adapt.js` choisit la qualité selon l'appareil, puis suit la durée réelle des images et ajuste (effets, puis définition). Le niveau trouvé est gardé pour la fois suivante. Réglage manuel : Paramètres > Image.
- Il faut un navigateur avec WebGL 2 et les modules JavaScript ; sinon `client/js/boot.js` affiche un message.
- Téléphone, tablette, ordinateur, télé (flèches + manette) et Xbox (navigateur Edge + manette, clavier à l’écran, deux manettes en local, vibration des gâchettes). Sur iPhone, « Sur l’écran d’accueil » donne le plein écran.
- `/health` renvoie la version et le commit en ligne : pratique pour savoir si Render est à jour.

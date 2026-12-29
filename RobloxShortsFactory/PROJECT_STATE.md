# État du projet
**En cours** : épisode 1 « NAEL » (`ep01v2`, 95,5 s, 56 plans) : rendu final 1080p terminé, contrôlé et envoyé le 29/12. En attente : avis et publication par l utilisateur, puis `memoire.py valider univers/ep01.json`.

**Fonctionne (testé)** : scène JSON → 3D → MP4 1080x1920 avec voix, musique, bruitages et sous-titres mot à mot ; cache par scène ; reprise ; rendu de plusieurs plans en parallèle (`--paralleles`) ; contrôle qualité image et son ; mémoire narrative ; 6 tests.
**Bibliothèque** : Naël, Ilan, Le Portier, chasseurs et figurants à variantes (`var`) ; 4 décors (donjon, ville, ceremonie, vide) ; 27 animations ; 8 caméras ; 9 effets ; 30+ sons synthétisés.
**Pas fait** : interface, idée → vidéo automatique, décors école, forêt, château, arène, maison, temple.

**Décisions**
- Tout est généré par code (3D, musique, bruitages) : gratuit et libre de droits.
- Sans GPU : Cycles CPU. L'utilisateur est sur téléphone (Galaxy S24) : rendus dans la session cloud.
- Plans calés sur la voix par `debut` (secondes), voir `projects/ep01_plans.py` (écrit `ep01.json`).
- Voix : MP3 ElevenLabs fourni par l'utilisateur. Temps des mots : reconnaissance locale (sherpa-onnx + parakeet v3, modèle GitHub) puis `montage/mots.py`.
- Univers « Le Registre » : voir `univers/bible.json`. Épisode à enregistrer avec `memoire.py valider` après publication.

**Problèmes connus**
- Toucher à `engine/` refait tous les plans : finir les réglages en brouillon avant le standard.
- La reconnaissance de voix n'est pas encore un script du projet. Jamais testé sous Windows ni avec GPU.
- Bruitages synthétiques (foule surtout) : à juger à l'oreille par l'utilisateur.

- Standard = vrai 1080x1920, 24 i/s, 4 échantillons + débruitage : ~20-25 s/image, soit ~12 h pour 84 s. Brouillon jugé trop flou par l utilisateur : montrer des images standard.

**Prochaine étape** : refaire les décors selon `REGLES_DECORS.md` avant l épisode 2 (une image finale par décor à faire valider).

## Épisode 1 (projects/ep01v2.json)
Rendu final terminé (moteur du commit 9a7cab0). Commande utilisée : `python3 generate.py --story projects/ep01v2.json --quality standard --paralleles 4` (~12-15 h, reprise par le cache : ne pas modifier engine/ pendant le rendu).
L'épisode 1 sort avec les ANCIENS décors (moteur du commit 9a7cab0), choix de l'utilisateur pour le délai. Ne pas le rendre avec le moteur actuel.

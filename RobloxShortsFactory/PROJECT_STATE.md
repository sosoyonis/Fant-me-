# État du projet
**Fonctionne (testé)** : scène JSON → 3D → MP4 1080x1920 muet ; cache par scène ; reprise ; contrôle qualité ; file d'attente (`--story a.json b.json`, non testée à plusieurs) ; mémoire narrative ; 6 tests.
**Bibliothèque** : 2 personnages (Naël, Le Portier), 1 décor (donjon), 15 animations, 8 caméras, 6 effets, 8 expressions. Toutes les animations et caméras n'ont pas encore été vues à l'image.
**Pas fait** : son, voix, sous-titres, interface, idée → vidéo automatique, 7 décors.

**Décisions**
- Personnages, décors et effets générés par code : gratuits, originaux, légers.
- Sans GPU : Cycles CPU (plus rapide qu'Eevee logiciel, mesuré).
- Univers « Le Registre », héros Naël, pouvoir Écho (encaisser un coup puis le rendre).

**Vitesse mesurée** (4 coeurs, sans GPU) : eco ~3 s/image à 12 i/s ; standard ~12 s/image à 24 i/s, soit ~4 h pour 50 s. Cinéma 1080p non mesuré.

**Problèmes connus**
- L utilisateur est sur téléphone (Galaxy S24) : tous les rendus se font dans la session cloud, sans GPU.
- Standard = 540x960 agrandi en 1080x1920 et 24 i/s sans GPU ; petits textes des panneaux peu nets.

**Validé** : style, Naël, histoire ép. 1. **Prochaine étape** : recevoir le MP3 de la voix (texte `univers/ep01_voix.txt`), puis décors ville et cérémonie, Ilan et figurants, sous-titres, sons.

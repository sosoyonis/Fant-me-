import type { Exercise, MapId } from '../types';

export interface MapInfo { id: MapId; name: string; short: string; tag: string; desc: string; goals: string[]; skills: string[] }

export const MAPS: MapInfo[] = [
  {
    id: 'box', name: '1v1 Box PVP', short: 'Box PVP', tag: 'Combat rapproché',
    desc: 'Deux joueurs, un espace fermé, aucune fuite possible. Chaque edit ouvre un angle et chaque tir manqué se paie.',
    goals: ['Gagner ses box fights', 'Améliorer son aim au pompe', 'Prendre les murs', 'Maîtriser les angles', 'Faire des edits rapides', 'Améliorer ses réflexes', 'Savoir défendre et attaquer'],
    skills: ['boxfight', 'shotgun', 'walltake', 'edits', 'reflex', 'defense', 'prefire', 'flicks'],
  },
  {
    id: 'build', name: '1v1 Build Fight', short: 'Build Fight', tag: 'Free build et hauteur',
    desc: 'La hauteur se gagne avec des mécaniques propres. Vitesse, contrôle de caméra et retakes sans perdre la structure.',
    goals: ['Améliorer ses mécaniques', 'Maîtriser les doubles et triples edits', 'Gagner la hauteur', 'Améliorer ses retakes', 'Construire rapidement et proprement', 'Améliorer son contrôle de caméra'],
    skills: ['freebuild', 'buildfight', 'retakes', 'doubleEdits', 'tripleEdits', 'height', 'mechspeed', 'build'],
  },
  {
    id: 'piece', name: '1v1 Piece Control', short: 'Piece Control', tag: "Contrôle de l'espace",
    desc: "Le joueur qui possède les pièces choisit où l'autre peut aller. Placement, anticipation, puis tir sans risque.",
    goals: ['Placer ses pièces correctement', 'Anticiper les mouvements adverses', "Contrôler l'espace", 'Améliorer les enchaînements build, edit et tir', 'Éviter les erreurs de placement', 'Gagner les échanges sans prendre trop de dégâts'],
    skills: ['piece', 'walltake', 'movement', 'decision', 'prefire', 'consistency', 'edits'],
  },
  {
    id: 'real', name: '1v1 Réalistique', short: 'Réalistique', tag: 'Conditions de partie',
    desc: 'Équipement variable, matériaux limités, terrain ouvert. La map qui transforme les mécaniques en victoires.',
    goals: ["S'adapter à différents équipements", 'Améliorer son game sense', 'Prendre de meilleures décisions', 'Gérer ses ressources', 'Gagner les combats sous pression', 'Apprendre à retourner une situation difficile'],
    skills: ['realistic', 'gamesense', 'decision', 'mats', 'pressure', 'ar', 'tracking', 'height'],
  },
];
export const MAP = Object.fromEntries(MAPS.map((m) => [m.id, m])) as Record<MapId, MapInfo>;
export const MAP_IDS = MAPS.map((m) => m.id);

type Row = [string, string, string, string[], string, string, [number, number, number, number], number, string[], boolean?];
const make = (map: MapId, rows: Row[]): Exercise[] =>
  rows.map(([id, title, goal, steps, mistake, target, scale, difficulty, skills, duel]) =>
    ({ id, map, title, goal, steps, mistake, target, scale, difficulty, skills, duel }));

export const EXERCISES: Exercise[] = [
  ...make('box', [
    ['b1', 'Précision au pompe', 'Placer un premier tir propre dans une box.', ['Garde le viseur à hauteur de tête avant d’ouvrir.', 'Tire une seule fois, puis referme immédiatement.', 'Alterne ouverture à gauche et à droite.'], 'Tirer avant que le viseur soit stabilisé.', 'Toucher au moins {n} tirs sur 20', [8, 11, 14, 16], 2, ['aim', 'shotgun', 'precision', 'flicks']],
    ['b2', 'Edits et angles de tir', "Voir l'adversaire avant qu'il ne te voie.", ['Ouvre un coin ou une demi-fenêtre, jamais tout le mur.', "Décale-toi du côté fermé de l'edit.", 'Tire puis réinitialise le mur.'], "Rester face à l'ouverture après le tir.", '{n} séquences edit, tir, reset sans erreur', [6, 10, 15, 20], 3, ['edits', 'shotgun', 'boxfight', 'doubleEdits']],
    ['b3', 'Défense et prise de murs', 'Tenir sa box, puis voler le mur adverse.', ['Remplace ton mur dès qu’il casse.', 'Maintiens la construction au moment du dernier coup.', 'Enchaîne la prise du mur avec un edit.'], 'Frapper le mur sans être prêt à poser le tien.', 'Prendre {n} murs sur 10 essais', [2, 4, 5, 6], 3, ['walltake', 'defense', 'boxfight', 'reflex']],
    ['b4', 'Préfire et lecture', "Tirer là où l'adversaire va apparaître.", ['Observe quel mur il édite le plus.', 'Prépare le viseur sur cette ouverture.', 'Change de position après chaque préfire.'], 'Préfirer deux fois de suite le même angle.', 'Gagner {n} échanges sur 10 grâce à un préfire', [2, 3, 5, 6], 4, ['prefire', 'reflex', 'boxfight', 'decision']],
    ['b5', 'Réaction sur ouverture', 'Réduire le délai entre voir et tirer.', ["Laisse l'adversaire ouvrir en premier.", 'Réponds par un tir ou une fermeture, sans hésiter.', 'Souffle entre chaque répétition.'], 'Anticiper au hasard au lieu de réagir.', '{n} bonnes réponses sur 15 ouvertures', [6, 8, 10, 12], 3, ['reflex', 'flicks', 'defense', 'pressure']],
    ['b6', 'Duels complets Box PVP', 'Appliquer les techniques du bloc en situation réelle.', ['Joue chaque manche avec une seule consigne en tête.', 'Après une défaite, nomme la cause en une phrase.', 'Note tes victoires et défaites.'], 'Relancer sans analyser la manche perdue.', 'Atteindre {n} % de victoires sur le bloc', [35, 45, 52, 58], 4, ['boxfight', 'pressure', 'consistency', 'shotgun'], true],
  ]),
  ...make('build', [
    ['u1', 'Free build propre', 'Échauffer les mains sans pièce ratée.', ['Commence à 70 % de ta vitesse maximale.', 'Accélère seulement après trois séquences propres.', 'Garde la caméra stable entre deux pièces.'], 'Accélérer alors que les pièces se posent mal.', '{n} séquences consécutives sans erreur', [3, 5, 8, 12], 2, ['freebuild', 'build', 'mechspeed']],
    ['u2', 'Doubles edits', 'Enchaîner deux edits sans temps mort.', ['Décompose : edit, confirmation, edit.', 'Regarde déjà la deuxième pièce avant la fin de la première.', 'Répète la séquence des deux côtés.'], 'Confirmer trop tôt et rater la deuxième sélection.', '{n} doubles edits réussis sur 20', [8, 12, 15, 17], 3, ['doubleEdits', 'edits', 'mechspeed']],
    ['u3', 'Triples edits', 'Ouvrir un chemin sur trois pièces d’affilée.', ['Travaille une seule séquence pendant tout le bloc.', 'Lente et parfaite, puis à vitesse de duel.', 'Termine chaque séquence par un tir ou un saut.'], 'Changer de séquence avant de maîtriser la première.', '{n} triples edits réussis sur 15', [3, 6, 9, 12], 5, ['tripleEdits', 'edits', 'mechspeed']],
    ['u4', 'Retakes', 'Reprendre la hauteur sans se faire toucher.', ['Pose une protection avant chaque montée.', 'Alterne retake latérale et retake par-dessus.', "Abandonne si l'adversaire a déjà répondu."], 'Lancer la même retake quand elle vient d’échouer.', '{n} retakes réussies sur 10', [3, 4, 6, 7], 4, ['retakes', 'height', 'buildfight']],
    ['u5', 'Contrôle de caméra et hauteur', 'Garder la hauteur sans gaspiller de matériaux.', ['Mur, sol, rampe : une pièce utile à la fois.', "Vérifie la position adverse à chaque étage.", 'Tourne à 90 degrés sans perdre le rythme.'], "Monter sans regarder l'adversaire.", 'Garder la hauteur {n} secondes par manche', [10, 15, 25, 35], 3, ['height', 'build', 'freebuild', 'mats']],
    ['u6', 'Duels complets Build Fight', 'Gagner la hauteur contre un adversaire actif.', ['Vise une hauteur propre plutôt que rapide.', 'Tire dès que la fenêtre est ouverte.', 'Note tes victoires et défaites.'], 'Construire sans jamais chercher le tir.', 'Atteindre {n} % de victoires sur le bloc', [35, 45, 52, 58], 4, ['buildfight', 'retakes', 'height', 'consistency'], true],
  ]),
  ...make('piece', [
    ['p1', 'Placement de base', 'Poser mur, sol et cône autour de l’adversaire.', ['Bloque la sortie la plus proche en premier.', 'Ajoute le cône pour empêcher le saut.', 'Garde toujours une pièce à toi entre vous deux.'], 'Poser une pièce inutile derrière l’adversaire.', '{n} enfermements complets sur 10', [3, 5, 6, 8], 2, ['piece', 'build', 'consistency']],
    ['p2', 'Anticipation des sorties', "Poser la pièce avant le mouvement adverse.", ['Repère sa sortie préférée pendant deux manches.', 'Ferme-la avant qu’il ne bouge.', 'Laisse une seule ouverture, et vise-la.'], 'Suivre l’adversaire au lieu de le devancer.', 'Anticiper {n} sorties sur 10', [2, 4, 5, 7], 4, ['piece', 'decision', 'movement', 'gamesense']],
    ['p3', 'Enchaînement build, edit, tir', 'Transformer le contrôle en dégâts.', ['Pose, édite, tire, referme : quatre temps.', 'Reste à couvert derrière le bord de l’edit.', 'Recommence depuis un autre angle.'], 'Éditer sans avoir de pièce de secours.', '{n} enchaînements complets sans dégâts subis', [3, 6, 9, 12], 4, ['edits', 'piece', 'shotgun', 'prefire']],
    ['p4', 'Voler les pièces adverses', 'Récupérer murs et cônes pour couper ses options.', ['Casse et remplace dans le même geste.', 'Privilégie le mur qui te sépare de lui.', 'Change de cible si le mur tient.'], 'Insister sur un mur déjà repris deux fois.', 'Voler {n} pièces sur 10 essais', [2, 4, 5, 6], 3, ['walltake', 'piece', 'reflex']],
    ['p5', 'Échanges à faible risque', 'Infliger des dégâts en exposant le minimum.', ['Un tir, puis couverture immédiate.', 'Déplace-toi avant de rouvrir.', 'Refuse l’échange si tu n’as pas l’angle.'], 'Chercher un deuxième tir sans couverture.', 'Finir {n} manches sur 10 avec plus de la moitié de tes PV', [2, 3, 5, 6], 3, ['movement', 'defense', 'decision', 'consistency']],
    ['p6', 'Duels complets Piece Control', "Gagner en contrôlant l'espace, pas à la chance.", ['Interdis-toi de tirer sans avoir pris une pièce.', 'Compte tes erreurs de placement.', 'Note tes victoires et défaites.'], 'Revenir au duel de tir dès que ça se complique.', 'Atteindre {n} % de victoires sur le bloc', [35, 45, 52, 58], 4, ['piece', 'pressure', 'walltake'], true],
  ]),
  ...make('real', [
    ['r1', 'Adaptation à l’équipement', 'Choisir le bon plan selon les armes reçues.', ['Décide de ta distance idéale en cinq secondes.', 'Force le combat à cette distance.', 'Change de plan si l’équipement change.'], 'Jouer toutes les armes de la même façon.', 'Gagner {n} manches sur 10 avec un équipement imposé', [3, 4, 5, 6], 3, ['realistic', 'decision', 'gamesense']],
    ['r2', 'AR et tracking à distance', 'Prendre l’avantage avant le combat rapproché.', ['Tire par courtes rafales derrière un abri.', 'Suis la cible sans à-coups.', 'Avance seulement après avoir infligé des dégâts.'], 'Rester à découvert pour finir un chargeur.', 'Toucher {n} % des tirs à distance', [15, 20, 28, 35], 3, ['ar', 'tracking', 'aim', 'precision']],
    ['r3', 'Gestion des ressources', 'Finir le combat avec des matériaux en réserve.', ['Fixe un budget de matériaux par manche.', 'Utilise le terrain avant de construire.', 'Compte ce qui reste à la fin.'], 'Empiler les murs sous la pression.', 'Finir {n} manches sur 10 avec des matériaux en réserve', [4, 5, 7, 8], 2, ['mats', 'gamesense', 'height']],
    ['r4', 'Retourner une situation', 'Survivre puis reprendre l’initiative.', ['Commence en désavantage de position.', 'Première priorité : couper la ligne de tir.', 'Reprends l’initiative sur une erreur adverse.'], 'Contre-attaquer avant d’être en sécurité.', 'Gagner {n} manches sur 10 en partant en désavantage', [1, 2, 3, 4], 5, ['pressure', 'defense', 'decision', 'movement']],
    ['r5', 'Décision sous pression', 'Choisir vite et assumer son choix.', ['Annonce ton choix à voix haute : pousser, tenir ou sortir.', 'Exécute sans changer d’avis en route.', 'Juge la décision, pas le résultat.'], 'Hésiter entre deux plans et n’en faire aucun.', '{n} décisions claires sur 10 combats', [4, 6, 7, 8], 4, ['decision', 'pressure', 'gamesense', 'consistency']],
    ['r6', 'Duels complets Réalistique', 'Réunir mécaniques et décisions en conditions de partie.', ['Joue chaque manche comme une fin de tournoi.', 'Respire dix secondes entre deux manches.', 'Note tes victoires et défaites.'], 'Enchaîner les manches en étant frustré.', 'Atteindre {n} % de victoires sur le bloc', [35, 45, 52, 58], 4, ['realistic', 'pressure', 'consistency', 'gamesense'], true],
  ]),
];

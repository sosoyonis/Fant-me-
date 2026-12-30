export const VERSION = '1.5';
// Rangs, arènes (métadonnées), succès et règles de progression, partagés client/serveur
export const RANKS = [['Bronze', 0, '#c98a5a'], ['Argent', 300, '#cfd9e6'], ['Or', 700, '#ffc93d'], ['Platine', 1200, '#7ff0e0'], ['Diamant', 1800, '#7db4ff'], ['Comète', 2500, '#ff8a4a'], ['Supernova', 3300, '#ff4d7d'], ['Pulsar', 4200, '#b98bff'], ['Rupture', 5200, '#ffffff']];
export const rankOf = (rp) => { let r = 0; RANKS.forEach((x, i) => { if (rp >= x[1]) r = i; }); return r; };
export const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 120));
export const ARENAS = [
  { id: 'stade', n: 'Foudrodrome', d: 'Un stade bâti autour d’un orage permanent. Le public vit pour le tonnerre.' },
  { id: 'forge', n: 'Forges du Caldera', d: 'Une usine accrochée à la lèvre d’un volcan. La lave suit le rythme des coups.' },
  { id: 'recif', n: 'Récif suspendu', d: 'Une bulle d’océan, des coraux géants et une baleine qui passe au-dessus.' },
  { id: 'neon', n: 'Marché des toits', d: 'Une ville verticale sous la pluie, ses trains aériens et ses enseignes.' },
  { id: 'meduse', n: 'Jardin des méduses', d: 'Une forêt lumineuse où des méduses flottent entre les champignons.' },
  { id: 'aurore', n: 'Banquise des aurores', d: 'La glace craque, l’aurore danse, un navire dort dans le gel.' },
  { id: 'dunes', n: 'Bibliothèque des dunes', d: 'Des étagères géantes avalées par le sable et des livres qui volent.' },
  { id: 'orbite', n: 'Observatoire orbital', d: 'Une station en verre au-dessus d’une planète annelée.' },
  { id: 'horloge', n: 'Cimetière des horloges', d: 'Un monde de rouages rouillés où il est toujours minuit moins une.' },
  { id: 'rupture', n: 'Cœur de la Rupture', d: 'Le point où le ciel s’est ouvert. Tout tombe vers le haut.', secret: { k: 'wins', v: 20, t: 'Gagner 20 combats' } },
];
export const DAILY = [['wins', 2, 'Gagne 2 combats'], ['damage', 2500, 'Inflige 2 500 points de dégâts'], ['parries', 5, 'Réussis 5 parades parfaites'], ['combos10', 4, 'Fais 4 combos de 5 coups ou plus'], ['ults', 1, 'Termine un combat avec un ultime'], ['matches', 3, 'Joue 3 combats'], ['clashes', 1, 'Gagne un duel de rayons']];
export const ACH = [['wins', 1, 'Première étincelle', 'Débutant prometteur'], ['wins', 25, 'Vingt-cinq victoires', 'Vétéran'], ['wins', 100, 'Centurion', 'Centurion'], ['maxCombo', 10, 'Combo de 10', 'Enchaîneur'], ['maxCombo', 20, 'Combo de 20', 'Virtuose'], ['perfects', 1, 'Intouchable', 'Intouchable'], ['parries', 50, '50 parades parfaites', 'Mur vivant'], ['ults', 10, '10 K.O. à l’ultime', 'Réalisateur'], ['clashes', 5, '5 duels de rayons gagnés', 'Souffle long'], ['trials', 10, '10 défis de combo', 'Élève assidu'], ['trials', 40, 'Tous les combos', 'Maître du labo'], ['online', 1, 'Premier combat en ligne', 'Connecté'], ['damage', 100000, '100 000 dégâts', 'Catastrophe naturelle']];

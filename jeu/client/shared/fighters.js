// ASTRA RUPTURE - données des combattants. Tout l'équilibrage se règle ici.
// Temps en images (60 = 1 seconde). s: démarrage, a: actif, r: récupération, d: dégâts,
// hs/bs: étourdissement touché/en garde, kb:[x,y] projection, w/h: portée/hauteur, y: hauteur du coup, lv: mid|low|over
const N = {
  '5L': { n: 'Frappe rapide', cmd: 'L', s: 4, a: 3, r: 8, d: 24, w: 100, h: 50, y: 110, hs: 15, bs: 10, kb: [3, 0], lv: 'mid', pw: 1 },
  '5M': { n: 'Frappe appuyée', cmd: 'M', s: 7, a: 4, r: 13, d: 45, w: 122, h: 60, y: 105, hs: 20, bs: 13, kb: [5, 0], lv: 'mid', pw: 2, adv: 5 },
  '5H': { n: 'Impact lourd', cmd: 'H', s: 11, a: 4, r: 20, d: 75, w: 140, h: 70, y: 105, hs: 34, bs: 16, kb: [17, 7], lv: 'mid', pw: 3, launch: 1, adv: 7 },
  '2L': { n: 'Coup bas', cmd: '2L', s: 5, a: 3, r: 9, d: 20, w: 104, h: 40, y: 25, hs: 15, bs: 10, kb: [3, 0], lv: 'low', pw: 1 },
  '2M': { n: 'Balayage', cmd: '2M', s: 8, a: 4, r: 15, d: 42, w: 132, h: 40, y: 22, hs: 21, bs: 13, kb: [4, 0], lv: 'low', pw: 2 },
  '2H': { n: 'Lanceur', cmd: '2H', s: 9, a: 5, r: 24, d: 62, w: 108, h: 150, y: 130, hs: 44, bs: 14, kb: [2.5, 19], lv: 'mid', pw: 3, launch: 1 },
  '6H': { n: 'Coup plongeant', cmd: '6H', s: 19, a: 4, r: 17, d: 70, w: 124, h: 110, y: 110, hs: 38, bs: 16, kb: [6, 0], lv: 'over', pw: 3, adv: 5 },
  'jL': { n: 'Frappe aérienne', cmd: 'jL', s: 4, a: 5, r: 8, d: 24, w: 102, h: 70, y: 90, hs: 19, bs: 11, kb: [3, 4], lv: 'over', pw: 1, air: 1 },
  'jM': { n: 'Coup de pied aérien', cmd: 'jM', s: 6, a: 5, r: 11, d: 42, w: 122, h: 80, y: 85, hs: 23, bs: 13, kb: [4, 5], lv: 'over', pw: 2, air: 1 },
  'jH': { n: 'Météore', cmd: 'jH', s: 10, a: 5, r: 18, d: 72, w: 122, h: 120, y: 70, hs: 38, bs: 16, kb: [7, -24], lv: 'over', pw: 3, air: 1, launch: 1 },
};
// INFINI : attaque fatale de l'éveil II
export const INFINI = { kaia: 'Dernière livraison', brann: 'Chef-d’œuvre', neree: 'Le chant du récif', izel: 'Le théâtre de sable', solene: 'Le serment de l’aube', vesper: 'La chanson de l’étoile', rouille: 'La promesse de Mira', otso: 'Le dernier hiver', onyx: 'Le poids d’une montagne', eclipse: 'Le nom oublié' };
// Fabriques d'attaques spéciales (type = comportement moteur)
const base = { hs: 26, bs: 16, kb: [9, 6], lv: 'mid', ki: 15, r: 20, a: 4, y: 100, h: 80, w: 130, df: 2 };
const M = (type, n, o) => ({ ...base, type, n, ...o });
const proj = (n, o) => M('proj', n, { s: 13, r: 20, d: 70, p: { v: 15, r: 34, life: 90 }, anim: 'cast', ...o });
const beam = (n, o) => M('beam', n, { s: 24, a: 36, r: 24, d: 16, ki: 25, hs: 16, kb: [7, 2], beamR: 42, anim: 'beam', df: 3, ...o });
const rush = (n, o) => M('rush', n, { s: 12, a: 18, r: 18, d: 26, multi: 5, v: 17, anim: 'rush', ...o });
const rise = (n, o) => M('rise', n, { s: 5, a: 12, r: 30, d: 34, multi: 5, inv: 9, up: 15, kb: [3, 16], hs: 36, w: 105, h: 170, launch: 1, anim: 'uppercut', ...o });
const tele = (n, o) => M('tele', n, { s: 10, a: 4, r: 18, d: 60, ki: 20, inv: 12, w: 125, anim: 'hook', df: 3, ...o });
const counter = (n, o) => M('counter', n, { s: 4, a: 26, r: 20, d: 130, ki: 15, kb: [15, 10], hs: 40, launch: 1, anim: 'stance', df: 4, ...o });
const trap = (n, o) => M('proj', n, { s: 16, r: 16, d: 80, p: { v: 0, r: 60, life: 360, arm: 25, off: 170 }, anim: 'castdown', df: 3, ...o });
const grab = (n, o) => M('grab', n, { s: 14, a: 6, r: 28, d: 110, w: 330, h: 90, kb: [-6, 9], hs: 34, unblock: 1, launch: 1, anim: 'reach', df: 2, ...o });
const slam = (n, o) => M('slam', n, { s: 14, a: 30, r: 20, d: 90, w: 130, h: 130, y: 50, lv: 'over', kb: [9, 13], launch: 1, anim: 'dive', ...o });
const area = (n, o) => M('area', n, { s: 18, a: 6, r: 24, d: 100, w: 190, h: 280, y: 100, both: 1, kb: [13, 12], launch: 1, anim: 'burst', ki: 25, ...o });
const wall = (n, o) => M('wall', n, { s: 6, a: 50, r: 12, d: 0, ki: 15, anim: 'barrier', ...o });
const ultim = (n, o) => M('ult', n, { s: 16, a: 8, r: 45, d: 330, ki: 100, w: 260, h: 220, y: 100, v: 26, inv: 18, anim: 'rush', cmd: 'ULT', cmd2: '236236+2', df: 5, launch: 1, kb: [18, 14], ...o });

const F = (id, o) => {
  const nm = {};
  for (const k in N) {
    const b = N[k], t = o.norm?.[k] || {};
    nm[k] = { ...b, type: 'n', id: k, ki: 0, s: Math.max(3, Math.round(b.s / o.spdA)), r: Math.round(b.r / o.spdA), d: Math.round(b.d * o.pow), w: Math.round(b.w * o.rng), anim: o.style[k], df: b.pw, ...t };
  }
  const cm = { S1: ['SP', '236+X'], S2: ['6SP', '214+X'], S3: ['2SP', '623+X'], S4: ['4SP', ''], S5: ['6KI', ''], S6: ['2KI', ''], U1: ['6ULT', '236236+X'], U2: ['2ULT', '2624+X'] };
  const ki = { type: 'proj', id: 'KI', n: o.kiName, cmd: 'KI', s: 8, a: 3, r: 14, d: 22, ki: 5, hs: 15, bs: 10, kb: [4, 1], lv: 'mid', p: { v: 21, r: 20, life: 60 }, anim: 'cast', df: 1, ...(o.kiShot || {}) };
  const mv = { ...nm, KI: ki };
  for (const k in o.sp) { mv[k] = { id: k, ...o.sp[k] }; if (cm[k]) { mv[k].cmd = cm[k][0]; mv[k].cmd2 = cm[k][1]; } }
  for (const k of ['U1', 'U2']) { mv[k].ki = 50; mv[k].df = 4; mv[k].super = 1; }
  mv.UL.id = 'UL'; mv.INF = ultim(INFINI[id], { id: 'INF', cmd: 'FORME', cmd2: '', s: 36, a: 13, r: 72, d: 1, v: 26, w: 230, h: 220, ki: 0, inv: 0, df: 5, fat: 1 }); // une fois par éveil II : lent, parable, mais fatal
  return { id, ...o, mv };
};
const st = (a) => { const k = ['5L', '5M', '5H', '2L', '2M', '2H', '6H', 'jL', 'jM', 'jH'], r = {}; k.forEach((x, i) => r[x] = a[i]); return r; };

export const FIGHTERS = [
  F('kaia', { name: 'KAÏA', title: 'Coursière de l’orage', color: '#ffd21f', c2: '#19c8ff', diff: 2, stats: [5, 3, 2, 4], hp: 960, walk: 5.6, dash: 20, spdA: 1.12, pow: .94, rng: 1, kiName: 'Étincelle',
    desc: 'Elle livre des colis à travers les tempêtes. Rapide et technique : chaque élan la charge en électricité.', mech: 'Surtension', mechDesc: 'Chaque dash ajoute une charge (3 max). L’attaque spéciale suivante les consomme : +12 % de dégâts par charge.',
    unlock: null, style: st(['jab', 'kick', 'roundhouse', 'lowkick', 'sweep', 'flipkick', 'axe', 'jab', 'kick', 'axe']),
    sp: { S1: proj('Colis foudre', { voice: 1 }), S2: rush('Glissade éclair', { anim: 'slide', lv: 'low', v: 21, multi: 6, a: 14, d: 34, voice: 2 }), S3: rise('Paratonnerre', { anim: 'flipkick' }), S4: tele('Raccourci', { anim: 'kick' }), S5: rush('Rafale de semelles', { anim: 'multikick', v: 11, d: 20, multi: 4, a: 24 }), S6: trap('Balise statique', { p: { v: 0, r: 55, life: 420, arm: 20, off: 200 } }),
      U1: beam('Ligne à haute tension', { d: 24, a: 44, beamR: 60 }), U2: rush('Tournée express', { v: 24, a: 32, multi: 4, d: 30, inv: 10, anim: 'multikick' }), UL: ultim('Livraison du tonnerre', { cine: 'sky' }) },
    trials: [['5L', '5M', '5H'], ['2L', '2M', '2H', 'jL', 'jM'], ['5M', 'S2', 'S5']], sig: ['2M', '2H', 'jL', 'jM', 'jH', 'S4', 'U2'] }),
  F('brann', { name: 'BRANN', title: 'Forgeron du volcan', color: '#ff5a1f', c2: '#ffc23d', diff: 2, stats: [2, 5, 4, 2], hp: 1090, walk: 4.2, dash: 16, spdA: .94, pow: 1.14, rng: 1.05, kiName: 'Scorie',
    desc: 'Ses deux poings-enclumes ont été coulés dans la lave. Il avance, il chauffe, il écrase.', mech: 'Surchauffe', mechDesc: 'Toucher fait monter la chaleur (jusqu’à +25 % de dégâts). À 100 %, il surchauffe : pendant 5 s, il encaisse 20 % de plus.',
    unlock: null, style: st(['cross', 'hook', 'hammer', 'lowkick', 'stomp', 'uppercut', 'hammer', 'elbow', 'knee', 'hammer']),
    sp: { S1: proj('Marteau de lave', { p: { v: 11, vy: 9, g: .55, r: 44, life: 100 }, d: 90, voice: 1 }), S2: rush('Charge du haut-fourneau', { armor: 1, d: 95, multi: 30, v: 23, s: 8, kb: [18, 8], launch: 1, anim: 'shoulder' }), S3: rise('Geyser', { d: 90, multi: 30, anim: 'uppercut' }), S4: counter('Trempe'), S5: area('Brise-cratère', { voice: 2, anim: 'stomp', y: 40, h: 120, w: 240 }), S6: trap('Braise dormante', { d: 95 }),
      U1: beam('Coulée continue', { d: 26, beamR: 70, a: 40 }), U2: area('Éruption', { d: 230, w: 300, h: 420, s: 16 }), UL: ultim('Cœur de la montagne', { cine: 'quake' }) },
    trials: [['5L', '5M', '5H'], ['5M', '5H', 'S2'], ['2H', 'jM', 'jH']], sig: ['6H', '2M', '2H', 'jL', 'jM', 'jH', 'U2'] }),
  F('neree', { name: 'NÉRÉE', title: 'Danseur des marées', color: '#16b8c9', c2: '#a5fff0', diff: 3, stats: [4, 3, 3, 4], hp: 990, walk: 4.9, dash: 18, spdA: 1.03, pow: .98, rng: 1.12, kiName: 'Goutte perçante',
    desc: 'Plongeur des abysses, il manie l’eau comme un fouet. Son rythme suit la marée.', mech: 'Marée', mechDesc: 'La marée monte et descend toutes les 6 s. Haute : +25 % de portée. Basse : récupération plus rapide.',
    unlock: { k: 'wins', v: 5, t: 'Gagner 5 combats' }, style: st(['palm', 'slash', 'spin', 'lowkick', 'sweep', 'rising', 'axe', 'palm', 'slash', 'spin']),
    sp: { S1: grab('Fouet tourbillon', { r: 16, kb: [-3, 12], hs: 44, voice: 1 }), S2: proj('Canon abyssal', { p: { v: 9, r: 58, life: 150 }, d: 95, ki: 20, voice: 2 }), S3: rise('Trombe', { anim: 'spin' }), S4: wall('Rideau de pluie'), S5: rush('Ressac', { anim: 'spin' }), S6: slam('Cascade', {}),
      U1: beam('Courant des grands fonds', { d: 23, beamR: 80 }), U2: grab('Vortex', { w: 520, d: 220, s: 12 }), UL: ultim('Fosse sans lumière', { cine: 'deep' }) },
    trials: [['5L', '5M', 'S5'], ['S1', '5M', '5H'], ['2H', 'jL', 'jM', 'jH']], sig: ['S1', '2M', '2H', 'jL', 'jM', 'jH', 'S5'] }),
  F('izel', { name: 'IZEL', title: 'Marchand de mirages', color: '#e9a13b', c2: '#ff5ea8', diff: 4, stats: [4, 2, 2, 5], hp: 930, walk: 5.1, dash: 19, spdA: 1.06, pow: .95, rng: .98, kiName: 'Grain de sable',
    desc: 'Il vend des illusions, et tu as déjà payé. Pièges, leurres et rires dans la dune.', mech: 'Leurres', mechDesc: 'Chaque piège qui touche donne un leurre (3 max). Avec 1 leurre, GARDE + DASH en plein combo adverse t’en fait sortir.',
    unlock: { k: 'combos10', v: 10, t: 'Réussir 10 combos de 5 coups ou plus' }, style: st(['jab', 'elbow', 'roundhouse', 'sweep', 'lowkick', 'flipkick', 'dive', 'claw', 'kick', 'axe']),
    sp: { S1: trap('Sables mouvants', { voice: 2 }), S2: tele('Mirage', { voice: 1, anim: 'elbow' }), S3: rise('Djinn', {}), S4: counter('Faux double', { d: 110 }), S5: proj('Dague boomerang', { p: { v: 17, r: 30, life: 80, back: 1, hits: 2 }, d: 50 }), S6: trap('Mine de verre', { p: { v: 0, r: 60, life: 420, arm: 25, off: 60, oy: 190 } }),
      U1: proj('Tempête de sable', { p: { v: 7, r: 120, life: 170, hits: 8, cd: 10 }, d: 27, s: 14 }), U2: tele('Mille Izel', { d: 210, s: 8, kb: [15, 14], launch: 1 }), UL: ultim('Le désert n’existe pas', { cine: 'mirage' }) },
    trials: [['5L', '5M', '5H'], ['2L', '2M', 'S3'], ['5M', 'S2', 'S5']], sig: ['2L', '2M', '2H', 'jL', 'jM', 'jH', 'U2'] }),
  F('solene', { name: 'SOLÈNE', title: 'Escrimeuse de l’aube', color: '#fff0c2', c2: '#ff7d3b', diff: 4, stats: [4, 4, 2, 5], hp: 940, walk: 5.2, dash: 19, spdA: 1.08, pow: 1, rng: 1.22, kiName: 'Éclat', weapon: 'rapier',
    desc: 'Sa rapière capture la première lumière du jour. Deux postures, une seule précision.', mech: 'Postures', mechDesc: '↓ + KI change de posture. Aube : attaques 15 % plus rapides. Zénith : 15 % plus fortes.',
    unlock: { k: 'wins', v: 15, t: 'Gagner 15 combats' }, style: st(['thrust', 'slash', 'thrust', 'lowthrust', 'sweep', 'rising', 'axeblade', 'thrust', 'slash', 'axeblade']),
    sp: { S1: rush('Estoc du matin', { anim: 'thrust', v: 24, a: 9, d: 90, multi: 20, voice: 1 }), S2: proj('Croissant solaire', { anim: 'slash', voice: 2, p: { v: 18, r: 46, life: 55 } }), S3: rise('Lever de soleil', { anim: 'rising' }), S4: tele('Pas de lumière', { anim: 'thrust' }), S5: rush('Mille rayons', { anim: 'multithrust', v: 5, a: 26, multi: 4, d: 17, w: 175 }), S6: { ...base, type: 'stance', n: 'Changement de posture', s: 3, a: 1, r: 9, d: 0, ki: 0, anim: 'stance', df: 2 },
      U1: rush('Valse de midi', { anim: 'multithrust', v: 14, a: 36, multi: 4, d: 27, w: 170 }), U2: area('Couronne solaire', { d: 215, w: 260, h: 360 }), UL: ultim('Dernière aurore', { cine: 'slash' }) },
    trials: [['5L', '5M', '5H'], ['5M', 'S1', 'S3'], ['2H', 'jL', 'jM', 'jH']], sig: ['2L', '2M', '2H', 'jM', 'jH', 'S1', 'U1'] }),
  F('vesper', { name: 'VESPER', title: 'Astronome gravitationnelle', color: '#8d5bff', c2: '#ffe08a', diff: 4, stats: [2, 4, 3, 5], hp: 950, walk: 4.3, dash: 16, spdA: .98, pow: 1, rng: 1.02, kiName: 'Météorite', float: 1,
    desc: 'Elle ne frappe pas : elle déplace la pesanteur. Les projectiles lui obéissent.', mech: 'Orbites', mechDesc: 'Sa barrière capture les projectiles (3 max). Chaque projectile capturé renforce sa prochaine Comète de 25 %.',
    unlock: { k: 'perfects', v: 3, t: 'Réussir 3 victoires parfaites' }, style: st(['palm', 'cast', 'burst', 'palm', 'castdown', 'castup', 'hammer', 'palm', 'cast', 'castdown']),
    sp: { S1: proj('Comète', { p: { v: 10, r: 44, life: 150, hom: .5 }, d: 85, voice: 2 }), S2: grab('Lentille gravitationnelle', { w: 460, d: 75, voice: 1, kb: [-3, 12], r: 16, hs: 44 }), S3: area('Apesanteur', { anim: 'castup', d: 70, kb: [1, 20], w: 170, h: 320 }), S4: wall('Anneau de Saturne'), S5: proj('Pluie d’étoiles', { p: { v: 13, r: 26, life: 80, n: 3, sp: 5 }, d: 34, ki: 20 }), S6: trap('Puits de gravité', { p: { v: 0, r: 70, life: 300, arm: 25, off: 280, pull: 1.6 }, ki: 20 }),
      U1: beam('Quasar', { d: 25, beamR: 64 }), U2: proj('Chute de lune', { p: { v: 9, r: 150, life: 200, vy: -5, oy: 430, hits: 1 }, d: 230, s: 20 }), UL: ultim('Horizon des événements', { cine: 'hole' }) },
    trials: [['5L', '5M', '5H'], ['S2', '5M', 'S1'], ['2H', 'jL', 'jM', 'jH']], sig: ['2M', '2H', 'jL', 'jM', 'jH', 'U2'] }),
  F('rouille', { name: 'ROUILLE-7', title: 'Automate perdu', color: '#c9743a', c2: '#45ffb0', diff: 3, stats: [3, 3, 4, 4], hp: 1030, walk: 4.4, dash: 18, spdA: .99, pow: 1.03, rng: 1.06, kiName: 'Boulon', robot: 1,
    desc: 'Une horloge géante l’a construit puis oublié. Il cherche une pile, la tienne fera l’affaire.', mech: 'Batterie', mechDesc: 'Ses coups volent 3 à 8 points d’énergie à l’adversaire. En échange, il recharge 30 % moins vite.',
    unlock: { k: 'rank', v: 1, t: 'Atteindre le rang Argent' }, style: st(['jab', 'cross', 'drill', 'lowkick', 'sweep', 'uppercut', 'hammer', 'elbow', 'drill', 'hammer']),
    sp: { S1: rush('Foreuse', { anim: 'drill', voice: 1, d: 20, multi: 4, a: 22 }), S2: grab('Câble siphon', { voice: 2, w: 280, d: 60, drain: 35, kb: [-3, 12], r: 16, hs: 44 }), S3: rise('Piston vertical', {}), S4: area('Vapeur aveuglante', { d: 30, hs: 50, launch: 0, kb: [2, 0], w: 160, h: 200 }), S5: proj('Missile traceur', { p: { v: 8, r: 28, life: 170, hom: .7 }, d: 72 }), S6: wall('Bouclier de cuivre'),
      U1: beam('Rayon de chaudière', { d: 24, beamR: 58 }), U2: rush('Mécanisme total', { anim: 'multikick', a: 34, multi: 4, d: 27, v: 13 }), UL: ultim('Minuit moins une', { cine: 'clock' }) },
    trials: [['5L', '5M', 'S1'], ['S2', '5M', '5H'], ['2H', 'jL', 'jM', 'jH']], sig: ['2M', '2H', 'jL', 'jM', 'jH', 'U2'] }),
  F('otso', { name: 'OTSO', title: 'Ours du long hiver', color: '#bfe6ff', c2: '#3f7dff', diff: 3, stats: [1, 5, 5, 2], hp: 1150, walk: 3.7, dash: 15, spdA: .88, pow: 1.2, rng: 1.12, kiName: 'Boule de neige', scale: 1.17,
    desc: 'Il dort dix mois par an. Tu viens de le réveiller, et il n’a pas mangé.', mech: 'Colère froide', mechDesc: 'Recevoir des coups remplit la colère. Au-dessus de 50 %, ses attaques lourdes encaissent un coup sans s’arrêter.',
    unlock: { k: 'damage', v: 10000, t: 'Infliger 10 000 points de dégâts au total' }, style: st(['claw', 'hook', 'hammer', 'lowkick', 'stomp', 'uppercut', 'headbutt', 'claw', 'knee', 'hammer']),
    sp: { S1: M('grab', 'Chute du glacier', { s: 7, a: 4, r: 30, d: 175, w: 125, h: 150, unblock: 1, launch: 1, kb: [5, 15], hs: 40, anim: 'throw', voice: 1 }), S2: rush('Avalanche', { armor: 1, anim: 'shoulder', d: 100, multi: 30, v: 24, s: 8, launch: 1, kb: [18, 8] }), S3: rise('Griffe boréale', { d: 95, multi: 30, anim: 'claw' }), S4: area('Rugissement du blizzard', { voice: 2, d: 75, w: 210 }), S5: proj('Bloc de glace', { p: { v: 10, vy: 8, g: .5, r: 52, life: 120 }, d: 85 }), S6: slam('Écrasement polaire', { d: 110 }),
      U1: beam('Souffle arctique', { d: 24, beamR: 85, a: 38 }), U2: M('grab', 'Hibernation', { s: 6, a: 5, r: 34, d: 260, w: 145, h: 170, unblock: 1, launch: 1, kb: [8, 18], hs: 44, anim: 'throw' }), UL: ultim('Mille ans de glace', { cine: 'ice' }) },
    trials: [['5L', '5M', '5H'], ['5M', '5H', 'S2'], ['2H', 'jM', 'jH']], sig: ['2L', '2M', '2H', 'jL', 'jM', 'jH', 'U1'] }),
  F('onyx', { name: 'ONYX', title: 'Moine de pierre', color: '#4b5d52', c2: '#58ffa1', diff: 5, stats: [2, 4, 5, 4], hp: 1060, walk: 4, dash: 16, spdA: .96, pow: 1.06, rng: 1.03, kiName: 'Gravier',
    desc: 'Assis mille ans sous une cascade. Il n’attaque presque jamais en premier : il répond.', mech: 'Patience', mechDesc: 'Chaque parade parfaite donne un sceau (3 max). Contre ou attaque lourde consomment les sceaux : +25 % de dégâts chacun.',
    unlock: { k: 'rank', v: 2, t: 'Atteindre le rang Or' }, style: st(['palm', 'cross', 'palm', 'sweep', 'stomp', 'rising', 'elbow', 'knee', 'palm', 'dive']),
    sp: { S1: rush('Paume tellurique', { anim: 'palm', d: 95, multi: 30, voice: 1, v: 18, launch: 1, kb: [20, 6] }), S2: counter('Posture immuable', { voice: 2, d: 170, a: 32 }), S3: rise('Stalagmite', { d: 90, multi: 30, up: 9, w: 140 }), S4: wall('Cercle de jade'), S5: proj('Sceau roulant', { p: { v: 12, r: 46, life: 100 }, d: 80, lv: 'low' }), S6: tele('Pas de l’ombre du roc', { anim: 'palm' }),
      U1: rush('Cent huit paumes', { anim: 'multipalm', a: 40, multi: 4, d: 23, v: 9 }), U2: counter('Contre du sommet', { d: 290, a: 40, s: 2 }), UL: ultim('Silence de la montagne', { cine: 'temple' }) },
    trials: [['5L', '5M', '5H'], ['5M', 'S1', 'S6'], ['2H', 'jL', 'jM', 'jH']], sig: ['2L', '2M', '2H', 'jL', 'jM', 'jH', 'U1'] }),
  F('eclipse', { name: 'ÉCLIPSE', title: 'Celui que la lumière évite', color: '#1c1633', c2: '#ff2d6b', diff: 5, stats: [5, 4, 1, 5], hp: 900, walk: 5.7, dash: 22, spdA: 1.14, pow: 1.02, rng: 1.04, kiName: 'Tache d’ombre',
    desc: 'Personne ne l’a vu arriver. Esquive, frappe, disparaît. Une erreur suffit à l’éteindre.', mech: 'Pénombre', mechDesc: 'Son dash esquive tout pendant 14 images et coûte 25 de pénombre. À zéro, il est à découvert : plus de dash et +25 % de dégâts reçus jusqu’à 40.',
    unlock: { k: 'eclipse', v: 1, t: 'Atteindre le rang Diamant et finir le combo signature de 3 combattants' }, style: st(['claw', 'slash', 'spin', 'sweep', 'lowkick', 'flipkick', 'axe', 'claw', 'slash', 'dive']),
    sp: { S1: rush('Griffe d’éclipse', { anim: 'claw', v: 25, a: 12, multi: 5, d: 38, voice: 1 }), S2: tele('Angle mort', { s: 8, anim: 'claw' }), S3: rise('Croissant noir', { anim: 'flipkick' }), S4: counter('Reflet', { a: 20, d: 140 }), S5: proj('Dévore-lumière', { voice: 2, p: { v: 14, r: 42, life: 90, hits: 2, cd: 9 }, d: 45 }), S6: rush('Marche d’ombre', { d: 0, a: 14, inv: 24, v: 27, r: 8, s: 3, ki: 10, multi: 99, pass: 1, anim: 'dash' }),
      U1: rush('Danse sans soleil', { anim: 'claw', a: 34, multi: 4, d: 27, v: 17, inv: 8 }), U2: beam('Rayon noir', { d: 24, beamR: 60 }), UL: ultim('Nuit totale', { cine: 'eclipse' }) },
    trials: [['5L', '5M', '5H'], ['5M', 'S1', 'S2'], ['2H', 'jL', 'jM', 'jH']], sig: ['2L', '2M', '2H', 'jL', 'jM', 'jH', 'S2', 'U1'] }),
];
export const byId = Object.fromEntries(FIGHTERS.map((f, i) => [f.id, i]));

import type { AxisId, MapId, Weights } from '../types';

export interface Skill { id: string; name: string; axis: AxisId; w: Weights; words: RegExp }

/** `w` : à quel point chaque map fait travailler la compétence. `words` : détection dans les textes libres. */
export const SKILLS: Skill[] = [
  { id: 'aim', name: 'Aim', axis: 'aim', w: { box: 1, real: 0.6 }, words: /\baim\b|\bvis(e|ee|er)\b/ },
  { id: 'shotgun', name: 'Shotgun aim', axis: 'aim', w: { box: 1.1, piece: 0.2 }, words: /pompe|shotgun/ },
  { id: 'ar', name: 'AR aim', axis: 'aim', w: { real: 1 }, words: /\bar\b|fusil|assaut|distance/ },
  { id: 'tracking', name: 'Tracking', axis: 'aim', w: { real: 0.7, box: 0.4 }, words: /tracking|\bsmg\b|mitraillette/ },
  { id: 'flicks', name: 'Flicks', axis: 'aim', w: { box: 0.9 }, words: /flick/ },
  { id: 'edits', name: 'Edits', axis: 'edit', w: { box: 0.6, build: 0.5, piece: 0.2 }, words: /\bedit(s|er|e)?\b/ },
  { id: 'tripleEdits', name: 'Triple edits', axis: 'edit', w: { build: 1 }, words: /triple/ },
  { id: 'doubleEdits', name: 'Double edits', axis: 'edit', w: { build: 0.9, box: 0.2 }, words: /double/ },
  { id: 'build', name: 'Build', axis: 'build', w: { build: 1 }, words: /\bbuild(er|s)?\b|construi|construction/ },
  { id: 'freebuild', name: 'Free build', axis: 'build', w: { build: 1 }, words: /free ?build/ },
  { id: 'retakes', name: 'Retakes', axis: 'build', w: { build: 0.9, piece: 0.2 }, words: /retake/ },
  { id: 'piece', name: 'Piece control', axis: 'piece', w: { piece: 1.2 }, words: /piece ?control|controle de piece/ },
  { id: 'boxfight', name: 'Box fight', axis: 'box', w: { box: 1.2, piece: 0.2 }, words: /box ?fight|\bbox\b/ },
  { id: 'buildfight', name: 'Build fight', axis: 'build', w: { build: 1.1 }, words: /build ?fight/ },
  { id: 'realistic', name: 'Realistic', axis: 'sense', w: { real: 1.2 }, words: /realisti/ },
  { id: 'prefire', name: 'Préfire', axis: 'aim', w: { box: 0.7, piece: 0.3 }, words: /pre-?fire/ },
  { id: 'movement', name: 'Mouvement', axis: 'box', w: { real: 0.4, piece: 0.4 }, words: /mouvement|deplace/ },
  { id: 'height', name: 'Gestion de la hauteur', axis: 'build', w: { build: 0.7, real: 0.3 }, words: /hauteur|high ?ground/ },
  { id: 'mats', name: 'Gestion des matériaux', axis: 'sense', w: { real: 0.8 }, words: /materiau|\bmats?\b|ressource/ },
  { id: 'walltake', name: 'Prise de murs', axis: 'box', w: { box: 0.9, piece: 0.3 }, words: /\bmurs?\b|wall/ },
  { id: 'defense', name: 'Défense', axis: 'box', w: { box: 0.7, real: 0.3 }, words: /defen/ },
  { id: 'reflex', name: 'Réflexes', axis: 'aim', w: { box: 0.8 }, words: /reflexe|reaction/ },
  { id: 'precision', name: 'Précision', axis: 'aim', w: { box: 0.6, real: 0.4 }, words: /precis/ },
  { id: 'mechspeed', name: 'Vitesse mécanique', axis: 'edit', w: { build: 0.9 }, words: /vitesse|\blent/ },
  { id: 'consistency', name: 'Constance', axis: 'sense', w: { real: 0.5, piece: 0.4 }, words: /constan|regulie|regularite/ },
  { id: 'gamesense', name: 'Game sense', axis: 'sense', w: { real: 1 }, words: /game ?sense|lecture du jeu/ },
  { id: 'pressure', name: 'Gestion de la pression', axis: 'sense', w: { real: 0.8, box: 0.3 }, words: /pression|stress|panique/ },
  { id: 'decision', name: 'Prise de décision', axis: 'sense', w: { real: 0.8, piece: 0.3 }, words: /decision|choix/ },
];

export const SKILL: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

export const AXES: { id: AxisId; name: string; map: MapId }[] = [
  { id: 'aim', name: 'Aim', map: 'box' },
  { id: 'build', name: 'Build', map: 'build' },
  { id: 'edit', name: 'Edit', map: 'build' },
  { id: 'piece', name: 'Piece Control', map: 'piece' },
  { id: 'box', name: 'Box Fight', map: 'box' },
  { id: 'sense', name: 'Game Sense', map: 'real' },
];

export const GOALS: { id: string; name: string; w: Weights }[] = [
  { id: 'winbox', name: 'Gagner mes box fights', w: { box: 1 } },
  { id: 'aimup', name: 'Avoir un meilleur aim', w: { box: 0.7, real: 0.3 } },
  { id: 'mech', name: 'Des mécaniques plus rapides', w: { build: 1 } },
  { id: 'space', name: "Contrôler l'espace", w: { piece: 1 } },
  { id: 'cash', name: 'Performer en tournoi', w: { real: 0.8, piece: 0.4 } },
  { id: 'calm', name: 'Rester calme sous pression', w: { real: 0.7, box: 0.3 } },
  { id: 'high', name: 'Dominer en hauteur', w: { build: 0.8, piece: 0.2 } },
  { id: 'steady', name: 'Être plus régulier', w: { real: 0.4, piece: 0.4, box: 0.3 } },
];

export const PLATFORMS = ['Xbox', 'PlayStation', 'PC', 'Switch'];
export const LEVELS = ['Débutant', 'Intermédiaire', 'Avancé', 'Compétitif'];
export const ROLES = ['IGL (leader)', 'Fragger', 'Support', 'Builder', 'Remplaçant'];
export const TIMES = [15, 30, 45, 60, 90, 120, 180, 240, 360, 480, 720];

export const fmtMin = (m: number) => {
  const h = Math.floor(m / 60), r = Math.round(m % 60);
  return h ? `${h} h${r ? ` ${String(r).padStart(2, '0')}` : ''}` : `${r} min`;
};

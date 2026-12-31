export const RANKS = [
  { name: 'Bronze', xp: 0 }, { name: 'Silver', xp: 300 }, { name: 'Gold', xp: 900 },
  { name: 'Platinum', xp: 2000 }, { name: 'Diamond', xp: 4000 }, { name: 'Elite', xp: 7000 },
  { name: 'Champion', xp: 11000 }, { name: 'Unreal', xp: 16000 },
];

export const rankIndex = (xp: number) => RANKS.reduce((r, k, i) => (xp >= k.xp ? i : r), 0);

/** 2 XP par minute jouée, 5 par victoire renseignée, 50 si au moins 90 % du programme est joué. */
export const sessionXp = (trained: number, wins: number, work: number) =>
  Math.round(trained * 2 + Math.min(wins, trained) * 5 + (trained >= work * 0.9 ? 50 : 0));

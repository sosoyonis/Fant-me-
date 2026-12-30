/** État de partie sérialisable : la seule source de vérité de la narration. */
export type Flag = boolean | number | string;
export interface Msg { t: string; me?: boolean; text: string; day?: string; voice?: string; img?: string; failed?: boolean }
export interface Thread { id: string; name: string; msgs: Msg[]; unread: number }
export interface GameData {
  v: 2; chapter: number; flags: Record<string, Flag>; clues: string[]; docs: string[]; items: string[]; threads: Thread[]; calls: { who: string; t: string; kind: 'in' | 'out' | 'missed'; voice?: string }[]; photos: string[];
  minutes: number; battery: number; torch: number; objective: string; pos: [number, number, number, number, number]; doors: Record<string, [number, string]>; switches: Record<string, boolean>; shutters: Record<string, number>; sliders: Record<string, number>; movables: Record<string, [number, number, number, number]>; sky: string; power: { house: boolean; station: boolean; hangar: boolean }; tide: number; played: number; tension: number; seed: number;
}
export const freshData = (seed = 1): GameData => ({ v: 2, chapter: 1, flags: {}, clues: [], docs: [], items: [], threads: [], calls: [], photos: [], minutes: 17 * 60 + 8, battery: 0.41, torch: 0.9, objective: '', pos: [0, 0, 0, 0, 0], doors: {}, switches: {}, shutters: {}, sliders: {}, movables: {}, sky: 'afternoon', power: { house: false, station: true, hangar: false }, tide: -3.28, played: 0, tension: 10, seed });
export class State {
  d: GameData; constructor(d: GameData = freshData()) { this.d = d; }
  get(n: string) { return this.d.flags[n]; } is(n: string) { return !!this.d.flags[n]; }
  set(n: string, v: Flag = true) { this.d.flags[n] = v; }
  has(i: string) { return this.d.items.includes(i); }
  give(i: string) { if (!this.has(i)) this.d.items.push(i); } take(i: string) { this.d.items = this.d.items.filter((k) => k !== i); }
  clue(c: string) { if (this.d.clues.includes(c)) return false; this.d.clues.push(c); return true; }
  thread(id: string, name = id) { let t = this.d.threads.find((k) => k.id === id); if (!t) { t = { id, name, msgs: [], unread: 0 }; this.d.threads.push(t); } return t; }
}
/** Choix comptés du premier au dernier chapitre : [texte du bilan, effet]. 1 : quelqu'un vous croit ou vous retrouve ; -1 : vous vous livrez à la mauvaise personne. */
export const CHOICES: Record<string, [string, number][]> = {
  stop: [['Vous avez fait monter l’auto-stoppeuse', 1], ['Vous avez laissé l’auto-stoppeuse au bord de la route', 0]],
  fenetre: [['La nuit, vous avez fait entrer Maud', 1], ['La nuit, vous avez laissé Maud dehors, avec lui', 0]],
  car: [['Vous avez écrit à « Élise » que vous veniez seule', -1], ['Vous avez écrit que des amis savaient où vous étiez', 0]],
  phone: [['Au téléphone, vous avez voulu savoir qui parlait', 1], ['Vous avez raccroché au nez de l’inconnu', 0]],
  maman: [['Votre mère savait où vous étiez', 1], ['Vous n’avez pas dit à votre mère où vous étiez', 0]],
  ferme: [['Vous avez dit à « Élise » que tout était fermé', 0], ['Vous avez dit à « Élise » que tout n’était pas fermé', -1], ['Vous avez demandé à « Élise » pourquoi elle vous vouvoyait', 0]],
  lampe: [['Vous avez éteint la lampe, comme l’inconnu le demandait', 1], ['Vous avez laissé la lampe allumée', 0]],
  visite: [['Vous avez entrouvert à Hervé', -1], ['Vous n’avez pas répondu à Hervé', 0]],
  remise: [['Dans la remise, vous avez cru Yvon', 1], ['Dans la remise, vous avez repoussé Yvon', -1]],
  nuity: [['La nuit, vous avez reconnu le pas d’Yvon et ouvert', 1], ['La nuit, vous avez laissé Yvon dehors', 0]],
  nuith: [['La nuit, vous avez ouvert à Hervé', -1], ['La nuit, vous avez reconnu le pas d’Hervé et gardé la porte fermée', 0]],
  yvon: [['Vous avez ouvert à Yvon', 1], ['Vous avez laissé Yvon dehors', 0]],
  cross: [['Aux secours, vous avez donné votre position', 0], ['Aux secours, vous avez donné le nom d’Hervé', 1]],
};
export const LIEN = 4, PIEGE = 4;
export function tally(f: Record<string, Flag>) { let lien = 0, piege = 0; const said: string[] = []; for (const [k, o] of Object.entries(CHOICES)) { const v = f['ch_' + k]; if (typeof v !== 'number' || !o[v]) continue; said.push(o[v][0]); if (o[v][1] > 0) lien++; else if (o[v][1] < 0) piege++; } return { lien, piege, said }; }
/** Détermine la fin à partir de tous les choix de la partie (fonction pure, testée). */
export type EndingId = 'toutvabien' | 'mareehaute' | 'quarantesept' | 'preuves' | 'temoin' | 'signal' | 'demitour';
export function resolveEnding(f: { openedHerve: boolean; eliseFreed: boolean; tapeBroadcast: boolean; lien: number; piege: number; temoin?: boolean }): EndingId {
  if (f.openedHerve || f.piege >= PIEGE) return 'toutvabien';
  if (f.eliseFreed) return f.tapeBroadcast && f.lien >= LIEN ? 'signal' : f.temoin ? 'temoin' : 'preuves';
  return f.tapeBroadcast ? 'quarantesept' : 'mareehaute';
}

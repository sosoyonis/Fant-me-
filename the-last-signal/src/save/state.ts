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
/** Détermine la fin à partir des décisions et des preuves (fonction pure, testée). */
export type EndingId = 'toutvabien' | 'mareehaute' | 'quarantesept' | 'preuves' | 'signal';
export function resolveEnding(f: { openedHerve: boolean; eliseFreed: boolean; tapeBroadcast: boolean }): EndingId {
  if (f.openedHerve) return 'toutvabien';
  if (f.eliseFreed) return f.tapeBroadcast ? 'signal' : 'preuves';
  return f.tapeBroadcast ? 'quarantesept' : 'mareehaute';
}

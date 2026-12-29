import type { Store } from '../core/settings';
import { POINTS } from '../narrative/points';
import { freshData, type EndingId, type GameData } from './state';
const AUTO = 'tls.auto', CH = 'tls.ch.', META = 'tls.meta', TRAIL = 'tls.trail', PT = 'tls.pt.';
/** Quêtes reprises en arrière après un game over. */
export const BACK = 3;
export interface Meta { unlocked: number; endings: EndingId[]; finished: number }
/** Valide une sauvegarde ; toute donnée absente est complétée, toute donnée incompatible rejetée. */
export function parseSave(raw: string | null): GameData | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw) as Partial<GameData>; if (!j || j.v !== 2 || typeof j.chapter !== 'number' || j.chapter < 1 || j.chapter > 6 || !j.flags || typeof j.flags !== 'object' || !Array.isArray(j.pos) || j.pos.length !== 5 || j.pos.some((n) => !Number.isFinite(n))) return null;
    const o = { ...freshData(), ...j } as GameData; for (const k of ['clues', 'docs', 'items', 'threads', 'calls', 'photos'] as const) if (!Array.isArray(o[k])) return null; return o;
  } catch { return null; }
}
/** Sauvegarde automatique, instantanés de début de chapitre, progression globale. */
export class SaveManager {
  constructor(private s: Store) {}
  private put(k: string, v: unknown) { try { this.s.setItem(k, JSON.stringify(v)); return true; } catch { return false; } }
  auto(d: GameData) { return this.put(AUTO, d); } load() { return parseSave(this.s.getItem(AUTO)); } clearAuto() { this.s.removeItem(AUTO); }
  /** Garde le début des dernières quêtes, pour le retour en arrière après un game over. */
  mark(d: GameData) { const l = this.trail(); l.push(structuredClone(d)); while (l.length > BACK + 1) l.shift(); if (!this.put(TRAIL, l)) this.clearTrail(); }
  clearTrail() { this.s.removeItem(TRAIL); }
  private trail(): GameData[] { try { const l = JSON.parse(this.s.getItem(TRAIL) ?? '[]') as unknown[]; return Array.isArray(l) ? l.map((x) => parseSave(JSON.stringify(x))).filter((x): x is GameData => !!x) : []; } catch { return []; } }
  /** Début de la quête située trois quêtes avant celle en cours (ou la plus ancienne connue). La suite est oubliée. */
  rewind(): { d: GameData; n: number } | null { const l = this.trail(); if (!l.length) { const d = this.load(); return d ? { d, n: 0 } : null; } const i = Math.max(0, l.length - 1 - BACK), n = l.length - 1 - i, d = l[i]; this.put(TRAIL, l.slice(0, i + 1)); this.auto(d); return { d, n }; }
  snapshot(n: number, d: GameData) { this.put(CH + n, d); const m = this.meta(); if (n > m.unlocked) { m.unlocked = n; this.put(META, m); } }
  /** Début de chaque quête : celui de la partie du joueur s'il existe, sinon celui livré avec le jeu. */
  point(n: number, id: string, d: GameData) { return this.put(PT + n + '.' + id, d); }
  stock: Record<string, unknown> = {};
  at(n: number, id: string): GameData | null { const own = parseSave(this.s.getItem(PT + n + '.' + id)); if (own) return own; const q = this.stock[n + '.' + id]; const d = q ? parseSave(JSON.stringify(q)) : null; if (d) d.seed = 1 + Math.floor(Math.random() * 1e6); return d; }
  chapter(n: number) { return parseSave(this.s.getItem(CH + n)); }
  meta(): Meta { try { const m = JSON.parse(this.s.getItem(META) ?? '{}') as Partial<Meta>; return { unlocked: Math.max(1, Math.min(6, Number(m.unlocked) || 1)), endings: Array.isArray(m.endings) ? m.endings : [], finished: Number(m.finished) || 0 }; } catch { return { unlocked: 1, endings: [], finished: 0 }; } }
  ending(e: EndingId) { const m = this.meta(); if (!m.endings.includes(e)) m.endings.push(e); m.finished++; this.put(META, m); }
  reset() { this.clearAuto(); this.clearTrail(); for (let i = 1; i <= 6; i++) { this.s.removeItem(CH + i); for (const [id] of POINTS[i]) this.s.removeItem(PT + i + '.' + id); } this.s.removeItem(META); }
}

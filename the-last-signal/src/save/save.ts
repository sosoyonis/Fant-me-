import type { Store } from '../core/settings';
import { freshData, type EndingId, type GameData } from './state';
const AUTO = 'tls.auto', CH = 'tls.ch.', META = 'tls.meta';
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
  snapshot(n: number, d: GameData) { this.put(CH + n, d); const m = this.meta(); if (n > m.unlocked) { m.unlocked = n; this.put(META, m); } }
  chapter(n: number) { return parseSave(this.s.getItem(CH + n)); }
  meta(): Meta { try { const m = JSON.parse(this.s.getItem(META) ?? '{}') as Partial<Meta>; return { unlocked: Math.max(1, Math.min(6, Number(m.unlocked) || 1)), endings: Array.isArray(m.endings) ? m.endings : [], finished: Number(m.finished) || 0 }; } catch { return { unlocked: 1, endings: [], finished: 0 }; } }
  ending(e: EndingId) { const m = this.meta(); if (!m.endings.includes(e)) m.endings.push(e); m.finished++; this.put(META, m); }
  reset() { this.clearAuto(); for (let i = 1; i <= 6; i++) this.s.removeItem(CH + i); this.s.removeItem(META); }
}

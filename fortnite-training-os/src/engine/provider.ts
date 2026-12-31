import type { Plan } from '../types';
import { localCoach, type CoachInput } from './coach';

/**
 * Point d'extension IA. Un fournisseur distant reçoit les mêmes données que le moteur local
 * et renvoie un Plan. Appelle ton propre serveur ici : une clé API ne doit jamais être dans le navigateur.
 *
 *   setRemoteCoach(async (input) => (await fetch('/api/coach', { method: 'POST', body: JSON.stringify(input) })).json());
 */
export type RemoteCoach = (input: CoachInput) => Promise<Plan>;
let remote: RemoteCoach | null = null;
export const setRemoteCoach = (r: RemoteCoach | null) => { remote = r; };
export const hasRemoteCoach = () => remote !== null;

/** Un plan distant n'est accepté que si ses durées tombent juste ; sinon le moteur local prend le relais. */
export const isExact = (p: Plan, minutes: number) =>
  p.total === minutes && p.steps.length > 0 && p.steps.every((s) => s.min > 0) && p.steps.reduce((t, s) => t + s.min, 0) === minutes;

export async function generatePlan(input: CoachInput): Promise<Plan> {
  if (remote) {
    try { const p = await remote(input); if (isExact(p, input.minutes)) return p; } catch { /* repli local */ }
  }
  return localCoach(input);
}

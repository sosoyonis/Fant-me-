import * as THREE from 'three';
import type { Game } from '../core/game';
import { PATH_FOREST, PATH_SHED, PATH_SHORE, type P2 } from '../world/terrain';

export type P3 = [number, number, number];
/** Où aller : identifiant d'un élément du monde, point, ou calcul selon l'avancement (null : rien à montrer). */
export type Spot = string | P3;
export type At = Spot | (() => Spot | (Spot | null)[] | null);
export interface Goal { t: string; done: boolean; at?: At }

/** Position d'un élément : centre du battant pour une porte, objet lui-même sinon. */
export function locate(g: Game, s: Spot): P3 | null {
  if (typeof s !== 'string') return s;
  if (s.startsWith('door:')) { const d = g.wd.doors.get(s.slice(5)); return d ? [d.x + (Math.cos(d.ry) * d.w) / 2, d.y + 1.15, d.z - (Math.sin(d.ry) * d.w) / 2] : null; }
  const i = g.int(s); if (!i) return null; const v = i.follow ? i.follow.getWorldPosition(new THREE.Vector3()) : i.c; return [v.x, v.y, v.z];
}

/** Point à viser sur un sentier : `ahead` mètres plus loin que le joueur, ou le sentier lui-même s'il en est loin. */
export function along(path: readonly P2[], x: number, z: number, ahead = 11): P2 {
  let best = Infinity, at = 0, len = 0, near: P2 = path[0]; const cum = [0];
  for (let i = 1; i < path.length; i++) { const [ax, az] = path[i - 1], [bx, bz] = path[i], l = Math.hypot(bx - ax, bz - az), k = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / (l * l))), px = ax + (bx - ax) * k, pz = az + (bz - az) * k, d = Math.hypot(x - px, z - pz); if (d < best) { best = d; at = len + l * k; near = [px, pz]; } len += l; cum.push(len); }
  if (best > 5) return near; const t = Math.min(len, at + ahead); let i = 1; while (i < path.length - 1 && cum[i] < t) i++;
  const k = (t - cum[i - 1]) / (cum[i] - cum[i - 1]); return [path[i - 1][0] + (path[i][0] - path[i - 1][0]) * k, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * k];
}
const SHORE: P2[] = [...[...PATH_SHED].reverse(), ...PATH_SHORE.slice(3)];
export const forest = (g: Game): Spot => { const p = g.player.pos; if (p.z < -128) return 'door:front'; const [x, z] = along(PATH_FOREST, p.x, p.z); return [x, g.phys.height(x, z) + 1.3, z]; };
export const shore = (g: Game): Spot => { const p = g.player.pos; if (inside(p.x, p.z)) return 'door:back'; const [x, z] = along(SHORE, p.x, p.z); return [x, g.phys.height(x, z) + 1.3, z]; };

export const inside = (x: number, z: number) => x > -66 && x < -53.1 && z > -150 && z < -141.1;
const hall = (x: number, z: number) => x > -107.2 && x < -92 && z > -196 && z < -180;
/** Étape intermédiaire quand la cible est à un autre étage ou derrière la porte d'un bâtiment. */
export function via(g: Game, t: P3): P3 {
  const p = g.player.pos, tin = inside(t[0], t[2]), pin = inside(p.x, p.z);
  if (tin && !pin) { const l = ['front', 'back'].filter((d) => !g.wd.doors.get(d)!.locked).map((d) => locate(g, 'door:' + d)!); return l.length ? l.reduce((a, b) => (Math.hypot(a[0] - p.x, a[2] - p.z) < Math.hypot(b[0] - p.x, b[2] - p.z) ? a : b)) : locate(g, 'door:front')!; }
  if (pin) { const up = tin && t[1] > 2.95; if (up && p.y < 2.75) return p.y > 0.45 ? [-58.6, 4.0, -148.3] : [-58.6, 1.4, -144.4]; if (!up && p.y > 0.7) return p.y > 2.9 ? [-58.6, 3.7, -147.9] : [-58.6, 1.3, -143.6]; }
  if (hall(t[0], t[2]) && hall(p.x, p.z)) { const up = t[1] > -0.4; if (up && p.y < -0.5) return p.y > -2.75 ? [-100.3, 1.0, -189.4] : [-104.3, -1.6, -189.2]; if (!up && p.y > -0.9) return [-100.8, 0.7, -189.4]; if (!up && p.y > -2.6) return [-104.4, -1.8, -189.2]; }
  if (t[0] > 34 && t[0] < 42 && t[2] > -0.6 && t[2] < 7 && g.room === '') return locate(g, 'door:shop')!;
  return t;
}
export interface Mark { p: P3; name: string }
/** Un losange par tâche encore ouverte (le plus proche s'il y a plusieurs lieux), nommé quand il y en a plusieurs. */
export function targets(g: Game, goals: readonly Goal[], ids?: Set<string>): Mark[] {
  ids?.clear();
  const out: Mark[] = [], me = g.player.pos, far = (p: P3) => Math.hypot(p[0] - me.x, (p[1] - me.y - 1) * 2, p[2] - me.z);
  for (const q of goals) {
    if (q.done || !q.at) continue; const r = typeof q.at === 'function' ? q.at() : q.at, l = r === null ? [] : Array.isArray(r) && typeof r[0] !== 'number' ? (r as (Spot | null)[]) : [r as Spot];
    for (const s of l) if (typeof s === 'string') ids?.add(s);
    const c = l.map((s) => s && locate(g, s)).filter((p): p is P3 => !!p).sort((a, b) => far(a) - far(b))[0]; if (!c) continue;
    const p = via(g, c), name = q.t.split(/ : | \(/)[0], o = out.find((m) => Math.hypot(m.p[0] - p[0], m.p[1] - p[1], m.p[2] - p[2]) < 0.6); if (o) o.name += ' + ' + name; else out.push({ p, name });
  }
  if (out.length === 1) out[0].name = ''; return out;
}

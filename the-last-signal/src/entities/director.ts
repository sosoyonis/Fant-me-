import * as THREE from 'three';
import type { Game } from '../core/game';
import { Rng, clamp, damp } from '../core/util';
import { Actor } from './actor';
import { HX, HY, HZ } from '../world/house';
/** Événement facultatif : jamais bloquant, toujours motivé par le lieu et le moment. */
export interface OptEvent { id: string; weight: number; tension: number; once?: boolean; min?: number; max?: number; ok: (g: Game) => boolean; run: (g: Game) => void }
/** Choix pondéré pur (testé) : jamais deux fois de suite le même, jamais au-dessus du plafond de tension. */
export function pickEvent<T extends { id: string; weight: number; tension: number; min?: number; max?: number }>(l: T[], tension: number, last: string, r: () => number): T | null { const c = l.filter((e) => e.id !== last && tension >= (e.min ?? 0) && tension <= (e.max ?? 78)); const s = c.reduce((a, e) => a + e.weight, 0); let k = r() * s; for (const e of c) { k -= e.weight; if (k <= 0) return e; } return c[c.length - 1] ?? null; }
/** Directeur d'horreur : tension 0–100 qui monte par paliers, retombe, et espace les surprises. */
export class Director {
  tension = 10; floor = 10; private peak = 0; private next = 40; private last = ''; private r: Rng; quiet = false; lastPeak = 0; history: string[] = []; private roomT = 0; private room = '';
  constructor(private g: Game, seed: number) { this.r = new Rng(seed); }
  /** Impulsion de tension (événement scénarisé ou facultatif). */
  spike(v: number) { this.peak = clamp(Math.max(this.peak, v), 0, 100); this.lastPeak = this.g.tl.t; }
  update(dt: number) {
    const g = this.g, p = g.player; if (g.room !== this.room) { this.room = g.room; this.roomT = 0; } this.roomT += dt; const act = [g.yvon, g.herve].find((a) => a.state !== 'absente'); let near = 0; if (act) { const d = act.pos.distanceTo(p.pos); near = clamp(1 - d / 22) * (act.catchable ? 62 : 26) + act.awareness * 30; }
    const dark = clamp(1 - g.lit * 2.4) * 9; const t = clamp(Math.max(this.floor + dark + near, this.peak), 0, 100); this.tension = damp(this.tension, t, t > this.tension ? 1.3 : 0.16, dt); this.peak = Math.max(0, this.peak - dt * 3.2); g.st.d.tension = this.tension; g.music.tension = this.tension;
    if (this.quiet || g.busy) return; this.next -= dt; if (this.next > 0) return; const since = g.tl.t - this.lastPeak; if (since < 22) { this.next = 8; return; }
    const e = pickEvent(this.list.filter((q) => !(q.once && g.st.is('ev_' + q.id)) && q.ok(g)), this.tension, this.last, () => this.r.next()); this.next = this.r.range(38, 95) * (1.25 - g.st.d.chapter * 0.07); if (!e) return; this.last = e.id; this.history.push(e.id); if (e.once) g.st.set('ev_' + e.id); this.spike(this.tension + e.tension); e.run(g);
  }
  private inHouse = (g: Game) => ['salon', 'hall', 'kitchen', 'laundry', 'wc', 'guest', 'office', 'landing', 'radio', 'bath'].includes(g.room); private down = (g: Game) => this.inHouse(g) && g.player.pos.y < 2;
  list: OptEvent[] = [
    { id: 'sos', weight: 3, tension: 14, ok: (g) => this.inHouse(g) && g.st.d.chapter >= 2 && g.st.d.chapter <= 4 && g.st.is('sosHeard'), run: (g) => g.sos([HX(8.1), HY(g.player.pos.y > 2 ? 3 : 0.4), HZ(0.7)], 0.45) },
    { id: 'overhead', weight: 3, tension: 16, ok: (g) => this.down(g) && g.st.d.chapter >= 3 && g.herve.state === 'absente', run: (g) => { const x = g.player.pos.x + this.r.range(-2, 2), z = g.player.pos.z; for (let i = 0; i < 4; i++) g.au.play('step_wood', { pos: [x + i * 0.5, HY(2.9), z], gain: 0.5, delay: i * 0.66 }); g.caption('Pas, à l’étage'); } },
    { id: 'shutter', weight: 2, tension: 12, ok: (g) => this.inHouse(g) && g.env.cur.wind > 0.55, run: (g) => { g.au.play('shutter', { pos: [HX(0.05), HY(3.9), HZ(6.6)], gain: 0.8 }); g.caption('Un volet claque'); } },
    { id: 'branch', weight: 2, tension: 9, ok: (g) => g.room === 'guest' || g.room === 'salon' || g.room === 'office', run: (g) => { for (let i = 0; i < 3; i++) g.au.play('knock_soft', { pos: [HX(0), g.player.pos.y + 1.5, HZ(this.r.range(3, 7))], gain: 0.35, rate: 1.6, delay: i * this.r.range(0.2, 0.5) }); } },
    { id: 'flicker', weight: 2, tension: 10, ok: (g) => g.lamps.power.house && this.inHouse(g) && g.lit > 0.15 && !g.settings.reduceFlash, run: (g) => g.brown(1.1) },
    { id: 'door', weight: 2, tension: 15, ok: (g) => this.inHouse(g) && g.st.d.chapter >= 3 && !!this.unseenDoor(g), run: (g) => { const d = this.unseenDoor(g); if (d) { g.wd.setDoor(d.id, true, 0.5, true); g.au.play('creak', { pos: [d.box.cx, d.y + 1, d.box.cz], gain: 0.7 }); g.caption('Une porte grince'); } } },
    { id: 'gravel', weight: 2, tension: 17, ok: (g) => this.down(g) && g.st.d.chapter <= 3 && g.yvon.state === 'absente' && g.st.is('stepsHeard'), run: (g) => g.outsideSteps(0.7) },
    { id: 'watcher', weight: 2, tension: 18, min: 12, ok: (g) => this.inHouse(g) && g.st.d.chapter === 3 && g.yvon.state === 'absente' && !g.st.is('yvonBusy'), run: (g) => { const p = new THREE.Vector3(-69, 0, -133); p.y = g.phys.height(p.x, p.z); if (!Actor.inView(g.wd, g.cam, p.clone().setY(p.y + 1.4), 0.2)) { g.yvon.spawn(p.x, p.y, p.z, 0.4, 'observation'); g.yvon.look(g.player.pos); g.leaveUnseen(g.yvon, 2.2, 60); } } },
    { id: 'silence', weight: 1.6, tension: 6, ok: () => true, run: (g) => { g.amb.quiet = 0.75; void g.tl.wait(9).then(() => { g.amb.quiet = 0; }, () => { g.amb.quiet = 0; }); } },
    { id: 'chain', weight: 2, tension: 10, ok: (g) => g.st.d.chapter >= 5, run: (g) => { g.au.play('pipe', { pos: [-109, 0, -190], gain: 0.8, rate: 1.5, ref: 3 }); g.au.play('groan', { pos: [-115, 2, -186], gain: 0.8, ref: 5, delay: 0.5 }); } },
    { id: 'buzz', weight: 1, tension: 7, once: true, ok: (g) => g.st.d.chapter === 3 && !g.phoneDead, run: (g) => { g.au.play('buzz', { gain: 0.7 }); g.toastLater('Téléphone', 'Appel masqué. Rien au bout du fil.'); } },
    { id: 'woods', weight: 3, tension: 12, ok: (g) => g.room === '' && g.st.d.chapter === 1 && g.player.pos.z < -20, run: (g) => { const s = g.behind(9); for (let i = 0; i < 3; i++) g.au.play('step_grass', { pos: [s.x + i * 0.4, s.y, s.z], gain: 0.8, delay: i * 0.55 }); g.au.play('branch', { pos: s, gain: 0.8, delay: 1.8 }); } },
  ];
  private unseenDoor(g: Game) { for (const id of ['laundry', 'wc', 'guest', 'bath', 'office']) { const d = g.wd.doors.get(id)!; if (d.target > 0.5 || d.locked) continue; const c = new THREE.Vector3(d.box.cx, d.y + 1.1, d.box.cz); if (c.distanceTo(g.player.pos) < 9 && c.distanceTo(g.player.pos) > 2.5 && !Actor.inView(g.wd, g.cam, c, 0.3)) return d; } return null; }
}

import type { Game } from '../core/game';
import type { Actor } from '../entities/actor';
import { HG } from '../world/hangar';
import { damp } from '../core/util';
const M = HG.mezz;
/** Place d'Élise dans la salle radio : le coin du fond, loin de la porte. */
export const CORNER: [number, number, number] = [-99.0, M, -192.9];
/** Bras refermés dans le dos de l'autre, tête posée contre la sienne. */
const arms = (a: Actor, up: number, side: number, k: () => number) => { a.body.act = (B) => { const h = k(); if (h < 0.01) return; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; B['arm' + s].rotation.x -= h * up; B['arm' + s].rotation.z += m * 0.3 * h; B['fore' + s].rotation.x += 0.1 * h; B['fore' + s].rotation.z -= m * 1.15 * h; B['hand' + s].rotation.z -= m * 0.35 * h; } B.head.rotation.x += 0.2 * h; B.head.rotation.z += side * 0.24 * h; B.neck.rotation.z += side * 0.1 * h; }; };
/** Vingt et un ans de silence, et sa fille est debout devant lui. Court : la nuit n'est pas finie. */
export async function reunion(g: Game) {
  const { tl, yvon: y, elise: e, player: p } = g, Y: [number, number] = [-98.35, -191.45], E: [number, number] = [-98.27, -191.82]; let k = 0, want = 0, on = true;
  g.dir.quiet = true; g.cut = true; p.frozen = p.lookFrozen = true; const px = p.pos.x, pz = p.pos.z, near = Math.hypot(px - Y[0], pz + 191.6) < 1.25;
  // La caméra glisse de l'un à l'autre, sans à-coup
  const aim = [p.pos.x - Math.sin(p.yaw) * 1.5, p.pos.y + p.eye + Math.tan(p.pitch) * 1.5, p.pos.z - Math.cos(p.yaw) * 1.5]; let to: () => [number, number, number] = () => [e.pos.x, M + 1.42, e.pos.z];
  tl.run(async () => { let last = tl.t; while (on) { await tl.wait(0.01); const dt = tl.t - last; last = tl.t; k = damp(k, want, 3.6, dt); const q = to(); for (let i = 0; i < 3; i++) aim[i] = damp(aim[i], q[i], 5, dt); p.look(aim[0], aim[1], aim[2]); if (near) { p.pos.x = damp(p.pos.x, -96.75, 3, dt); p.pos.z = damp(p.pos.z, -192.35, 3, dt); } } });
  try {
    e.look(y.body.root.position); y.look(e.body.root.position); await g.say('reunion_1', { follow: e.body.root, ref: 4 });
    await tl.wait(0.2); to = () => [(e.pos.x + y.pos.x) / 2, M + 1.42, (e.pos.z + y.pos.z) / 2]; e.look(null); e.goto([E[0], M, E[1] - 0.25], 1.3, 'evenement'); await tl.within(4, () => e.arrived);
    arms(e, 0.95, 1, () => k); arms(y, 1.3, 1, () => k); y.look(null); want = 1; const t0 = tl.t, a = [e.pos.x, e.pos.z, e.yaw, y.pos.x, y.pos.z, y.yaw], turn = (f: number, to: number, u: number) => f + Math.atan2(Math.sin(to - f), Math.cos(to - f)) * u;
    await tl.until(() => { const u = Math.min(1, (tl.t - t0) / 0.8), s = u * u * (3 - 2 * u); e.pos.x = a[0] + (E[0] - a[0]) * s; e.pos.z = a[1] + (E[1] - a[1]) * s; e.yaw = turn(a[2], 0, s); y.pos.x = a[3] + (Y[0] - a[3]) * s; y.pos.z = a[4] + (Y[1] - a[4]) * s; y.yaw = turn(a[5], Math.PI, s); return u >= 1; });
    g.caption('Il la serre contre lui'); await tl.wait(0.5); await g.say('reunion_2', { follow: y.body.root, ref: 4 }); await tl.wait(0.5); await g.say('reunion_3', { follow: e.body.root, ref: 4 }); await tl.wait(0.4); await g.say('reunion_4', { follow: y.body.root, ref: 4 }); await tl.wait(1); want = 0; await tl.wait(0.7);
  } finally { on = false; e.body.act = y.body.act = null; g.cut = false; p.frozen = p.lookFrozen = false; g.dir.quiet = false; }
  e.goto(CORNER, 0.9, 'observation'); y.look(g.cam.position);
}

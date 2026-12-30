import * as THREE from 'three';
import type { Game } from '../core/game';
import type { Actor } from '../entities/actor';
import { PARK } from '../interactions/registry';
import { HX, HY, HZ } from '../world/house';
import { terrainHeight } from '../world/terrain';
/** Maud : l'auto-stoppeuse, quand Camille accepte de la faire monter. Elle devient une alliée, et un témoin. */
const L = (g: Game, id: string) => g.say(id, { follow: g.stop.body.bones.head, ref: 3 });
/** Assise à la place du passager : suit la voiture à chaque image, mains sur les genoux. */
export function sit(g: Game) {
  const { tl, stop: a } = g, car = g.it('car'), q = new THREE.Vector3(), put = () => { q.set(0.37, 0, 0.1).applyEuler(car.rotation).add(car.position); a.pos.copy(q); a.yaw = Math.PI + car.rotation.y; a.sync(); a.body.root.updateMatrixWorld(true); }, w = new THREE.Vector3(), F = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), M = new THREE.Matrix4(), hq = new THREE.Quaternion();
  car.updateMatrixWorld(); a.spawn(car.position.x, car.position.y, car.position.z, Math.PI, 'evenement'); a.look(null); a.wantReach = 0; put(); a.body.lookAt = g.cam.position;
  a.body.act = (B) => { B.hips.position.y = 0.47; B.hips.rotation.x = -0.12; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; B['thigh' + s].rotation.set(-1.38, 0, m * 0.07); B['shin' + s].rotation.set(1.05, 0, 0); B['foot' + s].rotation.set(0.25, 0, 0); }
    // mains à plat sur les cuisses
    a.body.root.updateMatrixWorld(true); F.set(Math.sin(a.yaw), 0, Math.cos(a.yaw)); S.set(Math.cos(a.yaw), 0, -Math.sin(a.yaw)); for (const s of ['L', 'R'] as const) { const m = s === 'L' ? 1 : -1; B['thigh' + s].getWorldPosition(w).lerp(B['shin' + s].getWorldPosition(new THREE.Vector3()), 0.62).addScaledVector(Y, 0.115).addScaledVector(S, m * 0.015); const by = F.clone().multiplyScalar(-0.97).addScaledVector(Y, 0.2).addScaledVector(S, m * 0.12).normalize(), bx = Y.clone().multiplyScalar(m).addScaledVector(by, -Y.dot(by) * m).normalize(); hq.setFromRotationMatrix(M.makeBasis(bx, by, bx.clone().cross(by))); a.body.hold(s, w, hq, S.clone().multiplyScalar(m).addScaledVector(Y, -0.8).addScaledVector(F, -0.5), 1); } }; a.body.curl(0.1);
  g.ride = () => { if (a.body.act) put(); else g.ride = null; };
  tl.run(async () => { await tl.until(() => { if (!a.body.act) return true; a.body.lookAt = Math.sin(tl.t * 0.37) > -0.35 || a.body.talking ? g.cam.position : null; return false; }); });
}
/** Elle monte : portière, noir bref, et la voilà à côté. */
export async function getIn(g: Game) {
  const { tl, au, st } = g; await g.say('maud_c1', { gain: 0.95 }); st.set('maud'); await g.black(0.5); au.play('door_metal', { gain: 0.6, rate: 1.3 }); g.stop.despawn(); await tl.wait(0.4); sit(g); au.play('door_close', { gain: 0.7, rate: 1.2, delay: 0.3 }); await tl.wait(0.9); g.pipe.snap = 3; g.ui.fade(0, 0.7); g.decide('stop', 0);
}
/** À la station, elle descend et part derrière le bâtiment. */
export async function getOut(g: Game) {
  const { tl, au, stop: a } = g; await L(g, 'maud_4'); await tl.wait(0.4); await g.black(0.5); au.play('door_metal', { gain: 0.6, rate: 1.3 }); a.despawn(); au.play('door_close', { gain: 0.7, rate: 1.2, delay: 0.9 }); await tl.wait(1.3);
  const x = PARK.x - 3.4, z = PARK.z - 5; a.spawn(x, terrainHeight(x, z), z, Math.PI * 1.1, 'evenement'); g.pipe.snap = 3; g.ui.fade(0, 0.7); g.leaveUnseen(a, 0, 0.1, [35.5, terrainHeight(35.5, -11), -11], 1.3);
}
/** Dans la boutique : c'est elle qui sursaute. Elle a vu un homme cagoulé, et elle donne sa bombe lacrymogène. */
export async function warn(g: Game) {
  const { tl, au, st } = g; await L(g, 'maud_5'); await tl.wait(0.3); await L(g, 'maud_6'); au.play('handle', { gain: 0.5 }); st.give('spray'); g.ui.toast('Objet reçu', 'Bombe lacrymogène de Maud. Elle ne servira qu’une fois.'); await tl.wait(0.8);
}
/** Elle est rentrée : Hervé s'écrase contre la vitre, puis elle reprend son souffle dans le salon. Le noir est déjà fait. */
export async function rescue(g: Game, h: Actor, X: number, y: number, light: (o: THREE.Vector3, k: number) => void) {
  const { tl, au, stop: a, player: p } = g, win: [number, number, number] = [X, y + 1.5, HZ(8.9)]; a.look(null); a.despawn(); au.play('shutter', { pos: win, gain: 1.3, ref: 3 }); au.play('cloth', { gain: 1.4 }); await tl.wait(0.9);
  h.pos.set(X, y, HZ(9.34)); h.yaw = Math.PI; h.look(g.cam.position); au.still(true); light(h.pos, 0.2); await tl.wait(0.45); g.ui.fade(0, 0.03); g.jolt(h, 1.2); g.caption('Il s’écrase contre la vitre'); h.wantReach = 1;
  await tl.wait(1.3); for (const k of [0, 0.35]) au.play('impact', { pos: win, gain: 0.9, ref: 4, delay: k }); p.shake = 1; await tl.wait(1.2); g.ui.fade(1, 0.04); au.still(false); h.body.terror(false); h.wantReach = 0; h.look(null); h.despawn(); au.play('breaker', { gain: 0.7 }); await tl.wait(1.2);
}
export async function safe(g: Game) {
  const { tl, au, stop: a, player: p } = g; let q: [number, number] = [HX(4), HZ(7.2)]; for (const c of [[4.1, 7.3], [3.9, 6.8], [2.6, 6.7], [4.6, 6.4]]) if (g.phys.free(HX(c[0]), HZ(c[1]), p.pos.y, 0.2, 1.7, 0.3)) { q = [HX(c[0]), HZ(c[1])]; break; }
  g.cut = true; p.frozen = p.lookFrozen = true; a.spawn(q[0], HY(0.02), q[1], Math.atan2(p.pos.x - q[0], p.pos.z - q[1]), 'evenement'); a.look(g.cam.position); p.look(q[0], a.pos.y + 1.5, q[1]); g.pipe.snap = 3; g.ui.fade(0, 0.8);
  try { await tl.wait(0.9); await L(g, 'maud_8'); await tl.wait(0.8); await g.black(0.9); a.look(null); a.despawn(); a.seenTotal = 0; for (let i = 0; i < 6; i++) au.play('step_wood', { pos: [HX(6.4), HY(0.3 + i * 0.4), HZ(6.4 - i * 0.5)], gain: 1, delay: i * 0.4, ref: 3 }); await tl.wait(2.2); g.ui.fade(0, 1); } finally { a.despawn(); g.cut = false; p.frozen = p.lookFrozen = false; }
}

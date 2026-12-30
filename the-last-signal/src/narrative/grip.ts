import * as THREE from 'three';
import type { Actor } from '../entities/actor';
import { clamp } from '../core/util';
/** L'étranglement : les deux mains de l'un fermées sur la gorge de l'autre, qui tente de les arracher. */
export interface Grip { /** Serrage de l'agresseur, 0 à 1. */ k: number; /** Force de la victime, 1 à 0. */ life: number; /** 1 : elle frappe la vitre d'une main. */ glass: number; stop: () => void }
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
export function strangle(killer: Actor, victim: Actor): Grip {
  const st: Grip = { k: 0, life: 1, glass: 0, stop: () => { killer.body.act = victim.body.act = null; killer.body.curl(0); victim.body.curl(0); } }, neck = V(), F = V(), S = V(), w = V(), pole = V(), q = Q(), e = Q(), bx = V(), by = V(), bz = V(), M = new THREE.Matrix4(); let t = 0, last = 0;
  const frame = () => { const B = victim.body.bones, h = V(); victim.body.root.updateMatrixWorld(true); B.neck.getWorldPosition(neck); B.head.getWorldPosition(h); neck.lerp(h, 0.42); F.set(Math.sin(killer.yaw), 0, Math.cos(killer.yaw)); S.set(Math.cos(killer.yaw), 0, -Math.sin(killer.yaw)); };
  killer.body.curl(0.047); victim.body.curl(0.055);
  victim.body.act = (B) => {
    const now = performance.now() / 1000; t += Math.min(0.05, last ? now - last : 0.016); last = now; const L = st.life, k = st.k; if (k < 0.01) return;
    // Tête renversée par la poigne, menton relevé, buste cambré ; les secousses faiblissent
    const u = Math.sin(t * 17) * 0.05 * L + Math.sin(t * 6.3) * 0.05; B.spine.rotation.x -= 0.14 * k; B.chest.rotation.x -= 0.1 * k; B.neck.rotation.x -= 0.2 * k; B.head.rotation.set(-0.16 * k + u, Math.sin(t * 4.7) * 0.22 * L, Math.sin(t * 3.1) * 0.12 + 0.18 * (1 - L)); B.hips.position.y += 0.035 * k * L; for (const s of ['L', 'R']) { const a = Math.max(0, Math.sin(t * 9 + (s === 'L' ? 0 : Math.PI))) * L * k; B['thigh' + s].rotation.x -= 0.5 * a; B['shin' + s].rotation.x += 0.8 * a; }
    frame(); 
    for (const s of ['L', 'R'] as const) { const m = s === 'L' ? 1 : -1, claw = Math.sin(t * (s === 'L' ? 13 : 11.3)) * 0.02 * L, slip = clamp((1 - L) * 1.6 - (s === 'L' ? 0 : 0.35)), bang = s === 'R' ? st.glass : 0;
      // Ses doigts tirent sur ceux d'Hervé ; puis la main glisse et retombe. bang : paume plaquée contre la vitre
      w.copy(neck).addScaledVector(S, m * (0.135 + claw + 0.08 * bang)).addScaledVector(F, 0.085 + 0.13 * bang).addScaledVector(Y, -0.075 + claw * 0.6 - 0.38 * slip + 0.1 * bang); pole.copy(S).multiplyScalar(m * 0.7).addScaledVector(Y, -0.9).addScaledVector(F, 0.2);
      const pw = bang > 0.5 ? -m : m, up = bang > 0.5 ? 0.97 : 0.5; bx.copy(F).multiplyScalar(pw); by.copy(S).multiplyScalar(m * Math.sqrt(1 - up * up)).addScaledVector(Y, -up); q.setFromRotationMatrix(M.makeBasis(bx, by, bz.crossVectors(bx, by))); victim.body.hold(s, w, q, pole, k * (1 - 0.75 * slip)); }
  };
  killer.body.act = (B) => {
    const k = st.k; if (k < 0.01) return; const f = Q().setFromAxisAngle(Y, killer.yaw), tr = Math.sin(t * 27) * 0.004 * k; B.spine.rotation.x += 0.12 * k; B.chest.rotation.x += 0.08 * k; frame();
    for (const s of ['L', 'R'] as const) { const m = s === 'L' ? 1 : -1; // paumes contre le cou, doigts refermés sur la gorge
      w.copy(neck).addScaledVector(S, m * (0.072 + 0.05 * (1 - k))).addScaledVector(F, -0.052 + tr).addScaledVector(Y, -0.024 + (s === 'L' ? 0.012 : -0.012)); pole.copy(S).multiplyScalar(m).addScaledVector(Y, -0.55); q.copy(f).multiply(e.setFromAxisAngle(Y, -m * 0.12)).multiply(e.setFromAxisAngle(X, -Math.PI / 2)); killer.body.hold(s, w, q, pole, k); }
  };
  return st;
}

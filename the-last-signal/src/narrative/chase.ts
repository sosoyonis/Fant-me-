import * as THREE from 'three';
import type { Game } from '../core/game';
import type { Handle } from '../audio/engine';
import { clamp, damp } from '../core/util';
import { HX, HY, HZ } from '../world/house';
import { CHASE_LEN, LOGS, chaseAt, chaseNear } from '../world/terrain';
/** Course-poursuite dans la forêt, de la cuisine à la grève : on court, on saute les troncs, il est derrière. */
type End = 'libre' | 'chute' | 'attrapée';
const DOOR: [number, number, number] = [HX(12.9), HY(1.5), HZ(5)], WIDE = 1.95;
/** Point décalé sur le côté de la sente (gauche positive quand on avance). */
const side = (s: number, l: number) => { const c = chaseAt(s); return { x: c.x + Math.cos(c.yaw) * l, z: c.z - Math.sin(c.yaw) * l, yaw: c.yaw }; };
export async function chase(g: Game) {
  const { tl, au, herve: h, player: p } = g, back = g.wd.doors.get('back')!, fov = g.cam.fov; const cone = g.fl.light.angle; let music: Handle | null = null, pant: Handle | null = null, end: End = 'libre', at = 0;
  await tl.wait(0.2); g.cut = true; p.frozen = p.lookFrozen = true;
  try {
    // La porte de la cuisine claque derrière elle : il l'a vue
    g.ui.fade(1, 0.15); await tl.wait(0.3); h.despawn(); h.catchable = false; const a = chaseAt(3.2), f = chaseAt(9); back.locked = ''; g.wd.setDoor('back', false, 9, true); p.place(a.x, g.phys.height(a.x, a.z), a.z); p.look(f.x, 1.3, f.z); const y1 = p.yaw, q1 = -0.06; p.pitch = q1; if (g.phone.open) g.togglePhone(false, true); g.fl.on = true; g.objective(''); g.ui.fade(0, 0.25); g.think('La forêt. Si j’atteins la forêt…'); await tl.wait(1.5);
    h.spawn(HX(11.6), HY(0.02), HZ(5), Math.PI / 2, 'evenement'); g.wd.setDoor('back', true, 5); au.play('door_metal', { pos: DOOR, gain: 1.5, ref: 5 }); au.play('impact', { gain: 0.8 }); g.dir.spike(100); p.shake = 0.8; p.look(HX(13.1), HY(1.5), HZ(5)); const y0 = y1 + Math.atan2(Math.sin(p.yaw - y1), Math.cos(p.yaw - y1)), q0 = p.pitch; p.yaw = y1; p.pitch = q1;
    g.inter.tween(0.35, (k) => { p.yaw = y1 + (y0 - y1) * k; p.pitch = q1 + (q0 - q1) * k; }); h.look(g.cam.position); h.drive = 1.6; g.inter.tween(0.9, (k) => { h.pos.x = HX(11.6 + 1.75 * k); h.pos.y = g.phys.ground(h.pos.x, h.pos.z, h.pos.y + 0.1, 0.1).y; }); await tl.wait(0.5); g.env.strike(1); await tl.wait(0.4); h.drive = 0; const cry = g.say('chase_1', { follow: h.body.root, ref: 9, gain: 1.5 }); cry.catch(() => {}); await tl.wait(1.15);
    g.inter.tween(0.3, (k) => { p.yaw = y0 + (y1 - y0) * k; p.pitch = q0 + (q1 - q0) * k; }); await tl.wait(0.32); music = au.play('chase', { loop: true, gain: 0.95, bus: 'music', fade: 0.25 }); pant = au.play('pant', { loop: true, gain: 0.5, bus: 'sfx', fade: 1.5 });
    // La course
    g.danger = true; g.cut = false; p.frozen = p.lookFrozen = false; p.rush = true; p.slow = 1.12; g.fl.boost = 3.6; g.fl.light.angle = 0.72; g.pipe.state.expo = 1.35; g.input.jump = () => p.jump(); let s = 3.2, hs = 0, t0 = tl.t, next = 0, told = false, spoke = false, burst = 0, sx = 0, sd = 1, spd = 0, boom = tl.t + 5, blind = 0, trip = false; const st = g.st;
    g.trail = (x, z) => { const n = chaseNear(x, z, s); return n.d < WIDE && n.s > s - 4; }; g.objective('COURS', [{ t: 'Droit devant, dans la forêt. Sauter les troncs : {J}', done: false, at: () => { const c = chaseAt(s + 14); return [c.x, 1.2, c.z]; } }]);
    await tl.until(() => {
      const t = tl.t, dt = Math.min(0.1, t - t0); t0 = t; s = chaseNear(p.pos.x, p.pos.z, s).s; const k = clamp(p.speed / 4.6); spd = damp(spd, k, 3, dt);
      g.pipe.state.rush = 0.07 * spd; g.cam.fov = fov + 9 * spd; g.cam.updateProjectionMatrix(); g.fl.on = true;
      // Troncs : passer sans être assez haut, c'est la chute
      while (next < LOGS.length && LOGS[next][0] < s - 0.6) next++; const L = LOGS[next], d = L ? L[0] - s : 99, up = p.pos.y - g.phys.height(p.pos.x, p.pos.z);
      g.hint = d < 5.2 && d > -0.3 && p.grounded ? 'SAUTE !' : null; g.tempo = !told && d < 2.5 && p.grounded ? 0.3 : 1; if (!told && d < 2.5 && !p.grounded) told = true;
      if (L && Math.abs(d) < L[2] + 0.16 && up < L[2] * 1.45) { if (st.has('spray') && !trip) { trip = true; next++; p.shake = 1.6; p.slow = 0.4; au.play('step_grass', { gain: 1.8, rate: 0.6 }); au.play('cloth', { gain: 1.3 }); g.think('Debout. DEBOUT !'); tl.run(async () => { await tl.wait(1.3); if (p.rush) p.slow = 1.12; }); hs = Math.max(hs, s - 4); return false; } at = L[0]; end = 'chute'; return true; }
      // Hervé : toujours tout près, plus vite dès qu'elle ralentit
      if (burst !== 1) { const gap = s - hs, late = t < boom - 3.9; h.look(null); if (t < blind) h.drive = damp(h.drive, 0, 9, dt); else if (!late) { const v = p.speed < 3 ? 5 : gap > 11 ? 6 : gap > 7 ? 5 : gap > 4 ? 4.35 : 3.8; h.drive = damp(h.drive, v, 3, dt); hs += h.drive * dt; if (hs > 1.5) { const c = side(hs, 0.35 * Math.sin(hs * 0.3)); h.pos.x = damp(h.pos.x, c.x, 9, dt); h.pos.z = damp(h.pos.z, c.z, 9, dt); h.yaw = c.yaw; } else h.pos.x += h.drive * dt; h.pos.y = damp(h.pos.y, hs > 2.4 ? g.phys.height(h.pos.x, h.pos.z) : h.pos.y, 9, dt); } p.shake = Math.max(p.shake, 0.22 * clamp(1 - gap / 7)); if (gap < 0.95 && !late && st.has('spray')) { // La bombe de Maud : une seule fois
        st.take('spray'); trip = true; blind = t + 2.6; hs = s - 1.4; p.slow = 1.12; p.shake = 1.8; const z = au.play('static', { gain: 1.1, bus: 'sfx', loop: true }); z.stop(0.9); au.play('scare_him', { gain: 0.8, bus: 'sfx', jitter: 0 }); au.play('impact', { gain: 0.8 }); g.dir.spike(100); g.caption('Un jet de gaz. Hervé hurle'); g.think('La bombe de Maud. En plein dans les yeux.'); } else if (gap < 0.95 && !late) { end = 'attrapée'; return true; } }
      if (!spoke && s > 50) { spoke = true; tl.run(() => g.say('chase_2', { follow: h.body.root, ref: 7, gain: 1.4 })); }
      if (t > boom) { boom = t + 5.5 + Math.random() * 3; g.env.strike(0.75 + Math.random() * 0.25); g.dir.spike(100); if (Math.random() < 0.6) au.play('branch', { pos: [h.pos.x, 0.5, h.pos.z], gain: 1.6, ref: 4 }); }
      // Aux deux tiers, il a coupé par les arbres et surgit sur le côté
      if (!burst && s > 92 && !g.sees(h.pos.clone().setY(h.pos.y + 1.2), 0.2)) { sd = Math.random() < 0.5 ? 1 : -1; for (const q of [sd, -sd]) { const A = side(s + 8.4, q * 9), B = side(s + 8.4, q * 1.4); if (g.phys.clear(A.x, 1, A.z, B.x, 1, B.z)) { burst = 1; sd = q; sx = s + 8.4; h.spawn(A.x, g.phys.height(A.x, A.z), A.z, Math.atan2(B.x - A.x, B.z - A.z), 'evenement'); h.look(g.cam.position); h.drive = 4.6; au.play('branch', { pos: [A.x, 1, A.z], gain: 2, ref: 5 }); g.env.strike(1); break; } } if (!burst && s > 100) burst = 3; }
      if (burst === 1) { const r = clamp((sx - s) / 8.4), c = side(sx, sd * (1.35 + 7.6 * r)), m = Math.hypot(c.x - h.pos.x, c.z - h.pos.z); h.pos.set(c.x, g.phys.height(c.x, c.z), c.z); if (m > 0.01) h.yaw = Math.atan2(p.pos.x - c.x, p.pos.z - c.z); h.body.reach = 1; if (sx - s < 1.6 && !g.st.is('th_burst')) { g.st.set('th_burst'); au.play('scare_him', { gain: 1.1, bus: 'sfx', jitter: 0 }); p.shake = 2.4; g.dir.spike(100); } if (s > sx + 1.4) { burst = 2; hs = sx - 1.5; h.body.reach = 0; } }
      return s > CHASE_LEN - 1.2;
    });
    g.hint = null; g.tempo = 1; g.input.jump = null; g.st.set('th_burst', false);
    if (end === 'libre') {
      // Le noir entre deux éclairs : derrière elle, il n'y a plus personne
      g.objective(''); h.drive = 0; g.danger = false; music.stop(2.5); music = null; tl.run(async () => { await tl.until(() => !g.sees(h.pos.clone().setY(h.pos.y + 1.2), 0.1) || h.pos.distanceTo(p.pos) > 24); h.despawn(); h.seenTotal = 0; }); g.inter.tween(2, (k) => { g.cam.fov = fov + 9 * spd * (1 - k); g.cam.updateProjectionMatrix(); g.pipe.state.rush = 0.07 * spd * (1 - k); }); p.rush = false; p.slow = 1; g.trail = null; await tl.wait(2.2); g.think('Il… il ne me suit plus. Où est-ce qu’il est passé ?'); await tl.wait(1); return;
    }
  } finally { music?.stop((end as End) === 'chute' ? 0.12 : 0.5); pant?.stop(0.4); g.tempo = 1; g.hint = null; g.input.jump = null; g.trail = null; p.rush = false; p.slow = 1; g.pipe.state.rush = 0; g.fl.boost = 1; g.fl.light.angle = cone; g.pipe.state.expo = 1; g.cam.fov = fov; g.cam.updateProjectionMatrix(); h.drive = 0; }
  if ((end as End) === 'chute') await fall(g, at); else { g.cut = true; p.frozen = true; await g.faceScare(h, 'house'); await g.gameOver('Il était juste derrière. Hervé vous a rattrapée.'); }
  await tl.until(() => false);
}

type K = Record<string, [number, number, number]>;
/** Poses clés : [instant, hauteur du bassin, avancée (m) depuis le tronc, rotations]. */
const POSES: [number, number, number, K][] = [
  [0, 0.9, -0.3, { hips: [0.2, 0, 0], armL: [-0.7, 0, 0.2], armR: [0.4, 0, -0.2], foreL: [-1, 0, 0], foreR: [-1, 0, 0], thighL: [0.5, 0, 0], thighR: [-0.6, 0, 0], shinL: [0.9, 0, 0], shinR: [0.4, 0, 0] }],
  [0.3, 0.72, 0.55, { hips: [0.85, 0.08, 0.1], spine: [0.05, 0, 0], neck: [-0.2, 0, 0], head: [-0.35, 0, 0], armL: [-1.9, 0, 0.45], armR: [-1.55, 0, -0.5], foreL: [-0.35, 0, 0], foreR: [-0.6, 0, 0], thighL: [0.3, 0, 0.05], thighR: [0.05, 0, -0.08], shinL: [0.8, 0, 0], shinR: [0.35, 0, 0], footL: [0.6, 0, 0], footR: [0.5, 0, 0] }],
  [0.56, 0.2, 1.12, { hips: [1.52, 0.05, 0.06], spine: [-0.16, 0, 0], chest: [-0.1, 0, 0], neck: [-0.1, 0, 0], head: [-0.15, 0, 0], armL: [-2.35, 0, 0.55], armR: [-2.2, 0, -0.6], foreL: [-0.7, 0, 0], foreR: [-0.9, 0, 0], thighL: [0.1, 0, 0.08], thighR: [0.16, 0, -0.1], shinL: [0.75, 0, 0], shinR: [0.5, 0, 0], footL: [0.9, 0, 0], footR: [0.9, 0, 0] }],
  [0.74, 0.17, 1.4, { hips: [1.6, 0.02, 0.03], neck: [0.1, 0.2, 0], head: [0.12, 0.35, 0], armL: [-2.6, 0, 0.6], armR: [-2.3, 0, -0.7], foreL: [-0.8, 0, 0], foreR: [-1.15, 0, 0], thighL: [0, 0, 0.1], thighR: [0.02, 0, -0.14], shinL: [0.28, 0, 0], shinR: [0.12, 0, 0], footL: [1.2, 0, 0], footR: [1.2, 0, 0] }],
  [1.5, 0.15, 1.5, { hips: [1.58, 0, 0], neck: [0.1, 0.25, 0], head: [0.1, 0.4, 0], armL: [-2.6, 0, 0.6], armR: [-2.3, 0, -0.7], foreL: [-0.85, 0, 0], foreR: [-1.2, 0, 0], thighL: [0, 0, 0.1], thighR: [0, 0, -0.14], shinL: [0.06, 0, 0], shinR: [0.05, 0, 0], footL: [1.25, 0, 0], footR: [1.25, 0, 0] }],
  [2.5, 0.16, 1.52, { hips: [1.52, 0, 0], spine: [-0.38, 0, 0], chest: [-0.4, 0, 0], neck: [-0.25, 0, 0], head: [-0.35, 0.1, 0], armL: [-1.25, 0, 0.3], armR: [-1.15, 0, -0.32], foreL: [-1.35, 0, 0], foreR: [-1.45, 0, 0], thighL: [0.02, 0, 0.1], thighR: [-0.1, 0, -0.2], shinL: [0.08, 0, 0], shinR: [0.35, 0, 0], footL: [1.25, 0, 0], footR: [1.1, 0, 0] }],
  [3.1, 0.17, 1.54, { hips: [1.5, 0.12, 0], spine: [-0.36, 0.1, 0], chest: [-0.36, 0.16, 0], neck: [-0.1, 0.55, 0], head: [-0.12, 0.85, 0], armL: [-1.25, 0, 0.3], armR: [-1.1, 0, -0.4], foreL: [-1.35, 0, 0], foreR: [-1.4, 0, 0], thighL: [0.02, 0, 0.1], thighR: [-0.2, 0, -0.25], shinL: [0.1, 0, 0], shinR: [0.5, 0, 0], footL: [1.25, 0, 0], footR: [1.05, 0, 0] }],
  [3.7, 0.17, 1.6, { hips: [1.52, 0, 0], spine: [-0.34, 0, 0], chest: [-0.36, 0, 0], neck: [-0.25, 0, 0], head: [-0.4, 0, 0], armL: [-1.7, 0, 0.3], armR: [-1.2, 0, -0.32], foreL: [-1, 0, 0], foreR: [-1.4, 0, 0], thighL: [0, 0, 0.12], thighR: [-0.45, 0, -0.35], shinL: [0.1, 0, 0], shinR: [0.9, 0, 0], footL: [1.25, 0, 0], footR: [1, 0, 0] }],
  [5.15, 0.17, 2.4, { hips: [1.52, 0, 0], spine: [-0.34, 0, 0], chest: [-0.36, 0, 0], neck: [-0.25, 0, 0], head: [-0.4, 0, 0], armL: [-1.7, 0, 0.3], armR: [-1.5, 0, -0.32], foreL: [-1, 0, 0], foreR: [-1.1, 0, 0], thighL: [0, 0, 0.12], thighR: [-0.2, 0, -0.25], shinL: [0.1, 0, 0], shinR: [0.4, 0, 0], footL: [1.25, 0, 0], footR: [1.1, 0, 0] }],
  [5.45, 0.19, 2.3, { hips: [1.45, 0, 0], spine: [-0.5, 0, 0], chest: [-0.42, 0, 0], neck: [-0.4, 0, 0], head: [-0.55, 0, 0], armL: [-2.2, 0, 0.4], armR: [-2.1, 0, -0.4], foreL: [-0.5, 0, 0], foreR: [-0.6, 0, 0], thighL: [0.12, 0, 0.03], thighR: [0.12, 0, -0.03], shinL: [0.42, 0, 0], shinR: [0.42, 0, 0], footL: [1.2, 0, 0], footR: [1.2, 0, 0] }],
  [7.6, 0.17, 0.2, { hips: [1.5, 0, 0], spine: [-0.3, 0, 0], chest: [-0.34, 0, 0], neck: [-0.4, 0, 0], head: [-0.5, 0, 0], armL: [-2.75, 0, 0.3], armR: [-2.65, 0, -0.35], foreL: [-0.25, 0, 0], foreR: [-0.3, 0, 0], thighL: [0.14, 0, 0.03], thighR: [0.14, 0, -0.03], shinL: [0.42, 0, 0], shinR: [0.42, 0, 0], footL: [1.2, 0, 0], footR: [1.2, 0, 0] }],
];
const PART = ['hips', 'spine', 'chest', 'neck', 'head', 'armL', 'foreL', 'handL', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'thighR', 'shinR', 'footR'], ease = (t: number) => t * t * (3 - 2 * t);
/** La chute, vue de l'extérieur : elle trébuche, s'étale, tente de ramper ; cinq secondes plus tard il est sur elle. */
async function fall(g: Game, at: number) {
  const { tl, au, elise: a, herve: h, player: p, cam } = g, c = chaseAt(at), Y = g.phys.height(c.x, c.z), F = new THREE.Vector3(Math.sin(c.yaw), 0, Math.cos(c.yaw)), R = new THREE.Vector3(F.z, 0, -F.x), O = new THREE.Vector3(c.x, Y, c.z), P = (f: number, r: number, y: number) => O.clone().addScaledVector(F, f).addScaledVector(R, r).setY(Y + y), fov = cam.fov, base = -0.3, look = new THREE.Vector3(), eye = new THREE.Vector3();
  g.cut = true; p.frozen = p.lookFrozen = true; g.objective(''); g.ui.clearSubs(); if (g.phone.open) g.togglePhone(false, true); const was = [p.pos.clone(), p.yaw] as const; let w = -0.32, t0 = tl.t, shot = -1, lens = 0, stop = false; const done = new Set<string>(), once = (k: string, t: number, f: () => void) => { if (w >= t && !done.has(k)) { done.add(k); f(); } };
  const start = P(base - 1.4, 0, 0); h.despawn(); a.spawn(start.x, Y, start.z, c.yaw, 'evenement'); a.look(null); a.body.camille(true, g.mats); a.body.terror(true); a.drive = 4.4; a.body.speed = 4.4;
  const q = new THREE.Vector3(); a.body.act = (B) => { // pose clé par pose clé, fondue depuis la course
    if (w < 0) return; let i = 0; while (i < POSES.length - 2 && POSES[i + 1][0] <= w) i++; const A = POSES[i], Z = POSES[i + 1], k = clamp((w - A[0]) / (Z[0] - A[0])), e = i === 1 ? k * k : i === POSES.length - 2 ? k * k * (0.6 + 0.4 * k) : ease(k), mix = clamp(w / 0.16);
    for (const n of PART) { const r = B[n].rotation, x = A[3][n] ?? [0, 0, 0], y = Z[3][n] ?? [0, 0, 0]; r.set(r.x + (x[0] + (y[0] - x[0]) * e - r.x) * mix, r.y + (x[1] + (y[1] - x[1]) * e - r.y) * mix, r.z + (x[2] + (y[2] - x[2]) * e - r.z) * mix); }
    B.hips.position.y += (A[1] + (Z[1] - A[1]) * e - B.hips.position.y) * mix; const adv = A[2] + (Z[2] - A[2]) * e; q.copy(P(adv, 0, 0)); a.pos.set(q.x, Y, q.z); a.body.root.position.set(q.x, Y, q.z);
    const cr = clamp((w - 3.5) / 0.4) * clamp((5.2 - w) / 0.2), u = w * 5.2; if (cr > 0) { B.armL.rotation.x -= 0.45 * cr * Math.sin(u); B.armR.rotation.x += 0.45 * cr * Math.sin(u); B.foreL.rotation.x += 0.35 * cr * Math.sin(u); B.foreR.rotation.x -= 0.35 * cr * Math.sin(u); B.thighL.rotation.x -= 0.35 * cr * Math.max(0, -Math.sin(u)); B.shinL.rotation.x += 0.7 * cr * Math.max(0, -Math.sin(u)); B.hips.rotation.y += 0.1 * cr * Math.sin(u); B.chest.rotation.y += 0.14 * cr * Math.sin(u + 0.6); }
    if (w > 5.2) { const s = Math.sin(w * 21) * 0.09, m = Math.sin(w * 15 + 1) * 0.1; B.armL.rotation.x += s; B.armR.rotation.x -= m; B.head.rotation.y += m * 1.6; B.spine.rotation.y += s * 0.6; } else if (w > 1.2) B.chest.rotation.x += Math.sin(w * 8) * 0.03;
    // Coudes et mains posés sur le sol
    const gk = clamp((w - 0.62) / 0.25); if (gk > 0) for (let n = 0; n < 5; n++) { a.body.root.updateMatrixWorld(true); for (const s of ['L', 'R']) { const ey = B['fore' + s].matrixWorld.elements[13] - Y - 0.07, he = B['hand' + s].matrixWorld.elements[13] - Y - 0.05, ar = B['arm' + s].rotation, fr = B['fore' + s].rotation; ar.x = clamp(ar.x + clamp(ey * 1.8, -0.3, 0.3) * gk, -3.1, 0.6); fr.x = clamp(fr.x + clamp((he - ey * 0.6) * 1.8, -0.3, 0.3) * gk, -2.2, 0.05); } } };
  h.body.act = (B) => { const k = ease(clamp((w - 4.85) / 0.35)); if (k <= 0) return; B.spine.rotation.x += 0.62 * k; B.chest.rotation.x += 0.3 * k; B.neck.rotation.x -= 0.55 * k; B.head.rotation.x -= 0.3 * k; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; B['arm' + s].rotation.x += (-1.7 - B['arm' + s].rotation.x) * k; B['arm' + s].rotation.z -= m * 0.2 * k; B['fore' + s].rotation.x += (-0.12 - B['fore' + s].rotation.x) * k; } };
  const cut = (n: number, f: number) => { if (shot === n) return; shot = n; lens = f; cam.fov = f; cam.updateProjectionMatrix(); g.pipe.snap = 3; };
  g.fl.on = true; g.fl.light.angle = 0.7; g.pipe.state.expo = 1.25; g.pipe.snap = 3; let hf = -99;
  try {
    tl.run(async () => { await tl.until(() => { if (stop) return true;
      const dt = Math.min(0.1, tl.t - t0); t0 = tl.t; w += dt * (w > 0.02 && w < 0.5 ? 0.42 : 1); // ralenti pendant qu'elle décolle
      if (w < 0) { q.copy(P(base + w * 4.4, 0, 0)); a.pos.set(q.x, Y, q.z); a.drive = 4.4; } else a.drive = 0;
      once('trip', 0, () => { au.play('branch', { gain: 1.5 }); au.play('impact', { gain: 0.6 }); }); once('eclair', 0.1, () => g.env.strike(1)); once('hit', 0.55, () => { au.play('step_grass', { gain: 2, rate: 0.5 }); au.play('knock_soft', { gain: 1.6, rate: 0.55 }); au.play('cloth', { gain: 1.4 }); p.shake = 1.4; g.caption('Elle tombe'); }); once('air', 1.1, () => { au.play('pant', { gain: 0.55, bus: 'sfx', fade: 0.4 }).stop(4); });
      once('back', 3.05, () => { au.play('shiver', { gain: 0.7, bus: 'music' }); }); once('crawl', 3.8, () => { au.play('cloth', { gain: 0.9 }); g.env.strike(0.6); }); once('crawl2', 4.4, () => { au.play('step_grass', { gain: 0.7, rate: 0.7 }); });
      // Il arrive en courant du fond de la sente
      if (w > 1.7 && hf < -50) { hf = -15.2; const s0 = side(at + hf, 0); h.spawn(s0.x, Y, s0.z, c.yaw, 'evenement'); h.drive = 5; }
      if (hf > -50) { const near = -0.75, v = hf < near ? 5.1 : 0; if (w < 4.75) { hf = Math.min(near, hf + v * dt); h.drive = v; const s1 = hf < -3 ? side(at + hf, 0.25) : { ...P(hf, 0.1, 0), yaw: c.yaw }; h.pos.set(s1.x, Y, s1.z); h.yaw = s1.yaw; }
        else { h.body.pose = 'crouch'; const o = w < 5.2 ? near + (0.95 - near) * ease((w - 4.75) / 0.45) : h.pos.clone().sub(O).dot(F), z = w < 5.3 ? o : a.pos.clone().sub(O).dot(F) - 1.36; q.copy(P(z, 0.06, 0)); h.drive = w < 5.2 ? 2.4 : -0.9; h.pos.set(q.x, Y + 0.42 * Math.max(0, 1 - Math.abs(z) / 0.6), q.z); h.yaw = c.yaw; } }
      once('grab', 5.2, () => { au.play('scare_him', { gain: 1.4, bus: 'sfx', jitter: 0 }); au.play('impact', { gain: 1 }); p.shake = 1.6; g.env.strike(0.9); g.dir.spike(100); g.caption('Il l’attrape'); }); once('cry', 5.35, () => { au.play('shriek', { gain: 1.4, bus: 'sfx', jitter: 0, rate: 1.1 }); });
      // Trois plans : la chute de côté, son visage au ras du sol, puis l'attrapée
      const sh = p.shake * 0.012, j = (n: number) => Math.sin(tl.t * n) * sh; if (w < 1.35) { cut(0, 44); eye.copy(P(2.35, 2.3, 0.62)); look.copy(P(0.15 + 0.75 * ease(clamp((w + 0.2) / 0.9)), 0, 0.85 - 0.6 * ease(clamp(w / 0.6)))); g.fl.from = P(3.6, 1.5, 1.2); g.fl.under = P(0.4, 0, 0.6); g.fl.dim = 1.9; }
      else if (w < 4.95) { cut(1, 40); const k = (w - 1.35) / 3.6, z = 1.52 + 0.6 * clamp((w - 3.7) / 1.3); eye.copy(P(z + 1.95 - 0.25 * k, 0.42, 0.3)); look.copy(P(z + 0.6, 0.1, 0.36)); cam.fov = lens - 4 * k; cam.updateProjectionMatrix(); g.fl.from = P(z + 2.3, -0.75, 0.16); g.fl.under = P(-1.2, 0.1, 0.95); g.fl.dim = 0.75; }
      else { cut(2, 46); const k = clamp((w - 4.95) / 1.9); eye.copy(P(2.9 - 0.35 * k, -2.35 + 0.35 * k, 0.55)); look.copy(P(1.65 - 0.35 * k, 0, 0.48)); g.fl.from = P(4.1, -1.7, 0.3); g.fl.under = P(1.1, 0, 0.5); g.fl.dim = 1.7; }
      cam.position.copy(eye); cam.position.x += j(47); cam.position.y += j(39); cam.lookAt(look); cam.updateMatrixWorld(); return false; }); });
    await tl.until(() => w > 6.75); g.ui.fade(1, 0.12); await tl.wait(0.3);
  } finally { stop = true; cam.fov = fov; cam.updateProjectionMatrix(); g.fl.from = g.fl.under = null; g.fl.dim = 1; g.fl.light.angle = 0.46; g.pipe.state.expo = 1; g.fl.on = false; a.body.terror(false); a.body.camille(false, g.mats); a.body.pose = h.body.pose = 'stand'; a.despawn(); h.despawn(); p.place(was[0].x, was[0].y, was[0].z, was[1]); }
  await g.gameOver('Vous êtes tombée. Hervé n’était pas loin.');
}

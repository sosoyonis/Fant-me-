import * as THREE from 'three';
import { matDef, type Materials, type MatName } from '../world/materials';
import { damp, noise2 } from '../core/util';
import { HEADS, type Head } from './heads';

type V = [number, number, number];
/** Primitive SDF : capsule à rayons variables avec écrasement selon Z. */
interface Prim { a: V; b: V; ra: number; rb: number; k?: number; sz?: number; sub?: boolean }
const sdPrim = (p: Prim, x: number, y: number, z: number) => { const s = p.sz ?? 1, bz = (p.a[2] + p.b[2]) / 2, Z = bz + (z - bz) / s, ax = x - p.a[0], ay = y - p.a[1], az = Z - p.a[2], bx = p.b[0] - p.a[0], by = p.b[1] - p.a[1], bzz = p.b[2] - p.a[2]; const l = bx * bx + by * by + bzz * bzz || 1e-9, t = Math.max(0, Math.min(1, (ax * bx + ay * by + az * bzz) / l)); return (Math.hypot(ax - bx * t, ay - by * t, az - bzz * t) - (p.ra + (p.rb - p.ra) * t)) * Math.min(1, s); };
const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
/** Extraction « surface nets » : maillage lisse à partir du champ de distance. */
function surfaceNets(prims: Prim[], h: number, disp?: (x: number, y: number, z: number) => number, cut?: (x: number, y: number, z: number, d: number) => number) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (const p of prims) if (!p.sub) for (const [q, r] of [[p.a, p.ra], [p.b, p.rb]] as const) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i] - r * (i === 2 ? Math.max(1, p.sz ?? 1) : 1) - 0.03); hi[i] = Math.max(hi[i], q[i] + r * (i === 2 ? Math.max(1, p.sz ?? 1) : 1) + 0.03); }
  const n = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / h) + 1), F = new Float32Array(n[0] * n[1] * n[2]), id = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k);
  const f = (x: number, y: number, z: number) => { let d = 1e3; for (const p of prims) if (!p.sub) d = smin(d, sdPrim(p, x, y, z), p.k ?? 0.05); for (const p of prims) if (p.sub) d = smax(d, -sdPrim(p, x, y, z), p.k ?? 0.02); if (disp) d += disp(x, y, z); return cut ? cut(x, y, z, d) : d; };
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) F[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const vi = new Int32Array(F.length).fill(-1), P: number[] = [], I: number[] = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0, m = 0; const v: number[] = []; for (let q = 0; q < 8; q++) { const d = F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; v.push(d); if (d < 0) m |= 1 << q; } if (m === 0 || m === 255) continue;
    for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) { const b = a | s; if (b === a) continue; const A = v[a], B = v[b]; if (A < 0 === B < 0) continue; const t = A / (A - B); sx += (a & 1) + (s === 1 ? t : 0); sy += ((a >> 1) & 1) + (s === 2 ? t : 0); sz += (a >> 2) + (s === 4 ? t : 0); c++; }
    vi[id(i, j, k)] = P.length / 3; P.push(lo[0] + (i + sx / c) * h, lo[1] + (j + sy / c) * h, lo[2] + (k + sz / c) * h);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const d0 = F[id(i, j, k)] < 0; const q = (a: number, b: number, c: number, d: number, fl: boolean) => { const A = vi[a], B = vi[b], C = vi[c], D = vi[d]; if (A < 0 || B < 0 || C < 0 || D < 0) return; if (fl) I.push(A, B, C, A, C, D); else I.push(A, C, B, A, D, C); };
    if (d0 !== F[id(i + 1, j, k)] < 0) q(id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k), d0); if (d0 !== F[id(i, j + 1, k)] < 0) q(id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1), d0); if (d0 !== F[id(i, j, k + 1)] < 0) q(id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k), d0); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const N = new Float32Array(P.length), e = h * 0.7; for (let i = 0; i < P.length; i += 3) { const [x, y, z] = [P[i], P[i + 1], P[i + 2]]; const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; N[i] = a / l; N[i + 1] = b / l; N[i + 2] = c / l; } g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); return g;
}
// Squelette au repos (hauteur 1,78 m), avant vers +Z
const J: Record<string, { p: V; up: string | null }> = {
  hips: { p: [0, 0.96, 0], up: null }, spine: { p: [0, 1.1, 0], up: 'hips' }, chest: { p: [0, 1.28, 0], up: 'spine' }, neck: { p: [0, 1.5, -0.01], up: 'chest' }, head: { p: [0, 1.58, 0.01], up: 'neck' },
  armL: { p: [0.19, 1.43, -0.01], up: 'chest' }, foreL: { p: [0.255, 1.16, -0.015], up: 'armL' }, handL: { p: [0.285, 0.91, 0.02], up: 'foreL' }, armR: { p: [-0.19, 1.43, -0.01], up: 'chest' }, foreR: { p: [-0.255, 1.16, -0.015], up: 'armR' }, handR: { p: [-0.285, 0.91, 0.02], up: 'foreR' },
  thighL: { p: [0.1, 0.93, 0], up: 'hips' }, shinL: { p: [0.11, 0.51, 0.01], up: 'thighL' }, footL: { p: [0.115, 0.09, -0.015], up: 'shinL' }, thighR: { p: [-0.1, 0.93, 0], up: 'hips' }, shinR: { p: [-0.11, 0.51, 0.01], up: 'thighR' }, footR: { p: [-0.115, 0.09, -0.015], up: 'shinR' },
};
/** Milieu des yeux au repos. */
const EYE: V = [0, 1.6755, 0.0695];
const NAMES = Object.keys(J), SEG: Record<string, V> = { hips: [0, 0.9, 0], spine: J.chest.p, chest: J.neck.p, neck: J.head.p, head: [0, 1.78, 0.02], armL: J.foreL.p, foreL: J.handL.p, handL: [0.3, 0.78, 0.04], armR: J.foreR.p, foreR: J.handR.p, handR: [-0.3, 0.78, 0.04], thighL: J.shinL.p, shinL: J.footL.p, footL: [0.12, 0.03, 0.17], thighR: J.shinR.p, shinR: J.footR.p, footR: [-0.12, 0.03, 0.17] };
const mir = (l: Prim[]): Prim[] => l.concat(l.map((p) => ({ ...p, a: [-p.a[0], p.a[1], p.a[2]] as V, b: [-p.b[0], p.b[1], p.b[2]] as V })));
const C = (a: V, b: V, ra: number, rb = ra, o: Partial<Prim> = {}): Prim => ({ a, b, ra, rb, ...o });

export type Look = 'yvon' | 'herve' | 'elise' | 'stop' | 'loic';
export type Pose = 'stand' | 'sit' | 'crouch';
/** Personnage complet : vêtements et visage sculptés par champs de distance, squelette de 17 os, animation procédurale. */
export class Humanoid {
  root = new THREE.Group(); bones: Record<string, THREE.Bone> = {}; private skel: THREE.Skeleton; meshes: THREE.SkinnedMesh[] = []; phase = 0; speed = 0; limp = 0; pose: Pose = 'stand'; lookAt: THREE.Vector3 | null = null; private headYaw = 0; private headPitch = 0; private t = Math.random() * 20; reach = 0; private poseK = 0; /** 1 : arc-bouté, les deux mains à plat contre une porte ; au-delà, il encaisse un choc. */ brace = 0; private braceK = 0; onStep: (hard: number) => void = () => {}; private last = 0; private walk = 0; private reachK = 0;
  constructor(mats: Materials, look: Look) {
    const bl: THREE.Bone[] = []; for (const n of NAMES) { const b = new THREE.Bone(), j = J[n]; b.name = n; this.bones[n] = b; const q = j.up ? J[j.up].p : [0, 0, 0]; b.position.set(j.p[0] - q[0], j.p[1] - q[1], j.p[2] - q[2]); if (j.up) this.bones[j.up].add(b); bl.push(b); }
    this.root.add(this.bones.hips); this.root.updateMatrixWorld(true); this.skel = new THREE.Skeleton(bl); this.limp = look === 'yvon' ? 1 : 0;
    const add = (g: THREE.BufferGeometry, mat: MatName, only?: string[], uv = 1) => {
      const P = g.attributes.position, N = g.attributes.normal, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), u = new Float32Array(n * 2), as = new Uint8Array(n * 4), cand = only ?? NAMES;
      for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); const w = cand.map((k): [number, number] => { const a = J[k].p, b = SEG[k], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz))); const d = Math.hypot(x - a[0] - bx * t, y - a[1] - by * t, (z - a[2] - bz * t) * 0.8); const side = (k.endsWith('L') && x < -0.02) || (k.endsWith('R') && x > 0.02) ? 0.02 : 1; return [NAMES.indexOf(k), side / Math.pow(d + 0.012, 5)]; }).sort((p, q) => q[1] - p[1]).slice(0, 4); let s = 0; for (const q of w) s += q[1]; w.forEach((q, k) => { si[i * 4 + k] = q[0]; sw[i * 4 + k] = q[1] / s; }); const ax = Math.abs(N.getX(i)) > Math.abs(N.getZ(i)); const us = uv / matDef(mat).size * (mat === 'skin' ? 1 : 1.7); u[i * 2] = (ax ? z : x) * us; u[i * 2 + 1] = y * us; as[i * 4] = 128; as[i * 4 + 1] = 20 + 60 * Math.max(0, 0.5 - y); as[i * 4 + 2] = 225; as[i * 4 + 3] = 150; }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setAttribute('aSurf', new THREE.BufferAttribute(as, 4, true));
      const m = new THREE.SkinnedMesh(g, mats.get(mat)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.bind(this.skel, new THREE.Matrix4()); m.name = look + ':' + mat; this.root.add(m); this.meshes.push(m); return m;
    };
    const fold = (a: number, f = 1) => (x: number, y: number, z: number) => a * (Math.sin(y * 31 * f + Math.sin(x * 17 + z * 9) * 2.2) * 0.5 + (noise2(x * 24 + 50, y * 19 + z * 13 + 50) - 0.5) * 1.4) * (0.4 + 0.6 * Math.abs(Math.sin(y * 5 + x * 3)));
    const arms = (r: number) => mir([C([0.17, 1.43, -0.01], [0.255, 1.16, -0.015], r * 1.12, r), C([0.255, 1.16, -0.015], [0.284, 0.93, 0.015], r, r * 0.85)]);
    const torso = (w: number, d = 0.72): Prim[] => [C([-0.1, 1.38, -0.015], [0.1, 1.38, -0.015], 0.115 * w, undefined, { k: 0.08, sz: d + 0.12 }), C([0, 1.36, 0], [0, 1.05, 0], 0.16 * w, 0.165 * w, { k: 0.1, sz: d }), C([0, HEADS.has(look) ? 1.462 : 1.5, -0.022], [0, 1.42, -0.02], HEADS.has(look) ? 0.07 : 0.075, 0.1, { k: 0.07 })];
    const legs = (r: number) => mir([C([0.095, 0.94, 0], [0.11, 0.51, 0.012], r * 1.25, r * 0.9, { k: 0.04 }), C([0.11, 0.51, 0.012], [0.115, 0.14, -0.012], r * 0.88, r * 0.82, { k: 0.03 })]);
    const boots = (h: number, r: number) => mir([C([0.115, h, -0.012], [0.115, 0.07, -0.015], r, r * 0.9, { k: 0.04 }), C([0.115, 0.045, -0.04], [0.122, 0.04, 0.13], 0.046, 0.044, { k: 0.05, sz: 1 })]);
    const hands = mir([C([0.286, 0.91, 0.02], [0.297, 0.84, 0.032], 0.032, 0.03, { sz: 1.25, k: 0.02 }), C([0.297, 0.85, 0.018], [0.298, 0.765, 0.03], 0.0125, 0.01, { k: 0.012 }), C([0.297, 0.85, 0.04], [0.298, 0.758, 0.055], 0.0125, 0.01, { k: 0.012 }), C([0.296, 0.85, 0.06], [0.296, 0.772, 0.077], 0.012, 0.009, { k: 0.012 }), C([0.28, 0.88, 0.05], [0.268, 0.825, 0.083], 0.013, 0.011, { k: 0.014 })]);
    const real = HEADS.get(look); if (real) this.real(real);
    const H = 0.0225, fem = look === 'elise' || look === 'stop', hs = fem ? 0.94 : 1;
    if (!real) { const face: Prim[] = [C([0, 1.68, -0.012], [0, 1.68, 0.018], 0.088 * hs, 0.082 * hs, { k: 0.05 }), C([0, 1.632, 0.032], [0, 1.585, 0.05], fem ? 0.064 : 0.06, fem ? 0.041 : 0.036, { k: fem ? 0.06 : 0.045 }), C([0, 1.5, -0.012], [0, 1.6, 0], 0.052 * hs, 0.05 * hs, { k: 0.04 }), C([0, 1.672, 0.092], [0, 1.638, 0.115], 0.008, 0.0135, { k: 0.016 }), C([-0.012, 1.632, 0.098], [0.012, 1.632, 0.098], 0.009, undefined, { k: 0.012 }), C([-0.032, 1.697, 0.083], [0.032, 1.697, 0.083], 0.011, undefined, { k: 0.02 }), C([-0.019, 1.604, 0.088], [0.019, 1.604, 0.088], 0.0085, undefined, { k: 0.022 }), C([-0.016, 1.592, 0.086], [0.016, 1.592, 0.086], 0.0085, undefined, { k: 0.022 }), C([0, 1.566, 0.072], [0, 1.57, 0.074], 0.019, undefined, { k: 0.02 }), ...mir([C([0.021, 1.685, 0.0875], [0.044, 1.6845, 0.0815], 0.0072, 0.0068, { k: 0.007 }), C([0.022, 1.6655, 0.087], [0.043, 1.6665, 0.0805], 0.0062, 0.006, { k: 0.008 }), C([0.047, 1.652, 0.062], [0.05, 1.632, 0.05], 0.021, undefined, { k: 0.03 }), C([0.084 * hs, 1.675, -0.004], [0.083 * hs, 1.64, 0.002], 0.013, 0.009, { k: 0.01, sz: 1.5 }), C([0.0235, 1.6755, 0.098], [0.041, 1.6765, 0.093], 0.0058, undefined, { k: 0.006, sub: true })])];
    const fg = surfaceNets(face, 0.0048, look === 'yvon' ? (x, y, z) => 0.0005 * Math.sin(y * 260 + Math.sin(x * 60) * 2) * (z > 0.03 ? 1 : 0) : undefined); {
      const p = fg.attributes.position, c = new Float32Array(p.count * 3), g2 = (v: number) => Math.exp(-v * v), her = look === 'herve';
      for (let i = 0; i < p.count; i++) {
        const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i), f = z > 0.03 ? 1 : 0, col = [1, 1, 1], mul = (k: number, r: number, g: number, b: number) => { col[0] *= 1 + (r - 1) * k; col[1] *= 1 + (g - 1) * k; col[2] *= 1 + (b - 1) * k; };
        mul(0.75 * f * g2(Math.hypot((x - 0.032) / 0.024, (y - 1.675) / 0.0135)), 0.55, 0.42, 0.4); const by = 1.6985 + 0.1 * Math.min(x - 0.014, 0.022) - 0.35 * Math.max(0, x - 0.036); mul((x > 0.011 && x < 0.053 ? 0.85 : 0) * f * g2((y - by) / (fem ? 0.0028 : 0.0045)), 0.2, 0.15, 0.12);
        const lw = Math.max(0, 1 - (x / 0.0255) ** 2); mul(0.8 * f * lw * g2((y - 1.598) / 0.0095), 0.78, 0.46, 0.44); mul(0.9 * f * (x < 0.027 ? 1 : 0) * g2((y - 1.598 - x * 0.05) / 0.0024), 0.2, 0.12, 0.1); mul(0.8 * f * (z > 0.085 ? 1 : 0) * g2(Math.hypot(x - 0.0085, y - 1.6265) / 0.0045), 0.3, 0.2, 0.18); mul(0.35 * f * g2(Math.hypot((x - 0.05) / 0.025, (y - 1.645) / 0.02)), 1.05, 0.75, 0.7);
        if (her) { const e = Math.min(1, Math.max(0, (1.626 + Math.max(0, x - 0.03) * 0.8 - y) / 0.008)) * Math.min(1, Math.max(0, (y - 1.53) / 0.02)) * (z > -0.02 ? 1 : 0) * (1 - 0.8 * lw * g2((y - 1.598) / 0.007)); mul(e * (0.62 + 0.3 * noise2(p.getX(i) * 420 + 60, y * 420)), 0.42, 0.38, 0.38); }
        c.set(col, i * 3);
      }
      fg.setAttribute('color', new THREE.BufferAttribute(c, 3)); const fm = add(fg, 'skin', ['head', 'neck'], 1); const sk = mats.clone('skin'); sk.vertexColors = true; if (fem) sk.color.multiplyScalar(1.06); else if (look === 'yvon') sk.color.multiplyScalar(0.86); fm.material = sk;
    } } if (!real) add(surfaceNets(hands, 0.0075), 'skin', ['handL', 'handR', 'foreL', 'foreR']);
    if (!real) { const eye = mats.clone('ceramic'); eye.color.set(0x8d857c); eye.roughness = 0.25; for (const s of [-1, 1]) { const e = new THREE.Mesh(sph(0.0128), eye); e.position.set(s * 0.032, 1.6755 - 1.58, 0.0695); const ir = new THREE.Mesh(sph(0.0062), mats.get('plasticBlack')); ir.position.z = 0.0092; ir.scale.z = 0.62; e.add(ir); this.bones.head.add(e); this.eyes.push(e); } }
    if (look === 'yvon') {
      add(surfaceNets([...torso(1.32, 0.86), ...arms(0.062), C([0, 1.1, 0], [0, 0.62, 0.0], 0.2, 0.255, { k: 0.12, sz: 0.82 })], H, fold(0.011), (x, y, z, d) => Math.max(d, 0.55 - y + 0.01 * Math.sin(x * 40), -(Math.hypot(x, (y - 0.5) * 0.5, z) - 0.2) * (y < 0.72 ? 1 : 0) - (y < 0.72 ? 0 : 1))), 'oilskin');
      add(surfaceNets([C([0, 1.69, -0.03], [0, 1.67, 0.0], 0.128, 0.122, { k: 0.05 }), C([0, 1.53, -0.03], [0, 1.6, -0.02], 0.125, 0.12, { k: 0.06 }), C([0, 1.78, 0.02], [0, 1.755, 0.1], 0.05, 0.035, { k: 0.05 }), C([0, 1.67, 0.13], [0, 1.6, 0.15], 0.088, 0.078, { sub: true, k: 0.03 }), C([0, 1.67, 0.0], [0, 1.58, 0.02], 0.1, 0.09, { sub: true, k: 0.01 })], 0.0125, fold(0.005, 1.6)), 'oilskin', ['head', 'neck', 'chest']);
      if (!real) { const grey = mats.clone('paper'); grey.color.set(0x6f6a62); add(surfaceNets([C([0, 1.594, 0.046], [0, 1.55, 0.062], 0.058, 0.036, { k: 0.04 }), C([-0.028, 1.614, 0.09], [0.028, 1.614, 0.09], 0.0095, undefined, { k: 0.016 }), C([-0.012, 1.6, 0.112], [0.012, 1.6, 0.112], 0.0055, undefined, { sub: true, k: 0.008 })], 0.0056, (x, y) => 0.0022 * Math.sin(x * 640 + Math.sin(y * 90) * 1.5) + 0.0012 * Math.sin(x * 270 + y * 60)), 'hair', ['head']).material = grey; } add(surfaceNets(legs(0.078), H, fold(0.007)), 'jeans'); add(surfaceNets(boots(0.42, 0.075), 0.017), 'boot', ['shinL', 'footL', 'shinR', 'footR']);
    } else if (look === 'herve') {
      add(surfaceNets([...torso(1.38, 0.9), ...arms(0.066), C([0, 1.1, 0.005], [0, 0.86, 0.0], 0.205, 0.2, { k: 0.1, sz: 0.86 }), C([0, real ? 1.46 : 1.52, real ? -0.03 : -0.02], [0, 1.45, -0.02], real ? 0.078 : 0.092, 0.11, { k: 0.05 })], H, fold(0.012), (_x, y, _z, d) => Math.max(d, 0.84 - y)), 'parka'); add(surfaceNets(legs(0.08), H, fold(0.008)), 'jeans'); add(surfaceNets(boots(0.24, 0.066), 0.017), 'boot', ['shinL', 'footL', 'shinR', 'footR']);
      add(surfaceNets([C([0, 1.725, -0.025], [0, 1.722, 0.012], 0.096, 0.092, { k: 0.04 })], 0.009, undefined, (_x, y, z, d) => Math.max(d, 1.702 - y - z * 0.02)), 'fabricBlue', ['head']);
      add(surfaceNets([C([0, 1.71, 0.05], [0, 1.7, 0.115], 0.08, 0.062)], 0.0055, undefined, (x, y, z, d) => Math.max(d, 0.03 - z, Math.abs(y - 1.712 + (z - 0.08) * 0.3 + x * x * 4) - 0.0055)), 'fabricBlue', ['head']); 
    } else if (look === 'loic') {
      add(surfaceNets([...torso(1.14, 0.84), ...arms(0.055), C([0, 1.1, 0], [0, 0.88, 0], 0.18, 0.186, { k: 0.1, sz: 0.84 }), C([0, 1.462, -0.03], [0, 1.45, -0.02], 0.076, 0.105, { k: 0.05 })], H, fold(0.009), (_x, y, _z, d) => Math.max(d, 0.84 - y)), 'fabricOlive'); add(surfaceNets([C([0, 1.727, -0.03], [0, 1.72, 0.008], 0.107, 0.106, { k: 0.04 })], 0.007, (x, y, z) => 0.0014 * Math.sin(Math.atan2(z, x) * 46) + (y < 1.715 + z * 0.1 ? 0.005 : 0), (_x, y, z, d) => Math.max(d, 1.688 + z * 0.12 - y)), 'fabricBlue', ['head']); add(surfaceNets(legs(0.075), H, fold(0.007)), 'jeans'); add(surfaceNets(boots(0.38, 0.072), 0.017), 'boot', ['shinL', 'footL', 'shinR', 'footR']);
    } else {
      add(surfaceNets([...torso(0.92, 0.8), ...arms(0.043), C([0, 1.1, 0], [0, 0.93, 0], 0.158, 0.175, { k: 0.1, sz: 0.8 })], H * 0.85, fold(0.008), (_x, y, _z, d) => Math.max(d, 0.88 - y)), look === 'stop' ? 'fabricBlue' : 'fabricRust'); add(surfaceNets(legs(0.066), H * 0.9, fold(0.006)), 'jeans'); add(surfaceNets(boots(0.2, 0.052), 0.016), 'leather', ['shinL', 'footL', 'shinR', 'footR']);
      if (!real) add(surfaceNets([C([0, 1.695, -0.02], [0, 1.685, 0.005], 0.098, 0.092, { k: 0.04 }), C([0, 1.66, -0.055], [0, 1.44, -0.075], 0.075, 0.062, { k: 0.06, sz: 0.7 }), ...mir([C([0.07, 1.67, -0.01], [0.085, 1.47, 0.02], 0.04, 0.028, { k: 0.04 })]), C([0.006, 1.652, 0.14], [0, 1.57, 0.14], 0.086, 0.082, { sub: true, k: 0.02 })], 0.0095, (x, y, z) => 0.0035 * Math.sin((Math.atan2(z, x) * 22 + y * 14) * 2) + 0.002 * Math.sin(x * 190 + y * 40)), 'hair', ['head', 'neck', 'chest']);
    }
  }
  /** Tête et mains réalistes, fixées au squelette ; le cou suit le buste vers le bas. */
  private real(h: Head) {
    const n = (k: string) => NAMES.indexOf(k), st = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (const [k, part] of Object.entries(h)) {
      if (k.startsWith('eye')) { const e = new THREE.Mesh(part.g, part.m), a = part.at!; e.position.set(a[0], a[1] + EYE[1] - J.head.p[1], a[2] + EYE[2] - J.head.p[2]); e.frustumCulled = false; e.receiveShadow = true; this.bones.head.add(e); this.gaze.push(e); continue; }
      const g = part.g, hand = k.startsWith('hand') ? k.slice(4) : '', o = hand ? J['hand' + hand].p : EYE, P = g.attributes.position as THREE.BufferAttribute, si = new Uint16Array(P.count * 4), sw = new Float32Array(P.count * 4);
      for (let i = 0; i < P.count; i++) {
        P.setXYZ(i, P.getX(i) + o[0], P.getY(i) + o[1], P.getZ(i) + o[2]); let y = P.getY(i), z = P.getZ(i);
        if (k === 'teeth') { z -= 0.008; P.setZ(i, z); } if (k === 'head') { const s = 0.5 * st(1.53, 1.45, y - Math.max(0, z) * 0.6); P.setX(i, P.getX(i) * (1 - s)); z = (z + 0.02) * (1 - s) - 0.02; P.setZ(i, z); } // base du cou, rentrée sous le col
        if (hand) { const w = st(o[1] + 0.05, o[1] - 0.015, y); si.set([n('hand' + hand), n('fore' + hand), 0, 0], i * 4); sw.set([w, 1 - w, 0, 0], i * 4); continue; }
        // Mâchoire et menton suivent la tête ; seule la gorge se partage avec le cou et le buste
        const w = k === 'head' || k === 'hair' ? st(1.475, 1.575, y + Math.max(0, z - 0.02) * 1.1 - (k === 'hair' ? 0.03 : 0)) : 1, c = (1 - w) * st(1.54, 1.46, y); si.set([n('head'), n('neck'), n('chest'), 0], i * 4); sw.set([w, 1 - w - c, c, 0], i * 4);
      }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); const m = new THREE.SkinnedMesh(g, part.m); m.castShadow = k === 'head' || k === 'hair' || !!hand; m.receiveShadow = true; m.frustumCulled = false; m.bind(this.skel, new THREE.Matrix4()); m.name = k; this.root.add(m); this.meshes.push(m); if (g.morphAttributes.position) this.faces.push(m);
    }
  }
  private gaze: THREE.Mesh[] = []; private faces: THREE.SkinnedMesh[] = []; private blinkT = 2; private fear = 0; private mouth = 0; /** Vrai pendant une réplique : la bouche bouge. */ talking = false;
  private expression(dt: number) {
    if (!this.faces.length) return; this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 4; const b = this.fear ? 0 : Math.max(0, 1 - Math.abs(this.blinkT - 0.09) / 0.09), t = this.t, w = this.talking ? Math.max(0, 0.42 + 0.5 * Math.sin(t * 17) * Math.sin(t * 5.3 + 1) + 0.3 * Math.sin(t * 9.1)) : 0; this.mouth = damp(this.mouth, w, 18, dt);
    for (const m of this.faces) { const f = m.morphTargetInfluences!; f[0] = b; f[1] = damp(f[1], this.fear * (this.talking ? 0.45 : 1), this.fear && !this.talking ? 60 : 8, dt); f[2] = this.fear && !this.talking ? 0 : this.mouth; }
    let ex = 0.02 * Math.sin(t * 0.7), ey = 0.05 * Math.sin(Math.floor(t * 0.9) * 2.4); if (this.lookAt) { const v = this.bones.head.worldToLocal(this.lookAt.clone()).sub(new THREE.Vector3(0, EYE[1] - J.head.p[1], EYE[2])); ey = Math.max(-0.5, Math.min(0.5, Math.atan2(v.x, v.z))); ex = Math.max(-0.3, Math.min(0.3, -Math.atan2(v.y, Math.hypot(v.x, v.z)))); } for (const e of this.gaze) e.rotation.set(ex, ey, 0);
  }
  /** Avance l'animation ; `v` vitesse au sol (m/s). */
  update(dt: number, v: number) {
    this.t += dt; const B = this.bones, L = this.limp, set = (n: string, x: number, y = 0, z = 0) => B[n].rotation.set(x, y, z), t = this.t; this.speed = damp(this.speed, v, 8, dt); this.walk = damp(this.walk, v > 0.08 ? 1 : 0, 7, dt); this.poseK = damp(this.poseK, this.pose === 'stand' ? 0 : 1, 3, dt); this.reachK = damp(this.reachK, this.reach, 5, dt); this.braceK = damp(this.braceK, this.brace, 6, dt);
    const len = 1.32 + this.speed * 0.16; this.phase += (v * dt * 2 * Math.PI) / len; const p = this.phase, w = this.walk, a = (0.3 + 0.13 * Math.min(this.speed, 2.4)) * w, br = Math.sin(t * 1.5) * 0.012;
    // Boiterie : la jambe droite traîne, le buste bascule, le temps d'appui est asymétrique
    const q = p + L * 0.42 * Math.sin(p), sl = Math.sin(q), sr = Math.sin(q + Math.PI), kl = Math.max(0, Math.sin(q + 1.15)), kr = Math.max(0, Math.sin(q + Math.PI + 1.15)); const run = Math.max(0, this.speed - 2.2) * 0.25;
    const k = this.poseK, sit = this.pose === 'sit' ? 1 : 0.8; set('thighL', -a * sl * (1 + run) - k * 1.45 * sit, 0, 0.02 + k * 0.05); set('thighR', -a * sr * (1 - 0.55 * L) - k * 1.38 * sit, 0, -0.02 - k * 0.1 - 0.05 * L * w); set('shinL', kl * (0.75 + run) * w + 0.04 + k * 1.75 * sit); set('shinR', kr * (0.75 + run) * w * (1 - 0.8 * L) + 0.04 + k * 1.62 * sit); set('footL', 0.05 + a * 0.45 * Math.sin(q + 0.6) - 0.35 * kl * w - k * 0.25); set('footR', 0.05 + a * 0.4 * Math.sin(q + 3.7) * (1 - 0.6 * L) + 0.12 * L * w - k * 0.2);
    const sway = Math.sin(q) * w; set('hips', 0.02 * w + run * 0.12, sway * 0.06, sway * 0.035 + L * w * (0.055 + 0.075 * Math.sin(q + 0.4))); set('spine', 0.05 + 0.03 * w + br + L * 0.1 + k * 0.42, -sway * 0.06, -L * w * 0.06 * Math.sin(q + 0.4)); set('chest', 0.03 + br * 0.6 + L * 0.08 + k * 0.22, -sway * 0.08, Math.sin(t * 0.43) * 0.006); const ar = this.reachK, as = 0.32 * w * Math.min(1.4, 0.5 + this.speed * 0.4);
    set('armL', as * sl * 1.0 - 0.02 - k * 0.7, 0, 0.05 + br); set('foreL', -0.2 - 0.18 * w - k * 1.0 + run * -0.8); set('armR', as * sr * (1 - 0.5 * L) - 0.02 - ar * 1.35 - k * 0.75, 0, -0.05 - br - ar * 0.05); set('foreR', -0.2 - 0.18 * w - ar * 0.55 - k * 0.95 + run * -0.8); set('handL', -0.06); set('handR', -0.06 - ar * 0.2);
    if (this.braceK > 0.01) { const h = this.braceK, tr = Math.sin(t * 23) * 0.012 * h; for (const s of ['L', 'R']) { const m = s === 'L' ? 1 : -1; B['arm' + s].rotation.x -= h * 1.42 - tr; B['arm' + s].rotation.z += m * 0.06 * h; B['fore' + s].rotation.x -= 0.12 * h; B['hand' + s].rotation.x -= 1.05 * h; } B.spine.rotation.x += 0.2 * h; B.chest.rotation.x += 0.1 * h + tr; B.thighL.rotation.x -= 0.42 * h; B.shinL.rotation.x += 0.5 * h; B.thighR.rotation.x += 0.3 * h; B.footR.rotation.x -= 0.22 * h; }
    let hy = Math.sin(t * 0.31) * 0.12 * (1 - w), hp = 0.03 + br; if (this.lookAt) { const h = B.head.getWorldPosition(new THREE.Vector3()), d = this.lookAt.clone().sub(h); const yw = Math.atan2(d.x, d.z) - this.root.rotation.y; hy = Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(yw), Math.cos(yw)))); hp = Math.max(-0.5, Math.min(0.5, -Math.atan2(d.y, Math.hypot(d.x, d.z)) - k * 0.6)); } this.headYaw = damp(this.headYaw, hy, 3.2, dt); this.headPitch = damp(this.headPitch, hp, 3.2, dt); set('neck', this.headPitch * 0.4 + 0.05 * L, this.headYaw * 0.4); set('head', this.headPitch * 0.6, this.headYaw * 0.6, 0.03 * Math.sin(t * 0.23));
    this.expression(dt);
    // Le bassin se place pour que le pied le plus bas touche exactement le sol
    B.hips.position.y = 0.96; this.root.updateMatrixWorld(true); const o = this.root.position.y; let lo = 1e9; for (const f of ['footL', 'footR']) { const e = B[f].matrixWorld.elements; lo = Math.min(lo, e[13] - o - 0.085, e[13] + e[9] * 0.14 - e[5] * 0.045 - o - 0.044); } if (this.pose === 'sit') lo = Math.min(lo, 0.96 - 0.17); B.hips.position.y = 0.96 - lo;
    if (this.pose === 'sit') B.hips.position.y = damp(0.96 - lo, 0.17, 1e3, k > 0.9 ? 1 : k * 0.01); const st = Math.floor(q / Math.PI); if (st !== this.last) { this.last = st; if (w > 0.4) this.onStep(st % 2 ? 1 : L ? 0.55 : 1); }
  }
  private eyes: THREE.Mesh[] = []; 
  /** Visage du sursaut : yeux écarquillés, regard fixe. */
  terror(on: boolean) { this.fear = on ? 1 : 0; for (const e of this.eyes) { e.scale.set(on ? 1.25 : 1, on ? 1.45 : 1, on ? 1.12 : 1); const m = e.material as THREE.MeshStandardMaterial; m.color.set(on ? 0xe6e0d4 : 0x8d857c); m.emissive.set(on ? 0x2c2a26 : 0); e.children[0].scale.set(on ? 0.6 : 1, on ? 0.52 : 1, 0.62); } }
  headPos(o = new THREE.Vector3()) { return this.bones.head.getWorldPosition(o); }
}
const surf = (g: THREE.BufferGeometry) => { const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = 128; a[i * 4 + 2] = 230; a[i * 4 + 3] = 120; } g.setAttribute('aSurf', new THREE.BufferAttribute(a, 4, true)); return g; };
const sph = (r: number) => surf(new THREE.SphereGeometry(r, 14, 10));

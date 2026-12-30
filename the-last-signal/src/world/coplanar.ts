/**
 * Deux surfaces exactement superposées clignotent quand la caméra bouge. Avant la fusion des maillages, on découpe donc
 * la plus grande pièce là où une plus petite (ou la plus en avant) occupe déjà le même plan.
 */
export interface CutBuf { p: number[]; n: number[]; u: number[]; s: number[]; i: number[]; e: number[] }
type P2 = [number, number];
interface Tri { b: CutBuf; k: number; e: number; d: number; ax: number; sg: number; u0: number; u1: number; v0: number; v1: number; q: P2[]; cut: Tri[] | null }
const GAP = 0.0022, MIN = 1.5e-4;
const area = (q: P2[]) => { let s = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
/** Coupe un polygone convexe par la droite a→b : [côté gauche, côté droit]. */
function split(q: P2[], a: P2, b: P2): [P2[], P2[]] {
  const L: P2[] = [], R: P2[] = [], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, f = (p: P2) => { const v = (ex * (p[1] - a[1]) - ey * (p[0] - a[0])) / l; return Math.abs(v) < 1e-5 ? 0 : v; };
  for (let i = 0; i < q.length; i++) { const c = q[i], d = q[(i + 1) % q.length], x = f(c), y = f(d); if (x >= 0) L.push(c); if (x <= 0) R.push(c); if ((x > 0 && y < 0) || (x < 0 && y > 0)) { const t = x / (x - y), m: P2 = [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t]; L.push(m); R.push(m); } }
  return [L, R];
}
/** q privé du triangle t (sens direct) : morceaux convexes. */
function minus(q: P2[], t: P2[]): P2[][] { const out: P2[][] = []; let r = q; for (let i = 0; i < 3 && r.length > 2; i++) { const [L, R] = split(r, t[i], t[(i + 1) % 3]); if (R.length > 2 && Math.abs(area(R)) > 1e-7) out.push(R); r = L; } return out; }
function common(q: P2[], t: P2[]) { let r = q; for (let i = 0; i < 3 && r.length > 2; i++) r = split(r, t[i], t[(i + 1) % 3])[0]; return r.length > 2 ? Math.abs(area(r)) : 0; }

/** `vol` : volume de chaque pièce, la plus petite l'emporte (un détail posé sur un mur). */
export function carve(bufs: CutBuf[], vol: number[]) {
  if (vol.length < 2) return 0;
  const planes = new Map<number, Tri[]>();
  for (const b of bufs) for (let k = 0; k < b.i.length; k += 3) {
    const o = [b.i[k] * 3, b.i[k + 1] * 3, b.i[k + 2] * 3], P = b.p; const ex = P[o[1]] - P[o[0]], ey = P[o[1] + 1] - P[o[0] + 1], ez = P[o[1] + 2] - P[o[0] + 2], fx = P[o[2]] - P[o[0]], fy = P[o[2] + 1] - P[o[0] + 1], fz = P[o[2] + 2] - P[o[0] + 2];
    let nx = ey * fz - ez * fy, ny = ez * fx - ex * fz, nz = ex * fy - ey * fx; const l = Math.hypot(nx, ny, nz); if (l < MIN * 2) continue; nx /= l; ny /= l; nz /= l;
    const n = [nx, ny, nz], ax = Math.abs(nx) > Math.abs(ny) && Math.abs(nx) > Math.abs(nz) ? 0 : Math.abs(ny) > Math.abs(nz) ? 1 : 2, U = (ax + 1) % 3, V = (ax + 2) % 3, sg = Math.sign(n[ax]), d = nx * P[o[0]] + ny * P[o[0] + 1] + nz * P[o[0] + 2];
    const q = o.map((v) => [P[v + U], P[v + V]] as P2); if (area(q) < 0) q.reverse(); const us = q.map((v) => v[0]), vs = q.map((v) => v[1]);
    const t: Tri = { b, k, e: b.e[k / 3], d, ax, sg, u0: Math.min(...us), u1: Math.max(...us), v0: Math.min(...vs), v1: Math.max(...vs), q, cut: null };
    const N = ((Math.round(nx * 60) + 60) * 121 + Math.round(ny * 60) + 60) * 121 + Math.round(nz * 60) + 60, D = Math.round(d / 0.005); for (const h of [D, D + 1]) { const key = N * 262144 + h + 131072, a = planes.get(key); if (a) a.push(t); else planes.set(key, [t]); }
  }
  let cuts = 0; const hit = new Set<Tri>();
  for (const L of planes.values()) {
    if (L.length < 2) continue; L.sort((a, b) => a.u0 - b.u0);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length && L[j].u0 < L[i].u1 - 1e-3; j++) {
      const a = L[i], b = L[j]; if (a.e === b.e || a.v0 > b.v1 - 1e-3 || b.v0 > a.v1 - 1e-3) continue; const g = a.d - b.d; if (Math.abs(g) > GAP || common(a.q, b.q) < MIN) continue;
      const front = Math.abs(g) > 2e-4 ? g > 0 : vol[a.e] !== vol[b.e] ? vol[a.e] < vol[b.e] : a.e > b.e; const lose = front ? b : a, win = front ? a : b;
      if (lose.cut?.includes(win)) continue; (lose.cut ??= []).push(win); hit.add(lose); cuts++;
    }
  }
  for (const t of hit) {
    let ps: P2[][] = [t.q]; for (const w of t.cut!) ps = ps.flatMap((q) => common(q, w.q) < 1e-7 ? [q] : minus(q, w.q));
    const b = t.b, I = [b.i[t.k], b.i[t.k + 1], b.i[t.k + 2]], U = (t.ax + 1) % 3, V = (t.ax + 2) % 3, A = I.map((v) => [b.p[v * 3 + U], b.p[v * 3 + V]] as P2), de = (A[1][1] - A[2][1]) * (A[0][0] - A[2][0]) + (A[2][0] - A[1][0]) * (A[0][1] - A[2][1]);
    b.i[t.k] = b.i[t.k + 1] = b.i[t.k + 2] = I[0]; // triangle vidé, retiré plus bas
    for (const q of ps) {
      const o = b.p.length / 3; if (area(q) * de < 0) q.reverse();
      for (const c of q) { const w0 = ((A[1][1] - A[2][1]) * (c[0] - A[2][0]) + (A[2][0] - A[1][0]) * (c[1] - A[2][1])) / de, w1 = ((A[2][1] - A[0][1]) * (c[0] - A[2][0]) + (A[0][0] - A[2][0]) * (c[1] - A[2][1])) / de, W = [w0, w1, 1 - w0 - w1]; for (const [arr, s] of [[b.p, 3], [b.n, 3], [b.u, 2], [b.s, 4]] as [number[], number][]) for (let m = 0; m < s; m++) arr.push(arr[I[0] * s + m] * W[0] + arr[I[1] * s + m] * W[1] + arr[I[2] * s + m] * W[2]); }
      for (let m = 1; m < q.length - 1; m++) { b.i.push(o, o + m, o + m + 1); b.e.push(t.e); }
    }
  }
  for (const b of bufs) { const i: number[] = []; for (let k = 0; k < b.i.length; k += 3) if (b.i[k] !== b.i[k + 1] || b.i[k] !== b.i[k + 2]) i.push(b.i[k], b.i[k + 1], b.i[k + 2]); b.i = i; }
  return cuts;
}

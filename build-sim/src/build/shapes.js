// Formes des pièces : polygones d'édition, collisions et géométrie détaillée.
// Tout est exprimé dans le repère de la cellule (origine = coin min), rotation incluse.
import * as THREE from 'three';

export const T = 5.12, H = 3.84;        // tuile Fortnite : 512 x 384 unités
export const WALL_T = 0.2, SLAB = 0.2, CONE_H = 1.92;
export const FLOOR = 0, WALL_Z = 1, WALL_X = 2, CENTER = 3; // emplacements de grille
const EPS = 1e-4;

// ---------- Polygones 2D (murs 3x3, sols 2x2) ----------
const bit = (c, r) => 1 << (r * 3 + c);
const CORNERS = [];
for (const [cx, cy] of [[0, 0], [2, 0], [0, 2], [2, 2]]) {
  const sx = cx ? -1 : 1, sy = cy ? -1 : 1;
  CORNERS.push({ cx, cy, sx, sy, mask: bit(cx, cy) | bit(cx + sx, cy) | bit(cx, cy + sy) });
}
/** Polygones pleins d'un mur pour un masque de cases retirées. Unités : cases (0..3). */
export function wallPolys(mask) {
  const polys = [];
  const tri = (a, b, c) => {
    const cross = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    polys.push(cross > 0 ? [a, b, c] : [a, c, b]);
  };
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++)
    if (!(mask & bit(c, r))) polys.push([[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]]);
  // Coin en L retiré (3 cases) -> découpe diagonale, comme l'edit "triangle"
  for (const k of CORNERS) {
    const isL = mask === k.mask, isQuarter = (~mask & 511) === k.mask;
    if (!isL && !isQuarter) continue;
    const X = v => k.sx > 0 ? v : 3 - v, Y = v => k.sy > 0 ? v : 3 - v;
    if (isL) { // la diagonale va de (2, bord) à (bord, 2)
      tri([X(1), Y(1)], [X(2), Y(1)], [X(2), Y(0)]);
      tri([X(1), Y(1)], [X(1), Y(2)], [X(0), Y(2)]);
    } else { // il ne reste que le coin : triangle plein
      polys.length = 0;
      tri([X(0), Y(0)], [X(2), Y(0)], [X(0), Y(2)]);
    }
  }
  return polys.map(p => p.map(([x, y]) => [x * T / 3, y * H / 3]));
}
export function floorPolys(mask) {
  const polys = [];
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) if (!(mask & (1 << (r * 2 + c))))
    polys.push([[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].map(([x, y]) => [x * T / 2, y * T / 2]));
  return polys;
}
export function inPolys(polys, u, v) {
  for (const p of polys) {
    let ok = true;
    for (let i = 0; i < p.length && ok; i++) {
      const a = p[i], b = p[(i + 1) % p.length];
      if ((b[0] - a[0]) * (v - a[1]) - (b[1] - a[1]) * (u - a[0]) < -EPS) ok = false;
    }
    if (ok) return true;
  }
  return false;
}
/** Boîtes 2D de collision : les diagonales sont découpées en fines tranches. */
function polysToRects(polys) {
  const rects = [];
  for (const p of polys) {
    const xs = p.map(q => q[0]), ys = p.map(q => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (p.length === 4) { rects.push([x0, y0, x1, y1]); continue; }
    const n = 8, w = (x1 - x0) / n;
    for (let i = 0; i < n; i++) {
      const xm = x0 + (i + .5) * w, hit = [];
      for (let e = 0; e < 3; e++) {
        const a = p[e], b = p[(e + 1) % 3];
        if ((a[0] - xm) * (b[0] - xm) < 0) hit.push(a[1] + (b[1] - a[1]) * (xm - a[0]) / (b[0] - a[0]));
      }
      if (hit.length === 2) rects.push([x0 + i * w, Math.min(...hit), x0 + (i + 1) * w, Math.max(...hit)]);
    }
  }
  return rects;
}

// ---------- Escaliers ----------
// dir : 0 = +x, 1 = +z, 2 = -x, 3 = -z (sens de montée)
export const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];
/** Convertit un tracé de cases (indices x + z*3) en volées. null = tracé invalide. */
export function stairFromPath(path) {
  if (!path || path.length < 2) return null;
  const pts = path.map(i => [i % 3, Math.floor(i / 3)]), dirs = [];
  for (let i = 1; i < pts.length; i++) {
    const d = [0, 1, 2, 3].find(k => DX[k] === pts[i][0] - pts[i - 1][0] && DZ[k] === pts[i][1] - pts[i - 1][1]);
    if (d === undefined) return null;
    dirs.push(d);
  }
  const d0 = dirs[0], straight = dirs.every(d => d === d0);
  if (path.length === 2) return { rot: d0 };
  if (path.length === 3 && straight) {
    const lane = d0 % 2 ? pts[0][0] : pts[0][1];
    return lane === 1 ? { rot: d0 } : { rot: d0, half: lane ? 1 : 0 };
  }
  const turns = dirs.slice(1).filter((d, i) => d !== dirs[i]).length;
  if (path.length === 5 && turns === 1 && dirs[1] === d0 && dirs[2] !== d0) return { L: path };
  if (path.length === 7 && turns === 2 && dirs[1] === d0 && dirs[2] === dirs[3] && dirs[4] === dirs[5] && dirs[4] !== d0) return { U: path };
  return null;
}
const flight = (x0, z0, x1, z1, dir, h0, h1) => ({ x0, z0, x1, z1, dir, h0, h1 });
function cellsRect(idx) {
  const xs = idx.map(i => i % 3), zs = idx.map(i => Math.floor(i / 3)), s = T / 3;
  return [Math.min(...xs) * s, Math.min(...zs) * s, (Math.max(...xs) + 1) * s, (Math.max(...zs) + 1) * s];
}
const dirOf = (a, b) => [0, 1, 2, 3].find(k => DX[k] === Math.sign(b % 3 - a % 3) && DZ[k] === Math.sign((b / 3 | 0) - (a / 3 | 0)));
function stairFlights(st) {
  if (st.L) { const p = st.L; return [
    flight(...cellsRect([p[0], p[1]]), dirOf(p[0], p[1]), 0, H / 2), flight(...cellsRect([p[2]]), 0, H / 2, H / 2),
    flight(...cellsRect([p[3], p[4]]), dirOf(p[3], p[4]), H / 2, H)]; }
  if (st.U) { const p = st.U; return [
    flight(...cellsRect([p[0], p[1]]), dirOf(p[0], p[1]), 0, H / 2), flight(...cellsRect([p[2], p[3], p[4]]), 0, H / 2, H / 2),
    flight(...cellsRect([p[5], p[6]]), dirOf(p[5], p[6]), H / 2, H)]; }
  let r = [0, 0, T, T];
  if (st.half !== undefined) {
    const a = st.half ? T / 2 : 0, b = a + T / 2;
    r = st.rot % 2 ? [a, 0, b, T] : [0, a, T, b];
  }
  return [flight(...r, st.rot, 0, H)];
}
function flightHeight(f, x, z) {
  const t = f.dir === 0 ? (x - f.x0) / (f.x1 - f.x0) : f.dir === 1 ? (z - f.z0) / (f.z1 - f.z0)
    : f.dir === 2 ? (f.x1 - x) / (f.x1 - f.x0) : (f.z1 - z) / (f.z1 - f.z0);
  return f.h0 + (f.h1 - f.h0) * Math.min(1, Math.max(0, t));
}

// ---------- Cônes ----------
/** Hauteurs 3x3 d'un cône ; chaque case sélectionnée relève son quart. */
export function coneHeights(mask) {
  const h = new Float32Array(9); h[4] = CONE_H;
  for (let q = 0; q < 4; q++) if (mask & (1 << q)) {
    const cx = (q % 2) * 2, cz = (q >> 1) * 2;
    h[cx + cz * 3] = h[1 + cz * 3] = h[cx + 3] = CONE_H;
  }
  return h;
}
function coneHeight(h, x, z) {
  const s = T / 2, qx = x < s ? 0 : 1, qz = z < s ? 0 : 1;
  const ix = qx * 2, iz = qz * 2; // coin extérieur
  const a = Math.min(1, Math.max(0, (qx ? T - x : x) / s)), b = Math.min(1, Math.max(0, (qz ? T - z : z) / s));
  const hc = h[ix + iz * 3], hm = h[4], hx = h[1 + iz * 3], hz = h[ix + 3];
  return a > b ? hc + (hx - hc) * a + (hm - hx) * b : hc + (hz - hc) * b + (hm - hz) * a;
}

// ---------- Construction de géométrie ----------
class Mesher {
  constructor() { this.main = { p: [], n: [], u: [] }; this.trim = { p: [], n: [], u: [] }; }
  quad(g, a, b, c, d, n, swap) { this.tri(g, a, b, c, n, swap); this.tri(g, a, c, d, n, swap); }
  tri(g, a, b, c, want, swap) {
    const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    if (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0) { [b, c] = [c, b]; n = n.map(v => -v); }
    const ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]), S = 1 / 2.56;
    for (const q of [a, b, c]) {
      g.p.push(...q); g.n.push(...n);
      let uv = ay > ax && ay > az ? [q[0], q[2]] : ax > az ? [q[2], q[1]] : [q[0], q[1]];
      if (swap) uv = [uv[1], uv[0]];
      g.u.push(uv[0] * S, uv[1] * S);
    }
  }
  box(g, x0, y0, z0, x1, y1, z1, swap) {
    const v = (x, y, z) => [x ? x1 : x0, y ? y1 : y0, z ? z1 : z0];
    this.quad(g, v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1), [0, 0, 1], swap);
    this.quad(g, v(0, 0, 0), v(1, 0, 0), v(1, 1, 0), v(0, 1, 0), [0, 0, -1], swap);
    this.quad(g, v(1, 0, 0), v(1, 0, 1), v(1, 1, 1), v(1, 1, 0), [1, 0, 0], swap);
    this.quad(g, v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0), [-1, 0, 0], swap);
    this.quad(g, v(0, 1, 0), v(1, 1, 0), v(1, 1, 1), v(0, 1, 1), [0, 1, 0], swap);
    this.quad(g, v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1), [0, -1, 0], swap);
  }
  /** Poutre chanfreinée entre deux points, avec boulons. side = axe d'épaisseur. */
  beam(a, b, w, d, side) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), D = B.clone().sub(A), L = D.length();
    D.divideScalar(L);
    const S = new THREE.Vector3(...side).addScaledVector(D, -new THREE.Vector3(...side).dot(D)).normalize();
    const W = new THREE.Vector3().crossVectors(D, S), c = Math.min(w, d) * .16, hw = w / 2, hd = d / 2, g = this.trim;
    const ring = [[hw - c, hd], [hw, hd - c], [hw, c - hd], [hw - c, -hd], [c - hw, -hd], [-hw, c - hd], [-hw, hd - c], [c - hw, hd]];
    const P = (o, [x, y]) => o.clone().addScaledVector(W, x).addScaledVector(S, y);
    const k = 1 / 2.56, seed = (A.x * 3 + A.y * 5 + A.z * 7) % 1;
    for (let i = 0; i < 8; i++) {
      const r = ring[i], s = ring[(i + 1) % 8], n = W.clone().multiplyScalar(r[0] + s[0]).addScaledVector(S, r[1] + s[1]).normalize();
      const v = [P(A, r), P(A, s), P(B, s), P(B, r)], uv = [[0, i], [0, i + 1], [L, i + 1], [L, i]];
      const cr = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).dot(n) > 0;
      for (const j of cr ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
        g.p.push(v[j].x, v[j].y, v[j].z); g.n.push(n.x, n.y, n.z); g.u.push(uv[j][0] * k + seed, uv[j][1] * .045 + seed);
      }
    }
    for (const [o, s] of [[A, -1], [B, 1]]) for (let i = 1; i < 7; i++)
      this.tri(g, P(o, ring[0]).toArray(), P(o, ring[i]).toArray(), P(o, ring[i + 1]).toArray(), D.clone().multiplyScalar(s).toArray());
    if (L > 1) for (const t of [.12, L - .12]) for (const s of [-1, 1]) { // boulons
      const o = A.clone().addScaledVector(D, t).addScaledVector(S, s * hd), r = .028, N = S.clone().multiplyScalar(s);
      const pt = (q, e) => o.clone().addScaledVector(D, Math.cos(q) * r * (e ? .7 : 1)).addScaledVector(W, Math.sin(q) * r * (e ? .7 : 1)).addScaledVector(N, e ? .02 : 0).toArray();
      for (let i = 0; i < 6; i++) {
        const q = i * Math.PI / 3, q2 = q + Math.PI / 3, m = q + Math.PI / 6;
        this.quad(g, pt(q, 0), pt(q2, 0), pt(q2, 1), pt(q, 1), D.clone().multiplyScalar(Math.cos(m)).addScaledVector(W, Math.sin(m)).add(N).toArray());
        this.tri(g, o.clone().addScaledVector(N, .02).toArray(), pt(q, 1), pt(q2, 1), N.toArray());
      }
    }
  }
  build() {
    const geo = new THREE.BufferGeometry(), { main: m, trim: t } = this;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(m.p.concat(t.p), 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(m.n.concat(t.n), 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(m.u.concat(t.u), 2));
    if (m.p.length) geo.addGroup(0, m.p.length / 3, 0);
    if (t.p.length) geo.addGroup(m.p.length / 3, t.p.length / 3, 1);
    geo.computeBoundingSphere();
    return geo;
  }
}
/** Arêtes extérieures d'un ensemble de polygones (les arêtes internes s'annulent), fusionnées. */
function outline(polys) {
  const key = p => `${p[0].toFixed(3)},${p[1].toFixed(3)}`, edges = new Map();
  for (const p of polys) for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], rev = key(b) + '|' + key(a);
    if (edges.has(rev)) edges.delete(rev); else edges.set(key(a) + '|' + key(b), [a, b]);
  }
  const list = [...edges.values()];
  for (let merged = true; merged;) {
    merged = false;
    outer: for (let i = 0; i < list.length; i++) for (let j = 0; j < list.length; j++) {
      const [a, b] = list[i], [c, d] = list[j];
      if (i === j || key(b) !== key(c)) continue;
      if (Math.abs((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])) > EPS) continue;
      list[i] = [a, d]; list.splice(j, 1); merged = true; break outer;
    }
  }
  return list;
}
function extrude(m, polys, map, normal, thick, beamW, beamD, swap) {
  const h = thick / 2, neg = normal.map(v => -v);
  for (const p of polys) for (const s of [h, -h]) for (let i = 1; i < p.length - 1; i++)
    m.tri(m.main, map(p[0], s), map(p[i], s), map(p[i + 1], s), s > 0 ? normal : neg, swap);
  for (const [a, b] of outline(polys)) {
    const o = map([b[1] - a[1], a[0] - b[0]], 0), z = map([0, 0], 0), n = [o[0] - z[0], o[1] - z[1], o[2] - z[2]];
    m.quad(m.main, map(a, h), map(b, h), map(b, -h), map(a, -h), n);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = beamW / 2 / l; // poutre rentrée d'une demi-largeur
    const nx = -(b[1] - a[1]) * k, ny = (b[0] - a[0]) * k;
    m.beam(map([a[0] + nx, a[1] + ny], 0), map([b[0] + nx, b[1] + ny], 0), beamW, beamD, normal);
  }
}

// ---------- Forme complète d'une pièce ----------
const cache = new Map();
/** state : { mask } pour mur/sol/cône, { rot, half?, L?, U? } pour l'escalier. */
export function getShape(slot, type, state) {
  const key = type === 'stair' ? `s${state.L ? 'L' + state.L.join('') : state.U ? 'U' + state.U.join('') : `${state.rot}${state.half ?? ''}`}` : `${type}${slot}:${state.mask}`;
  let s = cache.get(key);
  if (!s) cache.set(key, s = make(slot, type, state, key));
  return s;
}
function make(slot, type, state, key) {
  const boxes = [], surfs = [], tris = [], m = new Mesher();
  let polys = null;
  if (type === 'wall') {
    polys = wallPolys(state.mask);
    const isX = slot === WALL_X, t = WALL_T / 2;
    for (const [u0, v0, u1, v1] of polysToRects(polys)) boxes.push(isX ? [-t, v0, u0, t, v1, u1] : [u0, v0, -t, u1, v1, t]);
    extrude(m, polys, isX ? ([u, v], d) => [d, v, u] : ([u, v], d) => [u, v, d], isX ? [1, 0, 0] : [0, 0, 1], .1, .2, .2);
  } else if (type === 'floor') {
    polys = floorPolys(state.mask);
    for (const [u0, v0, u1, v1] of polysToRects(polys)) boxes.push([u0, -SLAB / 2, v0, u1, SLAB / 2, v1]);
    extrude(m, polys, ([u, v], d) => [u, d, v], [0, 1, 0], .16, .2, .196);
  } else if (type === 'stair') {
    for (const f of stairFlights(state)) {
      const { x0, z0, x1, z1, h0, h1, dir } = f, C = (x, z) => [x, flightHeight(f, x, z), z];
      surfs.push({ x0, z0, x1, z1, t: SLAB, h: (x, z) => flightHeight(f, x, z) });
      const q = [C(x0, z0), C(x1, z0), C(x1, z1), C(x0, z1)];
      tris.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]);
      if (h0 === h1) { m.box(m.main, x0, h0 - .14, z0, x1, h0, z1); beamRect(m, x0, z0, x1, z1, h0 - .1); continue; }
      const along = dir % 2 ? 'z' : 'x', len = dir % 2 ? z1 - z0 : x1 - x0, n = Math.round((h1 - h0) / .24);
      const down = q.map(p => [p[0], p[1] - SLAB, p[2]]); // sous-face
      m.quad(m.main, ...down, [0, -1, 0]);
      for (let i = 0; i < n; i++) { // marches
        const a = i / n * len, b = (i + 1) / n * len + .03, y = h0 + (i + .75) / n * (h1 - h0), rise = (h1 - h0) / n;
        const lo = dir < 2 ? a : len - b, hi = dir < 2 ? b : len - a, r = dir < 2 ? [a, a + .04] : [len - a - .04, len - a], I = .06;
        if (along === 'x') { m.box(m.main, x0 + lo, y - .06, z0 + I, x0 + hi, y, z1 - I, true); m.box(m.trim, x0 + r[0], y - rise - .06, z0 + I, x0 + r[1], y - .06, z1 - I, true); }
        else { m.box(m.main, x0 + I, y - .06, z0 + lo, x1 - I, y, z0 + hi); m.box(m.trim, x0 + I, y - rise - .06, z0 + r[0], x1 - I, y - .06, z0 + r[1]); }
      }
      const lift = (p, e) => [p[0], p[1] - .06 + e, p[2]], w = .07; // limons latéraux
      const pairs = along === 'x' ? [[[x0, z0 + w], [x1, z0 + w]], [[x0, z1 - w], [x1, z1 - w]]] : [[[x0 + w, z0], [x0 + w, z1]], [[x1 - w, z0], [x1 - w, z1]]];
      for (const [a, b] of pairs) m.beam(lift(C(...a), 0), lift(C(...b), 0), .3, .14, along === 'x' ? [0, 0, 1] : [1, 0, 0]);
    }
  } else {
    const h = coneHeights(state.mask), s = T / 2, V = (x, z) => [x * s, h[x + z * 3], z * s], lo = p => [p[0], p[1] - .12, p[2]];
    surfs.push({ x0: 0, z0: 0, x1: T, z1: T, t: .14, h: (x, z) => coneHeight(h, x, z) });
    for (let q = 0; q < 4; q++) {
      const cx = (q % 2) * 2, cz = (q >> 1) * 2, o = V(cx, cz), c = V(1, 1), a = V(1, cz), b = V(cx, 1);
      for (const t of [[o, a, c], [o, b, c]]) { tris.push(t); m.tri(m.main, ...t, [0, 1, 0]); m.tri(m.main, ...t.map(lo), [0, -1, 0]); }
      m.beam(lo(o), lo(c), .16, .2, [0, 1, 0]);
    }
    const rim = [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [0, 1]].map(p => V(...p));
    rim.forEach((a, i) => {
      const inset = p => [p[0] + Math.sign(s - p[0]) * .09, p[1] - .05, p[2] + Math.sign(s - p[2]) * .09];
      m.beam(inset(a), inset(rim[(i + 1) % 8]), .18, .2, [0, 1, 0]);
    });
  }
  return { key, type, slot, polys, boxes, surfs, tris, geo: m.build() };
}
function beamRect(m, x0, z0, x1, z1, y) {
  const w = .08;
  m.beam([x0, y, z0 + w], [x1, y, z0 + w], .16, .22, [0, 1, 0]); m.beam([x0, y, z1 - w], [x1, y, z1 - w], .16, .22, [0, 1, 0]);
  m.beam([x0 + w, y, z0], [x0 + w, y, z1], .16, .22, [0, 1, 0]); m.beam([x1 - w, y, z0], [x1 - w, y, z1], .16, .22, [0, 1, 0]);
}

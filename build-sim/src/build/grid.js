// Monde de construction : stockage sur grille, support structurel, raycast, rendu instancié.
import * as THREE from 'three';
import { T, H, FLOOR, WALL_Z, WALL_X, CENTER, WALL_T, SLAB, DX, DZ, getShape, inPolys } from './shapes.js';

const OFF = 512, MAXJ = 63;
export const HP = { wood: 150, brick: 300, metal: 500 };
export const keyOf = (slot, i, j, k) => (((i + OFF) * 1024 + (k + OFF)) * 64 + j) * 4 + slot;
const edgeKey = (axis, i, j, k) => (((i + OFF) * 1025 + (k + OFF)) * 66 + j) * 3 + axis; // axe 0=x 1=z 2=y

/** Arêtes de grille touchées : deux pièces partageant une arête se soutiennent. */
function edgesOf(slot, i, j, k, rot) {
  const e = edgeKey;
  if (slot === FLOOR) return [e(0, i, j, k), e(0, i, j, k + 1), e(1, i, j, k), e(1, i + 1, j, k)];
  if (slot === WALL_Z) return [e(0, i, j, k), e(0, i, j + 1, k), e(2, i, j, k), e(2, i + 1, j, k)];
  if (slot === WALL_X) return [e(1, i, j, k), e(1, i, j + 1, k), e(2, i, j, k), e(2, i, j, k + 1)];
  const out = [e(0, i, j, k), e(0, i, j, k + 1), e(1, i, j, k), e(1, i + 1, j, k)];
  if (rot !== undefined) out.push([e(1, i + 1, j + 1, k), e(0, i, j + 1, k + 1), e(1, i, j + 1, k), e(0, i, j + 1, k)][rot]);
  return out;
}

/** Un InstancedMesh par (forme, matériau) : quelques draw calls même avec des centaines de pièces. */
class Pool {
  constructor(scene, geo, mats) { this.scene = scene; this.geo = geo; this.mats = mats; this.items = []; this.alloc(32); }
  alloc(cap) {
    const old = this.mesh, m = new THREE.InstancedMesh(this.geo, this.mats, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = this.items.length; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = m.count > 0;
    if (old) { m.instanceMatrix.array.set(old.instanceMatrix.array); this.scene.remove(old); old.dispose(); }
    this.mesh = m; this.cap = cap; this.scene.add(m);
  }
  add(p) {
    if (this.items.length === this.cap) this.alloc(this.cap * 2);
    p.pool = this; p.slotIndex = this.items.push(p) - 1;
    const a = this.mesh.instanceMatrix.array, o = p.slotIndex * 16;
    a.fill(0, o, o + 16); a[o] = a[o + 5] = a[o + 10] = a[o + 15] = 1;
    a[o + 12] = p.i * T; a[o + 13] = p.j * H; a[o + 14] = p.k * T;
    this.sync();
  }
  remove(p) {
    const last = this.items.pop();
    if (last !== p) {
      this.items[p.slotIndex] = last;
      this.mesh.instanceMatrix.array.copyWithin(p.slotIndex * 16, last.slotIndex * 16, last.slotIndex * 16 + 16);
      last.slotIndex = p.slotIndex;
    }
    p.pool = null; this.sync();
  }
  sync() { this.mesh.count = this.items.length; this.mesh.visible = this.items.length > 0; this.mesh.instanceMatrix.needsUpdate = true; }
}

export class Grid {
  constructor(scene, materials) {
    this.scene = scene; this.materials = materials;
    this.pieces = new Map(); this.edges = new Map(); this.pools = new Map(); this.version = 0;
  }
  get(slot, i, j, k) { return this.pieces.get(keyOf(slot, i, j, k)); }
  inBounds(i, j, k) { return j >= 0 && j < MAXJ && Math.abs(i) < OFF - 1 && Math.abs(k) < OFF - 1; }

  supported(slot, i, j, k, rot) {
    if (j === 0) return true;
    for (const e of edgesOf(slot, i, j, k, rot)) if (this.edges.get(e)?.size) return true;
    return false;
  }
  place({ type, slot, i, j, k, state, mat = 'wood', owner = 'player', force = false }) {
    if (!this.inBounds(i, j, k) || this.get(slot, i, j, k)) return null;
    if (!force && !this.supported(slot, i, j, k, state.rot)) return null;
    const p = { type, slot, i, j, k, mat, owner, state: { ...state }, base: { ...state }, hp: HP[mat], key: keyOf(slot, i, j, k), edges: edgesOf(slot, i, j, k, state.rot) };
    this.pieces.set(p.key, p);
    for (const e of p.edges) { let s = this.edges.get(e); if (!s) this.edges.set(e, s = new Set()); s.add(p); }
    this.refresh(p);
    return p;
  }
  pool(shape, mat) {
    const key = shape.key + mat; let pool = this.pools.get(key);
    if (!pool) this.pools.set(key, pool = new Pool(this.scene, shape.geo, this.materials.get(mat)));
    return pool;
  }
  refresh(p) {
    p.pool?.remove(p);
    p.shape = getShape(p.slot, p.type, p.state);
    p.full = getShape(p.slot, p.type, p.base);
    if (!p.hidden) this.pool(p.shape, p.mat).add(p);
    this.version++;
  }
  setHidden(p, hidden) { if (!!p.hidden !== hidden) { p.hidden = hidden; if (this.pieces.get(p.key) === p) this.refresh(p); } }
  setState(p, state) {
    if (p.type === 'stair' && state.rot !== undefined) { // le bord haut change de côté
      for (const e of p.edges) this.edges.get(e)?.delete(p);
      p.edges = edgesOf(p.slot, p.i, p.j, p.k, state.rot);
      for (const e of p.edges) { let s = this.edges.get(e); if (!s) this.edges.set(e, s = new Set()); s.add(p); }
    }
    p.state = { ...state }; this.refresh(p);
  }
  isEdited(p) { return p.shape !== p.full; }

  unlink(p) {
    this.pieces.delete(p.key); p.pool?.remove(p); p.dead = true;
    for (const e of p.edges) this.edges.get(e)?.delete(p);
    this.version++;
  }
  /** Détruit une pièce puis fait tomber tout ce qui n'est plus relié au sol. */
  destroy(p) {
    const near = new Set(); for (const e of p.edges) this.edges.get(e)?.forEach(q => q !== p && near.add(q));
    this.unlink(p); const fallen = [p], safe = new Set();
    for (const start of near) {
      if (start.dead || safe.has(start)) continue;
      const seen = new Set([start]), stack = [start]; let grounded = false;
      while (stack.length) {
        const q = stack.pop();
        if (q.j === 0 || safe.has(q)) { grounded = true; break; }
        for (const e of q.edges) this.edges.get(e)?.forEach(r => { if (!seen.has(r)) { seen.add(r); stack.push(r); } });
      }
      if (grounded) seen.forEach(q => safe.add(q)); else seen.forEach(q => { this.unlink(q); fallen.push(q); });
    }
    return fallen;
  }
  clear() {
    for (const p of this.pieces.values()) { p.dead = true; p.pool = null; }
    this.pieces.clear(); this.edges.clear();
    for (const pool of this.pools.values()) { pool.items.length = 0; pool.sync(); }
    this.version++;
  }
  /** Pièces dont la cellule peut toucher la boîte donnée. */
  forEachNear(x0, y0, z0, x1, y1, z1, fn) {
    const i0 = Math.floor((x0 - .2) / T), i1 = Math.floor((x1 + .2) / T), k0 = Math.floor((z0 - .2) / T), k1 = Math.floor((z1 + .2) / T);
    const j0 = Math.max(0, Math.floor((y0 - .3) / H)), j1 = Math.floor((y1 + .3) / H);
    for (let i = i0; i <= i1; i++) for (let k = k0; k <= k1; k++) for (let j = j0; j <= j1; j++) for (let s = 0; s < 4; s++) {
      const p = this.pieces.get(keyOf(s, i, j, k)); if (p) fn(p);
    }
  }

  /** full=true : teste la forme non éditée (permet de viser un mur à travers son trou). */
  hitPiece(p, o, d, full) {
    const s = full ? p.full : p.shape, ox = o.x - p.i * T, oy = o.y - p.j * H, oz = o.z - p.k * T;
    if (s.polys) {
      const X = p.slot === WALL_X, Z = p.slot === WALL_Z, a = X ? ox : Z ? oz : oy, da = X ? d.x : Z ? d.z : d.y;
      if (Math.abs(da) < 1e-7) return Infinity;
      const half = (p.type === 'wall' ? WALL_T : SLAB) / 2;
      let t = ((a > 0 ? half : -half) - a) / da; if (t < 0) t = -a / da; if (t < 0) return Infinity;
      const x = ox + d.x * t, y = oy + d.y * t, z = oz + d.z * t;
      return inPolys(s.polys, X ? z : x, X || Z ? y : z) ? t : Infinity;
    }
    let best = Infinity; for (const tr of s.tris) best = Math.min(best, rayTri(ox, oy, oz, d, tr)); return best;
  }
  /** Parcours de grille (DDA) : coût proportionnel à la distance, pas au nombre de pièces. */
  raycast(o, d, max = 200, { full = false, filter = null } = {}) {
    let i = Math.floor(o.x / T), j = Math.floor(o.y / H), k = Math.floor(o.z / T);
    const si = d.x > 0 ? 1 : -1, sj = d.y > 0 ? 1 : -1, sk = d.z > 0 ? 1 : -1;
    const nx = Math.abs(T / d.x), ny = Math.abs(H / d.y), nz = Math.abs(T / d.z);
    let tx = d.x ? ((i + (si > 0)) * T - o.x) / d.x : Infinity, ty = d.y ? ((j + (sj > 0)) * H - o.y) / d.y : Infinity, tz = d.z ? ((k + (sk > 0)) * T - o.z) / d.z : Infinity;
    let best = max, piece = null;
    const test = (s, a, b, c) => {
      const p = this.pieces.get(keyOf(s, a, b, c)); if (!p || (filter && !filter(p))) return;
      const t = this.hitPiece(p, o, d, full); if (t < best) { best = t; piece = p; }
    };
    for (let n = 0; n < 400; n++) {
      if (j >= -1 && j <= MAXJ) {
        const jj = Math.max(0, j);
        test(FLOOR, i, jj, k); test(FLOOR, i, jj + 1, k); test(CENTER, i, jj, k); if (jj) test(CENTER, i, jj - 1, k);
        test(WALL_Z, i, jj, k); test(WALL_Z, i, jj, k + 1); test(WALL_X, i, jj, k); test(WALL_X, i + 1, jj, k);
      }
      const t = Math.min(tx, ty, tz); if (t > best + .2) break;
      if (t === tx) { i += si; tx += nx; } else if (t === ty) { j += sj; ty += ny; } else { k += sk; tz += nz; }
      if (j < -1) break;
    }
    if (!full && d.y < 0) { const t = -o.y / d.y; if (t >= 0 && t < best) return { t, piece: null, ground: true }; }
    return piece ? { t: best, piece } : null;
  }
  /** Hauteur de la pièce centrale (escalier/cône) en un point monde, ou null. */
  centerHeight(i, j, k, x, z) {
    const p = j >= 0 && this.get(CENTER, i, j, k); if (!p) return null;
    const lx = Math.min(T, Math.max(0, x - i * T)), lz = Math.min(T, Math.max(0, z - k * T)); let h = null;
    for (const s of p.shape.surfs) if (lx >= s.x0 && lx <= s.x1 && lz >= s.z0 && lz <= s.z1) h = Math.max(h ?? -1, s.h(lx, lz));
    return h === null ? null : j * H + h;
  }
}
function rayTri(ox, oy, oz, d, [a, b, c]) {
  const e1x = b[0] - a[0], e1y = b[1] - a[1], e1z = b[2] - a[2], e2x = c[0] - a[0], e2y = c[1] - a[1], e2z = c[2] - a[2];
  const px = d.y * e2z - d.z * e2y, py = d.z * e2x - d.x * e2z, pz = d.x * e2y - d.y * e2x, det = e1x * px + e1y * py + e1z * pz;
  if (Math.abs(det) < 1e-9) return Infinity;
  const tx = ox - a[0], ty = oy - a[1], tz = oz - a[2], u = (tx * px + ty * py + tz * pz) / det; if (u < -1e-5 || u > 1.00001) return Infinity;
  const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d.x * qx + d.y * qy + d.z * qz) / det;
  if (v < -1e-5 || u + v > 1.00001) return Infinity;
  const t = (e2x * qx + e2y * qy + e2z * qz) / det; return t > 0 ? t : Infinity;
}
export { DX, DZ };

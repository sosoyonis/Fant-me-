import * as THREE from 'three';
import { Physics, type BoxOpts } from '../core/physics';
import { Materials, matDef, type MatName } from './materials';
import { clamp, smooth } from '../core/util';
import { carve } from './coplanar';

interface Buf { p: number[]; n: number[]; u: number[]; s: number[]; i: number[]; e: number[] }
export interface PartOpts {
  ry?: number; rx?: number; rz?: number; bevel?: number; tess?: number; col?: boolean | string; tint?: number; grime?: number;
  /** Hauteur de base pour la saleté montante (murs). */
  base?: number; seg?: number; r2?: number; axis?: 'x' | 'y' | 'z'; open?: boolean; vgrain?: boolean; shadow?: boolean; uv?: number;
}
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _n3 = new THREE.Matrix3();

/**
 * Accumulateur de géométrie statique : tout ce qui partage un matériau est fusionné (peu de draw calls).
 * Les dimensions sont en mètres, y = bas de la pièce. Les UV sont exprimées en mètres : aucune texture étirée.
 */
export class Batch {
  private bufs = new Map<MatName, Buf>();
  private stack: THREE.Matrix4[] = [new THREE.Matrix4()];
  private noShadow = new Set<MatName>(); private vol: number[] = [];
  base = 0; tintSeed = 1;
  constructor(public phys: Physics | null) {}
  get m() { return this.stack[this.stack.length - 1]; }
  at(x: number, y: number, z: number, ry: number, f: () => void, rx = 0, rz = 0) {
    const m = new THREE.Matrix4().compose(_v.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), _s.set(1, 1, 1));
    this.stack.push(this.m.clone().multiply(m)); f(); this.stack.pop();
  }
  world(x: number, y: number, z: number) { return new THREE.Vector3(x, y, z).applyMatrix4(this.m); }
  yaw() { const e = this.m.elements; return Math.atan2(-e[2], e[0]); }
  private rnd() { this.tintSeed = (this.tintSeed * 16807) % 2147483647; return this.tintSeed / 2147483647; }
  private buf(mat: MatName) { let b = this.bufs.get(mat); if (!b) this.bufs.set(mat, (b = { p: [], n: [], u: [], s: [], i: [], e: [] })); return b; }

  /** Collision dans le repère courant. */
  col(x: number, y: number, z: number, w: number, h: number, d: number, o: BoxOpts = {}) {
    const c = this.world(x, y + h / 2, z);
    return this.phys?.addBox(c.x, c.y, c.z, w, h, d, { ...o, ry: (o.ry ?? 0) + this.yaw() }) ?? null;
  }

  /** Ajoute une géométrie quelconque (UV déjà en mètres). */
  add(mat: MatName, g: THREE.BufferGeometry, local?: THREE.Matrix4, o: PartOpts = {}) {
    const b = this.buf(mat), d = matDef(mat); if (o.shadow === false) this.noShadow.add(mat);
    const M = _m.copy(this.m); if (local) M.multiply(local);
    const N = _n3.getNormalMatrix(M), P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv;
    const off = b.p.length / 3, tint = o.tint ?? this.rnd(), k = (o.uv ?? 1) / d.size, uo = this.rnd() * 7, vo = this.rnd() * 7;
    for (let i = 0; i < P.count; i++) {
      _v.fromBufferAttribute(P, i).applyMatrix4(M); b.p.push(_v.x, _v.y, _v.z); const wy = _v.y;
      _v.fromBufferAttribute(Nn, i).applyMatrix3(N).normalize(); b.n.push(_v.x, _v.y, _v.z);
      b.u.push(U ? U.getX(i) * k + (o.uv ? 0 : uo) : 0, U ? U.getY(i) * k + (o.uv ? 0 : vo) : 0);
      const gr = o.base !== undefined ? 1 - smooth(-0.05, 1.05, wy - o.base) : o.grime ?? 0.12;
      b.s.push(tint, gr, 1, 1);
    }
    const I = g.index; const cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i++) b.i.push((I ? I.getX(i) : i) + off);
    g.computeBoundingBox(); const bb = g.boundingBox!, e = this.vol.push((bb.max.x - bb.min.x + 1e-3) * (bb.max.y - bb.min.y + 1e-3) * (bb.max.z - bb.min.z + 1e-3)) - 1; for (let i = 0; i < cnt; i += 3) b.e.push(e);
    return this;
  }

  box(mat: MatName, x: number, y: number, z: number, w: number, h: number, d: number, o: PartOpts = {}) {
    const g = boxGeo(w, h, d, o.bevel ?? Math.min(0.006, w * 0.2, h * 0.2, d * 0.2), o.tess ?? 0, matDef(mat).grain ? (o.vgrain ? 'v' : 'auto') : '');
    const L = new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    this.add(mat, g, L, o);
    if (o.col) this.col(x, y, z, w, h, d, { ry: o.ry, surface: typeof o.col === 'string' ? o.col : 'wood' });
    return this;
  }
  cyl(mat: MatName, x: number, y: number, z: number, r: number, h: number, o: PartOpts = {}) {
    const seg = o.seg ?? (r > 0.15 ? 20 : r > 0.04 ? 12 : 8), r2 = o.r2 ?? r;
    const g = new THREE.CylinderGeometry(r2, r, h, seg, 1, !!o.open); scaleUv(g, Math.PI * 2 * r, h); { const gn = g.attributes.normal, gp = g.attributes.position, gu = g.attributes.uv; for (let i = 0; i < gu.count; i++) if (Math.abs(gn.getY(i)) > 0.98) gu.setXY(i, gp.getX(i) + r, gp.getZ(i) + r); }
    const L = new THREE.Matrix4(); const e = new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ');
    if (o.axis === 'x') e.z += Math.PI / 2; else if (o.axis === 'z') e.x += Math.PI / 2;
    L.compose(new THREE.Vector3(x, o.axis && o.axis !== 'y' ? y : y + h / 2, z), new THREE.Quaternion().setFromEuler(e), new THREE.Vector3(1, 1, 1));
    this.add(mat, g, L, o); if (o.col) this.col(x, y, z, r * 1.8, h, r * 1.8, { surface: typeof o.col === 'string' ? o.col : 'wood' });
    return this;
  }
  /** Solide de révolution, profil [rayon, hauteur]… */
  lathe(mat: MatName, x: number, y: number, z: number, prof: [number, number][], o: PartOpts = {}) {
    const g = new THREE.LatheGeometry(prof.map((p) => new THREE.Vector2(Math.max(p[0], 1e-4), p[1])), o.seg ?? 20);
    const rm = Math.max(...prof.map((p) => p[0])), hh = Math.abs(prof[prof.length - 1][1] - prof[0][1]) + rm; scaleUv(g, Math.PI * 2 * rm, hh);
    const L = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0)), new THREE.Vector3(1, 1, 1));
    return this.add(mat, g, L, o);
  }
  sphere(mat: MatName, x: number, y: number, z: number, r: number, o: PartOpts & { sy?: number; sx?: number; sz?: number } = {}) {
    const g = new THREE.SphereGeometry(r, o.seg ?? 16, Math.ceil((o.seg ?? 16) * 0.7)); scaleUv(g, Math.PI * 2 * r, Math.PI * r); g.scale(o.sx ?? 1, o.sy ?? 1, o.sz ?? 1); g.computeVertexNormals();
    return this.add(mat, g, new THREE.Matrix4().makeTranslation(x, y, z), o);
  }
  tube(mat: MatName, pts: [number, number, number][], r: number, o: PartOpts & { closed?: boolean } = {}) {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), !!o.closed, 'catmullrom', 0.35); const L = c.getLength();
    const g = new THREE.TubeGeometry(c, Math.max(4, Math.min(80, Math.ceil(L / Math.max(0.05, r * 3)))), r, o.seg ?? 8, !!o.closed); scaleUv(g, L, Math.PI * 2 * r);
    return this.add(mat, g, undefined, o);
  }
  /** Coussin / tissu rembourré : boîte arrondie gonflée. */
  cushion(mat: MatName, x: number, y: number, z: number, w: number, h: number, d: number, o: PartOpts = {}) {
    const g = new THREE.BoxGeometry(w, h, d, 8, 4, 8), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < P.count; i++) {
      const X = P.getX(i) / (w / 2), Y = P.getY(i) / (h / 2), Z = P.getZ(i) / (d / 2); const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i));
      U.setXY(i, nx > 0.5 ? P.getZ(i) : P.getX(i), ny > 0.5 ? P.getZ(i) : P.getY(i));
      const e = (1 - X ** 4) * (1 - Z ** 4); const k = 0.62 + 0.38 * Math.sqrt(Math.max(0, e)); const wob = 1 + 0.03 * Math.sin(X * 7 + Z * 5 + x * 9);
      P.setXYZ(i, (X * (1 - 0.05 * Y * Y) * w) / 2, ((Y * h) / 2) * k * wob, (Z * (1 - 0.05 * Y * Y) * d) / 2);
    }
    const wld = weldNormals(g);
    const L = new THREE.Matrix4().compose(new THREE.Vector3(x, y + h / 2, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx ?? 0, o.ry ?? 0, o.rz ?? 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
    return this.add(mat, wld, L, o);
  }
  /** Drap / rideau plissé : surface paramétrique f(u,v). */
  sheet(mat: MatName, nu: number, nv: number, f: (u: number, v: number) => [number, number, number], o: PartOpts & { w?: number; h?: number } = {}) {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv), P = g.attributes.position; scaleUv(g, o.w ?? 1, o.h ?? 1);
    for (let i = 0; i < P.count; i++) P.setXYZ(i, ...f(P.getX(i) + 0.5, P.getY(i) + 0.5));
    g.computeVertexNormals(); return this.add(mat, g, undefined, o);
  }

  /** Cuit l'occlusion ambiante et la visibilité du ciel par lancer de rayons, puis crée les maillages. */
  build(mats: Materials, parent: THREE.Object3D, o: { bake?: boolean; sky?: number; ao?: number; name?: string } = {}) {
    const out: THREE.Mesh[] = []; carve([...this.bufs].filter(([m]) => !matDef(m).glass).map(([, b]) => b), this.vol); this.vol = [];
    for (const [mat, b] of this.bufs) {
      if (import.meta.env.DEV) { const k = b.p.findIndex((v) => Number.isNaN(v)); if (k >= 0) console.warn('NaN', o.name, mat, k); }
      if (o.bake !== false && this.phys) bakeAo(this.phys, b); else for (let i = 0; i < b.s.length; i += 4) { b.s[i + 2] = o.ao ?? 1; b.s[i + 3] = o.sky ?? 1; }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2));
      const sf = new Uint8Array(b.s.length); for (let i = 0; i < sf.length; i++) sf[i] = clamp(b.s[i]) * 255;
      g.setAttribute('aSurf', new THREE.BufferAttribute(sf, 4, true));
      g.setIndex(b.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(b.i, 1) : new THREE.Uint16BufferAttribute(b.i, 1));
      const me = new THREE.Mesh(g, mats.get(mat)); me.name = (o.name ?? '') + ':' + mat; const gl = matDef(mat).glass;
      me.castShadow = !gl && !this.noShadow.has(mat); me.receiveShadow = !gl; me.matrixAutoUpdate = false; if (gl) me.renderOrder = 5;
      parent.add(me); out.push(me);
    }
    this.bufs.clear(); return out;
  }
}

const hemi = (n: number) => { const l: [number, number, number][] = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.39996, y = 0.12 + 0.88 * t, r = Math.sqrt(1 - y * y); l.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return l; };
/** Les plafonds, grands et lisses, montrent le bruit : quatre fois plus de rayons. */
const HEMI = hemi(14), FINE = hemi(64);
const aoCache = new Map<string, [number, number]>();
/** 14 rayons par sommet : portée courte → AO, portée longue → fraction de ciel visible (éclaire l'intérieur près des fenêtres). */
export function bakeAo(ph: Physics, b: { p: number[]; n: number[]; s: number[]; i?: number[] }) {
  aoCache.clear(); const opt = { dynamic: false } as const;
  // Direction du centre des triangles voisins : un sommet noyé dans un autre mur est mesuré juste à côté, sinon l'angle s'illumine.
  const c = new Float32Array(b.p.length), m = new Uint16Array(b.p.length / 3); const ix = b.i ?? []; for (let k = 0; k < ix.length; k += 3) for (const v of [ix[k], ix[k + 1], ix[k + 2]]) { m[v] += 3; for (const w of [ix[k], ix[k + 1], ix[k + 2]]) for (let a = 0; a < 3; a++) c[v * 3 + a] += b.p[w * 3 + a]; }
  for (let v = 0; v < b.p.length / 3; v++) {
    const nx = b.n[v * 3], ny = b.n[v * 3 + 1], nz = b.n[v * 3 + 2]; let px = b.p[v * 3] + nx * 0.03, py = b.p[v * 3 + 1] + ny * 0.03, pz = b.p[v * 3 + 2] + nz * 0.03;
    if (m[v] && ph.inside(px, py, pz)) { const ex = c[v * 3] / m[v] - b.p[v * 3], ey = c[v * 3 + 1] / m[v] - b.p[v * 3 + 1], ez = c[v * 3 + 2] / m[v] - b.p[v * 3 + 2], l = Math.hypot(ex, ey, ez) || 1; for (const d of [0.07, 0.14, 0.24, 0.36]) if (d < l * 1.6 && !ph.inside(px + (ex / l) * d, py + (ey / l) * d, pz + (ez / l) * d)) { px += (ex / l) * (d + 0.02); py += (ey / l) * (d + 0.02); pz += (ez / l) * (d + 0.02); break; } }
    const k = `${Math.round(px * 7)},${Math.round(py * 7)},${Math.round(pz * 7)},${Math.round(nx)},${Math.round(ny)},${Math.round(nz)}`;
    let r = aoCache.get(k);
    if (!r) {
      let ao = 0, sky = 0, w = 0, sw = 0; const ax = Math.abs(ny) < 0.9 ? 0 : 1, ay = ax ? 0 : 1;
      let tx = ay * nz, ty = ax * -nz, tz = ax * ny - ay * nx; const tl = Math.hypot(tx, ty, tz) || 1; tx /= tl; ty /= tl; tz /= tl;
      const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx;
      for (const h of ny < -0.9 ? FINE : HEMI) {
        const dx = tx * h[0] + nx * h[1] + bx * h[2], dy = ty * h[0] + ny * h[1] + by * h[2], dz = tz * h[0] + nz * h[1] + bz * h[2];
        const hit = ph.raycast(px, py, pz, dx, dy, dz, 22, opt), t = hit ? hit.t : 99; w += h[1]; ao += h[1] * clamp(t / 0.95); 
        const up = dy > -0.05 ? 1 : 0.35; sw += up; if (!hit) sky += up * (dy > -0.05 ? 1 : 0.6);
      }
      aoCache.set(k, (r = [0.22 + 0.78 * Math.pow(ao / w, 1.1), Math.pow(sky / sw, 0.85)]));
    }
    b.s[v * 4 + 2] = r[0]; b.s[v * 4 + 3] = r[1];
  }
}

export function scaleUv(g: THREE.BufferGeometry, a: number, b: number) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * a, u.getY(i) * b); return g; }

/** Lisse les normales entre sommets confondus. */
export function weldNormals(g: THREE.BufferGeometry) {
  g.computeVertexNormals(); const P = g.attributes.position, N = g.attributes.normal, m = new Map<string, THREE.Vector3>();
  const K = (i: number) => `${Math.round(P.getX(i) * 2e3)},${Math.round(P.getY(i) * 2e3)},${Math.round(P.getZ(i) * 2e3)}`;
  for (let i = 0; i < P.count; i++) { const k = K(i), v = m.get(k); if (v) v.add(_v.fromBufferAttribute(N, i)); else m.set(k, new THREE.Vector3().fromBufferAttribute(N, i)); }
  for (let i = 0; i < P.count; i++) { const v = m.get(K(i))!; const l = v.length() || 1; N.setXYZ(i, v.x / l, v.y / l, v.z / l); }
  return g;
}

/** Boîte chanfreinée (les arêtes accrochent la lumière) ou subdivisée (pour l'AO par sommet), UV en mètres, fil du bois orienté. */
export function boxGeo(w: number, h: number, d: number, bevel: number, tess: number, grain: '' | 'auto' | 'v') {
  const p: number[] = [], n: number[] = [], u: number[] = [], ix: number[] = [], H = [w / 2, h / 2, d / 2], b = tess ? 0 : bevel; const long = grain === 'v' ? 1 : w >= h && w >= d ? 0 : h >= d ? 1 : 2;
  const corner: Record<string, number> = {};
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const a = (ax + 1) % 3, c = (ax + 2) % 3, na = tess ? Math.max(1, Math.round((H[a] * 2) / tess)) : 1, nc = tess ? Math.max(1, Math.round((H[c] * 2) / tess)) : 1, o = p.length / 3;
    for (let j = 0; j <= nc; j++) for (let i = 0; i <= na; i++) {
      const q = [0, 0, 0]; q[ax] = sg * H[ax]; q[a] = -(H[a] - b) + ((H[a] - b) * 2 * i) / na; q[c] = -(H[c] - b) + ((H[c] - b) * 2 * j) / nc; p.push(q[0], q[1], q[2]);
      n.push(ax === 0 ? sg : 0, ax === 1 ? sg : 0, ax === 2 ? sg : 0);
      let ua: number, ub: number;
      if (grain && long !== ax) { ua = q[long]; ub = q[3 - ax - long]; } else if (grain) { ua = q[a]; ub = q[c]; } else if (ax === 1) { ua = q[0]; ub = q[2]; } else { ua = ax === 0 ? q[2] : q[0]; ub = q[1]; }
      u.push(ua, ub); if (!tess) corner[`${ax}${sg}${i}${j}`] = p.length / 3 - 1;
    }
    for (let j = 0; j < nc; j++) for (let i = 0; i < na; i++) { const q = o + j * (na + 1) + i, r = q + na + 1; if (sg > 0) ix.push(q, q + 1, r + 1, q, r + 1, r); else ix.push(q, r + 1, q + 1, q, r, r + 1); }
  }
  if (!tess && b > 0) {
    // indice du sommet de la face `ax,sg` au coin de signes s
    const V = (ax: number, s: number[]) => corner[`${ax}${s[ax]}${s[(ax + 1) % 3] > 0 ? 1 : 0}${s[(ax + 2) % 3] > 0 ? 1 : 0}`];
    const tri = (i: number, j: number, k: number, s: number[]) => {
      const A = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], B = [p[j * 3], p[j * 3 + 1], p[j * 3 + 2]], C = [p[k * 3], p[k * 3 + 1], p[k * 3 + 2]];
      const e = B.map((v, q) => v - A[q]), f = C.map((v, q) => v - A[q]); const dt = (e[1] * f[2] - e[2] * f[1]) * s[0] + (e[2] * f[0] - e[0] * f[2]) * s[1] + (e[0] * f[1] - e[1] * f[0]) * s[2]; if (dt > 0) ix.push(i, j, k); else ix.push(i, k, j);
    };
    for (let e = 0; e < 3; e++) { const a = (e + 1) % 3, c = (e + 2) % 3; for (const sa of [-1, 1]) for (const sc of [-1, 1]) { const s0 = [0, 0, 0], s1 = [0, 0, 0]; s0[e] = -1; s1[e] = 1; s0[a] = s1[a] = sa; s0[c] = s1[c] = sc; const o = [0, 0, 0]; o[a] = sa; o[c] = sc; tri(V(a, s0), V(a, s1), V(c, s1), o); tri(V(a, s0), V(c, s1), V(c, s0), o); } }
    for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) { const s = [x, y, z]; tri(V(0, s), V(1, s), V(2, s), s); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
}

/** Objet mobile (porte, clé, tiroir) : maillages fusionnés par matériau dans un Group. */
export function group(mats: Materials, f: (b: Batch) => void, o: { sky?: number; ao?: number; name?: string } = {}) {
  const g = new THREE.Group(), b = new Batch(null); b.tintSeed = 77; f(b); b.build(mats, g, { bake: false, sky: o.sky ?? 0.12, ao: o.ao ?? 0.85, name: o.name });
  g.name = o.name ?? ''; return g;
}
/** Ajoute l'attribut de surface constant à une géométrie three standard. */
export function withSurf(g: THREE.BufferGeometry, tint = 0.5, grime = 0.1, ao = 1, sky = 1) {
  const n = g.attributes.position.count, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = tint * 255; a[i * 4 + 1] = grime * 255; a[i * 4 + 2] = ao * 255; a[i * 4 + 3] = sky * 255; }
  g.setAttribute('aSurf', new THREE.BufferAttribute(a, 4, true)); return g;
}

/**
 * Physique dédiée à un personnage : boîtes orientées (yaw) + champ de hauteur, indexées dans une grille.
 * Suffisante et déterministe pour un jeu à la première personne : glissement le long des murs,
 * marches, gravité, lancers de rayons (interactions, occlusion sonore, cuisson de l'AO, vision de l'entité).
 */
export interface Box {
  id: number; cx: number; cy: number; cz: number; hx: number; hy: number; hz: number; c: number; s: number;
  surface: string; glass: boolean; enabled: boolean; dynamic: boolean; tag?: string; stamp: number; cells: number[];
}
export interface BoxOpts { ry?: number; surface?: string; glass?: boolean; dynamic?: boolean; tag?: string }
export interface Hit { t: number; box: Box | null; x: number; y: number; z: number }
const CELL = 2, OFF = 4096;
const key = (x: number, z: number) => (Math.floor(x / CELL) + OFF) * 8192 + Math.floor(z / CELL) + OFF;

export class Physics {
  boxes: Box[] = [];
  private grid = new Map<number, Box[]>();
  private stamp = 1;
  private nid = 1;
  height: (x: number, z: number) => number = () => 0;
  groundSurface: (x: number, z: number) => string = () => 'grass';

  addBox(cx: number, cy: number, cz: number, w: number, h: number, d: number, o: BoxOpts = {}): Box {
    const ry = o.ry ?? 0;
    const b: Box = { id: this.nid++, cx, cy, cz, hx: w / 2, hy: h / 2, hz: d / 2, c: Math.cos(ry), s: Math.sin(ry), surface: o.surface ?? 'wood', glass: !!o.glass, enabled: true, dynamic: !!o.dynamic, tag: o.tag, stamp: 0, cells: [] };
    this.boxes.push(b); this.insert(b);
    return b;
  }
  private insert(b: Box) {
    const ex = Math.abs(b.c) * b.hx + Math.abs(b.s) * b.hz, ez = Math.abs(b.s) * b.hx + Math.abs(b.c) * b.hz;
    for (let x = Math.floor((b.cx - ex) / CELL); x <= Math.floor((b.cx + ex) / CELL); x++)
      for (let z = Math.floor((b.cz - ez) / CELL); z <= Math.floor((b.cz + ez) / CELL); z++) {
        const k = (x + OFF) * 8192 + z + OFF;
        let l = this.grid.get(k); if (!l) this.grid.set(k, (l = []));
        l.push(b); b.cells.push(k);
      }
  }
  /** Déplace une boîte dynamique (porte, objet). */
  moveBox(b: Box, cx: number, cy: number, cz: number, ry: number) {
    for (const k of b.cells) { const l = this.grid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } }
    b.cells.length = 0; b.cx = cx; b.cy = cy; b.cz = cz; b.c = Math.cos(ry); b.s = Math.sin(ry);
    this.insert(b);
  }
  remove(b: Box) {
    for (const k of b.cells) { const l = this.grid.get(k); if (l) { const i = l.indexOf(b); if (i >= 0) l.splice(i, 1); } }
    b.cells.length = 0; const i = this.boxes.indexOf(b); if (i >= 0) this.boxes.splice(i, 1);
  }
  private near(x: number, z: number, r: number, out: Box[]) {
    out.length = 0; const st = ++this.stamp;
    for (let a = Math.floor((x - r) / CELL); a <= Math.floor((x + r) / CELL); a++)
      for (let c = Math.floor((z - r) / CELL); c <= Math.floor((z + r) / CELL); c++) {
        const l = this.grid.get((a + OFF) * 8192 + c + OFF);
        if (l) for (const b of l) if (b.stamp !== st && b.enabled) { b.stamp = st; out.push(b); }
      }
    return out;
  }
  private tmp: Box[] = [];
  /** Distance horizontale signée cylindre/boîte ; <0 = pénétration. Renvoie la normale de sortie. */
  private static pen(b: Box, x: number, z: number, r: number, out: { x: number; z: number; d: number }) {
    const dx = x - b.cx, dz = z - b.cz;
    const lx = b.c * dx - b.s * dz, lz = b.s * dx + b.c * dz;
    const qx = Math.max(-b.hx, Math.min(b.hx, lx)), qz = Math.max(-b.hz, Math.min(b.hz, lz));
    let nx = lx - qx, nz = lz - qz; const d2 = nx * nx + nz * nz;
    if (d2 > r * r) return false;
    if (d2 > 1e-10) { const d = Math.sqrt(d2); nx /= d; nz /= d; out.d = r - d; }
    else {
      const px = b.hx - Math.abs(lx), pz = b.hz - Math.abs(lz);
      if (px < pz) { nx = lx < 0 ? -1 : 1; nz = 0; out.d = px + r; } else { nx = 0; nz = lz < 0 ? -1 : 1; out.d = pz + r; }
    }
    out.x = b.c * nx + b.s * nz; out.z = -b.s * nx + b.c * nz;
    return true;
  }
  private pn = { x: 0, z: 0, d: 0 };
  /** Hauteur du sol sous un cylindre, en ne comptant que ce qui est accessible par une marche. */
  ground(x: number, z: number, feet: number, r = 0.16, step = 0.36): { y: number; surface: string } {
    let y = this.height(x, z), surface = ''; if (y > feet + step + 0.6) y = -1e3;
    for (const b of this.near(x, z, r, this.tmp)) {
      if (b.glass) continue;
      const top = b.cy + b.hy;
      if (top <= feet + step && top > y && Physics.pen(b, x, z, r, this.pn)) { y = top; surface = b.surface; }
    }
    return { y, surface: surface || this.groundSurface(x, z) };
  }
  /** Le cylindre est-il libre d'obstacles à cette position ? */
  free(x: number, z: number, feet: number, r: number, h: number, step = 0.36, ignoreDynamic = false) {
    for (const b of this.near(x, z, r, this.tmp)) {
      if (ignoreDynamic && b.dynamic) continue;
      if (b.cy + b.hy > feet + step && b.cy - b.hy < feet + h && Physics.pen(b, x, z, r, this.pn)) return false;
    }
    return true;
  }
  /** Déplace un cylindre avec glissement ; modifie p. */
  slide(p: { x: number; y: number; z: number }, dx: number, dz: number, r: number, h: number, step = 0.36) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / (r * 0.5)));
    for (let i = 0; i < n; i++) {
      p.x += dx / n; p.z += dz / n;
      for (let it = 0; it < 4; it++) {
        let moved = false;
        for (const b of this.near(p.x, p.z, r, this.tmp)) {
          if (b.cy + b.hy <= p.y + step || b.cy - b.hy >= p.y + h) continue;
          if (Physics.pen(b, p.x, p.z, r, this.pn) && this.pn.d > 1e-5) { p.x += this.pn.x * this.pn.d; p.z += this.pn.z * this.pn.d; moved = true; }
        }
        if (!moved) break;
      }
    }
  }
  /** Point pris dans un volume fixe et opaque ? */
  inside(x: number, y: number, z: number) {
    const l = this.grid.get(key(x, z)); if (l) for (const b of l) { if (!b.enabled || b.dynamic || b.glass || Math.abs(y - b.cy) >= b.hy) continue; const px = x - b.cx, pz = z - b.cz; if (Math.abs(b.c * px - b.s * pz) < b.hx && Math.abs(b.s * px + b.c * pz) < b.hz) return true; } return false;
  }
  /** Lancer de rayon. ignoreGlass pour la lumière et la vue ; ignoreInside évite l'auto-occlusion. */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number, o: { glass?: boolean; dynamic?: boolean; terrain?: boolean; ignore?: Box; tagSkip?: string; tagOnly?: string } = {}): Hit | null {
    let best = max, hit: Box | null = null, found = false; const st = ++this.stamp;
    let cx = Math.floor(ox / CELL), cz = Math.floor(oz / CELL);
    const sx = Math.sign(dx), sz = Math.sign(dz);
    const tdx = dx ? CELL / Math.abs(dx) : Infinity, tdz = dz ? CELL / Math.abs(dz) : Infinity;
    let tx = dx ? ((sx > 0 ? cx + 1 : cx) * CELL - ox) / dx : Infinity, tz = dz ? ((sz > 0 ? cz + 1 : cz) * CELL - oz) / dz : Infinity;
    for (let g = 0; g < 400; g++) {
      const l = this.grid.get((cx + OFF) * 8192 + cz + OFF);
      if (l) for (const b of l) {
        if (b.stamp === st || !b.enabled || b === o.ignore) continue; b.stamp = st;
        if ((b.glass && !o.glass) || (b.dynamic && o.dynamic === false) || (o.tagSkip && b.tag === o.tagSkip) || (o.tagOnly && b.tag !== o.tagOnly && b.tag !== 'door')) continue;
        const px = ox - b.cx, pz = oz - b.cz;
        const lx = b.c * px - b.s * pz, lz = b.s * px + b.c * pz, ly = oy - b.cy, vx = b.c * dx - b.s * dz, vz = b.s * dx + b.c * dz;
        let t0 = 0, t1 = best;
        if (Math.abs(lx) < b.hx && Math.abs(ly) < b.hy && Math.abs(lz) < b.hz) continue; // origine à l'intérieur
        if (dy > -1e-9 && dy < 1e-9) { if (ly > b.hy || ly < -b.hy) continue; } else { const q = 1 / dy, a = (-b.hy - ly) * q, c = (b.hy - ly) * q; if (a < c) { if (a > t0) t0 = a; if (c < t1) t1 = c; } else { if (c > t0) t0 = c; if (a < t1) t1 = a; } if (t0 > t1) continue; }
        if (vx > -1e-9 && vx < 1e-9) { if (lx > b.hx || lx < -b.hx) continue; } else { const q = 1 / vx, a = (-b.hx - lx) * q, c = (b.hx - lx) * q; if (a < c) { if (a > t0) t0 = a; if (c < t1) t1 = c; } else { if (c > t0) t0 = c; if (a < t1) t1 = a; } if (t0 > t1) continue; }
        if (vz > -1e-9 && vz < 1e-9) { if (lz > b.hz || lz < -b.hz) continue; } else { const q = 1 / vz, a = (-b.hz - lz) * q, c = (b.hz - lz) * q; if (a < c) { if (a > t0) t0 = a; if (c < t1) t1 = c; } else { if (c > t0) t0 = c; if (a < t1) t1 = a; } if (t0 > t1) continue; }
        if (t0 < best) { best = t0; hit = b; found = true; }
      }
      const t = Math.min(tx, tz); if (t > best) break;
      if (tx < tz) { cx += sx; tx += tdx; } else { cz += sz; tz += tdz; }
    }
    if (o.terrain) {
      const N = 24; let pt = 0;
      for (let i = 1; i <= N; i++) { const t = (best * i) / N; if (oy + dy * t < this.height(ox + dx * t, oz + dz * t)) { best = (pt + t) / 2; hit = null; found = true; break; } pt = t; }
    }
    return found ? { t: best, box: hit, x: ox + dx * best, y: oy + dy * best, z: oz + dz * best } : null;
  }
  /** Ligne dégagée entre deux points ? */
  clear(ax: number, ay: number, az: number, bx: number, by: number, bz: number, o: Parameters<Physics['raycast']>[7] = {}) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, l = Math.hypot(dx, dy, dz) || 1;
    return !this.raycast(ax, ay, az, dx / l, dy / l, dz / l, l - 0.02, o);
  }
  static cellKey = key;
}

// Ciblage, prévisualisation, placement et édition. Aucune temporisation : tout s'exécute
// dans le gestionnaire d'input, avant même l'image suivante.
import * as THREE from 'three';
import { T, H, FLOOR, WALL_Z, WALL_X, CENTER, WALL_T, CONE_H, getShape, stairFromPath, inPolys, floorPolys, wallPolys } from './shapes.js';
import { cfg } from '../core/config.js';

export const MATS = ['wood', 'brick', 'metal'];
const REACH = 3.4, EDIT_REACH = 7.5;
const EVERYTHING = 511;

export class Builder {
  constructor(scene, grid, player, audio) {
    Object.assign(this, { scene, grid, player, audio });
    this.piece = 'wall'; this.mat = 'wood'; this.rotation = 0;
    this.active = false; this.edit = null; this.placed = 0;
    this.onPlace = () => {}; this.onEdit = () => {};
    this.ghostMat = new THREE.MeshBasicMaterial({ color: 0x2f9bff, transparent: true, opacity: .38, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b, transparent: true, opacity: .16, depthWrite: false });
    this.ghost = new THREE.Mesh(new THREE.BufferGeometry(), this.ghostMat); this.ghost.visible = false; this.ghost.frustumCulled = false; scene.add(this.ghost);
    this.tiles = new THREE.Group(); scene.add(this.tiles);
    const mk = (color, opacity) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
    this.tileMats = { idle: mk(0x1c7dff, .5), sel: mk(0xffffff, .1), hover: mk(0x6fc0ff, .72), path: mk(0xffc93c, .75) };
    this.lineMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  }

  // ---------- Ciblage ----------
  /** Candidats par ordre de préférence. Le premier occupé ou soutenu l'emporte. */
  candidates() {
    const { player: pl, grid } = this, eye = pl.eye(), d = pl.dir(), piece = this.piece;
    const lvl = Math.max(0, Math.floor((pl.pos.y + .6) / H)), ci = Math.floor(eye.x / T), ck = Math.floor(eye.z / T);
    const out = [], hl = Math.hypot(d.x, d.z) || 1e-6;

    if (piece === 'wall') {
      // Premier plan de grille vertical coupé par la visée
      const ux = -Math.sin(pl.yaw), uz = -Math.cos(pl.yaw);
      const tx = Math.abs(ux) < 1e-6 ? Infinity : ((ux > 0 ? (ci + 1) * T : ci * T) - eye.x) / ux;
      const tz = Math.abs(uz) < 1e-6 ? Infinity : ((uz > 0 ? (ck + 1) * T : ck * T) - eye.z) / uz;
      const t = Math.min(tx, tz), y = eye.y + d.y / hl * t;
      const s = tx < tz ? { slot: WALL_X, i: ux > 0 ? ci + 1 : ci, k: ck } : { slot: WALL_Z, i: ci, k: uz > 0 ? ck + 1 : ck };
      const j = y > (lvl + 1) * H + .1 ? lvl + 1 : y < lvl * H - 1.2 ? lvl - 1 : lvl;
      for (const l of [j, lvl, lvl - 1]) out.push({ ...s, j: l });
      return out;
    }
    const hit = grid.raycast(eye, d, REACH), t = hit ? Math.max(0, hit.t - .15) : REACH;
    const px = eye.x + d.x * t, py = eye.y + d.y * t, pz = eye.z + d.z * t;
    const fi = Math.floor(px / T), fk = Math.floor(pz / T), front = fi !== ci || fk !== ck;
    const byAim = py > (lvl + 1) * H + .1 ? lvl + 1 : py < lvl * H - .6 ? lvl - 1 : lvl;
    const up = pl.pitch > .21; // ~12° : on vise le plafond
    const add = (i, j, k) => out.push({ slot: piece === 'floor' ? FLOOR : CENTER, i, j, k });

    if (piece === 'stair') {
      const rot = this.stairRot();
      if (front) { // hauteur de la structure au passage vers la case visée
        const dt = this.exitT(eye, d, ci, ck), ex = eye.x + d.x * dt, ez = eye.z + d.z * dt;
        const h = grid.centerHeight(ci, lvl, ck, ex, ez) ?? grid.centerHeight(ci, lvl - 1, ck, ex, ez);
        if (h !== null) {
          const e = Math.round(h / H), sharp = Math.abs(h - e * H) < .5;
          if (sharp && e > lvl) add(fi, e, fk); else { add(fi, byAim, fk); if (sharp) add(fi, e, fk); }
        }
        add(fi, byAim, fk); add(fi, lvl, fk);
      }
      add(ci, byAim, ck); add(ci, lvl, ck);
      return out.map(c => ({ ...c, state: { rot } }));
    }
    if (piece === 'cone') {
      if (up) { add(fi, lvl + 1, fk); add(ci, lvl + 1, ck); }
      add(fi, byAim, fk); add(fi, lvl, fk); add(ci, lvl, ck);
      return out;
    }
    // En haut d'une rampe, le sol se pose par-dessus la rampe (indispensable pour les 90s)
    const onRamp = pl.pos.y - lvl * H > 2.6 && grid.get(CENTER, ci, lvl, ck);
    if (onRamp) { add(ci, lvl + 1, ck); return out; }
    // Sol : plafond si on regarde vers le haut, sinon niveau des pieds
    if (up) { add(fi, lvl + 1, fk); add(ci, lvl + 1, ck); }
    else if (byAim < lvl) add(fi, byAim, fk);
    add(fi, lvl, fk); add(ci, lvl, ck);
    return out;
  }
  exitT(eye, d, ci, ck) {
    const tx = d.x > 0 ? ((ci + 1) * T - eye.x) / d.x : d.x < 0 ? (ci * T - eye.x) / d.x : Infinity;
    const tz = d.z > 0 ? ((ck + 1) * T - eye.z) / d.z : d.z < 0 ? (ck * T - eye.z) / d.z : Infinity;
    return Math.min(tx, tz);
  }
  stairRot() { // direction du regard ramenée au quart de tour + rotation manuelle
    const ux = -Math.sin(this.player.yaw), uz = -Math.cos(this.player.yaw);
    return ((Math.abs(ux) > Math.abs(uz) ? (ux > 0 ? 0 : 2) : (uz > 0 ? 1 : 3)) + this.rotation) % 4;
  }
  target() {
    for (const c of this.candidates()) {
      if (!this.grid.inBounds(c.i, c.j, c.k)) continue;
      const state = c.state || { mask: 0 };
      if (this.grid.get(c.slot, c.i, c.j, c.k)) return { ...c, state, ok: false };
      if (this.grid.supported(c.slot, c.i, c.j, c.k, state.rot)) return { ...c, state, ok: true };
    }
    return null;
  }

  // ---------- Placement ----------
  select(piece) { if (this.piece !== piece) this.rotation = 0; this.piece = piece; this.active = true; }
  rotate() { this.rotation = (this.rotation + 1) % 4; }
  cycleMaterial() { this.mat = MATS[(MATS.indexOf(this.mat) + 1) % 3]; }
  tryPlace() {
    if (this.edit) return null;
    const t = this.target(); if (!t?.ok) return null;
    const p = this.grid.place({ type: this.piece, slot: t.slot, i: t.i, j: t.j, k: t.k, state: t.state, mat: this.mat });
    if (p) { this.placed++; this.player.resolvePiece(p); this.audio.build(this.mat); this.onPlace(p); }
    return p;
  }
  updateGhost() {
    const t = this.active && !this.edit ? this.target() : null;
    this.ghost.visible = !!t; if (!t) return;
    this.ghost.geometry = getShape(t.slot, this.piece, t.state).geo;
    this.ghost.material = t.ok ? this.ghostMat : this.badMat;
    this.ghost.position.set(t.i * T, t.j * H, t.k * T); this.ghost.scale.setScalar(1);
  }

  // ---------- Édition ----------
  aimPiece() {
    const { o, d, skip } = this.player.ray();
    const from = o.clone().addScaledVector(d, skip);
    const opt = { full: true, filter: p => p.owner === 'player' }, y = d.y;
    for (const off of [0, .05, -.05, .11, -.11]) { // tolérance : une rampe vue par la tranche reste sélectionnable
      d.y = y + off; const h = this.grid.raycast(from, d, EDIT_REACH, opt); if (h?.piece) { d.y = y; return h.piece; }
    }
    d.y = y; return null;
  }
  startEdit() {
    if (this.edit) return false;
    const p = this.aimPiece(); if (!p) return false;
    this.edit = { p, mask: p.state.mask || 0, path: p.state.path ? [...p.state.path] : [], drag: null, last: -1, hover: -1, dirty: false, reset: false, t0: performance.now(), invalid: false };
    this.grid.setHidden(p, true); this.buildTiles(); this.audio.editOpen(); this.sample();
    return true;
  }
  tileCount(p = this.edit.p) { return p.type === 'wall' || p.type === 'stair' ? 9 : 4; }
  /** Case visée par le crosshair, sans limite de portée une fois en mode edit. */
  tileAt() {
    const p = this.edit.p, { o, d } = this.player.ray(), ox = o.x - p.i * T, oy = o.y - p.j * H, oz = o.z - p.k * T;
    if (p.type === 'wall') {
      const X = p.slot === WALL_X, a = X ? ox : oz, da = X ? d.x : d.z; if (Math.abs(da) < 1e-7) return -1;
      const t = -a / da; if (t < 0) return -1;
      const u = (X ? oz + d.z * t : ox + d.x * t) / T * 3, v = (oy + d.y * t) / H * 3;
      return u < 0 || v < 0 || u >= 3 || v >= 3 ? -1 : (v | 0) * 3 + (u | 0);
    }
    let x, z;
    if (p.type === 'floor') { const t = -oy / d.y; if (!(t > 0)) return -1; x = ox + d.x * t; z = oz + d.z * t; }
    else {
      const t = this.grid.hitPiece(p, o, d, true); if (t === Infinity) return -1;
      x = ox + d.x * t; z = oz + d.z * t;
    }
    const n = p.type === 'stair' ? 3 : 2, a = Math.floor(x / T * n), b = Math.floor(z / T * n);
    return a < 0 || b < 0 || a >= n || b >= n ? -1 : b * n + a;
  }
  /** Appelé à CHAQUE échantillon souris (pas seulement à chaque image) : aucun drag perdu. */
  sample() {
    const e = this.edit; if (!e) return;
    const t = this.tileAt(); e.hover = t;
    if (e.drag === null || t < 0 || t === e.last) return;
    e.last = t; e.dirty = true; e.invalid = false;
    if (e.p.type === 'stair') {
      const at = e.path.indexOf(t); if (at >= 0) { if (at === e.path.length - 2) e.path.pop(); } else e.path.push(t);
    } else e.mask = e.drag ? e.mask | (1 << t) : e.mask & ~(1 << t);
    this.audio.tick();
  }
  press() {
    const e = this.edit; if (!e) return;
    const t = this.tileAt();
    if (e.p.type === 'stair') { e.path = []; e.drag = true; } else e.drag = t < 0 ? true : !(e.mask & (1 << t));
    e.last = -1; this.sample();
  }
  release() {
    const e = this.edit; if (!e || e.drag === null) return;
    e.drag = null; e.last = -1;
    if (cfg.confirmOnRelease && e.dirty) this.confirm();
  }
  resetTiles() { const e = this.edit; if (!e) return; e.mask = 0; e.path = []; e.dirty = true; e.reset = true; e.drag = null; this.audio.reset(); }
  resetRelease() { if (this.edit?.reset && cfg.confirmOnRelease) this.confirm(); }

  confirm() {
    const e = this.edit; if (!e) return false;
    let state;
    if (e.p.type === 'stair') {
      if (!e.dirty) state = e.p.state;
      else if (!e.path.length) state = { ...e.p.base };
      else {
        const s = stairFromPath(e.path);
        if (!s) { e.invalid = true; e.path = []; e.dirty = false; this.audio.deny(); return false; }
        state = { ...s, path: s.L || s.U || s.half !== undefined ? [...e.path] : undefined };
        if (!state.path) { delete state.path; e.p.base = { ...state }; } // simple rotation : devient la forme de base
      }
    } else {
      if (e.p.type !== 'cone' && e.mask === (e.p.type === 'wall' ? EVERYTHING : 15)) { e.invalid = true; e.mask = 0; e.dirty = false; this.audio.deny(); return false; }
      state = { mask: e.mask };
    }
    const changed = JSON.stringify(state) !== JSON.stringify(e.p.state);
    this.close();
    if (changed && !e.p.dead) {
      this.grid.setState(e.p, state); this.player.resolvePiece(e.p); this.audio.editConfirm();
      this.onEdit(e.p, e.t0, this.grid.isEdited(e.p));
    }
    return true;
  }
  cancel() { if (this.edit) this.close(); }
  close() { const p = this.edit.p; this.edit = null; if (!p.dead) this.grid.setHidden(p, false); this.disposeTiles(); }
  quickReset() {
    if (this.edit) { this.resetTiles(); return this.confirm(); }
    const p = this.aimPiece(); if (!p || !this.grid.isEdited(p)) return false;
    this.grid.setState(p, p.base); this.player.resolvePiece(p); this.audio.reset(); return true;
  }

  // ---------- Rendu de la grille d'édition ----------
  buildTiles() {
    const { p } = this.edit, n = this.tileCount(), g = this.tiles, s = p.type === 'stair' ? T / 3 : T / 2, polys = [];
    g.position.set(p.i * T, p.j * H, p.k * T);
    const surf = p.full.surfs[0];
    for (let q = 0; q < n; q++) {
      if (p.type === 'wall') { const [u, v] = [(q % 3) * T / 3, (q / 3 | 0) * H / 3], w = T / 3, h = H / 3, m = .05;
        polys.push([[u + m, v + m], [u + w - m, v + m], [u + w - m, v + h - m], [u + m, v + h - m]].map(([a, b]) => p.slot === WALL_X ? [0, b, a] : [a, b, 0]));
      } else { const c = p.type === 'stair' ? 3 : 2, x = (q % c) * s, z = (q / c | 0) * s, m = .05;
        polys.push([[x + m, z + m], [x + s - m, z + m], [x + s - m, z + s - m], [x + m, z + s - m]].map(([a, b]) => [a, surf ? surf.h(a, b) + .04 : .12, b])); }
    }
    for (const c of polys) {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(c.flat(), 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
      const m = new THREE.Mesh(geo, this.tileMats.idle); m.add(new THREE.LineLoop(new THREE.BufferGeometry().setAttribute('position', geo.attributes.position), this.lineMat)); g.add(m);
    }
  }
  disposeTiles() { for (const m of this.tiles.children) { m.geometry.dispose(); m.children[0].geometry.dispose(); }; this.tiles.clear(); }
  updateTiles() {
    const e = this.edit; if (!e) return;
    this.tiles.children.forEach((m, q) => {
      const M = this.tileMats, on = e.p.type === 'stair' ? e.path.includes(q) : e.mask & (1 << q);
      m.material = on ? (e.p.type === 'stair' ? M.path : M.sel) : q === e.hover ? M.hover : M.idle;
    });
  }
  update() {
    if (this.edit?.p.dead) { this.edit = null; this.disposeTiles(); }
    this.updateGhost(); this.updateTiles();
  }
}

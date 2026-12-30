// Contrôleur FPS : déplacement façon Fortnite, collisions boîtes + surfaces inclinées.
import * as THREE from 'three';
import { T, H } from '../build/shapes.js';
import { cfg } from '../core/config.js';

export const MOVE = { run: 5.5, sprint: 7.7, walk: 3.6, crouch: 2.8, ads: 3.6, accel: 60, air: 22, gravity: 15.5, jump: 6.5, step: .46, radius: .36, height: 1.85, crouchHeight: 1.2 };
const G = MOVE, R = MOVE.radius;

export class Player {
  constructor(grid) {
    this.grid = grid; this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0;
    this.grounded = true; this.height = G.height; this.eyeH = 1.66; this.input = { x: 0, z: 0, jump: false, sprint: false, crouch: false, ads: false };
    this._e = new THREE.Vector3(); this._d = new THREE.Vector3(); this.cam = new THREE.Vector3(); this.boxes = []; this.surfs = [];
  }
  eye() { return this._e.set(this.pos.x, this.pos.y + this.eyeH, this.pos.z); }
  dir() { const c = Math.cos(this.pitch); return this._d.set(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }
  /** Rayon du crosshair. En 3e personne il part de la caméra, en ignorant ce qui est derrière le joueur. */
  ray() {
    const d = this.dir(), o = this.cameraPos(this.cam);
    return { o, d, skip: cfg.thirdPerson ? Math.max(0, (this.pos.x - o.x) * d.x + (this.pos.y + this.eyeH - o.y) * d.y + (this.pos.z - o.z) * d.z) : 0 };
  }
  cameraPos(out) {
    const e = this.eye(); out.copy(e); if (!cfg.thirdPerson) return out;
    const d = this.dir(), off = new THREE.Vector3(-d.x * 3.1 + Math.cos(this.yaw) * .75, -d.y * 3.1 + .35, -d.z * 3.1 - Math.sin(this.yaw) * .75), l = off.length();
    off.divideScalar(l); const h = this.grid.raycast(e, off, l + .25);
    return out.addScaledVector(off, h ? Math.max(.1, h.t - .25) : l);
  }
  look(dyaw, dpitch) {
    this.yaw = (this.yaw + dyaw) % (Math.PI * 2);
    this.pitch = Math.max(-1.5533, Math.min(1.5533, this.pitch + dpitch));
  }
  teleport(x, y, z, yaw = 0) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; }

  gather() {
    const p = this.pos; this.boxes.length = this.surfs.length = 0;
    this.grid.forEachNear(p.x - 1, p.y - 1, p.z - 1, p.x + 1, p.y + 3, p.z + 1, q => {
      const ox = q.i * T, oy = q.j * H, oz = q.k * T;
      for (const b of q.shape.boxes) this.boxes.push([b[0] + ox, b[1] + oy, b[2] + oz, b[3] + ox, b[4] + oy, b[5] + oz]);
      for (const s of q.shape.surfs) this.surfs.push({ s, ox, oy, oz });
    });
  }
  static at(q, x, z, pad = 0) { // hauteur monde de la surface, ou null hors emprise
    const lx = x - q.ox, lz = z - q.oz, s = q.s;
    if (lx < s.x0 - pad || lx > s.x1 + pad || lz < s.z0 - pad || lz > s.z1 + pad) return null;
    return q.oy + s.h(Math.min(s.x1, Math.max(s.x0, lx)), Math.min(s.z1, Math.max(s.z0, lz)));
  }
  overlap(b, y, h) { const p = this.pos; return b[0] < p.x + R && b[3] > p.x - R && b[2] < p.z + R && b[5] > p.z - R && b[1] < y + h && b[4] > y; }
  surfBlocked(x, z) {
    const feet = this.pos.y, head = feet + this.height;
    for (const q of this.surfs) { const h = Player.at(q, x, z); if (h !== null && h > feet + G.step && h - q.s.t < head) return true; }
    return false;
  }
  headroom(y) { for (const b of this.boxes) if (this.overlap(b, y + .02, this.height) && b[1] > y) return false; return true; }

  moveAxis(ax, delta) {
    if (!delta) return;
    const p = this.pos, lo = ax === 'x' ? 0 : 2, sg = Math.sign(delta);
    const lead = [[p.x + (ax === 'x' ? sg * R : 0), p.z + (ax === 'z' ? sg * R : 0)], [p.x, p.z]], was = lead.map(l => this.surfBlocked(...l));
    p[ax] += delta;
    for (const b of this.boxes) {
      if (!this.overlap(b, p.y + .001, this.height)) continue;
      if (b[4] - p.y <= G.step && this.vel.y <= .01 && this.headroom(b[4])) { p.y = b[4]; continue; } // petite marche
      const push = sg > 0 ? b[lo] - R : b[lo + 3] + R;
      if (Math.abs(push - p[ax]) > .6) continue; // déjà coincé dedans : ne pas téléporter
      p[ax] = push + -sg * 1e-4; this.vel[ax] = 0;
    }
    const now = lead.map(([x, z]) => this.surfBlocked(ax === 'x' ? x + delta : x, ax === 'z' ? z + delta : z));
    if (now.some((n, i) => n && !was[i])) { p[ax] -= delta; this.vel[ax] = 0; }
  }
  groundAt(maxY) {
    const p = this.pos; let g = 0;
    for (const b of this.boxes) if (b[0] < p.x + R && b[3] > p.x - R && b[2] < p.z + R && b[5] > p.z - R && b[4] <= maxY && b[4] > g) g = b[4];
    for (const q of this.surfs) { const h = Player.at(q, p.x, p.z, R * .7); if (h !== null && h <= maxY && h > g) g = h; }
    return g;
  }
  step(dt) {
    const i = this.input, v = this.vel, p = this.pos;
    if (this.height === G.crouchHeight && !i.crouch) { this.height = G.height; if (!this.headroom(p.y) ) this.height = G.crouchHeight; }
    else this.height = i.crouch ? G.crouchHeight : G.height;
    const eyeT = this.height === G.height ? 1.66 : 1.05; this.eyeH += (eyeT - this.eyeH) * Math.min(1, dt * 22);

    const len = Math.hypot(i.x, i.z), k = len > 1 ? 1 / len : 1, s = Math.sin(this.yaw), c = Math.cos(this.yaw), ix = i.x * k, iz = i.z * k;
    const crouched = this.height !== G.height;
    const sp = crouched ? G.crouch : i.ads ? G.ads : i.sprint && i.z > .3 ? G.sprint : cfg.autoRun ? G.run : G.walk;
    const tx = (ix * c - iz * s) * sp, tz = (-ix * s - iz * c) * sp;
    const a = (this.grounded ? G.accel : len ? G.air : 4) * dt, dx = tx - v.x, dz = tz - v.z, dl = Math.hypot(dx, dz);
    if (dl <= a) { v.x = tx; v.z = tz; } else { v.x += dx / dl * a; v.z += dz / dl * a; }

    if (i.jump && this.grounded) { v.y = G.jump; this.grounded = false; this.jumped = true; }
    this.gather();
    this.moveAxis('x', v.x * dt); this.moveAxis('z', v.z * dt);

    const wasGround = this.grounded, y0 = p.y;
    v.y -= G.gravity * dt; if (v.y < -40) v.y = -40;
    if (v.y > 0) {
      let ny = p.y + v.y * dt;
      for (const b of this.boxes) if (this.overlap(b, ny, this.height) && b[1] >= y0 + this.height - .05) { ny = Math.min(ny, b[1] - this.height - .001); v.y = 0; }
      for (const q of this.surfs) { const h = Player.at(q, p.x, p.z); if (h !== null && h - q.s.t >= y0 + this.height - .1 && h - q.s.t < ny + this.height) { ny = Math.min(ny, h - q.s.t - this.height); v.y = 0; } }
      p.y = ny; this.grounded = false;
      const g = this.groundAt(y0 + .3); if (g > p.y) { p.y = g; } // une rampe qui monte sous un saut
    } else {
      const g = this.groundAt(y0 + G.step), ny = p.y + v.y * dt;
      if (ny <= g || (wasGround && y0 - g < .38)) { p.y = g; v.y = 0; this.grounded = true; this.jumped = false; }
      else { p.y = ny; this.grounded = false; }
    }
  }
  update(dt) { // sous-pas : aucune traversée de mur, même à bas FPS
    let left = Math.min(dt, .1);
    while (left > 1e-6) { const s = Math.min(left, 1 / 120); this.step(s); left -= s; }
  }

  /** Une pièce vient d'apparaître (placement / reset) : dégage le joueur sans le bloquer. */
  resolvePiece(q) {
    const p = this.pos, ox = q.i * T, oy = q.j * H, oz = q.k * T, X = q.type === 'wall' && q.slot === 2;
    for (const l of q.shape.boxes) {
      const b = [l[0] + ox, l[1] + oy, l[2] + oz, l[3] + ox, l[4] + oy, l[5] + oz];
      if (!this.overlap(b, p.y + .001, this.height)) continue;
      if (q.type === 'wall') { const a = X ? 'x' : 'z', n = X ? 0 : 2, c = (b[n] + b[n + 3]) / 2; p[a] = p[a] >= c ? b[n + 3] + R + .001 : b[n] - R - .001; }
      else if (p.y >= b[4] - 1.4) { p.y = b[4]; this.vel.y = Math.max(0, this.vel.y); this.grounded = true; }
      else { p.y = Math.max(0, b[1] - this.height - .001); this.vel.y = Math.min(0, this.vel.y); }
    }
    for (const s of q.shape.surfs) {
      const h = Player.at({ s, ox, oy, oz }, p.x, p.z); if (h === null) continue;
      if (h > p.y && h - s.t < p.y + this.height) { p.y = h; this.vel.y = Math.max(0, this.vel.y); this.grounded = true; }
    }
  }
}

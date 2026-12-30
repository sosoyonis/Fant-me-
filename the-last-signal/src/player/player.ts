import * as THREE from 'three';
import type { Physics } from '../core/physics';
import type { EventBus } from '../core/events';
import { clamp, damp } from '../core/util';

export interface MoveIn { x: number; y: number; run: boolean; crouch: boolean; dx: number; dy: number }
/** Contrôleur à la première personne : marche, course limitée, accroupi, marches, gravité, inertie. */
export class Player {
  pos = new THREE.Vector3(); vel = new THREE.Vector3(); yaw = 0; pitch = 0; vy = 0; height = 1.72; eye = 1.6; grounded = true; stamina = 1; exhausted = false; crouched = false; speed = 0; readonly r = 0.24;
  bob = 0; bobOn = true; sens = 1; invert = false; frozen = false; lookFrozen = false; breath = 0; sway = 0; shake = 0; surface = 'wood'; inWater = 0; slow = 1; private stride = 0; private stepY = 0; private land = 0; private lean = 0; private t = 0; camPos = new THREE.Vector3(); noise = 0; dist = 0; /** La poursuite : l'adrénaline fait courir sans s'essouffler, et l'on peut sauter. */ rush = false; /** Sur le long sentier entre la station et la maison : endurance infinie. */ fresh = false; private jumpT = 0; jump() { if (this.rush && !this.frozen) this.jumpT = 0.22; }
  constructor(private ph: Physics, private bus: EventBus) {}
  place(x: number, y: number, z: number, yaw = this.yaw, pitch = 0) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); this.vy = 0; this.yaw = yaw; this.pitch = pitch; const g = this.ph.ground(x, z, y + 0.1); if (Math.abs(g.y - y) < 0.8) this.pos.y = g.y; this.stepY = 0; }
  look(x: number, y: number, z: number) { const dx = x - this.pos.x, dz = z - this.pos.z, dy = y - (this.pos.y + this.eye); this.yaw = Math.atan2(-dx, -dz); this.pitch = Math.atan2(dy, Math.hypot(dx, dz)); }
  update(dt: number, i: MoveIn, water: (x: number, z: number, y: number) => number) {
    this.t += dt; if (!this.lookFrozen) { const k = 0.00205 * this.sens; this.yaw -= i.dx * k; this.pitch = clamp(this.pitch - i.dy * k * (this.invert ? -1 : 1), -1.48, 1.48); }
    const want = i.crouch && !this.frozen && !this.rush; if (want) this.crouched = true; else if (this.crouched && this.ph.free(this.pos.x, this.pos.z, this.pos.y, this.r, 1.72, 0.36)) this.crouched = false;
    this.height = this.crouched ? 1.0 : 1.72; this.eye = damp(this.eye, this.crouched ? 0.86 : 1.6, 9, dt);
    let mx = this.frozen ? 0 : i.x, my = this.frozen ? 0 : i.y; const l = Math.hypot(mx, my); if (l > 1) { mx /= l; my /= l; }
    const run = (i.run || this.rush) && my > 0 && !this.crouched && !this.exhausted && l > 0; this.stamina = clamp(this.stamina + (run ? -dt / 8 : dt / (l > 0 ? 13 : 8))); if (this.rush || this.fresh) this.stamina = 1; if (this.stamina <= 0) this.exhausted = true; if (this.exhausted && this.stamina > 0.35) this.exhausted = false;
    this.inWater = Math.max(0, water(this.pos.x, this.pos.z, this.pos.y)); const top = (this.crouched ? 1.05 : run ? 4.1 : 2.25) * (1 - clamp(this.inWater * 0.75, 0, 0.45)) * this.slow * (my < 0 ? 0.8 : 1);
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw), wx = (mx * c - my * s) * top, wz = (-mx * s - my * c) * top, acc = l > 0 ? 8.5 : 11; this.vel.x = damp(this.vel.x, wx, acc, dt); this.vel.z = damp(this.vel.z, wz, acc, dt);
    const ox = this.pos.x, oz = this.pos.z; this.ph.slide(this.pos, this.vel.x * dt, this.vel.z * dt, this.r, this.height); const moved = Math.hypot(this.pos.x - ox, this.pos.z - oz); this.speed = damp(this.speed, moved / Math.max(dt, 1e-4), 14, dt); this.dist += moved;
    this.jumpT -= dt; if (this.jumpT > 0 && this.grounded) { this.jumpT = 0; this.vy = 4.1; this.grounded = false; this.pos.y += 0.02; this.bus.emit('footstep', { surface: 'grass', speed: 1.4 }); }
    // Gravité et marches
    const g = this.ph.ground(this.pos.x, this.pos.z, this.pos.y, 0.15); if (this.grounded) { if (g.y >= this.pos.y - 0.42) { const d = g.y - this.pos.y; this.pos.y = g.y; if (Math.abs(d) > 0.04) this.stepY -= d; this.vy = 0; } else this.grounded = false; }
    if (!this.grounded) { this.vy -= 9.81 * dt; this.pos.y += this.vy * dt; if (this.pos.y <= g.y) { this.pos.y = g.y; this.grounded = true; if (this.vy < -2.2) { this.land = Math.min(0.14, -this.vy * 0.025); this.bus.emit('footstep', { surface: this.inWater > 0.06 ? 'water' : g.surface, speed: 1.2 }); } this.vy = 0; } }
    this.surface = this.inWater > 0.06 ? 'water' : g.surface; this.stepY = damp(this.stepY, 0, 11, dt); this.stepY = clamp(this.stepY, -0.45, 0.45); this.land = damp(this.land, 0, 7, dt);
    // Foulée → balancement et bruits de pas synchronisés
    const len = this.crouched ? 0.62 : run ? 1.18 : 0.78; if (this.grounded) this.stride += moved / len; if (this.stride >= 1) { this.stride -= 1; this.bus.emit('footstep', { surface: this.surface, speed: this.crouched ? 0.35 : run ? 1.35 : 0.8 }); }
    this.noise = damp(this.noise, this.speed < 0.3 ? 0 : this.crouched ? 0.12 : run ? 1 : 0.45, 5, dt); const amp = (this.bobOn ? 1 : 0) * clamp(this.speed / 2.25, 0, 1.5) * (this.grounded ? 1 : 0); this.bob = damp(this.bob, amp, 8, dt); this.lean = damp(this.lean, mx * 0.009, 6, dt); this.breath = damp(this.breath, run || this.exhausted ? 1 : 0, 0.7, dt); this.shake = damp(this.shake, 0, 2.2, dt);
  }
  private side = 1; private lastStride = 0;
  apply(cam: THREE.Camera, fear: number) {
    if (this.stride < this.lastStride) this.side *= -1; this.lastStride = this.stride; const a = this.stride * Math.PI, bx = Math.sin(a) * 0.021 * this.side * this.bob, by = -Math.abs(Math.sin(a)) * 0.026 * this.bob, br = this.bobOn ? Math.sin(this.t * (1.35 + this.breath * 1.8 + fear)) * (0.0035 + 0.007 * this.breath + 0.003 * fear) : 0;
    const sh = this.shake * 0.02, cx = Math.cos(this.yaw), sx = Math.sin(this.yaw); cam.position.set(this.pos.x + bx * cx + (Math.sin(this.t * 47) * sh), this.pos.y + this.eye + by + this.stepY - this.land + br, this.pos.z - bx * sx + Math.cos(this.t * 41) * sh);
    cam.rotation.set(this.pitch + br * 0.4 + by * 0.15, this.yaw + Math.sin(this.t * 0.7) * 0.0011 * (1 + 2 * fear), -this.lean - bx * 0.18, 'YXZ'); cam.updateMatrixWorld(); this.camPos.copy(cam.position);
  }
}

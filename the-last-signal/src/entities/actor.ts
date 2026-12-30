import * as THREE from 'three';
import { Humanoid, type Look } from './humanoid';
import type { Nav } from './nav';
import type { World } from '../world/world';
import type { Materials } from '../world/materials';
import { clamp, damp } from '../core/util';

export type AState = 'absente' | 'observation' | 'deplacement' | 'apparition' | 'retrait' | 'recherche' | 'evenement';
export interface Sense { player: THREE.Vector3; eye: THREE.Vector3; noise: number; crouched: boolean; torch: boolean; light: number; hidden: boolean }
type P3 = [number, number, number];
/**
 * Personnage piloté par machine à états. Règles strictes : il ne se déplace que sur la grille de navigation,
 * ouvre les portes au lieu de les traverser, n'apparaît et ne disparaît que hors de vue du joueur.
 */
export class Actor {
  body: Humanoid; state: AState = 'absente'; pos = new THREE.Vector3(); yaw = 0; path: P3[] = []; private pi = 0; speed = 1.15; visible = false; seen = 0; seenTotal = 0; awareness = 0; /** Vitesse d'animation quand la narration le déplace elle-même (poursuite, chute). */ drive = 0; /** Force de ses pas. */ loud = 1; onStep: (a: Actor, k: number) => void = () => {}; onCaught: () => void = () => {}; private after: (() => void) | null = null; private wait = 0; private route: P3[] = []; lastKnown: THREE.Vector3 | null = null; private face: THREE.Vector3 | null = null; canHear = true; catchable = false; arrived = true; private stuck = 0; private stepAcc = 0; suspicion = 0;
  constructor(public name: string, mats: Materials, look: Look, private wd: World, private nav: () => Nav, parent: THREE.Object3D) { this.body = new Humanoid(mats, look); this.body.root.visible = false; parent.add(this.body.root); this.body.onStep = (k) => { if (this.state !== 'absente') this.onStep(this, k); }; }
  /** Le joueur peut-il voir ce point ? (champ de vision + ligne dégagée) */
  static inView(wd: World, cam: THREE.PerspectiveCamera, p: THREE.Vector3, margin = 0.15) { const e = new THREE.Vector3().setFromMatrixPosition(cam.matrixWorld), d = cam.getWorldDirection(new THREE.Vector3()), v = p.clone().sub(e), l = v.length(); v.divideScalar(l || 1); const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * Math.max(1, cam.aspect)) + margin; if (Math.acos(clamp(v.dot(d), -1, 1)) > half) return false; if (!wd.phys.clear(e.x, e.y, e.z, p.x, p.y, p.z, {})) return false; for (const s of wd.shutters.values()) if (s.k > 0.6) { const t = clamp((s.x - e.x) * v.x + (s.y - e.y) * v.y + (s.z - e.z) * v.z, 0, l); if (Math.hypot(e.x + v.x * t - s.x, e.y + v.y * t - s.y, e.z + v.z * t - s.z) < 0.75) return false; } return true; }
  spawn(x: number, y: number, z: number, yaw: number, st: AState = 'apparition') { this.pos.set(x, y, z); const g = this.wd.phys.ground(x, z, y + 0.25, 0.12); if (Math.abs(g.y - y) < 0.7) this.pos.y = g.y; this.yaw = yaw; this.state = st; this.visible = true; this.body.root.visible = true; this.path = []; this.seen = 0; this.awareness = 0; this.arrived = true; this.drive = 0; this.face = null; this.body.pose = 'stand'; this.sync(); }
  despawn() { this.state = 'absente'; this.loud = 1; this.visible = false; this.body.root.visible = false; this.drive = 0; this.body.act = null; this.body.brace = this.body.choke = this.body.flail = this.body.faint = this.body.smile = this.body.spasm = 0; this.body.curl(0); this.path = []; this.after = null; this.body.lookAt = null; this.route = []; this.lastKnown = null; this.awareness = 0; this.suspicion = 0; }
  goto(p: P3, speed = 1.15, st: AState = 'deplacement', after: (() => void) | null = null) { const f: P3 = [this.pos.x, this.pos.y, this.pos.z], nv = this.nav(), w = nv.path(f, p, (n) => this.lockedCost(n.x, n.y, n.z) || this.wd.leafCost(n.x, n.y, n.z)) ?? nv.path(f, p, (n) => this.lockedCost(n.x, n.y, n.z)); this.speed = speed; this.state = st; this.after = after; this.arrived = false; if (!w) { this.path = []; this.finish(); return false; } this.path = w; this.pi = 0; return true; }
  unlocked = new Set<string>();
  private lockedCost(x: number, y: number, z: number) { for (const d of this.wd.doors.values()) if (d.locked && !this.unlocked.has(d.id) && Math.abs(d.y - y) < 1 && Math.hypot(d.box.cx - x, d.box.cz - z) < 0.55) return Infinity; return 0; }
  search(route: P3[], speed = 1.05) { this.route = [...route]; this.state = 'recherche'; this.nextSearch(speed); }
  private nextSearch(speed = this.speed) { const p = this.route.shift(); if (!p) { this.finish(); return; } this.route.push(p); this.goto(p, speed, 'recherche', () => { this.wait = 2.2 + Math.random() * 2.5; }); }
  look(p: THREE.Vector3 | null) { this.face = p; this.body.lookAt = p; }
  private finish() { this.path = []; this.arrived = true; const f = this.after; this.after = null; f?.(); }
  private sync() { this.body.root.position.copy(this.pos); this.body.root.rotation.y = this.yaw; }
  update(dt: number, cam: THREE.PerspectiveCamera, s: Sense) {
    if (this.state === 'absente') return; let v = 0;
    if (this.path.length && this.pi < this.path.length) {
      const t = this.path[this.pi], dx = t[0] - this.pos.x, dz = t[2] - this.pos.z, d = Math.hypot(dx, dz), last = this.pi === this.path.length - 1; if (d < (last ? 0.08 : 0.2)) { this.pi++; if (this.pi >= this.path.length) this.finish(); }
      else {
        const want = Math.atan2(dx, dz); let dy = want - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw += clamp(dy, -dt * 5, dt * 5); const slow = Math.max(0, Math.cos(clamp(dy, -1.4, 1.4))); v = this.speed * slow * (last ? clamp(d / 0.5, 0.35, 1) : 1);
        for (const door of this.wd.doors.values()) if (door.target < 0.5 && Math.abs(door.y - this.pos.y) < 1.2 && Math.hypot(door.box.cx - this.pos.x, door.box.cz - this.pos.z) < 1.15) { const px = door.box.cx - this.pos.x, pz = door.box.cz - this.pos.z; if (px * dx + pz * dz > 0) { if (door.locked && this.unlocked.has(door.id)) door.locked = ''; if (!door.locked) this.wd.setDoor(door.id, true, 1.4); } } else if (door.open < 0.75 && door.target > 0.5 && Math.abs(door.y - this.pos.y) < 1.2 && Math.hypot(door.box.cx - this.pos.x, door.box.cz - this.pos.z) < 0.95) { v = 0; this.body.reach = 1; }
        if (v > 0) { this.body.reach = damp(this.body.reach, 0, 6, dt); const m = Math.min(v * dt, d); this.pos.x += (dx / d) * m; this.pos.z += (dz / d) * m; const g = this.wd.phys.ground(this.pos.x, this.pos.z, this.pos.y, 0.1); if (Math.abs(g.y - this.pos.y) < 0.6) this.pos.y = damp(this.pos.y, g.y, 14, dt); this.stuck = 0; } else { this.stuck += dt; if (this.stuck > 6) { this.stuck = 0; this.pi++; if (this.pi >= this.path.length) this.finish(); } }
      }
    } else { v = this.drive; this.body.reach = damp(this.body.reach, this.wantReach, 6, dt); if (this.face) { const w = Math.atan2(this.face.x - this.pos.x, this.face.z - this.pos.z); let dy = w - this.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (Math.abs(dy) > 0.5 || this.turning) { this.turning = Math.abs(dy) > 0.06; this.yaw += clamp(dy, -dt * 2, dt * 2); } } if (this.state === 'recherche' && this.wait > 0) { this.wait -= dt; this.yaw += Math.sin(this.wait * 1.6) * dt * 0.8; if (this.wait <= 0) this.nextSearch(); } }
    if (this.state === 'recherche' && this.catchable) this.perceive(dt, s);
    const h = this.pos.clone(); h.y += 1.3; let vis = Actor.inView(this.wd, cam, h, 0); if (!vis) { h.y += 0.36; vis = Actor.inView(this.wd, cam, h, 0); } this.seen = vis ? this.seen + dt : 0; if (vis) this.seenTotal += dt; this.sync(); this.body.update(dt, v); void this.stepAcc;
  }
  wantReach = 0; private turning = false;
  /** Vue (cône, distance, lumière), ouïe (bruit des pas) → vigilance → capture. */
  private perceive(dt: number, s: Sense) {
    const dx = s.player.x - this.pos.x, dz = s.player.z - this.pos.z, dy = s.player.y - this.pos.y, d = Math.hypot(dx, dz), fw = (dx * Math.sin(this.yaw) + dz * Math.cos(this.yaw)) / (d || 1); let g = 0; const same = Math.abs(dy) < 1.8;
    if (!s.hidden && same && d < 14 && fw > 0.35 && this.wd.phys.clear(this.pos.x, this.pos.y + 1.62, this.pos.z, s.eye.x, s.eye.y, s.eye.z)) g += (1.6 * clamp(1.15 - d / 13) * (0.35 + clamp(s.light * 1.5) + (s.torch ? 0.7 : 0))) * (s.crouched ? 0.6 : 1); if (this.canHear && d < 9 * s.noise && Math.abs(dy) < 3.4) g += 0.5 * s.noise * clamp(1 - d / (9 * s.noise + 0.01)) * (s.hidden ? 0.4 : 1); if (!s.hidden && same && d < 1.0) g += 2.4;
    this.awareness = clamp(this.awareness + (g > 0.02 ? g : -0.22) * dt); if (g > 0.05 && this.awareness > 0.4 && this.suspicion <= 0) { this.suspicion = 5; this.lastKnown = s.player.clone(); this.goto([s.player.x, s.player.y, s.player.z], 1.7, 'recherche', () => { this.wait = 3.5; }); } this.suspicion = Math.max(0, this.suspicion - dt); if (this.awareness >= 1 && same && d < 6) { this.awareness = 0; this.onCaught(); }
  }
}

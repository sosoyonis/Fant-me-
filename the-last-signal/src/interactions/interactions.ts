import * as THREE from 'three';
import type { World, Interactable, Movable } from '../world/world';
import type { AudioEngine } from '../audio/engine';
import { clamp, damp } from '../core/util';

/** Visée, appuis longs, prise d'objets déplaçables, animations de ramassage. */
export class Interactions {
  focus: Interactable | null = null; focusMov: Movable | null = null; held: Movable | null = null; hold = 0; private armed = false; private tw: { t: number; dur: number; f: (k: number) => void; end?: () => void }[] = []; private fall: { m: Movable; y: number; v: number }[] = []; private hv = new THREE.Vector3(); toggleHold = false; private latched = false;
  constructor(private wd: World, private a: AudioEngine) {}
  /** Animation courte pilotée par le temps de jeu. */
  tween(dur: number, f: (k: number) => void, end?: () => void) { this.tw.push({ t: 0, dur, f, end }); f(0); }
  /** Un objet ramassé suit la main puis sort du champ : il ne disparaît jamais sur place. */
  take(id: string, cam: THREE.Camera, done?: () => void) {
    const o = this.wd.items.get(id); if (!o) return; const p0 = o.getWorldPosition(new THREE.Vector3()), q0 = o.getWorldQuaternion(new THREE.Quaternion()), par = o.parent!, lp = o.position.clone(), lq = o.quaternion.clone(); this.wd.scene.attach(o); const t = new THREE.Vector3(); const it = this.wd.inter.get(id); void it;
    this.tween(0.42, (k) => { const e = k * k * (3 - 2 * k); t.set(0.12, -0.42, -0.28).applyMatrix4(cam.matrixWorld); o.position.lerpVectors(p0, t, e); o.quaternion.copy(q0); }, () => { o.visible = false; par.add(o); o.position.copy(lp); o.quaternion.copy(lq); this.wd.lamps.invalidate(); done?.(); }); this.a.play('cloth', { gain: 0.6 });
  }
  private obb(o: THREE.Vector3, d: THREE.Vector3, c: THREE.Vector3, h: THREE.Vector3, ry: number, pad: number) { const cs = Math.cos(ry), sn = Math.sin(ry), px = o.x - c.x, py = o.y - c.y, pz = o.z - c.z, lx = cs * px - sn * pz, lz = sn * px + cs * pz, dx = cs * d.x - sn * d.z, dz = sn * d.x + cs * d.z; let a = 0, b = 1e9; for (const [p, v, e] of [[lx, dx, h.x + pad], [py, d.y, h.y + pad], [lz, dz, h.z + pad]]) { if (Math.abs(v) < 1e-9) { if (Math.abs(p) > e) return Infinity; continue; } let q = (-e - p) / v, r = (e - p) / v; if (q > r) [q, r] = [r, q]; a = Math.max(a, q); b = Math.min(b, r); if (a > b) return Infinity; } return a; }
  private tmp = new THREE.Vector3(); private dir = new THREE.Vector3(); private eye = new THREE.Vector3();
  /** Éléments désignés par un losange : visée large, prioritaires sur ce qui les entoure. */
  goals = new Set<string>();
  /** Recherche l'élément visé : rayon exact d'abord, puis petite tolérance pour les objets minuscules. */
  scan(cam: THREE.Camera) {
    const e = this.eye.setFromMatrixPosition(cam.matrixWorld), d = cam.getWorldDirection(this.dir); let best: Interactable | null = null, bt = 1e9, mov: Movable | null = null;
    for (const i of this.wd.inter.values()) { if (i.follow) i.follow.getWorldPosition(i.c); const reach = i.reach ?? 1.95, D = i.c.distanceTo(e); if (D > reach + Math.max(i.h.x, i.h.y, i.h.z) + 0.2 || !i.enabled()) continue; let t = this.obb(e, d, i.c, i.h, i.ry, 0.015), pen = 0; if (t === Infinity) { const s = this.tmp.copy(i.c).sub(e), l = s.length(), ang = Math.acos(clamp(s.dot(d) / l, -1, 1)); if (Math.max(i.h.x, i.h.y, i.h.z) < 0.24 && ang < 0.075) { t = l; pen = 0.5 + ang * 4; } else continue; } if (t > reach) continue; const small = i.h.x * i.h.y * i.h.z < 0.004 ? -0.3 : 0; if (t + pen + small < bt && this.sight(e, i.c, d, t, i)) { bt = t + pen + small; best = i; } }
    if (!best || !this.goals.has(best.id)) { let ga = 1e9; for (const id of this.goals) { const i = this.wd.inter.get(id); if (!i || !i.enabled()) continue; const s = this.tmp.copy(i.c).sub(e), l = s.length(); if (l > (i.reach ?? 1.95) + 0.25) continue; const ang = Math.acos(clamp(s.dot(d) / l, -1, 1)); if (ang > 0.2 + 0.1 / l || ang > ga) continue; const h = this.wd.phys.raycast(e.x, e.y, e.z, s.x / l, s.y / l, s.z / l, l, { tagSkip: 'car' }); if (h && h.t < l - 0.45) continue; ga = ang; best = i; bt = l; } }
    if (!this.held) for (const m of this.wd.movables) { m.obj.getWorldPosition(this.tmp); this.tmp.y += m.r * 0.7; const s = this.tmp.sub(e), l = s.length(); if (l > 1.9) continue; const ang = Math.acos(clamp(s.dot(d) / l, -1, 1)); if (ang < Math.atan(m.r / l) + 0.03 && l < bt) { bt = l; mov = m; best = null; } }
    this.focus = best; this.focusMov = mov;
  }
  private sight(e: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, t: number, i: Interactable) { const h = this.wd.phys.raycast(e.x, e.y, e.z, d.x, d.y, d.z, t, { tagSkip: 'car' }); if (!h || h.t > t - 0.35) return true; const dx = c.x - e.x, dy = c.y - e.y, dz = c.z - e.z, l = Math.hypot(dx, dy, dz) || 1; const g = this.wd.phys.raycast(e.x, e.y, e.z, dx / l, dy / l, dz / l, l, { tagSkip: 'car' }); return !g || g.t > l - Math.max(0.3, Math.max(i.h.x, i.h.z) + 0.1); }
  label() { if (this.held) return 'Poser'; if (this.focusMov) return 'Prendre — ' + this.focusMov.label; const t = this.focus?.label() ?? null; return t && this.focus!.hold && !this.toggleHold ? 'Maintenir : ' + t : t; }
  /** Appui sur la touche d'action. */
  press(cam: THREE.Camera) { if (this.held) { this.drop(cam); return; } if (this.focusMov) { this.held = this.focusMov; this.hv.copy(this.held.obj.position); this.a.play('handle', { gain: 0.5 }); this.focusMov = null; return; } const f = this.focus; if (!f) return; if (f.hold) { this.armed = true; if (this.toggleHold) this.latched = !this.latched; return; } this.wd.bus.emit('interact', { id: f.id }); f.use(); }
  drop(cam: THREE.Camera) { const m = this.held; if (!m) return; this.held = null; const e = cam.matrixWorld.elements, p = m.obj.position; const h = this.wd.phys.raycast(e[12], e[13], e[14], p.x - e[12], p.y - e[13], p.z - e[14], 1); if (h) p.set(e[12] - e[8] * 0.2, p.y, e[14] - e[10] * 0.2); const g = this.wd.phys.ground(p.x, p.z, p.y - 0.33, m.r * 0.4); this.fall.push({ m, y: g.y > -900 ? g.y : p.y, v: 0 }); }
  update(dt: number, cam: THREE.Camera, down: boolean, on: boolean) {
    for (const t of [...this.tw]) { t.t += dt; const k = clamp(t.t / t.dur); t.f(k); if (k >= 1) { this.tw.splice(this.tw.indexOf(t), 1); t.end?.(); } }
    for (const f of [...this.fall]) { f.v += 9.8 * dt; const p = f.m.obj.position; p.y -= f.v * dt; if (p.y <= f.y) { p.y = f.y; this.fall.splice(this.fall.indexOf(f), 1); this.a.play('knock_soft', { pos: p, gain: clamp(f.v / 3, 0.15, 0.8) }); this.wd.lamps.invalidate(); } }
    if (this.held) { const t = this.tmp.set(0.2, -0.2, -0.55).applyMatrix4(cam.matrixWorld), k = 1 - Math.exp(-dt * 14); this.hv.lerp(t, k); this.held.obj.position.copy(this.hv); this.held.obj.rotation.y = damp(this.held.obj.rotation.y, Math.atan2(cam.matrixWorld.elements[8], cam.matrixWorld.elements[10]), 8, dt); }
    if (!on) { this.focus = null; this.focusMov = null; this.hold = 0; return; } this.scan(cam); const f = this.focus, want = this.toggleHold ? this.latched : down && this.armed; if (!down) this.armed = false;
    if (f?.hold && want) { this.hold += dt / f.hold; f.onHold?.(this.hold); if (this.hold >= 1) { this.hold = 0; this.armed = false; this.latched = false; this.wd.bus.emit('interact', { id: f.id }); f.use(); } } else { if (this.hold > 0) f?.onHold?.(-1); this.hold = 0; if (!f) this.latched = false; }
  }
}

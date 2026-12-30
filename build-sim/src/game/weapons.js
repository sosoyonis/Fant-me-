// Fusil à pompe et fusil d'assaut : dispersion, recul, dégâts, rechargement, impacts.
import * as THREE from 'three';
import { cfg } from '../core/config.js';

export const WEAPONS = [
  { id: 'shotgun', name: 'Fusil à pompe', mag: 5, interval: .9, auto: false, reload: .75, perShell: true, pellets: 10, dmg: 9.6, head: 1.75, spread: 3.1, adsSpread: 2.4, kick: 2.2, full: 9, zero: 34, min: .25, struct: 10 },
  { id: 'ar', name: "Fusil d'assaut", mag: 30, interval: 1 / 5.5, auto: true, reload: 2.2, pellets: 1, dmg: 33, head: 1.5, spread: .35, adsSpread: .12, bloom: .55, bloomMax: 2.6, bloomDecay: 5, kick: .42, full: 50, zero: 120, min: .6, struct: 33 },
];
// Motif de plombs fixe (1 centre + 3 + 6), comme les pompes récents : pas de hasard injuste
const PATTERN = [[0, 0]]; for (let i = 0; i < 3; i++) PATTERN.push([Math.cos(i * 2.094 + .5) * .42, Math.sin(i * 2.094 + .5) * .42]);
for (let i = 0; i < 6; i++) PATTERN.push([Math.cos(i * 1.0472) * .95, Math.sin(i * 1.0472) * .95]);

export class Weapons {
  constructor(scene, camera, { grid, player, targets, audio, hud }) {
    Object.assign(this, { scene, camera, grid, player, targets, audio, hud });
    this.i = 0; this.ammo = WEAPONS.map(w => w.mag); this.next = 0; this.bloom = 0; this.reloading = 0; this.kick = 0; this.readyAt = 0; this.shots = 0; this.hits = 0;
    const white = new THREE.MeshLambertMaterial({ color: 0xf2f3f5 }), dark = new THREE.MeshLambertMaterial({ color: 0x33373d });
    this.view = new THREE.Group(); this.view.scale.setScalar(.72); camera.add(this.view);
    const box = (g, w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
    this.models = WEAPONS.map((w, n) => {
      const g = new THREE.Group();
      if (n === 0) { box(g, .055, .07, .34, 0, 0, 0, white); box(g, .04, .04, .5, 0, .022, -.38, dark); this.pump = box(g, .06, .055, .18, 0, -.03, -.36, white); box(g, .045, .1, .2, 0, -.045, .24, white); box(g, .035, .1, .05, 0, -.08, .1, dark); }
      else { box(g, .055, .08, .42, 0, 0, 0, white); box(g, .03, .03, .3, 0, .012, -.34, dark); box(g, .045, .06, .2, 0, 0, -.24, dark); box(g, .04, .16, .07, 0, -.11, -.05, dark); box(g, .045, .09, .2, 0, -.02, .28, white); box(g, .035, .1, .05, 0, -.08, .12, white); box(g, .02, .035, .1, 0, .06, -.02, dark); }
      this.view.add(g); return g;
    });
    this.flash = new THREE.Mesh(new THREE.IcosahedronGeometry(.055, 0), new THREE.MeshBasicMaterial({ color: 0xffd27a })); this.view.add(this.flash); this.flashT = 0;
    this.marks = new THREE.InstancedMesh(new THREE.CircleGeometry(.035, 8), new THREE.MeshBasicMaterial({ color: 0x15171a, polygonOffset: true, polygonOffsetFactor: -4 }), 200);
    this.marks.count = 0; this.marks.frustumCulled = false; this.markN = 0; scene.add(this.marks);
    this.tr = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(72), 3)), new THREE.LineBasicMaterial({ color: 0xff9d2e, transparent: true, opacity: .7 }));
    this.tr.frustumCulled = false; this.tr.visible = false; this.trT = 0; scene.add(this.tr); this.m = new THREE.Matrix4();
  }
  get w() { return WEAPONS[this.i]; }
  equip(i, now) { if (i === this.i) return; this.i = i; this.reloading = 0; this.bloom = 0; this.holster(now); }
  /** Appelé en sortant du build / edit : délai d'équipement réglable, 0 par défaut. */
  holster(now) { this.readyAt = now + cfg.equipDelay / 1000; }
  spread(ads) { const w = this.w; return (ads ? w.adsSpread : w.spread) + this.bloom * (ads ? .5 : 1); }
  reload(now) { if (this.ammo[this.i] < this.w.mag && !this.reloading) { this.reloading = now + this.w.reload; this.audio.play('load', .7); } }
  tryFire(now, ads) {
    const w = this.w; if (now < this.next || now < this.readyAt) return false;
    if (this.ammo[this.i] <= 0) { this.reload(now); return false; }
    if (this.reloading) { if (!w.perShell) return false; this.reloading = 0; } // tirer coupe le rechargement cartouche
    this.next = (w.auto && now - this.next < w.interval ? this.next : now) + w.interval;
    if (!cfg.infiniteAmmo) this.ammo[this.i]--;
    const { o, d, skip } = this.player.ray(), from = o.clone().addScaledVector(d, skip);
    const right = new THREE.Vector3(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw)), up = new THREE.Vector3().crossVectors(right, d);
    const sp = Math.tan(this.spread(ads) * Math.PI / 180), pos = this.tr.geometry.attributes.position, broken = new Map(), hurt = new Map(); let any = false;
    const muzzle = this.player.eye().clone().addScaledVector(right, .16).addScaledVector(up, -.12).addScaledVector(d, .6);
    for (let n = 0; n < w.pellets; n++) {
      let a, b; if (w.pellets > 1) [a, b] = PATTERN[n]; else { const r = Math.sqrt(Math.random()), q = Math.random() * 6.2832; a = r * Math.cos(q); b = r * Math.sin(q); }
      const dir = d.clone().addScaledVector(right, a * sp).addScaledVector(up, b * sp).normalize();
      const wall = this.grid.raycast(from, dir, 200), tg = this.targets.raycast(from, dir, wall ? wall.t : 200), t = tg ? tg.t : wall ? wall.t : 200;
      const fall = Math.max(w.min, Math.min(1, 1 - (t - w.full) / (w.zero - w.full)));
      if (tg) { const h = hurt.get(tg.target) || { dmg: 0, head: false }; h.dmg += w.dmg * fall * (tg.head ? w.head : 1); h.head ||= tg.head; hurt.set(tg.target, h); any = true; }
      else if (wall) { if (wall.piece) broken.set(wall.piece, (broken.get(wall.piece) || 0) + w.struct * fall); this.mark(from, dir, wall); }
      pos.setXYZ(n * 2, muzzle.x, muzzle.y, muzzle.z); pos.setXYZ(n * 2 + 1, from.x + dir.x * t, from.y + dir.y * t, from.z + dir.z * t);
    }
    pos.needsUpdate = true; this.tr.geometry.setDrawRange(0, w.pellets * 2); this.tr.visible = true; this.trT = .045;
    if (cfg.destructible) for (const [p, dmg] of broken) if (!p.dead && (p.hp -= dmg) <= 0) { this.grid.destroy(p); this.audio.play('brk', .7); this.marks.count = 0; this.markN = 0; }
    this.shots++; if (any) this.hits++;
    for (const [target, h] of hurt) { const dmg = Math.round(h.dmg); target.damage(dmg, now); this.audio.play(h.head ? 'head' : 'hit', .8); this.hud.damage(dmg, h.head, target.top()); }
    this.audio.play(w.id, .8, .96 + Math.random() * .08);
    this.player.look((Math.random() - .5) * w.kick * .35 * Math.PI / 180, w.kick * (ads ? .6 : 1) * .5 * Math.PI / 180);
    this.kick = 1; this.flashT = .03; this.bloom = Math.min(w.bloomMax || 0, this.bloom + (w.bloom || 0));
    return true;
  }
  mark(o, d, hit) {
    const p = new THREE.Vector3(o.x + d.x * (hit.t - .012), o.y + d.y * (hit.t - .012), o.z + d.z * (hit.t - .012)), n = new THREE.Vector3(), s = hit.piece?.slot;
    if (!hit.piece || s === 0) n.set(0, -Math.sign(d.y) || 1, 0); else if (s === 1) n.set(0, 0, -Math.sign(d.z)); else if (s === 2) n.set(-Math.sign(d.x), 0, 0); else n.copy(d).negate();
    this.m.makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)).setPosition(p);
    this.marks.setMatrixAt(this.markN++ % 200, this.m); this.marks.count = Math.min(200, this.markN); this.marks.instanceMatrix.needsUpdate = true;
  }
  clearMarks() { this.marks.count = 0; this.markN = 0; }
  update(dt, now, { trigger, ads, visible }) {
    const w = this.w; if (trigger && w.auto && visible) this.tryFire(now, ads);
    if (this.reloading && now >= this.reloading) {
      if (w.perShell) { this.ammo[this.i]++; this.reloading = this.ammo[this.i] < w.mag ? now + w.reload : 0; if (this.reloading) this.audio.play('load', .6); }
      else { this.ammo[this.i] = w.mag; this.reloading = 0; this.audio.play('load', .8, 1.2); }
    }
    this.bloom = Math.max(0, this.bloom - (w.bloomDecay || 9) * dt); this.kick *= Math.exp(-dt * 13);
    this.flashT -= dt; this.trT -= dt; if (this.trT <= 0) this.tr.visible = false;
    this.view.visible = visible && !cfg.thirdPerson; if (!this.view.visible) return;
    this.models.forEach((m, n) => m.visible = n === this.i);
    this.adsK = (this.adsK || 0) + ((ads ? 1 : 0) - (this.adsK || 0)) * Math.min(1, dt * 25); const k = this.adsK;
    const rl = this.reloading ? Math.sin(Math.min(1, 1 - (this.reloading - now) / w.reload) * Math.PI) : 0;
    this.view.position.set(.21 * (1 - k), -.17 + k * .075 - rl * .06, -.42 + this.kick * .09); this.view.rotation.set(this.kick * .13 - rl * .45, 0, rl * .3);
    this.pump.position.z = -.36 + (this.i === 0 ? Math.sin(Math.min(1, Math.max(0, 1 - (this.next - now - .15) / .45)) * Math.PI) * .12 : 0);
    this.flash.visible = this.flashT > 0; this.flash.position.set(0, .015, this.i ? -.52 : -.66);
  }
}

// Cibles d'entraînement : mannequins fixes, cibles qui réapparaissent, cibles mobiles. Ce ne sont pas des bots.
import * as THREE from 'three';
const HEAD_Y = 1.68, HEAD_R = .19, BODY_R = .3, BODY_H = 1.46, MAX_HP = 200;

class Target {
  constructor(set, o) {
    this.set = set; Object.assign(this, { type: 'static', range: 0, speed: 3, ...o });
    this.home = new THREE.Vector3(o.x, o.y || 0, o.z); this.hp = MAX_HP; this.down = 0; this.phase = Math.random() * 6; this.v = 1; this.turn = 0; this.flash = 0;
    this.mat = new THREE.MeshLambertMaterial({ color: 0xd9dde3 }); this.mesh = new THREE.Group();
    this.mesh.add(new THREE.Mesh(set.body, this.mat), new THREE.Mesh(set.head, set.headMat)); this.mesh.position.copy(this.home); set.scene.add(this.mesh);
  }
  damage(d, now) { if (this.down) return; this.hp -= d; this.flash = .09; if (this.hp <= 0) { this.set.kills++; this.down = now + (this.type === 'pop' ? .15 : .6); this.mesh.visible = false; } }
  top() { return new THREE.Vector3(this.mesh.position.x, this.mesh.position.y + 2.05, this.mesh.position.z); }
  update(dt, now) {
    if (this.down) {
      if (now < this.down) return; this.down = 0; this.hp = MAX_HP; this.mesh.visible = true;
      if (this.type === 'pop') this.mesh.position.set(this.home.x + (Math.random() - .5) * 2 * this.range, this.home.y, this.home.z + (Math.random() - .5) * this.range * .8);
    }
    if (this.type === 'strafe') { // changements de direction imprévisibles
      if (now > this.turn) { this.v = Math.random() < .5 ? -1 : 1; this.turn = now + .45 + Math.random() * 1.3; }
      const p = this.mesh.position; p.x += this.v * this.speed * dt;
      if (Math.abs(p.x - this.home.x) > this.range) { p.x = this.home.x + Math.sign(p.x - this.home.x) * this.range; this.v *= -1; this.turn = now + .6; }
      if (this.jump) { this.phase += dt; const q = this.phase % 1.7; p.y = this.home.y + (q < .84 ? 6.5 * q - 7.75 * q * q : 0); }
    }
    this.flash -= dt; this.mat.color.setHex(this.flash > 0 ? 0xff5a4d : 0xd9dde3);
  }
}
export class Targets {
  constructor(scene) {
    this.scene = scene; this.list = []; this.kills = 0;
    this.body = new THREE.CapsuleGeometry(BODY_R, BODY_H - BODY_R * 2, 6, 14); this.body.translate(0, BODY_H / 2, 0);
    this.head = new THREE.SphereGeometry(HEAD_R, 18, 14); this.head.translate(0, HEAD_Y, 0); this.headMat = new THREE.MeshLambertMaterial({ color: 0xf0a63c });
  }
  add(o) { const t = new Target(this, o); this.list.push(t); return t; }
  clear() { for (const t of this.list) { this.scene.remove(t.mesh); t.mat.dispose(); } this.list = []; }
  raycast(o, d, max) {
    let best = null; const c = new THREE.Vector3();
    for (const t of this.list) {
      if (t.down) continue; const p = t.mesh.position;
      c.set(p.x, p.y + HEAD_Y, p.z).sub(o); let k = c.dot(d), q = HEAD_R * HEAD_R - (c.lengthSq() - k * k);
      if (q > 0) { const h = k - Math.sqrt(q); if (h > 0 && h < max) { max = h; best = { t: h, target: t, head: true }; } }
      const ox = o.x - p.x, oz = o.z - p.z, A = d.x * d.x + d.z * d.z, B = ox * d.x + oz * d.z, D = B * B - A * (ox * ox + oz * oz - BODY_R * BODY_R);
      if (D > 0 && A > 1e-9) { const h = (-B - Math.sqrt(D)) / A, y = o.y + d.y * h - p.y; if (h > 0 && h < max && y > 0 && y < BODY_H) { max = h; best = { t: h, target: t, head: false }; } }
    }
    return best;
  }
  update(dt, now) { for (const t of this.list) t.update(dt, now); }
}

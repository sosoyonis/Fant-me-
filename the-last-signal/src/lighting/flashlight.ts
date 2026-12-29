import * as THREE from 'three';
import { damp, noise2 } from '../core/util';
/** Lampe torche : cône à motif de réflecteur, ombres dynamiques, inertie du poignet, piles faiblissantes. */
export class Flashlight {
  dim = 1; /** Faisceau poussé sans épaissir la brume (course-poursuite). */ boost = 1; light: THREE.SpotLight; on = false; have = false; battery = 1; level = 0; dir = new THREE.Vector3(0, 0, -1); pos = new THREE.Vector3(); private want = new THREE.Vector3(); private hitch = 0; /** 1 = lampe torche, 0.35 = flash du téléphone. */ power = 1; safe = false; /** Point éclairé par en dessous, faisceau tombé à terre (sursaut). */ under: THREE.Vector3 | null = null; /** Départ de cette lumière, si ce n'est pas l'œil (écran titre). */ from: THREE.Vector3 | null = null; /** Distance de la surface visée : l'œil s'adapte, le faisceau ne brûle pas l'image de près. */ dist = 6; private near = 1;
  constructor(scene: THREE.Scene, shadow: number) {
    const l = new THREE.SpotLight(0xffe9c8, 0, 34, 0.46, 0.75, 1.7); l.castShadow = shadow > 0; l.shadow.mapSize.set(shadow || 1, shadow || 1); l.shadow.camera.near = 0.15; l.shadow.camera.far = 34; l.shadow.bias = -0.0008; l.shadow.normalBias = 0.02; l.shadow.radius = 2.2; l.shadow.focus = 1;
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d')!; const g = x.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, '#fff'); g.addColorStop(0.2, '#f6f0e2'); g.addColorStop(0.3, '#b9b19e'); g.addColorStop(0.42, '#8f8878'); g.addColorStop(0.52, '#a19985'); g.addColorStop(0.62, '#615b4f'); g.addColorStop(0.95, '#2a2722'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { x.strokeStyle = `rgba(0,0,0,${0.03 + (i % 3) * 0.02})`; x.lineWidth = 2; x.beginPath(); x.arc(128 + Math.sin(i * 4) * 5, 128 + Math.cos(i * 7) * 5, 14 + i * 4.3, i, i + 4); x.stroke(); }
    l.map = new THREE.CanvasTexture(c); l.map.colorSpace = THREE.SRGBColorSpace; this.light = l; scene.add(l, l.target);
  }
  update(dt: number, t: number, cam: THREE.Camera, sprint: number) {
    cam.getWorldDirection(this.want); const e = cam.matrixWorld.elements, l = this.light;
    this.dir.lerp(this.want, 1 - Math.exp(-dt * (13 - 4 * sprint))).normalize();
    this.pos.setFromMatrixPosition(cam.matrixWorld); this.pos.x += e[0] * 0.17 - e[4] * 0.2; this.pos.y += e[1] * 0.17 - e[5] * 0.2; this.pos.z += e[2] * 0.17 - e[6] * 0.2;
    if (this.under) { const u = this.under; this.pos.setFromMatrixPosition(cam.matrixWorld).addScaledVector(this.want, 0.06); this.pos.y -= 0.42; if (this.from) this.pos.copy(this.from); this.dir.copy(u).sub(this.pos).normalize(); }
    l.position.copy(this.pos); const w = 0.006 + 0.012 * sprint; l.target.position.copy(this.pos).addScaledVector(this.dir, 6); l.target.position.x += Math.sin(t * 1.7) * w * 6; l.target.position.y += Math.sin(t * 2.3) * w * 6; l.target.updateMatrixWorld(); l.updateMatrixWorld();
    if (this.on) this.battery = Math.max(0.12, this.battery - dt / 2600); this.hitch = Math.max(0, this.hitch - dt);
    let k = this.on ? 0.55 + 0.45 * this.battery : 0; if (this.on && (this.hitch > 0 || (this.battery < 0.45 && noise2(t * 1.3, 4) > 0.86))) k *= this.safe ? 0.7 : noise2(t * 26, 1) > 0.5 ? 0.9 : 0.12;
    this.level = damp(this.level, k, 34, dt); if (this.level < 0.002) this.level = 0; this.near = damp(this.near, Math.min(1, 0.1 + Math.pow(Math.max(0.3, this.dist) / 4.2, 1.35)), 6, dt); if (this.under) this.level = Math.sin(t * 61) * Math.sin(t * 23) > -0.55 ? 1 : 0.55; l.intensity = this.under ? this.level * 20 * this.dim : this.level * 62 * this.power * this.near * this.boost; l.shadow.autoUpdate = this.level > 0;
  }
  flicker(s: number) { this.hitch = Math.max(this.hitch, s); }
}

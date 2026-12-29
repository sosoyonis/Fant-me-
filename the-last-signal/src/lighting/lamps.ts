import * as THREE from 'three';
import { G, MAX_LAMPS } from '../world/materials';
import { damp, noise2 } from '../core/util';

export type Circuit = 'house' | 'station' | 'hangar' | 'none';
export interface Lamp {
  id: string; pos: THREE.Vector3; color: THREE.Color; intensity: number; range: number; min: THREE.Vector3; max: THREE.Vector3; on: boolean; circuit: Circuit;
  flicker: number; level: number; bulbs: THREE.MeshStandardMaterial[]; bulbPower: number; shadow: boolean; score: number;
}
/**
 * Gestionnaire de lampes : des dizaines de lampes logiques, un petit nombre fixe de vraies lumières GPU.
 * Chaque lumière est bornée par le volume de sa pièce (pas de fuite à travers les murs) ;
 * la plus importante reçoit une carte d'ombre cubique mise en cache.
 */
export class LampManager {
  lamps = new Map<string, Lamp>(); power: Record<Circuit, boolean> = { house: false, station: true, hangar: false, none: true };
  private pool: THREE.PointLight[] = []; private owner: (Lamp | null)[] = []; private dirty = 2; brown = 1; active: Lamp[] = [];
  constructor(scene: THREE.Scene, n: number, shadowSize: number) {
    n = Math.min(n, MAX_LAMPS);
    for (let i = 0; i < n; i++) { const l = new THREE.PointLight(0xffffff, 0, 8, 2); if (i === 0 && shadowSize) { l.castShadow = true; l.shadow.mapSize.set(shadowSize, shadowSize); l.shadow.bias = -0.00015; l.shadow.normalBias = 0.03; l.shadow.radius = 2.5; l.shadow.camera.near = 0.02; l.shadow.camera.far = 14; l.shadow.autoUpdate = false; } this.pool.push(l); this.owner.push(null); scene.add(l); }
  }
  /** Lumière du jour qui entre par les fenêtres (0 la nuit). */ day = 0;
  add(o: { id: string; x: number; y: number; z: number; color?: number; i?: number; range?: number; min: [number, number, number]; max: [number, number, number]; circuit?: Circuit; on?: boolean; flicker?: number; bulbs?: THREE.MeshStandardMaterial[]; bulbPower?: number; shadow?: boolean }) {
    const l: Lamp = { id: o.id, pos: new THREE.Vector3(o.x, o.y, o.z), color: new THREE.Color(o.color ?? 0xffb46b), intensity: o.i ?? 6, range: o.range ?? 9, min: new THREE.Vector3(...o.min), max: new THREE.Vector3(...o.max), on: o.on ?? false, circuit: o.circuit ?? 'house', flicker: o.flicker ?? 0, level: 0, bulbs: o.bulbs ?? [], bulbPower: o.bulbPower ?? 5, shadow: o.shadow ?? true, score: 0 };
    this.lamps.set(o.id, l); return l;
  }
  lit(l: Lamp) { return l.on && this.power[l.circuit]; }
  set(id: string, on: boolean) { const l = this.lamps.get(id); if (l) { l.on = on; this.dirty = 2; } }
  invalidate() { this.dirty = 2; }
  /** Rebond indirect approché : la teinte et l'intensité des lampes proches éclairent les zones d'ombre. */
  bounce = new THREE.Color(); base = new THREE.Color(0.014, 0.0165, 0.022);
  update(dt: number, t: number, cam: THREE.Vector3) {
    const act: Lamp[] = [];
    for (const l of this.lamps.values()) {
      const on = this.lit(l); let f = 1;
      if (on && l.flicker > 0) { const n = noise2(t * 9 + l.pos.x * 13, l.pos.z * 7), m = noise2(t * 0.7 + l.pos.z, 3); f = m > 1 - l.flicker * 0.62 ? (n > 0.45 ? 1 : 0.12) : 1 - l.flicker * 0.18 * noise2(t * 24, l.pos.x); }
      const tgt = on ? f * (l.circuit === 'house' ? this.brown : 1) : 0; l.level = damp(l.level, tgt, on ? 30 : 16, dt); if (l.level < 0.003) l.level = 0;
      for (const b of l.bulbs) b.emissiveIntensity = l.level * l.bulbPower;
      if (l.level > 0) {
        const dx = Math.max(l.min.x - cam.x, 0, cam.x - l.max.x), dy = Math.max(l.min.y - cam.y, 0, cam.y - l.max.y), dz = Math.max(l.min.z - cam.z, 0, cam.z - l.max.z), out = Math.hypot(dx, dy * 1.4, dz);
        l.score = (l.intensity * (l.shadow ? 1 : 0.7)) / (1 + out * out * 0.35 + 0.04 * l.pos.distanceToSquared(cam)); if (out < 45) act.push(l);
      }
    }
    let br = 0, bg = 0, bb = 0; for (const l of act) { const dx = Math.max(l.min.x - cam.x, 0, cam.x - l.max.x), dy = Math.max(l.min.y - cam.y, 0, cam.y - l.max.y), dz = Math.max(l.min.z - cam.z, 0, cam.z - l.max.z); const vol = Math.min(400, (l.max.x - l.min.x) * (l.max.z - l.min.z)), k = (l.intensity * l.level * 0.42) / (6 + vol) / (1 + (dx * dx + dy * dy * 3 + dz * dz) * 0.5); br += l.color.r * k; bg += l.color.g * k; bb += l.color.b * k; }
    this.bounce.lerp(new THREE.Color(br, bg, bb), 1 - Math.exp(-dt * 12)); G.uIndoor.value.copy(this.base).add(this.bounce); if (this.day) { const c = G.uIndoor.value as THREE.Color; c.r += 0.4 * this.day; c.g += 0.42 * this.day; c.b += 0.45 * this.day; }
    act.sort((a, b) => b.score - a.score); this.active = act; const hero = act.find((l) => l.shadow) ?? act[0] ?? null; const list = hero ? [hero, ...act.filter((l) => l !== hero)] : [];
    // Hystérésis du projecteur d'ombre pour éviter les bascules
    const old = this.owner[0]; if (old && old !== hero && hero && old.level > 0 && list.includes(old) && old.score * 1.35 > hero.score) { list.splice(list.indexOf(old), 1); list.unshift(old); }
    this.pool.forEach((p, i) => {
      const l = list[i] ?? null;
      if (this.owner[i] !== l) { this.owner[i] = l; if (i === 0) this.dirty = 2; if (l) { p.position.copy(l.pos); p.color.copy(l.color); p.distance = l.range; G.uLampMin.value[i].set(l.min.x, l.min.y, l.min.z, 0); G.uLampMax.value[i].set(l.max.x, l.max.y, l.max.z, 0); } }
      p.intensity = l ? l.intensity * l.level : 0; if (l && !p.position.equals(l.pos)) p.position.copy(l.pos);
    });
    const s = this.pool[0].shadow; if (this.dirty > 0 && s) { s.needsUpdate = true; this.dirty--; }
  }
  /** Éclairement approximatif en un point (perception de l'entité, adaptation). */
  at(x: number, y: number, z: number) { let s = 0; for (const l of this.active) if (x > l.min.x && x < l.max.x && y > l.min.y && y < l.max.y && z > l.min.z && z < l.max.z) s += (l.intensity * l.level) / (1 + (l.pos.x - x) ** 2 + (l.pos.y - y) ** 2 + (l.pos.z - z) ** 2); return s; }
}

// Matériaux PBR photo-scannés (Poly Haven, CC0) des constructions.
import * as THREE from 'three';
const files = import.meta.glob('../assets/*.webp', { eager: true, query: '?url', import: 'default' });

export class Materials {
  constructor(renderer) {
    this.loader = new THREE.TextureLoader(); this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy()); this.pending = [];
    const wood = this.pbr('wood', { color: 0xe0a56a, normal: 1.6 }), beam = this.pbr('beam', { color: 0xe8b98a, normal: 1.4 });
    const brick = this.pbr('brick', { color: 0xffe2d6, normal: 1.7 }), conc = this.pbr('concrete', { color: 0xe6e6e2, normal: 1.1 });
    const metal = this.pbr('metal', { color: 0xc9d4de, normal: 1.3, metal: true }), steel = this.pbr('metal', { color: 0x7d8790, normal: 1, metal: true });
    this.sets = { wood: [wood, beam], brick: [brick, conc], metal: [metal, steel] };
    this.all = [wood, beam, brick, conc, metal, steel];
    this.ready = Promise.all(this.pending);
  }
  tex(name, srgb) {
    const url = files[`../assets/${name}.webp`]; let done; this.pending.push(new Promise(r => done = r));
    const t = this.loader.load(url, done, undefined, done);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  pbr(name, { color, normal, metal }) {
    const arm = this.tex(name + '_arm'), m = new THREE.MeshStandardMaterial({
      map: this.tex(name + '_diff', true), normalMap: this.tex(name + '_nor'), roughnessMap: arm, aoMap: arm, metalnessMap: arm,
      color, roughness: metal ? .75 : 1, metalness: metal ? .9 : 0, normalScale: new THREE.Vector2(normal, normal), envMapIntensity: metal ? 1.1 : .75,
    });
    m.userData = { normalMap: m.normalMap, arm }; return m;
  }
  get(mat) { return this.sets[mat]; }
  /** Qualité : le mode performance retire les cartes coûteuses, pas les textures photo. */
  setRealistic(on) {
    for (const m of this.all) {
      m.normalMap = on ? m.userData.normalMap : null; m.roughnessMap = m.aoMap = m.metalnessMap = on ? m.userData.arm : null; m.needsUpdate = true;
    }
  }
}

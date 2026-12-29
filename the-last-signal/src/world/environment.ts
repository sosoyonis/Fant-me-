import * as THREE from 'three';
import { G } from './materials';
import { SEA_Y } from './terrain';
import { seaFrag, seaVert, skyFrag, skyVert } from '../shaders/sky.glsl';
import { clamp, damp, lerp } from '../core/util';

export type SkyName = 'afternoon' | 'sunset' | 'overcast' | 'dusk' | 'night' | 'drizzle' | 'storm' | 'dawn' | 'day';
interface Preset { zen: number[]; hor: number[]; sun: number[]; lit: number[]; dark: number[]; az: number; el: number; key: number; cover: number; stars: number; fog: number; fogc: number[]; rain: number; wind: number; wet: number; swell: number; amb: number; thunder: number }
/** Couleurs linéaires HDR. az : 0 = nord (−Z), 90 = est. Le soleil se couche sur la mer (ouest, 270). */
const P: Record<SkyName, Preset> = {
  afternoon: { zen: [0.16, 0.24, 0.36], hor: [0.62, 0.56, 0.46], sun: [1.0, 0.72, 0.42], lit: [0.75, 0.64, 0.52], dark: [0.26, 0.27, 0.31], az: 262, el: 13, key: 3.4, cover: 0.52, stars: 0, fog: 0.0055, fogc: [0.44, 0.41, 0.37], rain: 0, wind: 0.35, wet: 0.12, swell: 0.7, amb: 1.5, thunder: 0 },
  sunset: { zen: [0.085, 0.12, 0.2], hor: [0.72, 0.34, 0.15], sun: [1.0, 0.42, 0.14], lit: [0.62, 0.3, 0.19], dark: [0.12, 0.12, 0.16], az: 268, el: 4.5, key: 2.6, cover: 0.58, stars: 0, fog: 0.0055, fogc: [0.34, 0.24, 0.18], rain: 0, wind: 0.4, wet: 0.15, swell: 0.8, amb: 1.9, thunder: 0 },
  overcast: { zen: [0.075, 0.095, 0.12], hor: [0.17, 0.18, 0.19], sun: [0.35, 0.33, 0.32], lit: [0.17, 0.18, 0.2], dark: [0.06, 0.07, 0.085], az: 268, el: 9, key: 0.25, cover: 0.95, stars: 0, fog: 0.013, fogc: [0.13, 0.14, 0.155], rain: 0, wind: 0.5, wet: 0.3, swell: 0.9, amb: 1.7, thunder: 0 },
  dusk: { zen: [0.018, 0.028, 0.052], hor: [0.075, 0.07, 0.085], sun: [0.18, 0.19, 0.28], lit: [0.045, 0.045, 0.058], dark: [0.013, 0.016, 0.024], az: 292, el: 24, key: 0.14, cover: 0.7, stars: 0.25, fog: 0.011, fogc: [0.036, 0.04, 0.052], rain: 0, wind: 0.5, wet: 0.3, swell: 0.9, amb: 1.7, thunder: 0 },
  night: { zen: [0.0035, 0.006, 0.0125], hor: [0.011, 0.015, 0.024], sun: [0.32, 0.42, 0.62], lit: [0.02, 0.026, 0.038], dark: [0.0035, 0.0045, 0.0075], az: 225, el: 38, key: 0.17, cover: 0.62, stars: 0.9, fog: 0.0125, fogc: [0.0085, 0.0115, 0.017], rain: 0, wind: 0.6, wet: 0.35, swell: 1, amb: 1.6, thunder: 0 },
  drizzle: { zen: [0.0032, 0.005, 0.009], hor: [0.0095, 0.012, 0.018], sun: [0.24, 0.3, 0.44], lit: [0.013, 0.016, 0.022], dark: [0.003, 0.004, 0.006], az: 225, el: 40, key: 0.08, cover: 0.9, stars: 0.1, fog: 0.018, fogc: [0.0078, 0.0098, 0.014], rain: 0.3, wind: 0.8, wet: 0.75, swell: 1.15, amb: 1.6, thunder: 0 },
  storm: { zen: [0.0026, 0.0038, 0.0062], hor: [0.0075, 0.0095, 0.0135], sun: [0.2, 0.26, 0.38], lit: [0.0095, 0.0115, 0.016], dark: [0.0022, 0.003, 0.0044], az: 225, el: 42, key: 0.045, cover: 1, stars: 0, fog: 0.021, fogc: [0.0065, 0.008, 0.0115], rain: 1, wind: 1.35, wet: 1, swell: 1.7, amb: 1.7, thunder: 1 },
  dawn: { zen: [0.07, 0.1, 0.16], hor: [0.36, 0.3, 0.27], sun: [0.9, 0.62, 0.42], lit: [0.34, 0.28, 0.27], dark: [0.08, 0.09, 0.12], az: 95, el: 7, key: 1.1, cover: 0.72, stars: 0, fog: 0.012, fogc: [0.2, 0.19, 0.19], rain: 0, wind: 0.35, wet: 0.7, swell: 0.7, amb: 1, thunder: 0 },
  day: { zen: [0.3, 0.37, 0.45], hor: [0.62, 0.64, 0.66], sun: [1.0, 0.95, 0.86], lit: [0.78, 0.79, 0.8], dark: [0.34, 0.37, 0.41], az: 205, el: 30, key: 2.4, cover: 0.72, stars: 0, fog: 0.008, fogc: [0.5, 0.53, 0.56], rain: 0, wind: 0.5, wet: 0.5, swell: 1, amb: 1.6, thunder: 0 },
};
const clone = (p: Preset): Preset => JSON.parse(JSON.stringify(p));
const mixP = (a: Preset, b: Preset, t: number): Preset => { const o = {} as Record<string, unknown>; for (const k in a) { const x = a[k as keyof Preset], y = b[k as keyof Preset]; o[k] = Array.isArray(x) ? x.map((v, i) => lerp(v, (y as number[])[i], t)) : lerp(x as number, y as number, t); } return o as unknown as Preset; };

/** Ciel, soleil/lune, environnement IBL (PMREM), mer, brume, pluie et orage — transitions progressives. */
export class Environment {
  cur = clone(P.afternoon); private from = clone(P.afternoon); private to = clone(P.afternoon); private t = 1; private dur = 1; name: SkyName = 'afternoon';
  sun = new THREE.DirectionalLight(0xffffff, 1); sunDir = new THREE.Vector3(); flash = 0; private strikes: { at: number; near: number }[] = []; private nextStrike = 12; private time = 0;
  onThunder: (near: number) => void = () => {};
  private u: Record<string, THREE.IUniform>; private sky: THREE.Mesh; private skyScene = new THREE.Scene(); private pmrem: THREE.PMREMGenerator; private env: THREE.WebGLRenderTarget | null = null; private envAge = 1e9; private envKey = '';
  sea: THREE.Mesh; tide = 0; shadowRange = 30;
  constructor(r: THREE.WebGLRenderer, private scene: THREE.Scene, shadow: number, private lite = false) {
    const v = () => ({ value: new THREE.Color() });
    this.u = { uZen: v(), uHor: v(), uSunCol: v(), uSunDir: { value: this.sunDir }, uCloudLit: v(), uCloudDark: v(), uCover: { value: 0 }, uStars: { value: 0 }, uTime: G.uTime, uFlash: { value: 0 }, uSunSize: { value: 0.99962 }, uNoise: G.uNoise, uSwell: { value: 1 }, uShore: { value: 0 } };
    const mat = new THREE.ShaderMaterial({ vertexShader: skyVert, fragmentShader: skyFrag, uniforms: this.u, side: THREE.BackSide, depthWrite: false });
    const geo = new THREE.SphereGeometry(1, 48, 32); this.sky = new THREE.Mesh(geo, mat); this.sky.frustumCulled = false; this.sky.renderOrder = -10; scene.add(this.sky); this.skyScene.add(new THREE.Mesh(geo, mat));
    this.pmrem = new THREE.PMREMGenerator(r);
    const sg = new THREE.PlaneGeometry(700, 1500, lite ? 70 : 175, lite ? 104 : 260); sg.rotateX(-Math.PI / 2); this.sea = new THREE.Mesh(sg, new THREE.ShaderMaterial({ vertexShader: seaVert, fragmentShader: seaFrag, uniforms: this.u })); this.sea.position.set(-395, SEA_Y, 330); this.sea.name = 'sea'; scene.add(this.sea);
    const s = this.sun; s.castShadow = shadow > 0; s.shadow.mapSize.set(shadow || 1, shadow || 1); s.shadow.camera.near = 1; s.shadow.camera.far = 150; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.09; s.shadow.radius = 3; scene.add(s, s.target); this.setRange(30); this.apply(); this.updateEnv();
  }
  setRange(k: number) { this.shadowRange = k; const c = this.sun.shadow.camera; c.left = c.bottom = -k; c.right = c.top = k; c.updateProjectionMatrix(); }
  go(name: SkyName, dur = 0) { this.name = name; this.from = clone(this.cur); this.to = P[name]; this.dur = Math.max(dur, 0.001); this.t = 0; if (!dur) { this.cur = clone(P[name]); this.t = 1; this.apply(); this.updateEnv(); } }
  strike(near = 0.5) { this.strikes.push({ at: this.time, near }); this.onThunder(near); }
  private apply() {
    const c = this.cur, u = this.u; (u.uZen.value as THREE.Color).fromArray(c.zen); (u.uHor.value as THREE.Color).fromArray(c.hor); (u.uSunCol.value as THREE.Color).fromArray(c.sun); (u.uCloudLit.value as THREE.Color).fromArray(c.lit); (u.uCloudDark.value as THREE.Color).fromArray(c.dark);
    u.uCover.value = c.cover; u.uStars.value = c.stars; u.uSwell.value = c.swell; const az = (c.az * Math.PI) / 180, el = (c.el * Math.PI) / 180; this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); this.sun.color.fromArray(c.sun); this.sun.intensity = c.key; G.uWind.value = c.wind; G.uWet.value = c.wet;
  }
  private updateEnv() { const old = this.env; this.env = this.pmrem.fromScene(this.skyScene, 0, 0.1, 10, { size: this.lite ? 64 : 256 }); this.scene.environment = this.env.texture; old?.dispose(); this.envAge = 0; this.envKey = this.cur.hor.map((v) => v.toFixed(4)).join() + this.cur.cover.toFixed(2); }
  update(dt: number, cam: THREE.Vector3) {
    this.time += dt; G.uTime.value = this.time; this.envAge += dt;
    if (this.t < 1) { this.t = clamp(this.t + dt / this.dur); this.cur = mixP(this.from, this.to, this.t); }
    this.apply();
    if (this.envAge > (this.lite ? 18 : 4) && this.t <= 1 && this.envKey !== this.cur.hor.map((v) => v.toFixed(4)).join() + this.cur.cover.toFixed(2)) this.updateEnv();
    // Orage : salves d'éclairs, tonnerre retardé par la distance (géré par l'audio)
    if (this.cur.thunder > 0.5 && this.time > this.nextStrike) { this.strike(Math.random()); this.nextStrike = this.time + 14 + Math.random() * 32; }
    let f = 0; this.strikes = this.strikes.filter((s) => { const a = this.time - s.at; if (a > 0.9) return false; f = Math.max(f, (0.35 + 0.65 * s.near) * (a < 0.07 ? 1 : a < 0.13 ? 0.15 : a < 0.22 ? 0.85 : Math.exp(-(a - 0.22) * 6) * 0.7)); return true; }); this.flash = damp(this.flash, f, 40, dt); this.u.uFlash.value = this.flash;
    if (this.flash > 0.01) { this.sun.intensity += this.flash * 1.6; } this.scene.environmentIntensity = this.cur.amb + this.flash * 9;
    this.sea.position.y = SEA_Y + this.tide;
    // La carte d'ombre suit le joueur, calée sur les texels pour éviter le scintillement
    const texel = (this.shadowRange * 2) / this.sun.shadow.mapSize.x, k = texel * 8; const cx = Math.round(cam.x / k) * k, cy = Math.round(cam.y / k) * k, cz = Math.round(cam.z / k) * k; this.sun.target.position.set(cx, cy, cz); this.sun.position.set(cx, cy, cz).addScaledVector(this.sunDir, 70);
  }
}

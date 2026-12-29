import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import * as S from '../shaders/post.glsl';
import { G } from '../world/materials';
import type { Environment } from '../world/environment';
import type { LampManager } from '../lighting/lamps';
import type { RoofMap } from '../world/weather';

export interface PipeQuality { msaa: number; ao: 0 | 1 | 2; vol: 0 | 1 | 2; volScale: number; volSteps?: number; bloomLevels: number }
export interface PipeState { /** Distance (m) sous laquelle le flou de mouvement est ignoré : habitacle de la voiture. */ cabin: number; motion: boolean; grain: number; ca: boolean; bright: number; dof: number; fade: number; fadeC: THREE.Color; stress: number; expo: number; sat: number; /** Flou de vitesse, léger, vers les bords de l'image (course-poursuite). */ rush: number }
type U = Record<string, THREE.IUniform>;
const V2 = () => new THREE.Vector2(), V3 = () => new THREE.Vector3();

/** Chaîne de rendu : HDR → AO → volumétrie → brume → flou → bloom → exposition → ACES → étalonnage. */
export class Pipeline {
  private quad = new FullScreenQuad(); private scene!: THREE.WebGLRenderTarget; private half!: THREE.WebGLRenderTarget; private half2!: THREE.WebGLRenderTarget; private vol!: THREE.WebGLRenderTarget; private comp!: THREE.WebGLRenderTarget; private mb!: THREE.WebGLRenderTarget; private mips: THREE.WebGLRenderTarget[] = []; private ups: THREE.WebGLRenderTarget[] = [];
  private lum: THREE.WebGLRenderTarget[] = []; private li = 0; snap = 3; private w = 1; private h = 1; private frame = 0; private prev = new THREE.Matrix4(); private first = true;
  private cam: U; private m: Record<string, THREE.ShaderMaterial> = {};
  state: PipeState = { motion: true, grain: 1, ca: true, bright: 1, dof: 0, fade: 0, fadeC: new THREE.Color(0, 0, 0), stress: 0, expo: 1, sat: 0.94, cabin: 0, rush: 0 };
  spot: { light: THREE.SpotLight | null; on: number; haze: number; dir: THREE.Vector3 } = { light: null, on: 0, haze: 1, dir: new THREE.Vector3() };
  constructor(private r: THREE.WebGLRenderer, private q: PipeQuality, roof: RoofMap) {
    this.cam = { tDepth: { value: null }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uNF: { value: V2() }, uCam: { value: V3() }, uFrame: { value: 0 }, uTime: G.uTime, uNoise: G.uNoise, uRoof: { value: roof.tex }, uRect: { value: roof.rect }, uFog: { value: 0.01 }, uFogC: { value: V3() }, uSunC: { value: V3() }, uSunD: { value: V3() }, uFlash: { value: 0 } };
    const mk = (frag: string, u: U, defines: Record<string, string | number> = {}) => new THREE.ShaderMaterial({ vertexShader: S.FS_VERT, fragmentShader: frag, uniforms: { ...this.cam, ...u }, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
    const v = (x: unknown = null) => ({ value: x }), arr = (n: number, f: () => unknown) => v(Array.from({ length: n }, f));
    this.m.ao = mk(S.AO_FRAG, { uRes: v(V2()), uRadius: v(0.55), uProjY: v(1) }, { DIRS: q.ao === 2 ? 7 : 5, STEPS: q.ao === 2 ? 5 : 3 }); this.m.aob = mk(S.AO_BLUR, { tIn: v(), uDir: v(V2()) });
    this.m.vol = mk(S.VOL_FRAG, { uMist: v(1.6), tSun: v(), tSpot: v(), mSun: v(new THREE.Matrix4()), mSpot: v(new THREE.Matrix4()), uSunOn: v(0), uSpotOn: v(0), uSpP: v(V3()), uSpD: v(V3()), uSpC: v(V3()), uSpA: v(0.8), uL: arr(4, () => new THREE.Vector4()), uLC: arr(4, V3), uLA: arr(4, V3), uLB: arr(4, V3) }, { STEPS: q.volSteps ?? (q.vol === 2 ? 28 : 14), MAXD: '46.' });
    this.m.comp = mk(S.COMP_FRAG, { tCol: v(), tAo: v(), tVol: v(), uAoK: v(q.ao ? 0.85 : 0), uVolPx: v(V2()) }); this.m.mb = mk(S.MB_FRAG, { tIn: v(), uPrev: v(new THREE.Matrix4()), uAmt: v(0.5), uNear: v(0) });
    this.m.down = mk(S.DOWN_FRAG, { tIn: v(), uPx: v(V2()), uFirst: v(0), uThr: v(0.9) }); this.m.up = mk(S.UP_FRAG, { tIn: v(), tAdd: v(), uPx: v(V2()), uK: v(0.85) }); this.m.lum = mk(S.LUM_FRAG, { tIn: v(), tPrev: v(), uDt: v(0), uSnap: v(1) });
    this.m.fin = mk(S.FINAL_FRAG, { tIn: v(), tBloom: v(), tLum: v(), tBlur: v(), uPx: v(V2()), uGrain: v(1), uCA: v(0.004), uVig: v(0.62), uBright: v(1), uBloom: v(0.09), uDof: v(0), uFade: v(0), uFadeC: v(this.state.fadeC), uStress: v(0), uRush: v(0), uFx: v(q.msaa ? 0 : 1), uSat: v(0.94), uExpo: v(1) });
    for (let i = 0; i < 2; i++) this.lum.push(new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }));
  }
  private get noMotion() { return !!this.q.volSteps; }
  setSize(w: number, h: number) {
    w = Math.max(2, Math.floor(w)); h = Math.max(2, Math.floor(h)); if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.dispose(); const hf = { type: THREE.HalfFloatType, depthBuffer: false } as const;
    this.scene = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.q.msaa }); this.scene.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
    const ao = this.q.ao === 2 ? 1.5 : 2, a = Math.ceil(w / ao), b = Math.ceil(h / ao); this.half = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false }); this.half2 = new THREE.WebGLRenderTarget(a, b, { depthBuffer: false });
    this.vol = new THREE.WebGLRenderTarget(Math.ceil(w * this.q.volScale), Math.ceil(h * this.q.volScale), hf); this.comp = new THREE.WebGLRenderTarget(w, h, hf); this.mb = new THREE.WebGLRenderTarget(this.noMotion ? 1 : w, this.noMotion ? 1 : h, hf);
    let x = w, y = h; for (let i = 0; i < this.q.bloomLevels; i++) { x = Math.max(2, x >> 1); y = Math.max(2, y >> 1); this.mips.push(new THREE.WebGLRenderTarget(x, y, hf)); this.ups.push(new THREE.WebGLRenderTarget(x, y, hf)); } this.first = true;
  }
  private dispose() { for (const t of [this.scene, this.half, this.half2, this.vol, this.comp, this.mb, ...this.mips, ...this.ups]) { t?.depthTexture?.dispose(); t?.dispose(); } this.mips = []; this.ups = []; }
  /** Compile en parallèle les matériaux du monde et les passes, avec les mêmes cibles qu'au rendu. */
  async compile(scene: THREE.Scene, cam: THREE.PerspectiveCamera) {
    const r = this.r, g = new THREE.PlaneGeometry(), wait: Promise<unknown>[] = [], on = (t: THREE.WebGLRenderTarget | null, s: THREE.Scene) => { r.setRenderTarget(t); wait.push(r.compileAsync(s, cam)); };
    on(this.scene, scene); const a = new THREE.Scene(), b = new THREE.Scene(); for (const [k, m] of Object.entries(this.m)) if ((k !== 'ao' && k !== 'aob') || this.q.ao) (k === 'fin' ? b : a).add(new THREE.Mesh(g, m));
    on(this.comp, a); on(null, b); await Promise.all(wait);
  }
  private pass(m: string, out: THREE.WebGLRenderTarget | null) { this.quad.material = this.m[m]; this.r.setRenderTarget(out); this.quad.render(this.r); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, env: Environment, lamps: LampManager, dt: number) {
    const r = this.r, c = this.cam, s = this.state, q = this.q; this.frame = (this.frame + 1) % 64;
    r.setRenderTarget(this.scene); r.render(scene, cam);
    c.tDepth.value = this.scene.depthTexture; c.uInvProj.value.copy(cam.projectionMatrixInverse); c.uInvView.value.copy(cam.matrixWorld); c.uNF.value.set(cam.near, cam.far); c.uCam.value.setFromMatrixPosition(cam.matrixWorld); c.uFrame.value = this.frame;
    const e = env.cur; c.uFog.value = e.fog; c.uFogC.value.fromArray(e.fogc); const k = env.sun.intensity; c.uSunC.value.set(e.sun[0] * k, e.sun[1] * k, e.sun[2] * k); c.uSunD.value.copy(env.sunDir); c.uFlash.value = env.flash;
    if (q.ao) { const u = this.m.ao.uniforms; u.uRes.value.set(this.half.width, this.half.height); u.uProjY.value = 0.5 / Math.tan((cam.fov * Math.PI) / 360); this.pass('ao', this.half); const b = this.m.aob.uniforms; b.tIn.value = this.half.texture; b.uDir.value.set(1 / this.half.width, 0); this.pass('aob', this.half2); b.tIn.value = this.half2.texture; b.uDir.value.set(0, 1 / this.half.height); this.pass('aob', this.half); }
    if (q.vol) {
      const u = this.m.vol.uniforms, sm = env.sun.shadow; const okS = env.sun.castShadow && !!sm.map?.depthTexture; u.uSunOn.value = okS ? 1 : 0; if (okS) { u.tSun.value = sm.map!.depthTexture; u.mSun.value.copy(sm.matrix); }
      const sp = this.spot.light, okP = !!sp && this.spot.on > 0.01 && !!sp.shadow.map?.depthTexture; u.uSpotOn.value = okP ? 1 : 0; if (sp?.shadow.map?.depthTexture) { u.tSpot.value = sp.shadow.map.depthTexture; } if (okP && sp) { u.mSpot.value.copy(sp.shadow.matrix); u.uSpP.value.setFromMatrixPosition(sp.matrixWorld); u.uSpD.value.copy(this.spot.dir); u.uSpA.value = Math.cos(sp.angle); const i = sp.intensity * this.spot.haze; u.uSpC.value.set(sp.color.r * i, sp.color.g * i, sp.color.b * i); }
      for (let i = 0; i < 4; i++) { const l = lamps.active[i]; if (l) { u.uL.value[i].set(l.pos.x, l.pos.y, l.pos.z, l.intensity * l.level); u.uLC.value[i].set(l.color.r, l.color.g, l.color.b); u.uLA.value[i].copy(l.min); u.uLB.value[i].copy(l.max); } else u.uL.value[i].w = 0; }
      this.pass('vol', this.vol);
    }
    const co = this.m.comp.uniforms; co.tCol.value = this.scene.texture; co.tAo.value = this.half.texture; co.uAoK.value = q.ao ? 0.85 : 0; co.tVol.value = this.vol.texture; co.uVolPx.value.set(1 / this.vol.width, 1 / this.vol.height); this.pass('comp', this.comp);
    let src = this.comp; const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    if (s.motion && !this.noMotion && !this.first) { const u = this.m.mb.uniforms; u.tIn.value = this.comp.texture; u.uPrev.value.copy(this.prev); u.uNear.value = s.cabin; u.uAmt.value = Math.min(0.5, 0.008 / Math.max(dt, 0.004)); this.pass('mb', this.mb); src = this.mb; } this.prev.copy(vp); this.first = false;
    const d = this.m.down.uniforms; let inp = src; this.mips.forEach((m, i) => { d.tIn.value = inp.texture; d.uPx.value.set(1 / inp.width, 1 / inp.height); d.uFirst.value = i === 0 ? 1 : 0; this.pass('down', m); inp = m; });
    const u = this.m.up.uniforms; for (let i = this.mips.length - 2; i >= 0; i--) { const lo = i === this.mips.length - 2 ? this.mips[i + 1] : this.ups[i + 1]; u.tIn.value = lo.texture; u.tAdd.value = this.mips[i].texture; u.uPx.value.set(1 / lo.width, 1 / lo.height); this.pass('up', this.ups[i]); }
    const lu = this.m.lum.uniforms; lu.tIn.value = this.comp.texture; lu.tPrev.value = this.lum[this.li].texture; lu.uDt.value = dt; lu.uSnap.value = this.snap > 0 ? 1 : 0; this.snap = Math.max(0, this.snap - 1); this.pass('lum', this.lum[1 - this.li]); this.li = 1 - this.li;
    // Flou de profondeur : réutilise une réduction de l'image
    d.uFirst.value = 0; d.tIn.value = src.texture; d.uPx.value.set(2 / src.width, 2 / src.height); this.pass('down', this.mips[0]);
    const f = this.m.fin.uniforms; f.tIn.value = src.texture; f.tBloom.value = this.ups[0].texture; f.tLum.value = this.lum[this.li].texture; f.tBlur.value = this.mips[0].texture; f.uPx.value.set(1 / this.w, 1 / this.h); f.uGrain.value = s.grain; f.uCA.value = s.ca ? 0.012 : 0; f.uBright.value = s.bright; f.uDof.value = s.dof; f.uFade.value = s.fade; f.uStress.value = s.stress; f.uRush.value = s.motion ? s.rush : 0; f.uSat.value = s.sat; f.uExpo.value = s.expo;
    this.pass('fin', null); r.setRenderTarget(null);
  }
}

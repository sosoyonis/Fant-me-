// Sculpture procédurale : formes lisses fusionnées par os, matériaux cel-shading et contours
import * as T from 'three';
T.ColorManagement.enabled = false; // couleurs traitées telles quelles, comme en illustration
const D = Math.PI / 180;
export class Sculpt {
  constructor() { this.b = {}; }
  _p(bone) { return this.b[bone] ||= { p: [], n: [], c: [], e: [], i: [] }; }
  _m(at = [0, 0, 0], r = [0, 0, 0]) { return new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(r[0] * D, r[1] * D, r[2] * D)), new T.Vector3(1, 1, 1)); }
  _push(bone, P, N, I, c, e, m) { const o = this._p(bone), k = o.p.length / 3, col = new T.Color(c), v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); o.p.push(v.x, v.y, v.z); v.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); o.c.push(col.r, col.g, col.b); o.e.push(e || 0); } for (const j of I) o.i.push(j + k); }
  // superellipsoïde : p=2 sphère, p=5 galet carré ; t = effilement vers le haut
  blob(bone, s, at, c, { p = 2, t = 0, r, e = 0, q = 14 } = {}) {
    const P = [], N = [], I = [], w = q, h = Math.round(q * .7); for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const th = y / h * Math.PI, ph = x / w * Math.PI * 2, d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], k = Math.pow(d.reduce((a, b) => a + Math.pow(Math.abs(b), p), 0), -1 / p), u = d.map((a) => a * k), f = 1 + t * u[1]; P.push(u[0] * s[0] * f, u[1] * s[1], u[2] * s[2] * f); const g = u.map((a, i) => Math.sign(a) * Math.pow(Math.abs(a), p - 1) / s[i]); g[1] -= t * .6 / s[1] * (Math.abs(u[0]) + Math.abs(u[2])) * .5; N.push(...g); if (y < h && x < w) { const a = y * (w + 1) + x, b = a + w + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
    this._push(bone, P, N, I, c, e, this._m(at, r)); return this;
  }
  // tube le long de points, rayon variable : membres, mèches, cornes, tuyaux
  tube(bone, pts, rad, c, { n = 10, flat = 1, e = 0, seg = 3, up = [0, 0, 1] } = {}) {
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), S = (pts.length - 1) * seg, P = [], N = [], I = [], U = new T.Vector3(...up);
    for (let i = 0; i <= S; i++) { const u = i / S, o = cv.getPoint(u), tg = cv.getTangent(u), a = new T.Vector3().crossVectors(U, tg); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); const b = new T.Vector3().crossVectors(tg, a), f = u * (rad.length - 1), j = Math.min(rad.length - 2, Math.floor(f)), w = f - j, r = rad[j] * (1 - w) + rad[j + 1] * w; for (let k = 0; k <= n; k++) { const h = k / n * Math.PI * 2, x = Math.cos(h), y = Math.sin(h) * flat; P.push(o.x + (a.x * x + b.x * y) * r, o.y + (a.y * x + b.y * y) * r, o.z + (a.z * x + b.z * y) * r); N.push(a.x * x + b.x * y / flat, a.y * x + b.y * y / flat, a.z * x + b.z * y / flat); if (i < S && k < n) { const q = i * (n + 1) + k, z = q + n + 1; I.push(q, q + 1, z, z, q + 1, z + 1); } } }
    this._push(bone, P, N, I, c, e, new T.Matrix4()); return this;
  }
  geo(bone, g, at, c, { r, e = 0 } = {}) { const n = g.index ? Array.from(g.index.array) : [...Array(g.attributes.position.count).keys()]; this._push(bone, Array.from(g.attributes.position.array), Array.from(g.attributes.normal.array), n, c, e, this._m(at, r)); return this; }
  ring(bone, R, r, at, c, o = {}) { return this.geo(bone, new T.TorusGeometry(R, r, 8, 28), at, c, o); }
  cyl(bone, a, b, h, at, c, o = {}) { return this.geo(bone, new T.CylinderGeometry(a, b, h, 22), at, c, o); }
  build(bones, mats) { for (const k in this.b) { const o = this.b[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(o.e, 1)); g.setIndex(o.i); const m = new T.Mesh(g, mats.toon); m.castShadow = true; m.frustumCulled = false; bones[k].add(m); if (mats.ink) { const l = new T.Mesh(g, mats.ink); l.frustumCulled = false; bones[k].add(l); } } }
}
export const LIGHT = { dir: { value: new T.Vector3(.5, .8, .6).normalize() }, sun: { value: new T.Color('#fff') }, amb: { value: new T.Color('#667') }, rim: { value: new T.Color('#fff') }, fxPos: { value: new T.Vector3(0, -99, 0) }, fxCol: { value: new T.Color(0, 0, 0) } };
export function toonMats(glowCol) {
  const u = { ...LIGHT, flash: { value: 0 }, fcol: { value: new T.Color('#fff') }, gcol: { value: new T.Color(glowCol) }, gl: { value: 1 }, alpha: { value: 1 }, aura: { value: 0 } };
  const toon = new T.ShaderMaterial({ uniforms: u, vertexColors: true, side: T.DoubleSide, vertexShader: `attribute float glow;varying vec3 vN,vP,vC;varying float vG;void main(){vC=color;vG=glow;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `uniform vec3 dir,sun,amb,rim,fxPos,fxCol,fcol,gcol;uniform float flash,gl,alpha,aura;varying vec3 vN,vP,vC;varying float vG;
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vP);float l=dot(n,dir);float s=smoothstep(-.02,.05,l),s2=smoothstep(.62,.68,l);vec3 c=vC*(mix(amb,sun,s)+sun*.13*s2);
    float h=pow(max(0.,dot(n,normalize(dir+v))),42.);c+=sun*smoothstep(.45,.6,h)*.22;
    float r=1.-max(0.,dot(n,v));c+=rim*smoothstep(.62,.74,r)*(.28+.35*max(0.,n.y))+gcol*aura*smoothstep(.45,.8,r)*.8;
    vec3 d=fxPos-vP;float a=1./(1.+dot(d,d)*.9);c+=vC*fxCol*a*smoothstep(-.2,.3,dot(n,normalize(d)))*1.6;
    c=mix(c,gcol*(1.2+.8*gl),vG*min(1.,gl));c=mix(c,fcol*1.3,flash);gl_FragColor=vec4(c,alpha);}` });
  const ink = new T.ShaderMaterial({ uniforms: u, vertexColors: true, side: T.BackSide, vertexShader: `varying vec3 vC;void main(){vC=color;vec4 w=modelMatrix*vec4(position,1.);float d=distance(cameraPosition,w.xyz);w.xyz+=normalize(mat3(modelMatrix)*normal)*(.0035+.0012*d);gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform float flash,alpha;uniform vec3 fcol;varying vec3 vC;void main(){gl_FragColor=vec4(mix(vC*.13,fcol,flash*.6),alpha);}` });
  return { toon, ink, u };
}
// Ruban de tissu simulé (écharpe, cape, tresse)
export class Ribbon {
  constructor(bone, at, n, seg, width, c, mats, { taper = .4, wind = 0, stiff = .0, axis = [1, 0, 0], grav = 1, c2 } = {}) {
    Object.assign(this, { bone, n, seg, width, taper, wind, stiff, grav }); this.at = new T.Vector3(...at); this.ax = new T.Vector3(...axis); this.P = [...Array(n)].map(() => new T.Vector3()); this.O = this.P.map((p) => p.clone()); this.first = 1;
    const g = this.g = new T.BufferGeometry(); this.pos = new Float32Array(n * 9); this.nor = new Float32Array(n * 9); const col = [], gl = [], I = [], a = new T.Color(c), b = new T.Color(c2 || c); for (let i = 0; i < n; i++) { const k = a.clone().lerp(b, i / (n - 1)); for (let j = 0; j < 3; j++) { col.push(k.r, k.g, k.b); gl.push(0); } if (i < n - 1) for (let j = 0; j < 2; j++) { const q = i * 3 + j; I.push(q, q + 1, q + 3, q + 3, q + 1, q + 4); } }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(gl, 1)); g.setIndex(I); this.mesh = new T.Mesh(g, mats.toon); this.mesh.frustumCulled = false; this.mesh.castShadow = true;
  }
  update(t, floor = 0) {
    const w = this.at.clone().applyMatrix4(this.bone.matrixWorld), P = this.P, O = this.O, back = new T.Vector3(0, 0, -1).transformDirection(this.bone.matrixWorld), ax = this.ax.clone().transformDirection(this.bone.matrixWorld);
    if (this.first || w.distanceTo(P[0]) > 1.5) { this.first = 0; P.forEach((p, i) => { p.copy(w).addScaledVector(back, i * this.seg * .4); p.y -= i * this.seg * .8; O[i].copy(p); }); }
    P[0].copy(w); for (let i = 1; i < this.n; i++) { const p = P[i], o = O[i], vx = (p.x - o.x) * .9, vy = (p.y - o.y) * .9, vz = (p.z - o.z) * .9; o.copy(p); const f = Math.sin(t * 5 + i * .8 + this.at.x * 9) * .0022 + this.wind; p.x += vx + back.x * (this.stiff + f); p.y += vy - .0045 * this.grav + Math.sin(t * 7 + i) * .0009; p.z += vz + back.z * (this.stiff + f); }
    for (let k = 0; k < 3; k++) for (let i = 1; i < this.n; i++) { const a = P[i - 1], b = P[i], d = b.clone().sub(a), l = d.length() || 1e-5; b.copy(a).addScaledVector(d, this.seg / l); if (b.y < floor + .02) b.y = floor + .02; }
    const X = this.pos, N = this.nor, tg = new T.Vector3(), nn = new T.Vector3(), s = new T.Vector3(); for (let i = 0; i < this.n; i++) { tg.copy(P[Math.min(this.n - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize(); nn.crossVectors(ax, tg).normalize(); s.crossVectors(tg, nn).normalize(); if (s.dot(ax) < 0) s.negate(); const h = this.width * (1 - this.taper * i / (this.n - 1)); for (let j = 0; j < 3; j++) { const q = (i * 3 + j) * 3, z = (j - 1) * h; X[q] = P[i].x + s.x * z + (j === 1 ? nn.x * h * .25 : 0); X[q + 1] = P[i].y + s.y * z + (j === 1 ? nn.y * h * .25 : 0); X[q + 2] = P[i].z + s.z * z + (j === 1 ? nn.z * h * .25 : 0); N[q] = nn.x + s.x * (j - 1) * .6; N[q + 1] = nn.y + s.y * (j - 1) * .6; N[q + 2] = nn.z + s.z * (j - 1) * .6; } }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
  }
}

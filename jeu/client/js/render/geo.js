// Sculpture procédurale : formes lisses fusionnées par os, matériaux cel-shading et contours
import * as T from '../../vendor/three.module.min.js';
T.ColorManagement.enabled = false; // couleurs traitées telles quelles, comme en illustration
const D = Math.PI / 180;
export const DETAIL = { q: 1, k: 1 }; // q : niveau de qualité, k : finesse des volumes
export class Sculpt {
  constructor(mt, cm) { this.b = {}; this.mt = mt; this.cm = cm; this.fm = null; } // cm : recoloration (éveils), fm : matière imposée
  mat(m = null) { this.fm = m; return this; }
  _p(bone) { return this.b[bone] ||= { p: [], n: [], c: [], e: [], i: [], m: [] }; }
  _m(at = [0, 0, 0], r = [0, 0, 0]) { return new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(r[0] * D, r[1] * D, r[2] * D)), new T.Vector3(1, 1, 1)); }
  _push(bone, P, N, I, c, e, m) { const M = this.fm ?? (this.mt ? this.mt(c, bone) : 8); if (this.cm) [c, e] = this.cm(c, e || 0, bone); const o = this._p(bone), k = o.p.length / 3, col = new T.Color(c), v = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m); for (let i = 0; i < P.length; i += 3) { v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m); o.p.push(v.x, v.y, v.z); v.set(N[i], N[i + 1], N[i + 2]).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); o.c.push(col.r, col.g, col.b); o.e.push(e || 0); o.m.push(M); } for (const j of I) o.i.push(j + k); }
  // superellipsoïde : p=2 sphère, p=5 galet carré ; t = effilement vers le haut
  blob(bone, s, at, c, { p = 2, t = 0, r, e = 0, q = 14 } = {}) { q = Math.round(q * DETAIL.k);
    const P = [], N = [], I = [], w = q, h = Math.round(q * .7); for (let y = 0; y <= h; y++) for (let x = 0; x <= w; x++) { const th = y / h * Math.PI, ph = x / w * Math.PI * 2, d = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)], k = Math.pow(d.reduce((a, b) => a + Math.pow(Math.abs(b), p), 0), -1 / p), u = d.map((a) => a * k), f = 1 + t * u[1]; P.push(u[0] * s[0] * f, u[1] * s[1], u[2] * s[2] * f); const g = u.map((a, i) => Math.sign(a) * Math.pow(Math.abs(a), p - 1) / s[i]); g[1] -= t * .6 / s[1] * (Math.abs(u[0]) + Math.abs(u[2])) * .5; N.push(...g); if (y < h && x < w) { const a = y * (w + 1) + x, b = a + w + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } }
    this._push(bone, P, N, I, c, e, this._m(at, r)); return this;
  }
  // tube le long de points, rayon variable : membres, mèches, cornes, tuyaux
  tube(bone, pts, rad, c, { n = 10, flat = 1, e = 0, seg = 3, up = [0, 0, 1] } = {}) { if (n > 5) n = Math.round(n * DETAIL.k); if (DETAIL.k > 1) seg += 1;
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p))), S = (pts.length - 1) * seg, P = [], N = [], I = [], U = new T.Vector3(...up);
    for (let i = 0; i <= S; i++) { const u = i / S, o = cv.getPoint(u), tg = cv.getTangent(u), a = new T.Vector3().crossVectors(U, tg); if (a.lengthSq() < 1e-4) a.set(1, 0, 0); a.normalize(); const b = new T.Vector3().crossVectors(tg, a), f = u * (rad.length - 1), j = Math.min(rad.length - 2, Math.floor(f)), w = f - j, r = rad[j] * (1 - w) + rad[j + 1] * w; for (let k = 0; k <= n; k++) { const h = k / n * Math.PI * 2, x = Math.cos(h), y = Math.sin(h) * flat; P.push(o.x + (a.x * x + b.x * y) * r, o.y + (a.y * x + b.y * y) * r, o.z + (a.z * x + b.z * y) * r); N.push(a.x * x + b.x * y / flat, a.y * x + b.y * y / flat, a.z * x + b.z * y / flat); if (i < S && k < n) { const q = i * (n + 1) + k, z = q + n + 1; I.push(q, q + 1, z, z, q + 1, z + 1); } } }
    this._push(bone, P, N, I, c, e, new T.Matrix4()); return this;
  }
  geo(bone, g, at, c, { r, e = 0 } = {}) { const n = g.index ? Array.from(g.index.array) : [...Array(g.attributes.position.count).keys()]; this._push(bone, Array.from(g.attributes.position.array), Array.from(g.attributes.normal.array), n, c, e, this._m(at, r)); return this; }
  ring(bone, R, r, at, c, o = {}) { return this.geo(bone, new T.TorusGeometry(R, r, 8, 28), at, c, o); }
  cyl(bone, a, b, h, at, c, o = {}) { return this.geo(bone, new T.CylinderGeometry(a, b, h, 22), at, c, o); }
  build(bones, mats) { const L = []; for (const k in this.b) { const o = this.b[k], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(o.n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(o.c, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(o.e, 1)); g.setAttribute('mt', new T.Float32BufferAttribute(o.m, 1)); g.setAttribute('op', g.attributes.position); g.setIndex(o.i); const m = new T.Mesh(g, mats.toon); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; bones[k].add(m); L.push(m); if (mats.ink) { const l = new T.Mesh(g, mats.ink); l.frustumCulled = false; bones[k].add(l); L.push(l); } } return L; }
}
export const LIGHT = { dir: { value: new T.Vector3(.5, .8, .6).normalize() }, sun: { value: new T.Color('#fff') }, amb: { value: new T.Color('#667') }, rim: { value: new T.Color('#fff') }, fxPos: { value: new T.Vector3(0, -99, 0) }, fxCol: { value: new T.Color(0, 0, 0) } };
const N3 = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec3 bmp(vec3 P,vec3 n,float h){vec3 a=dFdx(P),b=dFdy(P),r=cross(b,n),s=cross(n,a);float d=dot(a,r);vec3 g=sign(d)*(dFdx(h)*r+dFdy(h)*s);return normalize(max(abs(d),1e-9)*n-g);}`;
// Relief, usure et grain ajoutés aux matériaux des décors (coordonnées de l'objet : rien ne glisse quand il bouge)
export function rough(m, k = 1) { if (!DETAIL.q) return m; m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp,vVp;').replace('#include <project_vertex>', `#include <project_vertex>
    vec3 oS=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz)),oO=modelMatrix[3].xyz*0.;
    #ifdef USE_INSTANCING
    oS*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));oO=instanceMatrix[3].xyz*3.1;
    #endif
    vOp=position*oS+oO;vVp=mvPosition.xyz;`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOp,vVp;' + N3).replace('#include <map_fragment>', `#include <map_fragment>
    float dW=length(fwidth(vOp)),dF=1.-smoothstep(.03,.16,dW),dG=1.-smoothstep(.006,.03,dW);float dA=n3(vOp*.9),dB=n3(vOp*4.3+7.),dC=dF>0.?n3(vOp*17.):.5,dD=dG>0.?n3(vOp*62.):.5;float dH=dB*.6+mix(.5,dC,dF)*.3+mix(.5,dD,dG)*.14;float dK=smoothstep(.035,.0,abs(dB-.5+(dC-.5)*.16))*dF;
    diffuseColor.rgb*=(.74+.3*dA+.34*(dH-.5)*1.6)*(1.-dK*.34);diffuseColor.rgb*=mix(vec3(1.06,1.,.94),vec3(.94,1.,1.07),dA);`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
    normal=bmp(vVp,normal,(dH*.05-dK*.012)*(${k.toFixed(2)})*(1.-smoothstep(.05,.3,dW)));`); }; m.customProgramCacheKey = () => 'rough' + k; return m; }
export function toonMats(glowCol) {
  const u = { ...LIGHT, flash: { value: 0 }, fcol: { value: new T.Color('#fff') }, gcol: { value: new T.Color(glowCol) }, gl: { value: 1 }, alpha: { value: 1 }, aura: { value: 0 } };
  // matières (attribut mt) : 0 tissu, 1 peau, 2 métal, 3 cheveux, 4 cuir, 5 pierre, 6 fourrure, 7 métal rouillé, 8 neutre
  const toon = new T.ShaderMaterial({ uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.lights), ...u }, lights: true, defines: DETAIL.q ? { DT: 1 } : {}, vertexColors: true, side: T.DoubleSide, vertexShader: `#include <common>
    #include <shadowmap_pars_vertex>
    attribute float glow,mt;attribute vec3 op;varying vec3 vN,vP,vC,vO,vT;varying float vG,vM;void main(){vC=color;vG=glow;vM=mt;vO=op;vec4 worldPosition=modelMatrix*vec4(position,1.);vP=worldPosition.xyz;vN=normalize(mat3(modelMatrix)*normal);vT=mat3(modelMatrix)*vec3(.05,1.,.05);vec3 transformedNormal=normalize(normalMatrix*normal);
    #include <shadowmap_vertex>
    gl_Position=projectionMatrix*viewMatrix*worldPosition;}`,
    fragmentShader: `#include <common>
    #include <packing>
    #include <lights_pars_begin>
    #include <shadowmap_pars_fragment>
    #include <shadowmask_pars_fragment>
    uniform vec3 dir,sun,amb,rim,fxPos,fxCol,fcol,gcol;uniform float flash,gl,alpha,aura;varying vec3 vN,vP,vC,vO,vT;varying float vG,vM;${N3}
    void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vP),al=vC;int M=int(vM+.5);float gls=.05,shn=14.,wr=.12,mt=0.,st=.5,fz=0.;
    #ifdef DT
    float w=length(fwidth(vO)),f1=1.-smoothstep(.004,.02,w),f2=1.-smoothstep(.0004,.0017,w),H=0.;
    if(M==0){float a=n3(vO*vec3(15.,6.,15.)),b=n3(vO*vec3(34.,13.,34.)+4.);float r=1.-abs(a*2.-1.);H=r*r*.016+b*.006;float k=sin(vO.x*900.+vO.z*900.)*sin(vO.y*900.);H+=k*.0004*f2;al*=(.86+.22*r)*(1.+k*.09*f2);al*=.94+.12*n3(vO*70.)*f1;fz=.5;gls=.03;}
    else if(M==1||M==3){}
    else if(M==2||M==7){float a=n3(vO*vec3(30.,260.,30.)),b=n3(vO*38.),c=n3(vO*120.);H=a*.0006*f2+smoothstep(.6,.76,b)*-.001;al*=.86+.2*a*f1;mt=.75;gls=.9;shn=52.;if(M==7){float r=smoothstep(.42,.62,n3(vO*17.)*.7+c*.3);al=mix(al,vec3(.42,.2,.1)*(.7+.6*c),r*.75);mt*=1.-r*.8;gls*=1.-r*.8;H+=r*.002+c*.0006;}}
    else if(M==4){float a=n3(vO*150.),b=n3(vO*22.),c=n3(vO*vec3(60.,20.,60.));H=a*.0012*f1+b*.005+smoothstep(.4,.6,c)*.0009;al*=.8+.28*b+.1*a*f1;gls=.34;shn=30.;}
    else if(M==5){float a=n3(vO*13.),b=n3(vO*46.),c=n3(vO*150.);float k=smoothstep(.05,.0,abs(a-.5+(b-.5)*.2));H=a*.02+b*.007+c*.0016*f1-k*.012;al*=(.68+.34*b+.2*c*f1)*(1.-k*.5);gls=.08;}
    else if(M==6){float a=n3(vO*vec3(190.,26.,190.)),b=n3(vO*vec3(60.,14.,60.));H=a*.0026*f1+b*.004;al*=.62+.3*b+.36*a*f1;wr=.45;fz=1.;gls=.02;}
    else{float a=n3(vO*16.),b=n3(vO*70.);H=a*.012+b*.003*f1;al*=.84+.2*a+.1*b*f1;}
    if(M!=1&&M!=3)n=bmp(vP,n,H);
    float sm=getShadowMask();
    #else
    float sm=1.;
    #endif
    if(M==1||M==3){float l=dot(n,dir),s=smoothstep(-.02,.05,l),s2=smoothstep(.62,.68,l);vec3 c=al*(mix(amb,sun,s)+sun*.13*s2);c+=sun*smoothstep(.45,.6,pow(max(0.,dot(n,normalize(dir+v))),42.))*.22;float r=1.-max(0.,dot(n,v));c+=rim*smoothstep(.62,.74,r)*(.28+.35*max(0.,n.y))+gcol*aura*smoothstep(.45,.8,r)*.8;vec3 q=fxPos-vP;float a=1./(1.+dot(q,q)*.9);c+=al*fxCol*a*smoothstep(-.2,.3,dot(n,normalize(q)))*1.6;c=mix(c,gcol*(1.2+.8*gl),vG*min(1.,gl));c=mix(c,fcol*1.3,flash);gl_FragColor=vec4(c,alpha);return;}
    float l=dot(n,dir),nv=max(0.,dot(n,v)),d=clamp((l+wr)/(1.+wr),0.,1.);d=mix(d,smoothstep(-.04,.3,l),.45)*mix(sm,1.,wr*.3);vec3 hd=normalize(dir+v);float nh=max(0.,dot(n,hd));
    vec3 am=amb*mix(vec3(.66,.6,.62),vec3(1.12),n.y*.5+.5);vec3 c=al*mix(am,sun*1.1,d);
    c+=sun*gls*pow(nh,shn)*(shn+8.)*.035*mix(vec3(1.),al*1.5,mt)*(.12+.88*d);
    if(mt>0.){vec3 r=reflect(-v,n);float e=smoothstep(-.25,.75,r.y),k=smoothstep(.12,.0,abs(r.y-.12));c=mix(c,al*(mix(amb*.3,mix(rim,sun,.6)*1.25,e)+sun*k*.8),mt*.7);}
    float r=1.-nv,r3=r*r*r;c+=al*amb*fz*r3*1.2;c+=rim*r3*(.35+.55*max(0.,n.y))*(.45+.55*sm);c+=rim*smoothstep(.66,.8,r)*.16+gcol*aura*smoothstep(.4,.9,r)*.8;
    vec3 q=fxPos-vP;float a=1./(1.+dot(q,q)*.9);c+=al*fxCol*a*smoothstep(-.2,.9,dot(n,normalize(q)))*2.;
    c=mix(c,gcol*(1.15+.8*gl)*(.7+.5*nv),vG*min(1.,gl));c=mix(c,fcol*1.3,flash);gl_FragColor=vec4(c,alpha);}` });
  const ink = new T.ShaderMaterial({ uniforms: u, vertexColors: true, side: T.BackSide, vertexShader: `varying vec3 vC;void main(){vC=color;vec4 w=modelMatrix*vec4(position,1.);float d=distance(cameraPosition,w.xyz);w.xyz+=normalize(mat3(modelMatrix)*normal)*(.0008+.0008*min(d,9.));gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: `uniform float flash,alpha;uniform vec3 fcol;varying vec3 vC;void main(){gl_FragColor=vec4(mix(vC*.16,fcol,flash*.6),alpha);}` });
  return { toon, ink, u };
}
// Ruban de tissu simulé (écharpe, cape, tresse)
export class Ribbon {
  constructor(bone, at, n, seg, width, c, mats, { taper = .4, wind = 0, stiff = .0, axis = [1, 0, 0], grav = 1, c2, mt = 0, e = 0 } = {}) {
    Object.assign(this, { bone, n, seg, width, taper, wind, stiff, grav }); this.at = new T.Vector3(...at); this.ax = new T.Vector3(...axis); this.P = [...Array(n)].map(() => new T.Vector3()); this.O = this.P.map((p) => p.clone()); this.first = 1;
    const g = this.g = new T.BufferGeometry(); this.pos = new Float32Array(n * 9); this.nor = new Float32Array(n * 9); const col = [], gl = [], I = [], a = new T.Color(c), b = new T.Color(c2 || c); for (let i = 0; i < n; i++) { const k = a.clone().lerp(b, i / (n - 1)); for (let j = 0; j < 3; j++) { col.push(k.r, k.g, k.b); gl.push(e * Math.min(1, i / (n - 1) * 1.6)); } if (i < n - 1) for (let j = 0; j < 2; j++) { const q = i * 3 + j; I.push(q, q + 1, q + 3, q + 3, q + 1, q + 4); } }
    g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('normal', new T.BufferAttribute(this.nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setAttribute('glow', new T.Float32BufferAttribute(gl, 1)); g.setAttribute('mt', new T.Float32BufferAttribute(gl.map(() => mt), 1)); g.setAttribute('op', new T.Float32BufferAttribute(gl.flatMap((_, i) => [(i % 3 - 1) * width, -Math.floor(i / 3) * seg, at[0] * 7]), 3)); g.setIndex(I); this.mesh = new T.Mesh(g, mats.toon); this.mesh.frustumCulled = false; this.mesh.castShadow = this.mesh.receiveShadow = true;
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

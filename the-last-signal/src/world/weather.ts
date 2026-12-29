import * as THREE from 'three';
import type { Physics } from '../core/physics';
import { G } from './materials';
import { terrainHeight } from './terrain';
import { Rng } from '../core/util';

/** Carte de hauteur des toits (0,5 m) : la pluie, la brume et la poussière savent où il fait « dehors ». */
export function roofMap(ph: Physics) {
  const x0 = -135, z0 = -215, w = 420, h = 520, d = new Float32Array(w * h * 2);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i * 0.5, z = z0 + j * 0.5; const g = terrainHeight(x, z), hit = ph.raycast(x, 14, z, 0, -1, 0, 30, { dynamic: false, tagSkip: 'tree' }); const top = hit ? Math.max(hit.y, g) : g; d[(j * w + i) * 2] = top; d[(j * w + i) * 2 + 1] = top - g > 2.2 ? 1 : 0; }
  const t = new THREE.DataTexture(d, w, h, THREE.RGFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return { tex: t, rect: new THREE.Vector4(x0, z0, w * 0.5, h * 0.5), at: (x: number, z: number) => { const i = Math.round((x - x0) * 2), j = Math.round((z - z0) * 2); return i < 0 || j < 0 || i >= w || j >= h ? { top: terrainHeight(x, z), roof: false } : { top: d[(j * w + i) * 2], roof: d[(j * w + i) * 2 + 1] > 0.5 }; } };
}
export type RoofMap = ReturnType<typeof roofMap>;
const ROOF = `uniform sampler2D uRoof; uniform vec4 uRect; vec2 roofAt(vec2 p){ vec2 u=(p-uRect.xy)/uRect.zw; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return vec2(-3.,0.); return texture2D(uRoof,u).rg; }`;

/** Particules 100 % GPU (aucune allocation par image) + réserve CPU recyclée pour les effets ponctuels. */
export class Weather {
  group = new THREE.Group(); rain = 0; private rainU; private splashU; private dustU; private leafU; private mats: THREE.ShaderMaterial[] = [];
  private pool: { p: THREE.Vector3; v: THREE.Vector3; life: number; max: number; size: number }[] = []; private poolGeo: THREE.BufferGeometry; private head = 0;
  constructor(roof: RoofMap, q: { rain: number; dust: number }) {
    const base = { uTime: G.uTime, uWind: G.uWind, uCam: { value: new THREE.Vector3() }, uRoof: { value: roof.tex }, uRect: { value: roof.rect }, uAmt: { value: 0 }, uLight: { value: new THREE.Color(0.02, 0.02, 0.03) }, uFPos: { value: new THREE.Vector3() }, uFDir: { value: new THREE.Vector3(0, 0, -1) }, uFOn: { value: 0 }, uLamp: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uLampC: { value: Array.from({ length: 4 }, () => new THREE.Color()) } };
    const LIT = `uniform vec3 uLight,uFPos,uFDir; uniform float uFOn; uniform vec4 uLamp[4]; uniform vec3 uLampC[4]; vec3 lit(vec3 p){ vec3 c=uLight; vec3 d=p-uFPos; float l=length(d); d/=max(l,.01); float s=smoothstep(.86,.97,dot(d,uFDir)); c+=vec3(1.,.93,.8)*uFOn*s/(1.+.12*l*l); for(int i=0;i<4;i++){ vec3 e=uLamp[i].xyz-p; c+=uLampC[i]*uLamp[i].w/(1.+dot(e,e)*1.4); } return c; }`;
    const inst = (n: number, geo: THREE.BufferGeometry, vs: string, fs: string, blend: THREE.Blending = THREE.NormalBlending) => {
      const g = new THREE.InstancedBufferGeometry(); g.index = geo.index; g.setAttribute('position', geo.attributes.position); g.setAttribute('uv', geo.attributes.uv); const r = new Rng(n), s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = r.next(); g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4)); g.instanceCount = n;
      const m = new THREE.ShaderMaterial({ vertexShader: ROOF + LIT + vs, fragmentShader: fs, uniforms: base, transparent: true, depthWrite: false, blending: blend, side: THREE.DoubleSide }); this.mats.push(m); const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 20; this.group.add(me); return { g, me, n, u: base };
    };
    const quad = new THREE.PlaneGeometry(1, 1);
    this.rainU = inst(q.rain, quad, `attribute vec4 seed; uniform float uTime,uWind,uAmt; uniform vec3 uCam; varying float vA; varying vec2 vU; varying vec3 vC;
      void main(){ vec3 R=vec3(26.,16.,26.); float sp=9.+3.*seed.w; vec3 w=vec3(uWind*1.7,-sp,uWind*.6); vec3 p=seed.xyz*R+w*uTime; p=mod(p-uCam+R*.5,R)-R*.5+uCam; vec2 rf=roofAt(p.xz); float ok=step(rf.x,p.y)*step(seed.w,uAmt); float dist=distance(p,uCam);
      vec3 dir=normalize(w); vec3 side=normalize(cross(dir,p-uCam)); p+=dir*position.y*(.30+.32*uAmt)+side*position.x*.0065*(1.+dist*.11); vA=ok*smoothstep(.35,1.2,dist)*(.5+.5*seed.x)*smoothstep(13.,6.,dist); vU=uv; vC=lit(p); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(ok<.5) gl_Position=vec4(2.); }`,
      `varying float vA; varying vec2 vU; varying vec3 vC; void main(){ float a=smoothstep(.5,0.,abs(vU.x-.5))*smoothstep(0.,.3,vU.y)*smoothstep(1.,.6,vU.y); gl_FragColor=vec4(vC*3.+.012,a*vA*.34); }`);
    this.splashU = inst(Math.floor(q.rain / 5), quad, `attribute vec4 seed; uniform float uTime,uAmt; uniform vec3 uCam; varying vec2 vU; varying float vA; varying vec3 vC;
      void main(){ float t=uTime*2.4+seed.w*7.; float k=floor(t),f=fract(t); vec2 o=fract(seed.xy+vec2(k*.618,k*.754))*18.-9.; vec2 c=floor(uCam.xz)+o; vec2 rf=roofAt(c); vec3 p=vec3(c.x,rf.x+.025,c.y); float ok=step(seed.z,uAmt)*step(rf.y,.5); float s=.008+.034*f; vA=ok*(1.-f)*(1.-f)*.3; vU=uv; vC=lit(p+vec3(0.,.2,0.)); p.xz+=position.xy*s*2.; p.y+=0.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(ok<.5) gl_Position=vec4(2.); }`,
      `varying vec2 vU; varying float vA; varying vec3 vC; void main(){ float r=length(vU-.5)*2.; float a=smoothstep(1.,.85,r)*smoothstep(.55,.85,r); gl_FragColor=vec4(min(vC*1.4,vec3(.5))+.01,a*vA); }`);
    this.dustU = inst(q.dust, quad, `attribute vec4 seed; uniform float uTime,uWind; uniform vec3 uCam; varying vec2 vU; varying float vA; varying vec3 vC;
      void main(){ vec3 R=vec3(7.,4.,7.); vec3 p=seed.xyz*R+vec3(sin(uTime*.13+seed.w*40.)*.6,cos(uTime*.09+seed.x*30.)*.35-uTime*.012,cos(uTime*.11+seed.y*50.)*.6); p=mod(p-uCam+R*.5,R)-R*.5+uCam; vec2 rf=roofAt(p.xz); float inn=rf.y*step(p.y,rf.x); float d=distance(p,uCam); vC=lit(p); float tw=.55+.45*sin(uTime*(.6+seed.w)+seed.x*20.); vA=inn*smoothstep(.25,.8,d)*smoothstep(3.6,1.8,d)*tw; vec4 v=viewMatrix*vec4(p,1.); v.xy+=position.xy*(.0045+.005*seed.w); vU=uv; gl_Position=projectionMatrix*v; }`,
      `varying vec2 vU; varying float vA; varying vec3 vC; void main(){ float a=smoothstep(.5,.1,length(vU-.5)); gl_FragColor=vec4(vC*2.2,a*vA*.5); }`, THREE.AdditiveBlending);
    this.leafU = inst(90, quad, `attribute vec4 seed; uniform float uTime,uWind; uniform vec3 uCam; varying vec2 vU; varying float vA; varying vec3 vC; varying float vS;
      void main(){ vec3 R=vec3(30.,9.,30.); vec3 w=vec3(uWind*2.6+.3,-.55-.3*seed.w,uWind*1.1); vec3 p=seed.xyz*R+w*uTime; p=mod(p-uCam+R*.5,R)-R*.5+uCam; p.x+=sin(uTime*1.7+seed.w*30.)*.5; p.z+=cos(uTime*1.3+seed.x*30.)*.5; vec2 rf=roofAt(p.xz); float ok=step(rf.x,p.y)*step(rf.y,.5)*step(p.x,-0.+999.)*step(-92.,p.x); float a=uTime*(2.+seed.x*3.)+seed.y*20.; mat2 m=mat2(cos(a),-sin(a),sin(a),cos(a)); vec3 l=vec3(position.xy*vec2(.075,.05),0.); l.yz=m*l.yz; l.xz=m*l.xz; p+=l; vC=lit(p)+uLight*2.; vA=ok; vU=uv; vS=seed.w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(ok<.5) gl_Position=vec4(2.); }`,
      `varying vec2 vU; varying float vA; varying vec3 vC; varying float vS; void main(){ vec2 q=vU-.5; if(abs(q.y)>.5*(1.-4.*q.x*q.x)) discard; gl_FragColor=vec4(vC*mix(vec3(.35,.17,.05),vec3(.2,.13,.06),vS)*1.6,1.); }`);
    // Réserve pour poussière de porte, éclaboussures de pas, buée
    const N = 160; this.poolGeo = new THREE.BufferGeometry(); this.poolGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); this.poolGeo.setAttribute('pa', new THREE.BufferAttribute(new Float32Array(N * 2), 2)); for (let i = 0; i < N; i++) this.pool.push({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), life: 0, max: 1, size: 0.1 });
    const pm = new THREE.ShaderMaterial({ uniforms: base, transparent: true, depthWrite: false, vertexShader: LIT + `attribute vec2 pa; varying float vA; varying vec3 vC; void main(){ vA=pa.x; vC=lit(position); vec4 v=viewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=pa.y*700./max(-v.z,.2); }`, fragmentShader: `varying float vA; varying vec3 vC; void main(){ float r=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*1.6,smoothstep(.5,.0,r)*vA); }` }); const pts = new THREE.Points(this.poolGeo, pm); pts.frustumCulled = false; pts.renderOrder = 21; this.group.add(pts);
  }
  puff(x: number, y: number, z: number, n: number, o: { size?: number; up?: number; spread?: number; life?: number } = {}) { for (let i = 0; i < n; i++) { const q = this.pool[(this.head = (this.head + 1) % this.pool.length)], s = o.spread ?? 0.4; q.p.set(x + (Math.random() - 0.5) * s, y + Math.random() * 0.1, z + (Math.random() - 0.5) * s); q.v.set((Math.random() - 0.5) * 0.5, (o.up ?? 0.15) * (0.5 + Math.random()), (Math.random() - 0.5) * 0.5); q.life = q.max = (o.life ?? 2.2) * (0.6 + Math.random() * 0.6); q.size = (o.size ?? 0.05) * (0.6 + Math.random()); } }
  update(dt: number, cam: THREE.Vector3, amt: number, light: THREE.Color, flash: { pos: THREE.Vector3; dir: THREE.Vector3; on: number }, lamps: { x: number; y: number; z: number; i: number; c: THREE.Color }[]) {
    const u = this.rainU.u; u.uCam.value.copy(cam); u.uAmt.value = amt; u.uLight.value.copy(light); u.uFPos.value.copy(flash.pos); u.uFDir.value.copy(flash.dir); u.uFOn.value = flash.on;
    for (let i = 0; i < 4; i++) { const l = lamps[i]; if (l) { u.uLamp.value[i].set(l.x, l.y, l.z, l.i); u.uLampC.value[i].copy(l.c); } else u.uLamp.value[i].w = 0; }
    this.rainU.me.visible = this.splashU.me.visible = amt > 0.02; this.dustU.me.visible = true; this.leafU.me.visible = G.uWind.value > 0.2;
    const P = this.poolGeo.attributes.position as THREE.BufferAttribute, A = this.poolGeo.attributes.pa as THREE.BufferAttribute;
    this.pool.forEach((q, i) => { if (q.life > 0) { q.life -= dt; q.v.multiplyScalar(1 - 1.2 * dt); q.p.addScaledVector(q.v, dt); } const t = q.life > 0 ? q.life / q.max : 0; P.setXYZ(i, q.p.x, t > 0 ? q.p.y : -99, q.p.z); A.setXY(i, t * (1 - t) * 1.1, q.size * (2 - t)); }); P.needsUpdate = A.needsUpdate = true;
  }
}

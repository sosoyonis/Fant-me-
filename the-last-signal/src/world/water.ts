import * as THREE from 'three';
import { G } from './materials';
/** Eau du hangar : réflexion plane (fréquence et résolution adaptatives), ondulations, gouttes, fond visible. */
export class FloodWater {
  mesh: THREE.Mesh; rt: THREE.WebGLRenderTarget; private cam = new THREE.PerspectiveCamera(); private u; private acc = 0; private ring = 0; level: number; private lastPos = new THREE.Vector3(); private lastDir = new THREE.Vector3(); cost = 0;
  constructor(parent: THREE.Object3D, x0: number, x1: number, z0: number, z1: number, y: number, public scale: number) {
    this.level = y; this.rt = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType });
    this.u = { tRef: { value: this.rt.texture }, uM: { value: new THREE.Matrix4() }, uTime: G.uTime, uNoise: G.uNoise, uRings: { value: Array.from({ length: 12 }, () => new THREE.Vector4(0, 0, -99, 0)) }, uAmb: { value: new THREE.Color(0.01, 0.012, 0.015) }, uL: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uLC: { value: Array.from({ length: 4 }, () => new THREE.Color()) }, uFP: { value: new THREE.Vector3() }, uFD: { value: new THREE.Vector3() }, uFO: { value: 0 }, uOn: { value: scale > 0 ? 1 : 0 } };
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1); g.rotateX(-Math.PI / 2);
    const m = new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: true, vertexShader: `varying vec3 vW; varying vec4 vR; uniform mat4 uM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vR=uM*w; gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: `varying vec3 vW; varying vec4 vR; uniform sampler2D tRef,uNoise; uniform float uTime,uFO,uOn; uniform vec4 uRings[12],uL[4]; uniform vec3 uAmb,uLC[4],uFP,uFD;
      void main(){ vec2 p=vW.xz; vec2 n=(texture2D(uNoise,p*.11+uTime*vec2(.012,.007)).rg-.5)*.05+(texture2D(uNoise,p*.37-uTime*vec2(.016,-.011)).gb-.5)*.035;
       for(int i=0;i<12;i++){ vec4 r=uRings[i]; float a=uTime-r.z; if(a<0.||a>3.5) continue; vec2 d=p-r.xy; float l=length(d); float e=l-a*.75; float k=exp(-e*e*60.)*exp(-a*1.4)*r.w; n+=normalize(d+1e-4)*sin(e*42.)*k*.16; }
       vec3 N=normalize(vec3(n.x,1.,n.y)), V=normalize(cameraPosition-vW); float fr=.05+.95*pow(1.-max(dot(N,V),0.),3.4); vec2 u=vR.xy/vR.w*.5+.5+n*vec2(.55,.9); vec3 ref=mix(uAmb*.8,texture2D(tRef,clamp(u,.002,.998)).rgb,uOn);
       vec3 deep=vec3(.0085,.0105,.0095); vec3 li=uAmb; vec3 sp=vec3(0.); for(int i=0;i<4;i++){ if(uL[i].w<=0.) continue; vec3 L=uL[i].xyz-vW; float d2=dot(L,L); L=normalize(L); li+=uLC[i]*uL[i].w*max(L.y,0.)/(1.+d2)*.35; sp+=uLC[i]*uL[i].w*pow(max(dot(N,normalize(L+V)),0.),380.)*2.2/(1.+d2*.2); }
       { vec3 L=uFP-vW; float d2=dot(L,L); vec3 q=normalize(L); float c=smoothstep(.88,.97,dot(-q,uFD)); li+=vec3(1.,.93,.8)*uFO*c*14./(1.+d2); sp+=vec3(1.,.93,.8)*uFO*c*pow(max(dot(N,normalize(q+V)),0.),260.)*9./(1.+d2*.1); }
       float film=smoothstep(.55,.75,texture2D(uNoise,p*.05+uTime*.002).r*.6+texture2D(uNoise,p*.21).g*.4); vec3 col=mix(deep*(li*9.),ref,fr)+sp; col+=li*film*vec3(.018,.017,.013);
       gl_FragColor=vec4(col,clamp(.55+fr*.6+film*.15,0.,.97)); }` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); this.mesh.renderOrder = 4; this.mesh.name = 'floodwater'; parent.add(this.mesh);
  }
  drop(x: number, z: number, s = 1) { this.ring = (this.ring + 1) % 12; this.u.uRings.value[this.ring].set(x, z, G.uTime.value, s); }
  update(r: THREE.WebGLRenderer, scene: THREE.Scene, main: THREE.PerspectiveCamera, dt: number, o: { amb: THREE.Color; lamps: { pos: THREE.Vector3; color: THREE.Color; i: number }[]; fpos: THREE.Vector3; fdir: THREE.Vector3; fon: number; visible: boolean }) {
    this.mesh.position.y = this.level; const u = this.u; u.uAmb.value.copy(o.amb); for (let i = 0; i < 4; i++) { const l = o.lamps[i]; if (l) { u.uL.value[i].set(l.pos.x, l.pos.y, l.pos.z, l.i); u.uLC.value[i].copy(l.color); } else u.uL.value[i].w = 0; } u.uFP.value.copy(o.fpos); u.uFD.value.copy(o.fdir); u.uFO.value = o.fon;
    if (!o.visible || !this.scale) return; this.acc += dt;
    // Fréquence adaptative : rapide quand la caméra bouge, ~8 Hz à l'arrêt
    const p = main.getWorldPosition(new THREE.Vector3()), d = main.getWorldDirection(new THREE.Vector3()), mv = p.distanceTo(this.lastPos) > 0.01 || d.angleTo(this.lastDir) > 0.004; if (this.acc < (mv ? 0.03 : 0.12)) return; this.acc = 0; this.lastPos.copy(p); this.lastDir.copy(d);
    const s = r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(64, Math.floor(s.x * this.scale)), h = Math.max(64, Math.floor(s.y * this.scale)); if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h);
    const c = this.cam; c.copy(main, false); c.position.set(p.x, 2 * this.level - p.y, p.z); c.up.set(0, 1, 0); const t = p.clone().add(d); t.y = 2 * this.level - t.y; c.lookAt(t); c.updateMatrixWorld(); c.projectionMatrix.copy(main.projectionMatrix);
    const pl = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.level + 0.02).applyMatrix4(c.matrixWorldInverse), q = new THREE.Vector4(), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements; q.set((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(q)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    u.uM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.mesh.visible = false; const au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; const old = r.getRenderTarget(); r.setRenderTarget(this.rt); r.render(scene, c); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; this.mesh.visible = true;
  }
}

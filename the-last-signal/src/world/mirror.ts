import * as THREE from 'three';
import { G } from './materials';
/** Miroir mural : reflet plan de la pièce. Ne coûte rien tant qu'on n'est pas dans la pièce. `cast` ne montre des corps que dans le reflet. */
export class Mirror {
  mesh: THREE.Mesh; private rt: THREE.WebGLRenderTarget; private cam = new THREE.PerspectiveCamera(); private u; private skip = 0;
  constructor(parent: THREE.Object3D, x: number, y: number, private z: number, w: number, h: number, res: number) {
    this.rt = new THREE.WebGLRenderTarget(res, res, { type: THREE.HalfFloatType });
    this.u = { tRef: { value: this.rt.texture }, uM: { value: new THREE.Matrix4() }, uNoise: G.uNoise, uSize: { value: new THREE.Vector2(w, h) }, uOn: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: 'varying vec4 vR; varying vec2 vU; uniform mat4 uM; void main(){ vec4 w=modelMatrix*vec4(position,1.); vU=uv; vR=uM*w; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec4 vR; varying vec2 vU; uniform sampler2D tRef,uNoise; uniform vec2 uSize; uniform float uOn;
      void main(){ vec2 n=(texture2D(uNoise,vU*.31).rg-.5)*.004; vec3 c=mix(vec3(.012,.013,.014),texture2D(tRef,clamp(vR.xy/vR.w*.5+.5+n,.002,.998)).rgb,uOn);
       vec2 e=min(vU,1.-vU)*uSize; float a=texture2D(uNoise,vU*1.7).r, b=texture2D(uNoise,vU*5.3+.2).g, edge=smoothstep(.055,.0,min(e.x,e.y)+(a-.5)*.07), spot=smoothstep(.74,.82,b*.6+a*.4);
       float haze=.05+.08*smoothstep(.45,.75,texture2D(uNoise,vU*.8+.4).b); c=mix(c*vec3(.86,.9,.88),vec3(dot(c,vec3(.33)))+.004,haze); gl_FragColor=vec4(mix(c,c*.12+vec3(.006,.005,.004),max(edge,spot*.7)),1.); }` });
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); this.mesh.position.set(x, y, z); parent.add(this.mesh);
  }
  /** `cast` allume les corps visibles seulement dans la glace et rend la fonction qui les éteint. */
  update(r: THREE.WebGLRenderer, scene: THREE.Scene, main: THREE.PerspectiveCamera, on: boolean, half: boolean, cast: () => () => void) {
    if (!on) { this.u.uOn.value = 0; return; } if (half && this.u.uOn.value && this.skip++ % 2) return;
    const p = main.getWorldPosition(new THREE.Vector3()), m = this.mesh.position; if (p.z < this.z + 0.05) return; this.u.uOn.value = 1;
    // La caméra virtuelle vise toujours le miroir : toute la résolution sert au reflet, où que regarde le joueur
    const c = this.cam; c.position.set(p.x, p.y, 2 * this.z - p.z); c.up.set(0, 1, 0); c.lookAt(m); c.updateMatrixWorld(); const s = this.u.uSize.value, d = c.position.distanceTo(m), R = Math.hypot(s.x, s.y) / 2; c.fov = Math.min(120, 2 * THREE.MathUtils.RAD2DEG * Math.atan(R / Math.max(0.12, d - R * 0.5))); c.aspect = 1; c.near = 0.05; c.far = 60; c.updateProjectionMatrix();
    const pl = new THREE.Plane(new THREE.Vector3(0, 0, 1), -this.z).applyMatrix4(c.matrixWorldInverse), v = new THREE.Vector4(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant), e = c.projectionMatrix.elements, q = new THREE.Vector4((Math.sign(v.x) + e[8]) / e[0], (Math.sign(v.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); v.multiplyScalar(2 / v.dot(q)); e[2] = v.x; e[6] = v.y; e[10] = v.z + 1; e[14] = v.w; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    this.u.uM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.mesh.visible = false; const off = cast(), au = r.shadowMap.autoUpdate, old = r.getRenderTarget(); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.render(scene, c); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; off(); this.mesh.visible = true;
  }
}

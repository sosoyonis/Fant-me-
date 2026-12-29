import * as THREE from 'three';
import { Rng, noise2, smooth } from '../core/util';
import type { Physics } from '../core/physics';
import { G, Materials, patchMaterial } from './materials';
import { scaleUv, withSurf } from './geo';
import { inHangar, inHouse, inStation, pathDist, roadX, shoreX, terrainHeight } from './terrain';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Textures végétales dessinées au canvas : feuilles, aiguilles, herbe, lierre, fougère. */
function leafTex(kind: 'oak' | 'pine' | 'grass' | 'ivy' | 'fern', seed: number) {
  const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!, r = new Rng(seed); x.lineCap = 'round';
  const col = (h: number, s: number, l: number) => `hsl(${h},${s}%,${l}%)`;
  if (kind === 'oak' || kind === 'ivy') {
    x.strokeStyle = '#2d2116'; for (let i = 0; i < 9; i++) { x.lineWidth = r.range(2, 6); x.beginPath(); x.moveTo(256, 512); x.quadraticCurveTo(r.range(120, 390), r.range(200, 400), r.range(30, 480), r.range(20, 330)); x.stroke(); }
    const cnt = kind === 'oak' ? 85 : 120;
    for (let i = 0; i < cnt; i++) { const s = r.range(16, 34) * (kind === 'ivy' ? 1.15 : 1); x.save(); x.translate(r.range(30, 482), r.range(24, 470)); x.rotate(r.range(0, 6.28)); x.scale(1, r.range(0.55, 1)); const h = kind === 'oak' ? r.range(22, 44) : r.range(85, 118), l = kind === 'oak' ? r.range(13, 30) : r.range(9, 21); x.fillStyle = col(h, r.range(28, 55), l); x.beginPath(); const lobes = kind === 'oak' ? 7 : 5; for (let a = 0; a <= 40; a++) { const t = (a / 40) * 6.283, rr = s * (0.72 + 0.28 * Math.cos(t * lobes)) * (0.75 + 0.25 * Math.cos(t)); x.lineTo(Math.cos(t) * rr, Math.sin(t) * rr * 0.8); } x.fill(); x.strokeStyle = col(h, 25, l + 9); x.lineWidth = 1.2; x.beginPath(); x.moveTo(-s * 0.8, 0); x.lineTo(s * 0.8, 0); x.stroke(); x.restore(); }
  } else if (kind === 'pine') {
    for (let b = 0; b < 15; b++) { const x0 = 256, y0 = 500, a = r.range(-1.15, 1.15), L = r.range(230, 470); const ex = x0 + Math.sin(a) * L * 0.62, ey = y0 - Math.cos(a) * L; x.strokeStyle = '#2b2118'; x.lineWidth = 3; x.beginPath(); x.moveTo(x0, y0); x.lineTo(ex, ey); x.stroke();
      for (let i = 8; i < 60; i++) { const t = i / 60, px = x0 + (ex - x0) * t, py = y0 + (ey - y0) * t; for (const s of [-1, 1]) { const na = a + s * r.range(0.4, 1.1), nl = r.range(18, 40); x.strokeStyle = col(r.range(88, 128), r.range(18, 34), r.range(8, 21)); x.lineWidth = r.range(1.2, 2.4); x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.sin(na) * nl, py - Math.cos(na) * nl); x.stroke(); } } }
  } else if (kind === 'grass') {
    for (let i = 0; i < 90; i++) { const x0 = r.range(120, 392), h = r.range(180, 480), b = r.range(-120, 120), w = r.range(3, 8); x.fillStyle = col(r.range(42, 82), r.range(22, 42), r.range(13, 33)); x.beginPath(); x.moveTo(x0 - w, 512); x.quadraticCurveTo(x0 + b * 0.2, 512 - h * 0.6, x0 + b, 512 - h); x.quadraticCurveTo(x0 + b * 0.3 + w, 512 - h * 0.55, x0 + w, 512); x.fill(); }
  } else for (let b = 0; b < 9; b++) { const a = r.range(-1.2, 1.2), L = r.range(260, 470); for (let i = 4; i < 46; i++) { const t = i / 46, bend = a * (0.35 + t * 0.9), px = 256 + Math.sin(bend) * L * t, py = 506 - Math.cos(bend) * L * t, nl = 46 * (1 - t) + 5; for (const s of [-1, 1]) { x.strokeStyle = col(r.range(30, 88), r.range(26, 44), r.range(13, 26)); x.lineWidth = 5 * (1 - t) + 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(bend) * s * nl, py + Math.sin(bend) * s * nl - nl * 0.25); x.stroke(); } } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function foliage(tex: THREE.Texture, trans: number, wind: number, at = 0.42) {
  const m = new THREE.MeshStandardMaterial({ map: tex, alphaTest: at, side: THREE.DoubleSide, roughness: 0.82, metalness: 0 }); patchMaterial(m, { trans, wind });
  const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: at }); dm.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uTime: G.uTime, uWind: G.uWind }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aSurf; uniform float uTime,uWind;').replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec4 wp0=vec4(position,1.);
  #ifdef USE_INSTANCING
   wp0=instanceMatrix*wp0;
  #endif
  float w=${wind.toFixed(3)}*(.3+uWind)*aSurf.x; float ph=dot(wp0.xz,vec2(.35,.27)); transformed.x+=w*(sin(uTime*1.3+ph)+.5*sin(uTime*3.7+ph*2.3+position.y)); transformed.z+=w*(cos(uTime*1.1+ph*1.2)*.7+.35*sin(uTime*4.3+ph*3.1)); }`); };
  return { m, dm };
}
/** Tronc + branches courbes, et cartes de feuillage orientées en volume. */
function tree(kind: 'oak' | 'pine', seed: number) {
  const r = new Rng(seed), wood: THREE.BufferGeometry[] = [], cards: THREE.BufferGeometry[] = []; const H = kind === 'pine' ? r.range(11, 14) : r.range(8, 10.5);
  const limb = (pts: THREE.Vector3[], r0: number, r1: number, seg: number) => { const c = new THREE.CatmullRomCurve3(pts), L = c.getLength(), n = Math.max(3, Math.round(L / 0.8)); const g = new THREE.TubeGeometry(c, n, 1, seg, false), P = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), rad = r0 + (r1 - r0) * Math.pow(i / n, 0.8) + (r0 > 0.12 && i === 0 ? 0.09 : 0); for (let j = 0; j <= seg; j++) { const k = i * (seg + 1) + j; P.setXYZ(k, o.x + (P.getX(k) - o.x) * rad, o.y + (P.getY(k) - o.y) * rad, o.z + (P.getZ(k) - o.z) * rad); } } scaleUv(g, L / 0.9, Math.max(1, Math.round((6.283 * r0) / 0.9))); { const U = g.attributes.uv; for (let q = 0; q < U.count; q++) U.setXY(q, U.getY(q), U.getX(q)); } g.computeVertexNormals(); wood.push(g); return c; };
  const lean = new THREE.Vector3(r.range(-0.6, 0.6), 0, r.range(-0.6, 0.6)); const trunk = limb([new THREE.Vector3(0, -0.4, 0), new THREE.Vector3(lean.x * 0.2 + r.range(-0.15, 0.15), H * 0.33, lean.z * 0.2), new THREE.Vector3(lean.x * 0.7, H * 0.66, lean.z * 0.7), new THREE.Vector3(lean.x, H, lean.z)], kind === 'pine' ? 0.2 : 0.24, 0.035, 9);
  const card = (p: THREE.Vector3, s: number, c: THREE.Vector3) => { const g = new THREE.PlaneGeometry(s, s, 1, 1); g.translate(0, s * 0.35, 0); g.applyMatrix4(new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(r.range(-0.9, 0.5), r.range(0, 6.28), r.range(-0.6, 0.6))), new THREE.Vector3(1, 1, 1))); const N = g.attributes.normal, P = g.attributes.position; for (let i = 0; i < 4; i++) { const v = new THREE.Vector3().fromBufferAttribute(P, i).sub(c).normalize(); v.y += 0.3; v.normalize(); N.setXYZ(i, v.x, v.y, v.z); } withSurf(g, 0.9, 0, r.range(0.55, 1), 1); cards.push(g); };
  const n = kind === 'pine' ? 13 : 11, cen = new THREE.Vector3(lean.x * 0.8, H * 0.78, lean.z * 0.8);
  for (let i = 0; i < n; i++) { const t = kind === 'pine' ? r.range(0.52, 0.97) : r.range(0.3, 0.95), o = trunk.getPointAt(t), a = i * 2.4 + r.range(-0.4, 0.4), L = (kind === 'pine' ? 2.6 : 3.4) * (1.15 - t * 0.75) * r.range(0.8, 1.25); const e = new THREE.Vector3(Math.cos(a) * L, (kind === 'pine' ? 0.1 : 0.55) * L + r.range(-0.2, 0.4), Math.sin(a) * L).add(o); const mid = o.clone().lerp(e, 0.5).add(new THREE.Vector3(r.range(-0.3, 0.3), r.range(-0.1, 0.35), r.range(-0.3, 0.3))); const b = limb([o, mid, e], 0.065 * (1.3 - t), 0.012, 5);
    if (kind === 'oak') for (let q = 0; q < 3; q++) { const s = b.getPointAt(r.range(0.35, 0.85)); limb([s, s.clone().add(new THREE.Vector3(r.range(-0.5, 0.5), r.range(0.1, 0.5), r.range(-0.5, 0.5))), s.clone().add(new THREE.Vector3(r.range(-1.2, 1.2), r.range(0.3, 1.1), r.range(-1.2, 1.2)))], 0.022, 0.006, 4); }
    const m = kind === 'pine' ? 6 : 3; for (let q = 0; q < m; q++) card(b.getPointAt(r.range(0.4, 1)).add(new THREE.Vector3(r.range(-0.4, 0.4), r.range(-0.2, 0.4), r.range(-0.4, 0.4))), kind === 'pine' ? r.range(1.4, 2.3) : r.range(1.0, 1.7), cen); }
  const w = mergeGeometries(wood)!; withSurf(w, 0.5, 0.35, 0.9, 1); return { w, l: mergeGeometries(cards)!, H };
}
function crossCard(w: number, h: number, n: number) { const l: THREE.BufferGeometry[] = []; for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w, h, 1, 2); g.translate(0, h / 2, 0); g.rotateY((i * Math.PI) / n + 0.2); const N = g.attributes.normal; for (let k = 0; k < N.count; k++) N.setXYZ(k, 0, 1, 0); withSurf(g, 0, 0, 0.85, 1); const s = g.attributes.aSurf as THREE.BufferAttribute; for (let k = 0; k < s.count; k++) { s.setX(k, Math.pow(g.attributes.position.getY(k) / h, 1.5)); s.setZ(k, 0.35 + 0.65 * (g.attributes.position.getY(k) / h)); } l.push(g); } return mergeGeometries(l)!; }

export interface Nature { chunks: { mesh: THREE.InstancedMesh; c: THREE.Vector3; r: number; far: number }[] }
/** Place la végétation en InstancedMesh par cellules (culling par distance + frustum = LOD). */
export function buildNature(mats: Materials, ph: Physics, parent: THREE.Object3D, density: number): Nature {
  const rng = new Rng(77), chunks: Nature['chunks'] = []; const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), Pp = new THREE.Vector3();
  const cell = (list: THREE.Matrix4[], geo: THREE.BufferGeometry, mat: THREE.Material, dm: THREE.Material | null, size: number, far: number, cast: boolean, name: string) => {
    const by = new Map<string, THREE.Matrix4[]>(); for (const m of list) { const k = `${Math.floor(m.elements[12] / size)},${Math.floor(m.elements[14] / size)}`; if (!by.has(k)) by.set(k, []); by.get(k)!.push(m); }
    for (const l of by.values()) { const im = new THREE.InstancedMesh(geo, mat, l.length); l.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = cast; im.receiveShadow = true; im.matrixAutoUpdate = false; im.name = name; if (dm) im.customDepthMaterial = dm; im.computeBoundingSphere(); parent.add(im); chunks.push({ mesh: im, c: im.boundingSphere!.center, r: im.boundingSphere!.radius, far }); }
  };
  const mk = (x: number, z: number, s: number, y = terrainHeight(x, z)) => new THREE.Matrix4().copy(M.compose(Pp.set(x, y, z), Q.setFromEuler(E.set(0, rng.range(0, 6.283), 0)), S.set(s, s * rng.range(0.9, 1.15), s)));
  const trees = [tree('pine', 3), tree('pine', 8), tree('oak', 5), tree('oak', 12)], T: THREE.Matrix4[][] = [[], [], [], []]; const placed: [number, number][] = [];
  const tryTree = (x: number, z: number, min: number) => { for (const [a, b] of placed) if ((a - x) ** 2 + (b - z) ** 2 < min * min) return; placed.push([x, z]); const k = noise2(x * 0.03 + 40, z * 0.03) > 0.52 ? rng.int(0, 1) : rng.int(2, 3), s = rng.range(0.8, 1.25); T[k].push(mk(x, z, s)); if (z < 40) ph.addBox(x, terrainHeight(x, z) + 1.5, z, 0.42 * s, 4, 0.42 * s, { surface: 'wood', tag: 'tree' }); };
  for (let i = 0; i < 5200 * density; i++) { const x = rng.range(-92, 104), z = rng.range(-236, 34); const pd = pathDist(x, z); if (pd < 2.6 || inHouse(x, z) < 5 || inStation(x, z) < 6 || inHangar(x, z) < 9 || Math.abs(x - roadX(z)) < 7 || x < shoreX(z) + 50 && z > -230) continue; const forest = z < -14 && x < 48 ? 1 : 0.25; if (rng.next() > forest) continue; tryTree(x, z, pd < 12 ? 3.1 : 4.6); }
  for (let i = 0; i < 1400 * density; i++) { const z = rng.range(34, 1080), rx = roadX(z), side = rng.chance(0.8) ? 1 : -1, x = rx + side * rng.range(8, side > 0 ? 70 : 34); tryTree(x, z, side > 0 ? 5 : 11); }
  const pine = foliage(leafTex('pine', 2), 0.35, 0.06), oak = foliage(leafTex('oak', 4), 0.85, 0.08);
  trees.forEach((t, i) => { cell(T[i], t.w, mats.get('bark'), null, 48, 190, true, 'trunk'); cell(T[i], t.l, i < 2 ? pine.m : oak.m, (i < 2 ? pine : oak).dm, 48, 190, true, 'leaves'); });
  // Sous-bois
  const grass = foliage(leafTex('grass', 6), 0.6, 0.1, 0.35), fern = foliage(leafTex('fern', 9), 0.7, 0.05, 0.35), GR: THREE.Matrix4[] = [], FE: THREE.Matrix4[] = [];
  for (let i = 0; i < 46000 * density; i++) { const x = rng.range(-96, 60), z = rng.range(-205, 26), pd = pathDist(x, z); if (pd < 1.15 || inStation(x, z) < 0.6 || (x > -66.3 && x < -52.7 && z > -150.3 && z < -140.7) || (x > -58.4 && x < -53.1 && z > -160.4 && z < -156) || inHangar(x, z) < 1.5 || Math.abs(x - roadX(z)) < 3.9) continue; const n = noise2(x * 0.16, z * 0.16), near = pd < 14 || inHouse(x, z) < 12 || inStation(x, z) < 12; if (!near && rng.next() > 0.22) continue; if (n < 0.36) continue; if (z < -20 && inHouse(x, z) > 7 && rng.chance(0.24)) FE.push(mk(x, z, rng.range(0.7, 1.35))); else GR.push(mk(x, z, rng.range(0.55, 1.25) * smooth(0.3, 0.7, n) + 0.25)); }
  for (let i = 0; i < 5200 * density; i++) { const z = rng.range(26, 700), s = rng.chance(0.5) ? 1 : -1, x = roadX(z) + s * rng.range(3.8, 13); GR.push(mk(x, z, rng.range(0.8, 1.6))); }
  cell(GR, crossCard(0.6, 0.42, 2), grass.m, null, 14, 46, false, 'grass'); cell(FE, crossCard(0.95, 0.72, 3), fern.m, null, 18, 55, false, 'fern');
  // Lierre sur les façades nord et est de la maison et au pied du calvaire
  const ivy = foliage(leafTex('ivy', 11), 0.8, 0.012, 0.4), IV: THREE.Matrix4[] = []; const ig = withSurf(new THREE.PlaneGeometry(0.75, 0.75), 0.6, 0, 0.8, 0.8);
  const vine = (x0: number, x1: number, z: number, ry: number, top: number, cnt: number, axis: 'x' | 'z') => { for (let i = 0; i < cnt; i++) { const t = rng.next(), h = Math.pow(rng.next(), 1.4) * top * (0.45 + 0.55 * noise2(t * 5, z)); const a = x0 + (x1 - x0) * t; IV.push(new THREE.Matrix4().compose(new THREE.Vector3(axis === 'x' ? a : z + rng.range(0, 0.06) * Math.sign(Math.sin(ry) || 1), 0.15 + h, axis === 'x' ? z + rng.range(0, 0.06) * Math.sign(Math.cos(ry)) : a), new THREE.Quaternion().setFromEuler(new THREE.Euler(rng.range(-0.25, 0.25), ry + rng.range(-0.3, 0.3), rng.range(0, 6.28))), new THREE.Vector3(1, 1, 1).multiplyScalar(rng.range(0.6, 1.15)))); } };
  vine(-149.8, -145.5, -52.94, Math.PI / 2, 5.4, 210, 'z'); vine(-66, -61.5, -150.08, Math.PI, 5.2, 190, 'x'); cell(IV, ig, ivy.m, ivy.dm, 20, 80, true, 'ivy');
  return { chunks };
}
export function cullNature(n: Nature, cam: THREE.Vector3, k: number) { for (const c of n.chunks) { const d = Math.hypot(c.c.x - cam.x, c.c.z - cam.z) - c.r; c.mesh.visible = d < c.far * k; } }

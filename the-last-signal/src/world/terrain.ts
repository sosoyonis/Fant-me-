import * as THREE from 'three';
import { fbm2, lerp, noise2, smooth } from '../core/util';
import type { Physics } from '../core/physics';
import { G, Materials, matDef, patchMaterial } from './materials';
import { bakeAo } from './geo';

/** Relief analytique : partagé par le rendu, la physique, la végétation et la pluie. */
export const SEA_Y = -4.6;
export const roadX = (z: number) => 62 + 30 * Math.sin((z - 60) * 0.0072) * smooth(60, 190, z);
export const shoreX = (z: number) => lerp(-125, roadX(z) - 52, smooth(70, 330, z)) + (noise2(z * 0.05, 3) - 0.5) * 6 * smooth(-160, -120, z);
export type P2 = [number, number];
export const PATH_FOREST: P2[] = [[35, -13], [24, -28], [8, -40], [-6, -58], [-22, -72], [-34, -90], [-48, -103], [-57, -116], [-59.3, -126], [-59.25, -141]];
export const PATH_SHORE: P2[] = [[-59.25, -138.6], [-69, -138.4], [-73.5, -149], [-76, -163], [-84, -177], [-91.5, -186]];
export const PATH_SHED: P2[] = [[-73.5, -149], [-69, -153.5], [-60, -154.6], [-55.5, -155.6]];
/** Sente de chasse derrière la maison : la fuite dans la forêt, de la porte de la cuisine à la grève. */
export const PATH_CHASE: P2[] = [[-51.4, -145.4], [-48.2, -147.6], [-40, -149], [-30, -147.5], [-20, -152], [-9, -159], [-5, -170], [-11, -181], [-23, -189], [-37, -188], [-50, -194], [-63, -193], [-73, -187.5], [-78, -181.5], [-84.5, -178.5]];
/** Troncs couchés en travers de la sente : distance depuis le départ (m), biais, rayon. */
export const LOGS: [number, number, number][] = [[27, 0.12, 0.2], [44, -0.18, 0.21], [58, 0.1, 0.23], [74, 0.2, 0.2], [89, -0.12, 0.24], [102, 0.08, 0.2], [119, -0.2, 0.22], [133, 0.14, 0.23]];
const CH: number[] = [0]; for (let i = 1; i < PATH_CHASE.length; i++) CH.push(CH[i - 1] + Math.hypot(PATH_CHASE[i][0] - PATH_CHASE[i - 1][0], PATH_CHASE[i][1] - PATH_CHASE[i - 1][1]));
export const CHASE_LEN = CH[CH.length - 1];
/** Point et cap (lacet, avant = +Z) à la distance `s` sur la sente. */
export function chaseAt(s: number) { s = Math.max(0, Math.min(CHASE_LEN - 1e-3, s)); let i = 0; while (CH[i + 1] <= s) i++; const [ax, az] = PATH_CHASE[i], [bx, bz] = PATH_CHASE[i + 1], t = (s - CH[i]) / (CH[i + 1] - CH[i]); return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(bx - ax, bz - az) }; }
/** Projection sur la sente : distance parcourue et écart. `from` évite de sauter à un autre tronçon. */
export function chaseNear(x: number, z: number, from = -1) { let s = 0, d = 1e9; for (let i = 0; i < PATH_CHASE.length - 1; i++) { if (from >= 0 && (CH[i + 1] < from - 6 || CH[i] > from + 8)) continue; const [ax, az] = PATH_CHASE[i], [bx, bz] = PATH_CHASE[i + 1], vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz))), e = Math.hypot(x - ax - vx * t, z - az - vz * t); if (e < d) { d = e; s = CH[i] + (CH[i + 1] - CH[i]) * t; } } return { s, d }; }
export const chaseDist = (x: number, z: number) => (z > -135 || z < -205 || x < -92 || x > 9 ? 99 : segDist(x, z, F_CHASE));
/** Segments mis à plat une fois pour toutes : appelé des millions de fois au chargement. */
const flat = (pts: P2[]) => { const f = new Float64Array((pts.length - 1) * 5); for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], vx = pts[i + 1][0] - ax, vz = pts[i + 1][1] - az; f.set([ax, az, vx, vz, 1 / (vx * vx + vz * vz)], i * 5); } return f; };
const segDist = (x: number, z: number, f: Float64Array) => {
  let d = 1e18;
  for (let i = 0; i < f.length; i += 5) { const px = x - f[i], pz = z - f[i + 1], vx = f[i + 2], vz = f[i + 3]; let t = (px * vx + pz * vz) * f[i + 4]; t = t < 0 ? 0 : t > 1 ? 1 : t; const ex = px - vx * t, ez = pz - vz * t, e = ex * ex + ez * ez; if (e < d) d = e; }
  return Math.sqrt(d);
};
const F_FOREST = flat(PATH_FOREST), F_SHORE = flat(PATH_SHORE), F_SHED = flat(PATH_SHED), F_CHASE = flat(PATH_CHASE); let lx = NaN, lz = NaN, ld = 0;
export const pathDist = (x: number, z: number) => { if (x === lx && z === lz) return ld; lx = x; lz = z; return (ld = Math.min(segDist(x, z, F_FOREST), segDist(x, z, F_SHORE), segDist(x, z, F_SHED))); };
const rectDist = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
export const inStation = (x: number, z: number) => rectDist(x, z, 27, 59, -9, 15);
export const inHouse = (x: number, z: number) => rectDist(x, z, -70, -49, -162, -128);
export const inHangar = (x: number, z: number) => rectDist(x, z, -123, -90, -198, -178);

export function terrainHeight(x: number, z: number): number {
  const s = shoreX(z), rd = Math.abs(x - roadX(z));
  const flat = Math.min(smooth(4, 16, rd), smooth(0, 14, inStation(x, z)), smooth(0, 12, inHouse(x, z)), z < -20 ? Math.min(smooth(1, 9, pathDist(x, z)), smooth(1.6, 9, chaseDist(x, z))) : 1, smooth(0, 8, inHangar(x, z)));
  let y = (fbm2(x * 0.045, z * 0.045, 4) - 0.46) * 5.2 * flat;
  y += smooth(roadX(z) + 9, roadX(z) + 70, x) * 11 * (0.6 + noise2(x * 0.02, z * 0.02));
  const shelf = smooth(s + 48, s + 35, x); y = lerp(y, y * 0.25 - 3.5, shelf);
  y -= smooth(s + 6, s - 16, x) * 7;
  if ((pathDist(x, z) > 1.1 && chaseDist(x, z) > 1.3) || z > 0) y += (noise2(x * 0.9, z * 0.9) - 0.5) * 0.12 * smooth(3.4, 6, rd) * smooth(0, 2, inHouse(x, z) + 0.6) * smooth(0, 1.5, inHangar(x, z));
  return y;
}
export function terrainSurface(x: number, z: number) {
  if (z > -34 && Math.abs(x - roadX(z)) < 3.4) return 'concrete';
  if (inStation(x, z) < 0.1) return 'concrete';
  if (pathDist(x, z) < 1.4 || x < shoreX(z) + 14) return 'gravel';
  return 'grass';
}

function gridMesh(x0: number, x1: number, z0: number, z1: number, step: number, ph: Physics, mat: THREE.Material, ao: boolean) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), p: number[] = [], n: number[] = [], u: number[] = [], s: number[] = [], mx: number[] = [], ix: number[] = [];
  const size = matDef('ground').size;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * step, z = z0 + j * step, y = terrainHeight(x, z); p.push(x, y, z);
    const e = 0.4, v = new THREE.Vector3(terrainHeight(x - e, z) - terrainHeight(x + e, z), 2 * e, terrainHeight(x, z - e) - terrainHeight(x, z + e)).normalize(); n.push(v.x, v.y, v.z);
    u.push(x / size, z / size); s.push(0.5, 0.05, 1, 1);
    const pd = pathDist(x, z), beach = smooth(shoreX(z) + 22, shoreX(z) + 8, x), st = 1 - smooth(0, 3, inStation(x, z)), sho = 1 - smooth(3.2, 5.2, Math.abs(x - roadX(z)));
    mx.push(Math.max((1 - smooth(0.3, 1.5, chaseDist(x, z))) * 0.62, 1 - smooth(0.7, 1.9, pd), beach, st, sho * 0.9, (1 - smooth(0, 4, inHangar(x, z))) * 0.8));
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  if (ao) { const near = { p: [] as number[], n: [] as number[], s: [] as number[] }, id: number[] = []; for (let i = 0; i < p.length / 3; i++) { const x = p[i * 3], z = p[i * 3 + 2]; if (Math.min(inHouse(x, z), inStation(x, z), inHangar(x, z)) < 6) { id.push(i); near.p.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]); near.n.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); near.s.push(0.5, 0, 1, 1); } } bakeAo(ph, near); id.forEach((q, k) => { s[q * 4 + 2] = near.s[k * 4 + 2]; s[q * 4 + 3] = near.s[k * 4 + 3]; }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(s, 4)); g.setAttribute('aMix', new THREE.Float32BufferAttribute(mx, 1)); g.setIndex(ix);
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'terrain'; return m;
}

/** Matériau de sol : mélange terre/feuilles et gravier selon un masque bruité. */
function terrainMaterial(mats: Materials) {
  const a = mats.bake('ground', matDef('ground')), b = mats.bake('gravel', matDef('gravel'));
  const m = new THREE.MeshStandardMaterial({ map: a.map, normalMap: a.normal, aoMap: a.orm, roughnessMap: a.orm, roughness: 1, metalness: 0 }); m.normalScale.setScalar(1.2);
  patchMaterial(m, {}); const base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, { tM2: { value: b.map }, tN2: { value: b.normal }, tR2: { value: b.orm } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aMix; varying float vMix;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvMix=aMix;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMix; uniform sampler2D tM2,tN2,tR2; float mk;')
      .replace('#include <map_fragment>', `vec4 g1=texture2D(map,vMapUv),g2=texture2D(tM2,vMapUv*1.62); float nn=texture2D(uNoise,vWP.xz*.23).r; mk=smoothstep(.35,.65,vMix+(nn-.5)*.7+(g2.a-g1.a)*.25); diffuseColor*=vec4(mix(g1.rgb,g2.rgb,mk),1.);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,texture2D(tR2,vMapUv*1.62).g,mk);`)
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace(/vec4\(?\s*texture2D\( normalMap, vNormalMapUv \)/, (q) => q).replaceAll('texture2D( normalMap, vNormalMapUv )', 'mix(texture2D( normalMap, vNormalMapUv ),texture2D( tN2, vNormalMapUv*1.62 ),mk)'));
  };
  m.customProgramCacheKey = () => 'terrain'; return m;
}

export function buildTerrain(mats: Materials, ph: Physics, parent: THREE.Object3D) {
  const mat = terrainMaterial(mats), out: THREE.Mesh[] = [];
  for (const [x0, x1, z0, z1] of [[-150, -20, -240, -90], [-20, 110, -240, -90], [-150, -20, -90, 60], [-20, 110, -90, 60]]) out.push(gridMesh(x0, x1, z0, z1, 1, ph, mat, true));
  for (let z = 60; z < 1100; z += 208) out.push(gridMesh(-60, 188, z, z + 208, 4, ph, mat, false));
  parent.add(...out);
  // Chaussée : ruban bombé + marquage usé
  const strip = (hw: number, off: number, y: number, z0: number, z1: number, step: number, material: THREE.Material, size: number, name: string, dash = 0) => {
    const p: number[] = [], n: number[] = [], u: number[] = [], s: number[] = [], ix: number[] = []; const cols = hw > 1 ? 6 : 1;
    for (let z = z0, r = 0; z <= z1; z += step, r++) {
      const x = roadX(z), dx = (roadX(z + 1) - roadX(z - 1)) / 2, l = Math.hypot(dx, 1);
      for (let c = 0; c <= cols; c++) { const o = off - hw + (2 * hw * c) / cols, px = x + o / l, pz = z - (o * dx) / l; const cr = 0.05 * (1 - (o / 3.3) ** 2); p.push(px, terrainHeight(x, z) + y + cr, pz); n.push(0, 1, 0); u.push(o / size, z / size); s.push(0.5, 0.05 + 0.3 * Math.abs(o / 3.3) ** 4, 1, 1); }
      if (z + step <= z1 && (!dash || Math.floor(z / dash) % 2)) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + cols + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('aSurf', new THREE.Float32BufferAttribute(s, 4)); g.setIndex(ix);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; m.name = name; m.matrixAutoUpdate = false; parent.add(m);
  };
  strip(3.3, 0, 0.035, -36, 1096, 2, mats.get('asphalt'), matDef('asphalt').size, 'road');
  const paint = mats.clone('plasterDirty'); paint.color.set(0xd8d4c4); paint.polygonOffset = true; paint.polygonOffsetFactor = -3; paint.polygonOffsetUnits = -3;
  strip(0.055, 0, 0.041, -34, 1090, 1, paint, 2, 'line', 3); for (const o of [-3, 3]) strip(0.05, o, 0.041, 30, 1090, 3, paint, 2, 'edge');
  return G;
}

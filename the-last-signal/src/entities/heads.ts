import * as THREE from 'three';
import { patchMaterial, type MatDef } from '../world/materials';
/** Têtes et mains réalistes : public/heads, fabriquées par tools/heads.py à partir des données MakeHuman (CC0). */
export type Who = 'yvon' | 'herve' | 'elise' | 'stop' | 'loic';
interface Raw { n: number; q: number; p: string; nr: string; uv: string; i: string; a?: string; at?: [number, number, number]; m_blink?: string; m_terror?: string; m_talk?: string }
export interface Part { g: THREE.BufferGeometry; m: THREE.MeshStandardMaterial; at?: [number, number, number] }
export type Head = Record<string, Part>;
export const HEADS = new Map<Who, Head>();
export const MORPHS = ['blink', 'terror', 'talk'] as const;
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
function geo(r: Raw) {
  const g = new THREE.BufferGeometry(), v = (s: string) => { const a = new Int16Array(bytes(s).buffer), f = new Float32Array(a.length); for (let i = 0; i < a.length; i++) f[i] = a[i] / r.q; return new THREE.BufferAttribute(f, 3); };
  g.setAttribute('position', v(r.p)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(bytes(r.nr).buffer), 3, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(bytes(r.uv).buffer), 2, true)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(r.i).buffer), 1));
  if (r.a) { const a = bytes(r.a), c = new Uint8Array(a.length * 4).fill(255); a.forEach((x, i) => { c[i * 4 + 3] = x; }); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true)); }
  if (r.m_blink || r.m_terror || r.m_talk) { const zero = () => new THREE.BufferAttribute(new Float32Array(r.n * 3), 3); g.morphTargetsRelative = true; g.morphAttributes.position = MORPHS.map((k) => { const s = r[`m_${k}`]; return s ? v(s) : zero(); }); }
  const s = new Uint8Array(r.n * 4); for (let i = 0; i < r.n; i++) { s[i * 4] = 128; s[i * 4 + 2] = 235; s[i * 4 + 3] = 150; } g.setAttribute('aSurf', new THREE.BufferAttribute(s, 4, true)); return g;
}
export async function loadHeads(lite: boolean) {
  const base = import.meta.env.BASE_URL + 'heads/', tl = new THREE.TextureLoader(), keep = new Map<string, Promise<THREE.Texture>>();
  const tex = (f: string, srgb = true) => { let p = keep.get(f); if (!p) { p = tl.loadAsync(base + f).then((t) => { if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = lite ? 2 : 8; const i = t.image as HTMLImageElement; if (lite && i.height > 1200) { const c = document.createElement('canvas'); c.width = i.width >> 1; c.height = i.height >> 1; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); const o = new THREE.CanvasTexture(c); o.colorSpace = t.colorSpace; t.dispose(); return o; } return t; }); keep.set(f, p); } return p; };
  const mat = (o: THREE.MeshStandardMaterialParameters, d: Partial<MatDef> = {}) => patchMaterial(new THREE.MeshStandardMaterial({ metalness: 0, ...o }), d);
  await Promise.all((['yvon', 'herve', 'elise', 'stop', 'loic'] as Who[]).map(async (w) => {
    try {
      const get = async () => { const r = await fetch(base + w + '.json'); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Record<string, Raw>>; };
      const raw = await get().catch(get), [map, normalMap, eye, brow, lash, teeth] = await Promise.all([tex(w + '.webp'), tex(w + '_n.webp', false), tex(w + '_eye.webp'), tex(w + '_brow.webp'), tex(w + '_lash.webp'), tex('teeth.webp')]);
      const skin = mat({ map, normalMap, roughness: w === 'elise' || w === 'stop' ? 0.52 : 0.6 }, { skin: true }), eyes = mat({ map: eye, roughness: 0.12, color: 0xd9d4cd }, { skin: true });
      const M: Record<string, THREE.MeshStandardMaterial> = { head: skin, handL: skin, handR: skin, eyeL: eyes, eyeR: eyes, brow: mat({ map: brow, transparent: true, depthWrite: false, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.85 }, { skin: true }), lash: mat({ map: lash, transparent: true, depthWrite: false, alphaTest: 0.04, side: THREE.DoubleSide, roughness: 0.9 }, { skin: true }), teeth: mat({ map: teeth, alphaTest: 0.5, roughness: 0.35, color: w === 'elise' || w === 'stop' ? 0xc8c0b4 : w === 'herve' ? 0xd8cdb4 : 0x9c8d72 }, { skin: true }) };
      if (raw.hair) M.hair = mat({ map: await tex(w + '_hair.webp'), alphaTest: 0.55, side: THREE.DoubleSide, roughness: 0.78, color: w === 'stop' ? 0x6b3f26 : 0xffffff }, { skin: true });
      if (raw.beard) { const b = await tex('beard.png'); b.wrapS = b.wrapT = THREE.RepeatWrapping; b.generateMipmaps = false; b.minFilter = THREE.LinearFilter; b.needsUpdate = true; M.beard = mat({ map: b, alphaTest: 0.3, vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }, { skin: true }); }
      const h: Head = {}; for (const [k, r] of Object.entries(raw)) { if (M[k]) h[k] = { g: geo(r), m: M[k], at: r.at }; } if (w === 'herve') { // cheveux ras sous la casquette
        const P = h.head.g.attributes.position, c = new Float32Array(P.count * 3), st = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), k = Math.max(st(-0.035, -0.005, y) * st(-0.075, -0.095, z), st(-0.075, -0.045, y) * st(-0.12, -0.14, z)); c.set([1 - 0.72 * k, 1 - 0.74 * k, 1 - 0.74 * k], i * 3); }
        h.head.g.setAttribute('color', new THREE.BufferAttribute(c, 3)); h.head.m = mat({ map, normalMap, roughness: 0.62, vertexColors: true }, { skin: true }); }
      if (h.handL && h.handR) { // la peau de la main gauche manque dans la planche (noir) : miroir exact de la droite
        const G = h.handR.g.clone(); for (const k of ['position', 'normal']) { const A = G.attributes[k] as THREE.BufferAttribute; for (let i = 0; i < A.count; i++) A.setX(i, -A.getX(i)); } const I = G.index!; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } h.handL.g = G; }
      if (w === 'herve') { // quatrième expression : un sourire en coin, trop large
        const P = h.head.g.attributes.position, D = new Float32Array(P.count * 3), q = (a: number, r: number) => (a / r) ** 2; for (let i = 0; i < P.count; i++) { const X = P.getX(i), x = Math.abs(X), y = P.getY(i), s = Math.sign(X); if (P.getZ(i) < -0.03) continue;
          // commissures tirées loin et haut, joues remontées, lèvres qui découvrent les dents, paupières plissées
          const w = Math.min(1, x / 0.03), e = x > 0.033 ? Math.exp(-q(x - 0.033, 0.012)) : 1, m = Math.exp(-q(y + 0.0705, 0.0165)) * e, c = Math.exp(-q(x - 0.05, 0.017) - q(y + 0.038, 0.016)), up = Math.exp(-q(x, 0.028) - q(y + 0.0625, 0.0075)), lo = Math.exp(-q(x, 0.03) - q(y + 0.0795, 0.0085));
          D.set([s * (0.02 * w * m + 0.004 * c), 0.023 * w * w * m + 0.009 * c + 0.003 * up - 0.001 * lo, -0.012 * w * w * m + 0.007 * c], i * 3); } h.head.g.morphAttributes.position!.push(new THREE.BufferAttribute(D, 3)); }
      HEADS.set(w, h);
    } catch (e) { console.warn('Visage simplifié faute de fichier :', w, e); }
  }));
}

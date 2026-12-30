import { bytes, release } from '../core/files';
import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { surfaceFrag, surfaceVert } from '../shaders/surfaces.glsl';

/** Définition d'un matériau : surface procédurale + paramètres physiques. `size` = mètres par répétition. */
export interface MatDef { skin?: boolean;
  t: string; c1: number; c2?: number; seed?: number; wear?: number; nx?: number; chk?: number; size: number; hi?: boolean;
  bump?: number; n?: number; rough?: number; metal?: number; grain?: boolean; trans?: number; wind?: number; double?: boolean;
  glass?: boolean; opacity?: number; emissive?: number; ei?: number; alpha?: 'leaf' | 'grass' | 'ivy' | 'net'; damp?: number;
}
export const MATS = {
  // — architecture —
  plasterWhite: { t: 'plaster', c1: 0xb9b2a0, c2: 0x7d7263, seed: 1, wear: 0.62, size: 2.6, hi: true },
  plasterBlue: { t: 'plaster', c1: 0x7f8d8e, c2: 0x9a917f, seed: 5, wear: 0.78, size: 2.6, hi: true },
  plasterDirty: { t: 'plaster', c1: 0x8c8674, c2: 0x5d5547, seed: 9, wear: 0.86, size: 2.4, hi: true },
  ceiling: { t: 'plaster', c1: 0xb5ae9d, c2: 0x8b7f69, seed: 12, wear: 0.5, size: 3 },
  wallpaperGreen: { t: 'wallpaper', c1: 0x8f9079, c2: 0x5b6a4c, seed: 3, wear: 1, size: 1.6, hi: true },
  wallpaperRose: { t: 'wallpaper', c1: 0xa99a86, c2: 0x7e4f48, seed: 7, wear: 1, size: 1.6, hi: true },
  floorOak: { t: 'planks', c1: 0x8a5d36, c2: 0x3b2414, seed: 2, wear: 1, size: 1.35, hi: true, grain: true },
  floorPine: { t: 'planks', c1: 0x9c7549, c2: 0x4f351d, seed: 21, wear: 1, size: 1.2, hi: true, grain: true },
  planksGrey: { t: 'planks', c1: 0x77716a, c2: 0x35302b, seed: 22, wear: 1, size: 1.3, grain: true },
  tileKitchen: { t: 'tiles', c1: 0x9d9280, c2: 0x5c4536, seed: 4, wear: 1, nx: 6, chk: 1, size: 1.8, hi: true },
  tileWhite: { t: 'tiles', c1: 0xb6b4a6, c2: 0x9fa49d, seed: 6, wear: 0.8, nx: 8, chk: 0, size: 1.2 },
  tileGreen: { t: 'tiles', c1: 0x65796a, c2: 0x7b8a76, seed: 8, wear: 0.9, nx: 8, chk: 0, size: 1.2 },
  tileShop: { t: 'tiles', c1: 0x8d8b82, c2: 0x7c7a70, seed: 14, wear: 1.1, nx: 4, chk: 1, size: 1.6 },
  granite: { t: 'stone', c1: 0x77726a, c2: 0x4d4a45, seed: 2, wear: 1, size: 2.4, hi: true, n: 1.3 },
  slate: { t: 'slate', c1: 0x3a3f45, c2: 0x24272b, seed: 3, wear: 1, size: 2.4, hi: true },
  concrete: { t: 'concrete', c1: 0x7c7a73, c2: 0x6b5a45, seed: 1, wear: 1, size: 3.2, hi: true },
  concreteWet: { t: 'concrete', c1: 0x55544f, c2: 0x50452f, seed: 11, wear: 1, size: 3.6, hi: true, rough: 0.72 },
  corrugated: { t: 'corrugated', c1: 0x7c8586, seed: 2, wear: 1, nx: 14, size: 2.2, hi: true, n: 1.2 },
  corrugatedRust: { t: 'corrugated', c1: 0x5b6664, seed: 8, wear: 1.25, nx: 14, size: 2.2, hi: true, n: 1.2 },
  asphalt: { t: 'asphalt', c1: 0x3a3a3a, c2: 0x5d5a55, seed: 1, wear: 1, size: 3.4, hi: true },
  // — bois et peinture —
  woodDark: { t: 'wood', c1: 0x6a4226, c2: 0x2a170c, seed: 1, wear: 1, size: 1.1, grain: true },
  woodMid: { t: 'wood', c1: 0x99683a, c2: 0x4c2e17, seed: 4, wear: 1, size: 1.1, grain: true },
  woodPale: { t: 'wood', c1: 0xb08a5a, c2: 0x725031, seed: 6, wear: 1, size: 1.1, grain: true },
  woodRaw: { t: 'planks', c1: 0x7d6a52, c2: 0x40331f, seed: 31, wear: 1, size: 0.9, grain: true },
  paintWhite: { t: 'paintwood', c1: 0xb0aa9a, c2: 0x5b4228, seed: 2, wear: 0.72, size: 1.1, grain: true },
  paintGreen: { t: 'paintwood', c1: 0x4a5c50, c2: 0x6a5134, seed: 5, wear: 0.78, size: 1.1, grain: true },
  paintBlue: { t: 'paintwood', c1: 0x3f5866, c2: 0x7a6a52, seed: 7, wear: 1.05, size: 1.1, grain: true },
  paintRed: { t: 'paintwood', c1: 0x6b2a22, c2: 0x6a5134, seed: 9, wear: 1.03, size: 1.1, grain: true },
  // — métaux —
  metalGrey: { t: 'paintmetal', c1: 0x6a6f70, seed: 1, wear: 1, size: 1.4 },
  metalWhite: { t: 'paintmetal', c1: 0xb3b2a9, seed: 3, wear: 0.62, size: 1.4 },
  metalRed: { t: 'paintmetal', c1: 0x7a2019, seed: 5, wear: 0.8, size: 1.4 },
  metalGreen: { t: 'paintmetal', c1: 0x33493d, seed: 7, wear: 1, size: 1.4 },
  metalYellow: { t: 'paintmetal', c1: 0xa87a1c, seed: 9, wear: 1.05, size: 1.4 },
  metalBlue: { t: 'paintmetal', c1: 0x2b4254, seed: 11, wear: 1.04, size: 1.6 },
  carGrey: { t: 'paintmetal', c1: 0x4b4f52, seed: 13, wear: 0.5, size: 3, rough: 0.75 },
  carBlue: { t: 'paintmetal', c1: 0x243a52, seed: 15, wear: 0.5, size: 3, rough: 0.7 },
  steel: { t: 'steel', c1: 0xa7a8a6, seed: 1, wear: 0.8, size: 0.8 },
  brass: { t: 'steel', c1: 0xa8803c, seed: 3, wear: 1, size: 0.6 },
  chrome: { t: 'steel', c1: 0xc9cbca, seed: 5, wear: 0.4, size: 1, rough: 0.6 },
  rust: { t: 'rust', c1: 0x5c5a55, seed: 1, wear: 1, size: 1.5 },
  ironDark: { t: 'rust', c1: 0x33312f, seed: 4, wear: 0.35, size: 1.2 },
  // — textiles —
  fabricOlive: { t: 'fabric', c1: 0x55553c, c2: 0x403f2c, seed: 1, wear: 1, nx: 60, chk: 0.5, size: 0.55, n: 0.5 },
  fabricRust: { t: 'fabric', c1: 0x6d3a26, c2: 0x4e4a35, seed: 2, wear: 1, nx: 60, chk: 0.9, size: 0.45, n: 0.5 },
  fabricCream: { t: 'fabric', c1: 0xa79d86, c2: 0x8d836d, seed: 3, wear: 0.9, nx: 70, chk: 0.2, size: 0.6, n: 0.45 },
  fabricBlue: { t: 'fabric', c1: 0x3a4a5c, c2: 0x2b3544, seed: 4, wear: 0.9, nx: 60, chk: 0.7, size: 0.5, n: 0.5 },
  rug: { t: 'fabric', c1: 0x5d2f28, c2: 0x8b7a5c, seed: 6, wear: 1, nx: 46, chk: 1, size: 1.3 },
  runner: { t: 'fabric', c1: 0x4a2b27, c2: 0x40302a, seed: 14, wear: 1, nx: 70, chk: 0.1, size: 0.6, n: 0.5 },
  curtain: { t: 'fabric', c1: 0xa3987f, c2: 0x8b7f66, seed: 5, wear: 1, nx: 80, chk: 0.3, size: 0.9, trans: 0.75, double: true },
  leather: { t: 'leather', c1: 0x4a2c1b, c2: 0x7b5b3e, seed: 1, wear: 1, size: 0.7 },
  parka: { t: 'fabric', c1: 0x1d2024, c2: 0x15171a, seed: 8, wear: 0.6, nx: 70, chk: 0, size: 0.6, n: 0.45 },
  jeans: { t: 'fabric', c1: 0x26303d, c2: 0x1a212b, seed: 9, wear: 1, nx: 90, chk: 0, size: 0.5, n: 0.45 },
  jacketPale: { t: 'fabric', c1: 0xb3a890, c2: 0x9d927b, seed: 10, wear: 1, nx: 80, chk: 0, size: 0.6, n: 0.45 },
  oilskin: { t: 'oilskin', c1: 0xb0901f, seed: 1, wear: 1, size: 0.9, n: 0.6 },
  boot: { t: 'plastic', c1: 0x17201c, seed: 9, wear: 1, size: 0.5 },
  skin: { t: 'skin', c1: 0xb08872, c2: 0x9c5f50, seed: 1, wear: 1, size: 0.3, n: 0.18 },
  hair: { t: 'fabric', c1: 0x2c1d13, c2: 0x20140c, seed: 12, wear: 0, nx: 120, chk: 0, size: 0.4, n: 0.45 },
  rope: { t: 'fabric', c1: 0x7d6a48, c2: 0x5c4c31, seed: 13, wear: 1, nx: 40, chk: 0, size: 0.3 },
  // — divers —
  ceramic: { t: 'ceramic', c1: 0xc7c4b8, seed: 1, wear: 1, size: 0.9 },
  ceramicBlue: { t: 'ceramic', c1: 0x36506b, seed: 3, wear: 1, size: 0.5 },
  plasticBlack: { t: 'plastic', c1: 0x141516, seed: 1, wear: 0.8, size: 0.7 },
  plasticCream: { t: 'plastic', c1: 0xa59b80, seed: 3, wear: 1, size: 0.7 },
  plasticRed: { t: 'plastic', c1: 0x83211a, seed: 5, wear: 1, size: 0.7 },
  plasticBlue: { t: 'plastic', c1: 0x1f4560, seed: 7, wear: 1, size: 0.7 },
  plasticGreen: { t: 'plastic', c1: 0x2f5a3c, seed: 9, wear: 1, size: 0.7 },
  paper: { t: 'paper', c1: 0xb8ad91, seed: 1, wear: 1, size: 0.5 },
  cardboard: { t: 'paper', c1: 0x86663f, seed: 4, wear: 1, size: 0.8 },
  bookRed: { t: 'leather', c1: 0x5e1f1a, c2: 0x8a6a4a, seed: 3, wear: 1, size: 0.4 },
  bookBlue: { t: 'leather', c1: 0x1d2f42, c2: 0x5a5a50, seed: 4, wear: 1, size: 0.4 },
  bookGreen: { t: 'leather', c1: 0x26382a, c2: 0x6a6048, seed: 5, wear: 1, size: 0.4 },
  bookTan: { t: 'paper', c1: 0x8c7650, seed: 7, wear: 1, size: 0.4 },
  // — nature —
  ground: { t: 'ground', c1: 0x2f2718, c2: 0x3c3a1d, seed: 1, wear: 1, size: 2.6, hi: true },
  gravel: { t: 'gravel', c1: 0x6d675d, c2: 0x3e3a34, seed: 1, wear: 1, size: 1.6, hi: true },
  rock: { t: 'stone', c1: 0x5e5a53, c2: 0x3b3935, seed: 17, wear: 1, size: 5 },
  bark: { t: 'bark', c1: 0x1d1712, c2: 0x54483a, seed: 1, wear: 1, size: 0.9, hi: true, n: 1.4 },
  // — verre / émissifs —
  glass: { t: 'plastic', c1: 0x20282a, seed: 21, wear: 1, size: 1.4, glass: true, rough: 0.35 },
  glassCar: { t: 'plastic', c1: 0x0b0f12, seed: 22, wear: 1, size: 1.4, glass: true, rough: 0.3, opacity: 0.8 },
  glassDirty: { t: 'plastic', c1: 0x4a4b40, seed: 22, wear: 1, size: 1.4, glass: true, rough: 0.8 },
  bulb: { t: 'plastic', c1: 0xfff0d8, seed: 1, wear: 0, size: 1, emissive: 0xffc98a, ei: 0 },
} satisfies Record<string, MatDef>;
export type MatName = keyof typeof MATS;
export const matDef = (n: MatName): MatDef => MATS[n] as MatDef;

export const MAX_LAMPS = 8;
/** Uniformes globaux partagés par tous les matériaux : un seul jeu à mettre à jour par image. */
export const G = {
  uTime: { value: 0 }, uWind: { value: 0.3 }, uWet: { value: 0 },
  uIndoor: { value: new THREE.Color(0.02, 0.022, 0.028) },
  uSkyAmb: { value: 1 },
  uLampMin: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(-1e4, -1e4, -1e4, 0)) },
  uLampMax: { value: Array.from({ length: MAX_LAMPS }, () => new THREE.Vector4(1e4, 1e4, 1e4, 0)) },
  uNoise: { value: null as THREE.Texture | null },
};

const VERT_PARS = /* glsl */ `
attribute vec4 aSurf; varying vec4 vSurf; varying vec3 vWP; varying vec3 vWN; uniform float uTime,uWind,uWindAmt;`;
const WIND = /* glsl */ `
#ifdef FOLIAGE
 { vec4 wp0=vec4(position,1.);
 #ifdef USE_INSTANCING
  wp0=instanceMatrix*wp0;
 #endif
  float w=uWindAmt*(.3+uWind)*aSurf.x; float ph=dot(wp0.xz,vec2(.35,.27));
  transformed.x+=w*(sin(uTime*1.3+ph)+.5*sin(uTime*3.7+ph*2.3+position.y)); transformed.z+=w*(cos(uTime*1.1+ph*1.2)*.7+.35*sin(uTime*4.3+ph*3.1)); transformed.y+=w*.25*sin(uTime*2.9+ph*4.); }
#endif`;
const FRAG_PARS = /* glsl */ `
varying vec4 vSurf; varying vec3 vWP; varying vec3 vWN;
uniform float uTime,uWet,uSkyAmb,uDamp,uTrans; uniform vec3 uIndoor; uniform sampler2D uNoise;
uniform vec4 uLampMin[${MAX_LAMPS}], uLampMax[${MAX_LAMPS}];
float gWet=0.;
float lampMask(int i){ vec3 a=smoothstep(-.02,.06,vWP-uLampMin[i].xyz), b=smoothstep(-.02,.06,uLampMax[i].xyz-vWP); a*=b; return a.x*a.y*a.z; }
`;
const COLOR = /* glsl */ `
{ vec3 an=abs(vWN); vec2 q=an.y>.6?vWP.xz:(an.x>an.z?vWP.zy:vWP.xy);
  vec4 n1=texture2D(uNoise,q*.071), n2=texture2D(uNoise,q*.31+.37), n3=texture2D(uNoise,q*1.7);
  float macro=n1.r*.6+n2.g*.4;
  #if !defined(FOLIAGE) && !defined(SKIN)
  diffuseColor.rgb*=(.80+.40*macro)*(.86+.28*vSurf.x);
  float gr=vSurf.y*(.35+1.1*n2.r)*(.6+.8*n3.g); gr=clamp(gr,0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.36,.27),gr*.85);
  float mold=smoothstep(.55,.75,n2.b*.6+n3.r*.4)*smoothstep(.35,.9,vSurf.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.045,.03),mold*.55);
  #endif
  float up=clamp(vWN.y,0.,1.); float expo=smoothstep(.25,.7,vSurf.w);
  gWet=max(uWet*expo*(.55+.45*up),uDamp*(.5+.5*n2.a));
  float pud=smoothstep(.52,.60,n1.g*.7+n2.r*.3)*step(.9,vWN.y)*uWet*expo;
  gWet=clamp(max(gWet,pud),0.,1.);
  diffuseColor.rgb*=1.-.45*gWet;
}`;
const ROUGH = /* glsl */ `
#include <roughnessmap_fragment>
{ float n=texture2D(uNoise,vWP.xz*.5+vWP.y*.3).a; roughnessFactor=mix(roughnessFactor,.10+.22*n,gWet*.82); roughnessFactor=clamp(roughnessFactor,.05,1.); }`;
const AO = /* glsl */ `
#include <aomap_fragment>
{ float sky=vSurf.w*uSkyAmb, ao=vSurf.z;
  reflectedLight.indirectDiffuse*=sky*ao;
  reflectedLight.indirectDiffuse+=uIndoor*(1.-vSurf.w*.8)*(.55+.45*ao)*ao*(.75+.25*vWN.y)*material.diffuseColor;
  reflectedLight.indirectSpecular*=max(sky,.02)*mix(ao,1.,.3);
  reflectedLight.indirectSpecular+=uIndoor*(1.-vSurf.w)*ao*material.specularColor*.8;
  reflectedLight.directDiffuse*=mix(ao,1.,.55); }`;
const TRANS = /* glsl */ `
#ifdef SKIN
// Peau : la lumière déborde un peu dans l'ombre, en rouge
void RE_Direct_S(const in IncidentLight directLight,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
  RE_Direct_Physical(directLight,gp,gn,gv,gc,material,reflectedLight);
  float nl=dot(gn,directLight.direction); float w=saturate((nl+.35)/1.35)-saturate(nl); reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*max(w,0.)*vec3(.30,.11,.07); }
#undef RE_Direct
#define RE_Direct RE_Direct_S
#endif
#ifdef TRANSLUCENT
void RE_Direct_T(const in IncidentLight directLight,const in vec3 gp,const in vec3 gn,const in vec3 gv,const in vec3 gc,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){
  RE_Direct_Physical(directLight,gp,gn,gv,gc,material,reflectedLight);
  float back=saturate(dot(-gn,directLight.direction)*.7+.3); float fw=pow(saturate(dot(-gv,directLight.direction)),4.);
  reflectedLight.directDiffuse+=directLight.color*material.diffuseColor*uTrans*(back*.32+fw*.5)*vec3(1.05,1.,.72); }
#undef RE_Direct
#define RE_Direct RE_Direct_T
#endif`;

const lightsBegin = () => THREE.ShaderChunk.lights_fragment_begin.replace(
  'getPointLightInfo( pointLight, geometryPosition, directLight );',
  'getPointLightInfo( pointLight, geometryPosition, directLight );\n\t\tdirectLight.color *= lampMask( UNROLLED_LOOP_INDEX );',
);

/** Injecte saleté, humidité, AO cuite, visibilité du ciel, bornes de lampes et translucidité. */
/** Ordre des matières quand deux surfaces occupent exactement le même plan : la plus petite valeur passe devant.
 *  Le décalage suit le rayon de vue (l'image ne bouge pas), ce qui supprime le scintillement aux jonctions. */
const RANK: Partial<Record<MatName, number>> = {
  granite: 6, corrugated: 5, concrete: 4, concreteWet: 3, plasterDirty: 3, plasterWhite: 2, plasterBlue: 1, wallpaperGreen: 1, wallpaperRose: 1, planksGrey: 1,
  rust: -1, metalGrey: -1, metalBlue: -2, metalWhite: -2, steel: -1, woodRaw: -2, paintWhite: -3, paintGreen: -3, cardboard: -3, woodDark: -4, plasticBlue: -4, woodMid: -5, plasticBlack: -5, ironDark: -5, woodPale: -6, plasticCream: -6, plasticGreen: -7, plasticRed: -7, paper: -8, bulb: -8,
};
export function patchMaterial(m: THREE.MeshStandardMaterial, d: Partial<MatDef>) {
  const own = { uDamp: { value: d.damp ?? 0 }, uTrans: { value: d.trans ?? 0 }, uWindAmt: { value: d.wind ?? 0 }, uRank: { value: (RANK[m.name as MatName] ?? 0) * 8e-5 } };
  const defs: Record<string, string> = {};
  if (d.wind) defs.FOLIAGE = '';
  if (d.trans) defs.TRANSLUCENT = ''; if (d.skin) defs.SKIN = '';
  m.defines = { ...m.defines, ...defs };
  m.userData.own = own;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, G, own);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uRank;' + VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + WIND)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 w=vec4(transformed,1.); vec3 nn=objectNormal;
        #ifdef USE_INSTANCING
          w=instanceMatrix*w; nn=mat3(instanceMatrix)*nn;
        #endif
        vWP=(modelMatrix*w).xyz; vWN=normalize(mat3(modelMatrix)*nn); vSurf=aSurf;
        gl_Position=projectionMatrix*vec4(mvPosition.xyz*(1.+uRank),1.); }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>' + FRAG_PARS)
      .replace('#include <color_fragment>', '#include <color_fragment>' + COLOR)
      .replace('#include <roughnessmap_fragment>', ROUGH)
      .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>' + TRANS)
      .replace('#include <lights_fragment_begin>', lightsBegin())
      .replace('#include <aomap_fragment>', AO);
  };
  m.customProgramCacheKey = () => 'tls' + Object.keys(defs).join();
  return m;
}

export interface MapSet { map: THREE.Texture; normal: THREE.Texture; orm: THREE.Texture }

/** Cuisson GPU des textures + fabrique de matériaux partagés. */
export class Materials {
  private cache = new Map<string, THREE.MeshStandardMaterial>();
  private maps = new Map<string, MapSet>();
  private quad = new FullScreenQuad();
  private progs = new Map<string, THREE.RawShaderMaterial>();
  overrides: Record<string, Partial<Record<'map' | 'normal' | 'orm', string>> & { sheet?: string; repeat?: number }> = {};
  readonly names = Object.keys(MATS) as MatName[];
  private targets = new Map<string, THREE.WebGLRenderTarget>();
  constructor(private r: THREE.WebGLRenderer, public hiRes = 1024, public loRes = 512, public aniso = 8, private lite = false) { G.uNoise.value = this.noiseTex(); }

  private noiseTex() {
    const n = 256, d = new Uint8Array(n * n * 4);
    const oct = (seed: number, base: number) => {
      const o = new Float32Array(n * n); let a = 0.5, f = base;
      const h = (x: number, y: number) => { let k = Math.imul(x + seed * 91, 374761393) ^ Math.imul(y + seed * 17, 668265263); k = Math.imul(k ^ (k >>> 13), 1274126177); return ((k ^ (k >>> 16)) >>> 0) / 4294967296; };
      for (let q = 0; q < 5; q++, a *= 0.5, f *= 2)
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
          const X = (x / n) * f, Y = (y / n) * f, xi = Math.floor(X), yi = Math.floor(Y), u = X - xi, v = Y - yi, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
          const g = (i: number, j: number) => h((xi + i) % f, (yi + j) % f);
          o[y * n + x] += a * ((g(0, 0) * (1 - su) + g(1, 0) * su) * (1 - sv) + (g(0, 1) * (1 - su) + g(1, 1) * su) * sv);
        }
      return o;
    };
    const ch = [oct(1, 4), oct(2, 6), oct(3, 8), oct(4, 16)];
    for (let i = 0; i < n * n; i++) for (let c = 0; c < 4; c++) d[i * 4 + c] = Math.min(255, Math.max(0, (ch[c][i] * 1.04) * 255));
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  }

  bake(name: string, d: MatDef): MapSet {
    const got = this.maps.get(name); if (got) return got;
    const res = d.hi ? this.hiRes : this.loRes;
    const rt = new THREE.WebGLRenderTarget(res, res, { count: 3, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: this.aniso });
    rt.textures[0].colorSpace = THREE.SRGBColorSpace;
    let p = this.progs.get(d.t);
    if (!p) {
      p = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: surfaceVert, fragmentShader: surfaceFrag(d.t), depthTest: false, depthWrite: false, uniforms: { C1: { value: new THREE.Color() }, C2: { value: new THREE.Color() }, SEED: { value: 0 }, WEAR: { value: 1 }, NX: { value: 8 }, CHK: { value: 0 }, uBump: { value: 1 }, uTexel: { value: 1 / 512 } } });
      this.progs.set(d.t, p);
    }
    const u = p.uniforms; u.C1.value.set(d.c1); u.C2.value.set(d.c2 ?? 0x555555); u.SEED.value = d.seed ?? 0; u.WEAR.value = d.wear ?? 1; u.NX.value = d.nx ?? 8; u.CHK.value = d.chk ?? 0;
    u.uTexel.value = 1 / 512; u.uBump.value = d.bump ?? 2.2;
    this.quad.material = p; const old = this.r.getRenderTarget(); this.r.setRenderTarget(rt); this.quad.render(this.r); this.r.setRenderTarget(old);
    const s = { map: rt.textures[0], normal: rt.textures[1], orm: rt.textures[2] };
    this.maps.set(name, s); this.targets.set(name, rt); return s;
  }

  get(name: MatName): THREE.MeshStandardMaterial {
    const got = this.cache.get(name); if (got) return got;
    const d = matDef(name), s = this.bake(name, d);
    const m = new THREE.MeshStandardMaterial({ map: s.map, normalMap: s.normal, aoMap: s.orm, roughnessMap: s.orm, metalnessMap: s.orm, metalness: d.metal ?? 1, roughness: d.rough ?? 1, side: d.double ? THREE.DoubleSide : THREE.FrontSide });
    // Murs extérieurs et toit : les deux faces portent ombre, sinon le soleil filtre au ras des plinthes et des corniches.
    if (name === 'granite' || name === 'slate' || name === 'corrugated' || name === 'plasterDirty' || name === 'planksGrey' || name === 'concrete') m.shadowSide = THREE.DoubleSide;
    m.normalScale.setScalar(d.n ?? 1); m.name = name; m.envMapIntensity = 1;
    if (d.glass) { m.transparent = true; m.opacity = d.opacity ?? 0.14; m.depthWrite = false; m.aoMap = null; m.metalness = 0; }
    if (d.emissive !== undefined) { m.emissive.set(d.emissive); m.emissiveIntensity = d.ei ?? 1; }
    patchMaterial(m, d); this.cache.set(name, m); return m;
  }
  /** Copie d'un matériau partagé pour un objet qui change d'état (ampoule, écran…). */
  clone(name: MatName) { const m = this.get(name).clone(); patchMaterial(m, matDef(name)); return m; }
  /** Matériau avec image personnalisée (affiches, papiers, écrans) utilisant la même chaîne de rendu. */
  image(tex: THREE.Texture, o: { rough?: number; metal?: number; emissive?: number; transparent?: boolean; double?: boolean } = {}) {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.85, metalness: o.metal ?? 0, transparent: !!o.transparent, side: o.double ? THREE.DoubleSide : THREE.FrontSide });
    if (o.transparent) { m.alphaTest = 0.02; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; }
    if (o.emissive) { m.emissive.set(0xffffff); m.emissiveMap = tex; m.emissiveIntensity = o.emissive; }
    return patchMaterial(m, {});
  }
  /**
   * Charge les textures déjà calculées (public/textures/manifest.json), avant la création des matériaux.
   * `sheet` : une image contenant couleur, normale et orm empilées ; sinon trois fichiers `map`, `normal`, `orm`.
   * Un matériau absent ou illisible est recalculé par shader : c'est lent sous Windows, donc réservé au secours.
   */
  async loadOverrides(load: (url: string) => Promise<THREE.Texture>, progress: (k: number) => void = () => {}) {
    const list = Object.entries(this.overrides).filter(([n]) => n in MATS); let n = 0;
    const again = async (u: string) => { try { return await load(u); } catch { return load(u); } };
    const one = async ([name, o]: (typeof list)[number]) => {
      const res = matDef(name as MatName).hi ? this.hiRes : this.loRes;
      try {
        const l = o.sheet ? await this.split(o.sheet, res) : o.map && o.normal && o.orm ? (await Promise.all([again(o.map), again(o.normal), again(o.orm)])).map((t) => this.fit(t, res)) : null;
        if (l) { for (const t of l) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = this.aniso; t.repeat.setScalar(o.repeat ?? 1); } l[0].colorSpace = THREE.SRGBColorSpace; this.maps.set(name, { map: l[0], normal: l[1], orm: l[2] }); for (const t of l) this.r.initTexture(t); }
      } catch (e) { console.warn('Texture recalculée faute de fichier :', name, e); }
      progress(++n / list.length);
    };
    // Quatre planches à la fois : décodées toutes ensemble, elles prennent plusieurs centaines de Mo
    const q = [...list]; await Promise.all(Array.from({ length: this.lite ? 2 : 4 }, async () => { for (let x = q.shift(); x; x = q.shift()) await one(x); })); release('textures');
  }
  /** Découpe une planche verticale en trois textures à la définition voulue. */
  private async split(file: string, res: number) {
    const get = async () => new Blob([await bytes('textures/' + file)], { type: 'image/webp' });
    const blob = await get().catch(get), i = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), w = i.width;
    try {
      return await Promise.all([0, 1, 2].map(async (k) => {
        // Mode économe : le relief et la rugosité supportent mieux une réduction que la couleur
        const r = Math.min(this.lite ? res >> k : res, w), b = await createImageBitmap(i, 0, k * w, w, w, { resizeWidth: r, resizeHeight: r, resizeQuality: 'high', imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
        const t = new THREE.Texture(b); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true;
        t.onUpdate = () => { t.onUpdate = null; b.close(); }; // la copie en mémoire centrale ne sert plus
        return t;
      }));
    } finally { i.close(); }
  }
  /** Réduit l'image à la définition prévue par le niveau de qualité. */
  private fit(t: THREE.Texture, res: number) {
    const i = t.image as HTMLImageElement | undefined; if (!(i instanceof HTMLImageElement) || i.width <= res) return t;
    const c = document.createElement('canvas'); c.width = c.height = res; const x = c.getContext('2d')!; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, res, res); t.dispose(); return new THREE.CanvasTexture(c);
  }
}

import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import type { Materials } from './materials';
/**
 * Remplacement facultatif des textures procédurales par de vraies textures PBR :
 * public/textures/manifest.json → { "granite": { "map": "granite_col.jpg", "normal": "…", "orm": "….ktx2" } }
 */
export async function loadTextureOverrides(m: Materials, r: THREE.WebGLRenderer) {
  const base = import.meta.env.BASE_URL + 'textures/'; try { const j = await (await fetch(base + 'manifest.json')).json() as Materials['overrides']; if (!Object.keys(j).length) return; m.overrides = j; } catch { return; }
  let k: KTX2Loader | null = null; const t = new THREE.TextureLoader(); await m.loadOverrides((u) => { if (u.endsWith('.ktx2')) { k ??= new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL + 'basis/').detectSupport(r); return k.loadAsync(base + u); } return t.loadAsync(base + u); }).catch((e) => console.warn('Texture de remplacement ignorée :', e)); (k as KTX2Loader | null)?.dispose();
}

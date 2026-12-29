import { bytes } from '../core/files';
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import type { Materials } from './materials';
/**
 * Textures livrées avec le jeu : public/textures/manifest.json décrit chaque matériau, soit par une planche
 * { "granite": { "sheet": "granite.webp" } }, soit par trois fichiers { "map", "normal", "orm" } (JPG, PNG, WebP ou KTX2).
 */
export async function loadTextureOverrides(m: Materials, r: THREE.WebGLRenderer, progress?: (k: number) => void) {
  const base = import.meta.env.BASE_URL + 'textures/'; try { const j = JSON.parse(new TextDecoder().decode(await bytes('textures/manifest.json'))) as Materials['overrides']; if (!Object.keys(j).length) return; m.overrides = j; } catch { return; }
  let k: KTX2Loader | null = null; const t = new THREE.TextureLoader(); await m.loadOverrides((u) => { if (u.endsWith('.ktx2')) { k ??= new KTX2Loader().setTranscoderPath(import.meta.env.BASE_URL + 'basis/').detectSupport(r); return k.loadAsync(base + u); } return t.loadAsync(base + u); }, progress).catch((e) => console.warn('Texture de remplacement ignorée :', e)); (k as KTX2Loader | null)?.dispose();
}

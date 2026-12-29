import { XBOX } from './platform';
/**
 * Lecture des ressources. La version Xbox regroupe sons et textures dans deux fichiers (`sounds.bin`, `textures.bin`) :
 * deux téléchargements au lieu de plus de deux cents. Format : taille de l'index (uint32), index JSON { chemin: [début, taille] }, données.
 */
type Pack = { at: Record<string, [number, number]>; data: ArrayBuffer; from: number };
const packs = new Map<string, Promise<Pack>>();
const open = (name: string) => { let p = packs.get(name); if (!p) { p = (async () => { const u = import.meta.env.BASE_URL + name + '.bin', get = async () => { const r = await fetch(u); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }; const data = await get().catch(get), n = new DataView(data).getUint32(0, true); return { data, from: 4 + n, at: JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as Pack['at'] }; })(); packs.set(name, p); p.catch(() => packs.delete(name)); } return p; };
export async function bytes(path: string): Promise<ArrayBuffer> {
  const dir = path.startsWith('audio/') ? 'sounds' : path.startsWith('textures/') ? 'textures' : '';
  if (XBOX && dir) { const p = await open(dir), a = p.at[path]; if (!a) throw new Error('absent : ' + path); return p.data.slice(p.from + a[0], p.from + a[0] + a[1]); }
  const r = await fetch(import.meta.env.BASE_URL + path); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer();
}
/** Rend la mémoire d'un paquet une fois tout son contenu décodé. */
export const release = (name: 'sounds' | 'textures') => { packs.delete(name); };

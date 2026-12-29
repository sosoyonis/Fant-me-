import { XBOX } from './platform';
/**
 * Lecture des ressources. La version Xbox regroupe sons et textures dans deux fichiers (`sounds.json`, `textures.json`) :
 * deux téléchargements au lieu de plus de deux cents. Format : { chemin: contenu en base64 }.
 */
type Pack = Record<string, string>;
const packs = new Map<string, Promise<Pack>>();
const open = (name: string) => { let p = packs.get(name); if (!p) { const get = async () => { const r = await fetch(import.meta.env.BASE_URL + name + '.json'); if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<Pack>; }; p = get().catch(get); packs.set(name, p); p.catch(() => packs.delete(name)); } return p; };
const decode = (s: string) => { const b = atob(s), o = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) o[i] = b.charCodeAt(i); return o.buffer; };
export async function bytes(path: string): Promise<ArrayBuffer> {
  const dir = path.startsWith('audio/') ? 'sounds' : path.startsWith('textures/') ? 'textures' : '';
  if (XBOX && dir) { const a = (await open(dir))[path]; if (!a) throw new Error('absent : ' + path); return decode(a); }
  const r = await fetch(import.meta.env.BASE_URL + path); if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer();
}
/** Rend la mémoire d'un paquet une fois tout son contenu décodé. */
export const release = (name: 'sounds' | 'textures') => { packs.delete(name); };

/** localStorage, ou la mémoire de la page quand le navigateur le bloque (les données durent alors jusqu'au rechargement). */
const memory = new Map<string, string>();
const probe = (): Storage | null => { try { return window.localStorage; } catch { return null; } };
const real = typeof window === "undefined" ? null : probe();
export const lasting = Boolean(real);
export const storage: Pick<Storage, "getItem" | "setItem" | "removeItem"> = real ?? {
  getItem: (k) => memory.get(k) ?? null, setItem: (k, v) => { memory.set(k, v); }, removeItem: (k) => { memory.delete(k); },
};

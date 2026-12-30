/** Espace insécable avant « : ; ? ! » pour qu'un signe ne se retrouve jamais seul en début de ligne. */
export const nb = (s: string) => s.replace(/ ([:;?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");
/** Applique nb à tous les textes d'un objet, y compris dans ses listes. */
export const nbAll = <T,>(v: T): T => (typeof v === "string" ? nb(v) : Array.isArray(v) ? v.map(nbAll) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, nbAll(x)])) : v) as T;

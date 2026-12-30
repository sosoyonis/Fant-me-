const snake = (s: string) => s.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
const camel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
/** Conversion des noms de colonnes uniquement : le contenu des colonnes JSON n'est pas modifié. */
export const toRow = (o: object) => Object.fromEntries(Object.entries(o).map(([k, v]) => [snake(k), v]));
export const fromRow = <T>(o: object): T => { const { user_id: _, ...rest } = o as Record<string, unknown>; return Object.fromEntries(Object.entries(rest).map(([k, v]) => [camel(k), v])) as T; };

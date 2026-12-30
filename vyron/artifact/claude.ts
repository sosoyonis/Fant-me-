/* Capacités de l'artefact. Hors de Claude, chacune vaut null et VYRON s'en passe. */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Turn = { role: "user" | "assistant"; content: string };
type SampleOpts = { onText?: (u: { text: string; delta: string }) => void; signal?: AbortSignal; cache?: boolean };
export type Sample = ((input: string | Turn[], o?: SampleOpts) => Promise<{ text: string; truncated: boolean }>) & { json(input: string, o?: SampleOpts): Promise<unknown> };

const cache = new Map<string, Promise<any>>();
export function use<T>(name: string): Promise<T | null> {
  if (!cache.has(name)) cache.set(name, Promise.resolve((globalThis as any).claude?.use?.(name) ?? null).catch(() => null));
  return cache.get(name)!;
}

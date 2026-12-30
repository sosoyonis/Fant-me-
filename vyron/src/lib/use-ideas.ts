"use client";
import { useEffect, useState } from "react";
import { useStore } from "./store";
import type { Idea } from "./types";

export type IdeaPage = { approx: boolean; total: number; page: number; pages: number; items: Idea[] };
const cache = new Map<string, Promise<IdeaPage>>();
export function fetchIdeas(params: Record<string, string | number | undefined>): Promise<IdeaPage> {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)])).toString();
  let p = cache.get(q);
  if (!p) {
    p = fetch(`/api/ideas?${q}`).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); });
    p.catch(() => cache.delete(q));
    cache.set(q, p);
  }
  return p;
}

/** Garde la page précédente à l'écran pendant le chargement de la suivante. */
export function useIdeas(params: Record<string, string | number | undefined>, enabled = true) {
  const key = JSON.stringify(params), [data, setData] = useState<IdeaPage | null>(null), [error, setError] = useState(false), [busy, setBusy] = useState(true), [n, setN] = useState(0);
  useEffect(() => {
    if (!enabled) { setBusy(false); return; }
    let on = true; setBusy(true); setError(false);
    fetchIdeas(JSON.parse(key)).then((d) => on && setData(d), () => on && setError(true)).finally(() => on && setBusy(false));
    return () => { on = false; };
  }, [key, enabled, n]);
  return { data, error, busy, retry: () => setN(n + 1) };
}

/** Cherche une idée dans le catalogue ou parmi les idées créées par l'utilisateur. */
export async function findIdea(id: string): Promise<Idea | null> {
  return useStore.getState().data?.ideas.find((i) => i.id === id) ?? (await fetchIdeas({ ids: id })).items[0] ?? null;
}

"use client";
import { useEffect, useState } from "react";
type AiStatus = { ai: boolean; model: string | null };
let pending: Promise<AiStatus> | null = null;
/** null tant que la réponse n'est pas connue. */
export function useAiStatus() {
  const [s, set] = useState<AiStatus | null>(null);
  useEffect(() => { let on = true; pending ??= fetch("/api/status").then((r) => r.json()); pending.then((x) => on && set(x), () => { pending = null; }); return () => { on = false; }; }, []);
  return s;
}

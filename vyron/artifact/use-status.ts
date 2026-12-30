import { useSyncExternalStore } from "react";
import { type Sample, use } from "./claude";

type AiStatus = { ai: boolean; model: string | null };
let status: AiStatus | null = null;
const listeners = new Set<() => void>();
const set = (ai: boolean) => { status = { ai, model: null }; listeners.forEach((f) => f()); };
export const sample = use<Sample>("sample").then((s) => { set(Boolean(s)); return s; });
/** Le visiteur a refusé l'accès à Claude : on repasse aux modèles sans IA. */
export const aiOff = () => set(false);
export const aiOn = () => status?.ai !== false;
export const useAiStatus = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => status);

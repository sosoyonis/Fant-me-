"use client";
import { useSyncExternalStore } from "react";
const Q = "(prefers-reduced-motion: reduce)";
const subscribe = (f: () => void) => { const m = matchMedia(Q); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
/** Vrai si la personne préfère moins d'animations. Vaut faux au rendu serveur, puis se met à jour sans décalage d'hydratation. */
export const useCalm = () => useSyncExternalStore(subscribe, () => matchMedia(Q).matches, () => false);

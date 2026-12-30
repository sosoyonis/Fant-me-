import { type AnchorHTMLAttributes, type Ref, useMemo, useSyncExternalStore } from "react";

/** Routeur sans serveur : la page courante est un simple #nom, le reste de l'adresse vit en mémoire. */
const toHash = (path: string) => (path === "/" ? "accueil" : path === "/app" ? "espace" : path.slice(1).replaceAll("/", "-"));
const PAGES = ["/", "/lancer", "/analyse", "/abonnement", "/checkout", "/connexion", "/transparence", "/app", ...["idees", "bibliotheque", "scripts", "tendances", "strategie", "calendrier", "formation", "assistant", "parametres"].map((p) => `/app/${p}`)];
const fromHash = (h: string) => PAGES.find((p) => toHash(p) === h) ?? (/^app-formation-\d+$/.test(h) ? `/app/formation/${h.slice(14)}` : null);

const KEY = "vyron:url";
const remember = (u: string) => { try { sessionStorage.setItem(KEY, u); } catch { /* sans mémoire de session, seule la page est retrouvée */ } };
const recall = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const first = () => { const p = fromHash(location.hash.slice(1)) ?? "/", last = recall(); return last?.split("?")[0] === p ? last : p; };
let url = first();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((f) => f());
const pathOf = (u: string) => u.split(/[?#]/)[0] || "/", searchOf = (u: string) => (u.includes("?") ? u.slice(u.indexOf("?")).split("#")[0] : "");

function go(to: string, replace = false, scroll = true) {
  const next = to.startsWith("?") ? pathOf(url) + (to === "?" ? "" : to) : to;
  if (next === url) return;
  const samePage = pathOf(next) === pathOf(url);
  url = next; remember(url);
  try { history[replace ? "replaceState" : "pushState"]({ url }, "", `#${toHash(pathOf(url))}`); } catch { /* cadre sans historique : la navigation marche quand même */ }
  emit();
  if (scroll && !samePage) scrollTo({ top: 0, behavior: "instant" });
}
addEventListener("popstate", (e) => {
  const next = (e.state?.url as string | undefined) ?? fromHash(location.hash.slice(1));
  if (!next || next === url) return; // une ancre de l'accueil, comme #tarifs
  url = next; remember(url); emit();
});

const useUrl = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => url);
export const search = () => searchOf(url);
export const push = (u: string) => go(u, false, false);
export const replace = (u: string) => go(u, true, false);

// Mêmes noms que next/navigation
const router = { push: (u: string) => go(u), replace: (u: string) => go(u, true), back: () => history.back(), refresh() {}, prefetch() {} };
export const useRouter = () => router;
export const usePathname = () => pathOf(useUrl());
export const useSearchParams = () => { const s = searchOf(useUrl()); return useMemo(() => new URLSearchParams(s), [s]); };
export const useParams = <T,>() => ({ day: usePathname().split("/")[3] }) as T;

// Même nom que next/link
export default function Link({ href, onClick, ref, ...p }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; ref?: Ref<HTMLAnchorElement> }) {
  const inside = href.startsWith("/");
  return <a ref={ref} href={inside ? `#${toHash(pathOf(href))}` : href} {...p} onClick={(e) => {
    onClick?.(e);
    if (!inside || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault(); go(href);
  }} />;
}

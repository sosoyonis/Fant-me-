"use client";
import { ChevronLeft, ChevronRight, Heart, Search, Shuffle, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { IDEA_GRID, IdeaCard, IdeaModal, IdeaSkeleton } from "@/components/app/idea";
import { Empty, PageHead } from "@/components/app/shell";
import { num } from "@/config/app";
import { CATEGORIES, DIFFICULTIES, GOALS } from "@/lib/labels";
import { useData } from "@/lib/store";
import type { Idea } from "@/lib/types";
import { currentSearch, replaceUrl } from "@/lib/platform";
import { useIdeas } from "@/lib/use-ideas";

const PER = 20;
export default function Page() { return <Suspense><Library /></Suspense>; }

function Library() {
  const sp = useSearchParams(), get = (k: string) => sp.get(k) ?? "", data = useData(), top = useRef<HTMLDivElement>(null);
  const [text, setText] = useState(get("q")), [open, setOpen] = useState<Idea | null>(null);
  const update = (patch: Record<string, string>) => {
    const q = new URLSearchParams(currentSearch());
    if (!("page" in patch)) q.delete("page");
    for (const [k, v] of Object.entries(patch)) if (v) q.set(k, v); else q.delete(k);
    replaceUrl(`?${q}`);
  };
  useEffect(() => { if (text === get("q")) return; const t = setTimeout(() => update({ q: text }), 250); return () => clearTimeout(t); }); // recherche différée
  const view = get("vue"), page = Math.max(1, Number(get("page")) || 1);
  const favs = useMemo(() => [...data.favorites].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((f) => f.id), [data.favorites]);
  const f = { q: get("q"), category: get("category"), difficulty: get("difficulty"), goal: get("goal"), maxDuration: get("duree") };
  const catalogFavs = favs.filter((id) => !id.startsWith("ia-"));
  // Les idées créées par l'IA appartiennent à l'utilisateur : elles sont filtrées ici, et le catalogue sur le serveur.
  const words = f.q.toLowerCase().split(/\s+/).filter(Boolean);
  const mine = data.ideas.filter((i) => (view !== "favoris" || favs.includes(i.id)) && (!f.category || i.category === f.category) && (!f.difficulty || i.difficulty === Number(f.difficulty)) && (!f.goal || i.goal === f.goal) && (!f.maxDuration || i.duration <= Number(f.maxDuration)) && words.every((w) => `${i.title} ${i.concept} ${i.hashtags.join(" ")}`.toLowerCase().includes(w)));
  const remote = view !== "ia" && !(view === "favoris" && !catalogFavs.length);
  const { data: res, error, busy, retry } = useIdeas({ ...f, page, perPage: PER, ids: view === "favoris" ? catalogFavs.join(",") : undefined }, remote);
  const catalog = remote ? res : null, items = [...(view && page === 1 ? mine : []), ...(catalog?.items ?? [])], total = (catalog?.total ?? 0) + (view ? mine.length : 0), pages = catalog?.pages ?? 1;
  const filtered = Object.values(f).some(Boolean), clear = () => { setText(""); update({ q: "", category: "", difficulty: "", goal: "", duree: "" }); };
  const go = (n: number) => { update({ page: n > 1 ? String(n) : "" }); top.current?.scrollIntoView({ block: "start" }); };
  const sel = (k: string, label: string, options: [string, string][]) => <select aria-label={label} className="field !min-h-11 !w-auto max-w-full flex-1 py-1 sm:flex-none" value={get(k)} onChange={(e) => update({ [k]: e.target.value })}><option value="">{label}</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  return (<>
    <PageHead title="Bibliothèque" text="Des formats écrits à la main, déclinés sur l’univers de GTA VI. Ouvre une idée pour voir le hook, le déroulement et le montage."><Link href="/app/idees" className="btn"><Shuffle size={18} />Tirer d’autres idées</Link></PageHead>
    <div ref={top} className="scroll-mt-20 space-y-4">
      <div className="relative"><Search size={20} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-soft" aria-hidden /><input type="search" className="field !min-h-14 !pl-12 text-lg" placeholder="Lucia, course poursuite, sans parole…" aria-label="Rechercher une idée" value={text} onChange={(e) => setText(e.target.value)} /></div>
      <div className="noscroll -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Catégories"><button className="chip" aria-pressed={!f.category} onClick={() => update({ category: "" })}>Toutes</button>{Object.entries(CATEGORIES).map(([k, v]) => <button key={k} className="chip" aria-pressed={f.category === k} onClick={() => update({ category: f.category === k ? "" : k })}>{v}</button>)}</div>
      <div className="flex flex-wrap gap-2.5">{sel("difficulty", "Difficulté", Object.entries(DIFFICULTIES))}{sel("goal", "Objectif", Object.entries(GOALS))}{sel("duree", "Durée", [["15", "15 s maximum"], ["30", "30 s maximum"], ["60", "1 min maximum"]])}
        <button className="btn" aria-pressed={view === "favoris"} onClick={() => update({ vue: view === "favoris" ? "" : "favoris" })}><Heart size={17} className={view === "favoris" ? "fill-pink text-pink" : ""} />Favoris ({data.favorites.length})</button>
        {data.ideas.length > 0 && <button className="btn" aria-pressed={view === "ia"} onClick={() => update({ vue: view === "ia" ? "" : "ia" })}><Sparkles size={17} className={view === "ia" ? "fill-pink text-pink" : ""} />Mes idées IA ({data.ideas.length})</button>}</div>
      <p className="flex min-h-11 items-center gap-3 text-soft" aria-live="polite">{remote && !catalog && busy ? "Recherche…" : `${num(total)} ${total > 1 ? "idées" : "idée"}${catalog?.approx ? " proches, aucune ne contient tous tes mots" : ""}`}{filtered && <button className="btn ghost !min-h-9 !px-2 text-text" onClick={clear}><X size={16} />Effacer les filtres</button>}</p>
    </div>
    {error ? <Empty title="Les idées ne se chargent pas" text="Vérifie ta connexion, puis réessaie."><button className="btn solid" onClick={retry}>Réessayer</button></Empty>
      : remote && !catalog ? <div className={IDEA_GRID}><IdeaSkeleton n={PER} /></div>
        : !items.length ? (view === "favoris" && !filtered ? <Empty title="Aucun favori pour l’instant" text="Touche le cœur d’une idée pour la retrouver ici."><button className="btn solid" onClick={() => update({ vue: "" })}>Parcourir les idées</button></Empty> : <Empty title="Rien ne correspond" text="Essaie un mot plus court, ou retire un filtre."><button className="btn solid" onClick={clear}>Effacer les filtres</button></Empty>)
          : <div className={`${IDEA_GRID} transition-opacity duration-200 ${busy ? "opacity-50" : ""}`}>{items.map((i) => <IdeaCard key={i.id} idea={i} onOpen={() => setOpen(i)} />)}</div>}
    {pages > 1 && items.length > 0 && <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-2"><button className="btn icon" aria-label="Page précédente" disabled={catalog!.page <= 1} onClick={() => go(catalog!.page - 1)}><ChevronLeft size={20} /></button>
      {[...new Set([1, catalog!.page - 1, catalog!.page, catalog!.page + 1, pages])].filter((n) => n >= 1 && n <= pages).map((n, i, l) => <span key={n} className="flex items-center gap-2">{i > 0 && n - l[i - 1] > 1 && <span className="text-soft">…</span>}<button className={`btn !min-w-11 !px-2.5 ${n === catalog!.page ? "solid" : "ghost"}`} aria-current={n === catalog!.page ? "page" : undefined} onClick={() => go(n)}>{n}</button></span>)}
      <button className="btn icon" aria-label="Page suivante" disabled={catalog!.page >= pages} onClick={() => go(catalog!.page + 1)}><ChevronRight size={20} /></button></nav>}
    <IdeaModal idea={open} onClose={() => setOpen(null)} />
  </>);
}

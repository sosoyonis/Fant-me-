"use client";
import { motion } from "motion/react";
import { CalendarPlus, Clock, Heart, PenLine } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CATEGORIES, DIFFICULTIES, GOALS } from "@/lib/labels";
import { useStore } from "@/lib/store";
import type { Idea } from "@/lib/types";
import { Poster } from "../poster";
import { CopyButton, Modal } from "../ui";
import { newPost, PostModal } from "./post";

export function useFavorite(idea: Idea) {
  const { data, put, remove } = useStore(), on = Boolean(data?.favorites.some((f) => f.id === idea.id));
  return { on, toggle: () => (on ? remove("favorites", idea.id) : put("favorites", { id: idea.id, createdAt: new Date().toISOString() })) };
}
export function Heartbeat({ idea, className = "" }: { idea: Idea; className?: string }) {
  const { on, toggle } = useFavorite(idea);
  return <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? "Retirer des favoris" : "Ajouter aux favoris"} className={`grid size-11 place-items-center rounded-full bg-ink/65 backdrop-blur transition-transform active:scale-90 ${className}`}><motion.span key={String(on)} initial={{ scale: on ? 0.4 : 1 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 14 }}><Heart size={20} className={on ? "fill-pink text-pink" : ""} /></motion.span></button>;
}

export function IdeaCard({ idea, onOpen }: { idea: Idea; onOpen: () => void }) {
  return (
    <article className="group relative flex min-w-0 flex-col">
      <button type="button" onClick={onOpen} className="text-left outline-offset-4 before:absolute before:inset-0 before:z-[1]">
        <span className="block overflow-hidden rounded-xl"><Poster id={idea.id} category={idea.category} text={idea.overlay} className="aspect-[9/13] w-full transition-transform duration-500 group-hover:scale-[1.045]" /></span>
        <span className="mt-3 block font-semibold leading-snug">{idea.title}</span>
      </button>
      <p className="mt-1.5 text-sm text-soft">{idea.duration} s · {DIFFICULTIES[idea.difficulty]}</p>
      <Heartbeat idea={idea} className="absolute right-2 top-2 z-[2]" />
      {idea.source === "ia" && <span className="absolute left-2 top-2 rounded-md bg-ink/75 px-2 py-1 text-xs font-semibold">Créée par l’IA</span>}
    </article>
  );
}

export const ideaToText = (i: Idea) => [i.title, i.concept, `\nHook : ${i.hook}`, `\nDéroulement :\n${i.steps.map((s, n) => `${n + 1}. ${s}`).join("\n")}`, `\nMontage : ${i.editing}`, `Texte à l'écran : ${i.overlay}`, `Durée : ${i.duration} s`, `\n${i.caption}\n${i.hashtags.join(" ")}`].join("\n");

export function IdeaBody({ idea }: { idea: Idea }) {
  return (<div className="space-y-5">
    <div className="grid grid-cols-[112px_1fr] gap-4 sm:grid-cols-[150px_1fr] sm:gap-6"><Poster id={idea.id} category={idea.category} text={idea.overlay} className="aspect-[9/14] w-full" />
      <div><p className="text-sm font-semibold text-pink">{CATEGORIES[idea.category]}</p><p className="mt-1.5">{idea.concept}</p><dl className="mt-4 grid gap-2 text-[15px]">{[["Durée", `${idea.duration} secondes`], ["Difficulté", DIFFICULTIES[idea.difficulty]], ["Objectif", GOALS[idea.goal]]].map(([k, v]) => <div key={k} className="flex flex-wrap gap-x-2"><dt className="text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></div></div>
    <div className="rounded-2xl bg-white/6 p-4"><p className="text-sm text-soft">Hook</p><p className="title mt-1 text-lg">« {idea.hook} »</p></div>
    <div><h3 className="font-semibold">Déroulement</h3><ol className="mt-2 space-y-2">{idea.steps.map((s, i) => <li key={i} className="flex gap-3"><span className="figure w-5 flex-none text-pink">{i + 1}</span>{s}</li>)}</ol></div>
    <dl className="space-y-3">{[["Montage", idea.editing], ["Texte à afficher", idea.overlay], ["Description", idea.caption], ["Hashtags", idea.hashtags.join(" ")]].map(([k, v]) => <div key={k}><dt className="font-semibold">{k}</dt><dd className="text-text/85">{v}</dd></div>)}</dl>
  </div>);
}

export function IdeaModal({ idea, onClose }: { idea: Idea | null; onClose: () => void }) {
  const [plan, setPlan] = useState<ReturnType<typeof newPost> | null>(null);
  return (<>
    <Modal open={Boolean(idea) && !plan} onClose={() => { if (!plan) onClose(); }} title={idea?.title ?? ""}>{idea && <><IdeaBody idea={idea} />
      <div className="sticky bottom-0 -mx-5 -mb-5 mt-6 flex flex-wrap gap-2.5 border-t border-line bg-panel px-5 py-4 sm:-mx-7 sm:-mb-7 sm:px-7"><Link href={`/app/scripts?idee=${idea.id}`} className="btn solid flex-1"><PenLine size={18} />Créer un script</Link><button className="btn icon" aria-label="Ajouter au calendrier" title="Ajouter au calendrier" onClick={() => setPlan(newPost({ title: idea.title, category: idea.category }))}><CalendarPlus size={19} /></button><Fav idea={idea} /><CopyButton text={ideaToText(idea)} /></div></>}</Modal>
    <PostModal post={plan} onClose={() => { setPlan(null); onClose(); }} />
  </>);
}
function Fav({ idea }: { idea: Idea }) { const { on, toggle } = useFavorite(idea); return <button className="btn icon" onClick={toggle} aria-pressed={on} aria-label={on ? "Retirer des favoris" : "Ajouter aux favoris"} title="Favori"><Heart size={19} className={on ? "fill-pink text-pink" : ""} /></button>; }

export const IdeaMeta = ({ idea }: { idea: Idea }) => <span className="inline-flex items-center gap-1.5 text-sm text-soft"><Clock size={14} />{idea.duration} s · {CATEGORIES[idea.category]}</span>;
export const IdeaSkeleton = ({ n = 12 }: { n?: number }) => <>{Array.from({ length: n }, (_, i) => <div key={i} className="animate-pulse"><div className="aspect-[9/13] rounded-xl bg-white/6" /><div className="mt-3 h-4 w-4/5 rounded bg-white/6" /></div>)}</>;
export const IDEA_GRID = "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 xl:grid-cols-5";

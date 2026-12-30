"use client";
import { Check, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { newPost, PostModal } from "@/components/app/post";
import { PageHead } from "@/components/app/shell";
import { num } from "@/config/app";
import { addDays, fmt, isoDay, weekStart } from "@/lib/dates";
import { CATEGORIES } from "@/lib/labels";
import { useData, useStore } from "@/lib/store";
import type { Post } from "@/lib/types";

export default function Page() {
  const data = useData(), { put, toast } = useStore(), [view, setView] = useState<"mois" | "semaine">("mois"), [ref, setRef] = useState(() => new Date()), [post, setPost] = useState<Post | null>(null), [over, setOver] = useState("");
  const today = isoDay(), month = view === "mois", first = month ? weekStart(new Date(ref.getFullYear(), ref.getMonth(), 1)) : weekStart(ref);
  const days = Array.from({ length: month ? 42 : 7 }, (_, i) => addDays(first, i)).filter((d, i, l) => !month || i < 35 || l[35].getMonth() === ref.getMonth());
  const by = (iso: string) => data.posts.filter((p) => p.date === iso).sort((a, b) => a.time.localeCompare(b.time));
  const move = (n: number) => setRef(month ? new Date(ref.getFullYear(), ref.getMonth() + n, 1) : addDays(ref, n * 7));
  const drop = async (e: React.DragEvent, iso: string) => { e.preventDefault(); setOver(""); const p = data.posts.find((x) => x.id === e.dataTransfer.getData("text/plain")); if (p && p.date !== iso && (await put("posts", { ...p, date: iso }))) toast("Vidéo déplacée"); };
  const label = month ? fmt(ref, { month: "long", year: "numeric" }) : `${fmt(days[0], { day: "numeric", month: "long" })} au ${fmt(days[6], { day: "numeric", month: "long" })}`;
  const inView = data.posts.filter((p) => (month ? p.date.slice(0, 7) === isoDay(ref).slice(0, 7) : p.date >= isoDay(days[0]) && p.date <= isoDay(days[6]))), pub = inView.filter((p) => p.published), views = pub.reduce((s, p) => s + (p.views ?? 0), 0);
  const card = (p: Post, full: boolean) => <button key={p.id} draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", p.id); e.dataTransfer.effectAllowed = "move"; }} onClick={() => setPost(p)} className={`flex w-full min-w-0 items-start gap-1.5 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${p.published ? "bg-white/7 text-soft hover:bg-white/12" : p.date < today ? "bg-sun/15 hover:bg-sun/25" : "bg-[#7f3df04d] hover:bg-[#7f3df080]"}`}>
    {p.published && <Check size={15} strokeWidth={3} className="mt-0.5 flex-none text-ok" aria-label="Publiée" />}<span className="min-w-0"><span className={`block font-semibold leading-snug ${full ? "" : "truncate"}`}>{full && <span className="font-normal">{p.time} </span>}{p.title}</span>{full && <span className="block text-soft">{CATEGORIES[p.category]}{p.published && p.views !== null && `, ${num(p.views)} vues`}</span>}</span></button>;
  return (<>
    <PageHead title="Calendrier" text="Programme tes vidéos, puis recopie leurs résultats. VYRON ne publie pas à ta place."><button className="btn solid" onClick={() => setPost(newPost())}><Plus size={18} />Ajouter une vidéo</button></PageHead>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-1.5"><button className="btn icon" aria-label={month ? "Mois précédent" : "Semaine précédente"} onClick={() => move(-1)}><ChevronLeft size={20} /></button><button className="btn icon" aria-label={month ? "Mois suivant" : "Semaine suivante"} onClick={() => move(1)}><ChevronRight size={20} /></button><h2 className="title ml-3 text-lg first-letter:uppercase sm:text-2xl" aria-live="polite">{label}</h2></div>
      <div className="flex gap-2"><button className="btn ghost" onClick={() => setRef(new Date())}>Aujourd’hui</button><div role="group" aria-label="Affichage" className="flex gap-1.5 self-center">{(["mois", "semaine"] as const).map((v) => <button key={v} className="chip" aria-pressed={view === v} onClick={() => setView(v)}>{v === "mois" ? "Mois" : "Semaine"}</button>)}</div></div></div>
    <p className="mb-5 text-soft">{inView.length} {inView.length > 1 ? "vidéos" : "vidéo"}, dont {pub.length} {pub.length > 1 ? "publiées" : "publiée"}{views > 0 && `, ${num(views)} vues`}.</p>
    <div className="-mx-2 sm:mx-0">
      {month && <div className="grid grid-cols-7 pb-2 text-center text-sm text-soft" aria-hidden>{["lun", "mar", "mer", "jeu", "ven", "sam", "dim"].map((d) => <span key={d}>{d}</span>)}</div>}
      <ol className={month ? "grid grid-cols-7 gap-px overflow-hidden rounded-2xl border border-line bg-line" : "grid grid-cols-1 gap-3 lg:grid-cols-7"}>{days.map((d) => { const iso = isoDay(d), list = by(iso), out = month && d.getMonth() !== ref.getMonth(), name = fmt(d, { weekday: "long", day: "numeric", month: "long" }); return (
        <li key={iso} onDragOver={(e) => { e.preventDefault(); setOver(iso); }} onDragLeave={() => setOver("")} onDrop={(e) => drop(e, iso)} className={`relative min-w-0 ${month ? "min-h-[76px] bg-ink p-1 sm:min-h-32 sm:p-1.5" : "panel min-h-24 p-3 lg:min-h-72"} ${over === iso ? "!bg-[#2b1a4d]" : ""} ${out ? "text-soft/60" : ""}`}>
          <div className={`flex items-center justify-between ${month ? "" : "mb-2"}`}><span className={`grid min-w-7 place-items-center rounded-full px-1.5 text-sm font-semibold leading-7 ${iso === today ? "bg-text text-ink" : ""}`}>{month ? d.getDate() : fmt(d, { weekday: "short", day: "numeric" })}</span><button className={`grid size-8 place-items-center rounded-lg text-soft hover:bg-white/10 hover:text-text ${month ? "max-sm:absolute max-sm:inset-0 max-sm:size-full max-sm:opacity-0" : ""}`} aria-label={`Ajouter une vidéo le ${name}`} onClick={() => (month && list.length && innerWidth < 640 ? (setRef(d), setView("semaine")) : setPost(newPost({ date: iso })))}><Plus size={16} /></button></div>
          {month ? <><div className="mt-1 hidden space-y-1 sm:block">{list.slice(0, 2).map((p) => card(p, false))}{list.length > 2 && <button className="px-2 text-sm text-soft hover:text-text" onClick={() => { setRef(d); setView("semaine"); }}>+ {list.length - 2}</button>}</div><div className="mt-2 flex justify-center gap-1 sm:hidden">{list.slice(0, 3).map((p) => <span key={p.id} className={`h-1.5 w-3 rounded-full ${p.published ? "bg-white/40" : "bg-pink"}`} />)}{list.length > 0 && <span className="sr-only">{list.length} vidéos</span>}</div></> : <div className="space-y-1.5">{list.map((p) => card(p, true))}</div>}
        </li>); })}</ol></div>
    <p className="mt-4 text-sm text-soft"><span className="hidden lg:inline">Fais glisser une vidéo pour changer son jour. </span><span className="sm:hidden">Touche un jour pour ajouter ou voir une vidéo. </span>L’heure la plus adaptée à ton public se trouve dans les statistiques de TikTok.</p>
    <PostModal post={post} onClose={() => setPost(null)} />
  </>);
}

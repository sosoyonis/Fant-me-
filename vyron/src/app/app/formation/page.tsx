"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { PageHead } from "@/components/app/shell";
import { CountUp, Cta, Ring } from "@/components/ui";
import { num } from "@/config/app";
import { CHAPTERS, MISSIONS } from "@/data/missions";
import { fmt } from "@/lib/dates";
import { BADGES, doneCount, isDone, levelOf, nextMission, totalXp } from "@/lib/progress";
import { useData } from "@/lib/store";

function BadgeMark({ on, i, size = 64 }: { on: boolean; i: number; size?: number }) {
  const c = [["#ff5aa2", "#7f3df0"], ["#a06bff", "#2f62f0"], ["#ffb27a", "#db2f7c"], ["#4c86ff", "#7f3df0"]][i % 4], shape = ["M32 3 58 18v28L32 61 6 46V18z", "M32 3l10 9 13-1 1 13 9 8-9 8-1 13-13-1-10 9-10-9-13 1-1-13-9-8 9-8 1-13 13 1z", "M32 4 60 32 32 60 4 32z"][i % 3];
  return <svg width={size} height={size} viewBox="0 0 66 66" aria-hidden className="flex-none"><defs><linearGradient id={`bd${i}`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={c[0]} /><stop offset="1" stopColor={c[1]} /></linearGradient></defs><path d={shape} fill={on ? `url(#bd${i})` : "#ffffff0d"} stroke={on ? "#ffffff66" : "#ffffff33"} strokeDasharray={on ? undefined : "3 4"} /><path d="M20 20h6.500L32 33l-2.600 13z M46 20h-7L29.400 46h3.800z" fill={on ? "#fff" : "#ffffff33"} /></svg>;
}

export default function Page() {
  const data = useData(), xp = totalXp(data), lv = levelOf(xp), next = nextMission(data), history = [...data.xp].sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [all, setAll] = useState(false);
  return (<div className="space-y-16">
    <div><PageHead title="Ton programme" text="28 missions, une par jour ou à ton rythme. Rien n’expire et rien ne se perd si tu fais une pause.">{next && <Cta href={`/app/formation/${next.day}`}>Mission {next.day}</Cta>}</PageHead>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 border-y border-line py-7"><Ring value={lv.ratio} max={1} size={124} stroke={9}><span className="figure text-4xl">{lv.level}</span></Ring><div className="min-w-0 flex-1"><p className="title text-2xl">{lv.name}</p><p className="mt-1 text-soft"><CountUp value={xp} className="font-semibold text-text" /> XP, encore {num(lv.to - xp)} avant le niveau {lv.level + 1}. {doneCount(data)} missions terminées.</p></div></div></div>

    {CHAPTERS.map((c, ci) => { const list = MISSIONS.filter((m) => m.day >= c.days[0] && m.day <= c.days[1]), n = list.filter((m) => isDone(data, m.day)).length; return (
      <section key={c.name}><div className="mb-6 flex items-baseline justify-between gap-4"><h2 className="title text-2xl sm:text-3xl">{c.name}</h2><span className="whitespace-nowrap text-soft">{n} sur {list.length}</span></div>
        <ol className="relative">{list.map((m, mi) => { const ok = isDone(data, m.day), now = next?.day === m.day; return <li key={m.day} className="relative">{mi < list.length - 1 && <span className={`absolute left-[21px] top-1/2 h-full w-[3px] ${ok ? "bg-[linear-gradient(#ff5aa2,#a06bff)]" : "bg-[repeating-linear-gradient(0deg,#ffffff33_0_10px,transparent_10px_20px)]"}`} aria-hidden />}<Link href={`/app/formation/${m.day}`} className={`relative flex items-center gap-4 rounded-2xl py-3 pr-4 transition-colors hover:bg-white/5 sm:gap-6 ${now ? "bg-[linear-gradient(90deg,transparent,#a06bff24)]" : ""}`}><span className={`figure relative grid size-[45px] flex-none place-items-center rounded-full border-2 ${ok ? "dusk border-transparent" : now ? "border-text bg-ink" : "border-line-strong bg-ink text-soft"}`}>{ok ? <Check size={21} strokeWidth={3.5} /> : m.day}</span><span className="min-w-0 flex-1"><span className={`block text-lg font-semibold ${ok ? "text-soft" : ""}`}>{m.title}</span><span className="block text-soft">{m.goal}</span></span><span className={`whitespace-nowrap text-sm font-semibold ${ok ? "text-soft" : "text-sun"}`}>{ok ? "Terminée" : now ? "À faire" : `+${m.xp} XP`}</span></Link></li>; })}</ol>
        <p className="mt-4 flex items-center gap-4 pl-0.5 text-soft"><BadgeMark on={n === list.length} i={5 + ci} size={42} />Badge du chapitre : <strong className="text-text">{c.badge}</strong></p></section>); })}

    <section><h2 className="title text-2xl sm:text-3xl">Badges</h2><ul className="mt-6 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2 xl:grid-cols-3">{BADGES.map((b, i) => { const on = b.earned(data); return <li key={b.id} className="flex items-center gap-4"><BadgeMark on={on} i={i} /><span><strong className={on ? "" : "text-soft"}>{b.name}</strong><span className="block text-sm text-soft">{on ? "Débloqué" : b.how}</span></span></li>; })}</ul></section>
    <section><h2 className="title text-2xl sm:text-3xl">Historique</h2>{history.length ? <><ul className="mt-5 divide-y divide-line border-y border-line">{history.slice(0, all ? undefined : 8).map((x) => <li key={x.id} className="flex justify-between gap-4 py-3"><span>{x.label}</span><span className="whitespace-nowrap text-soft">{fmt(new Date(x.createdAt), { day: "numeric", month: "short" })} <strong className="ml-3 text-text">+{x.amount} XP</strong></span></li>)}</ul>{history.length > 8 && <button className="btn mt-4" onClick={() => setAll(!all)}>{all ? "Réduire" : `Tout afficher (${history.length})`}</button>}</> : <p className="mt-3 text-soft">Tes missions et tes quêtes terminées s’afficheront ici.</p>}</section>
  </div>);
}

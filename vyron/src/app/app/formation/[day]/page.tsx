"use client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { Empty } from "@/components/app/shell";
import Scene from "@/components/scene";
import { Cta } from "@/components/ui";
import { CHAPTERS, MISSIONS } from "@/data/missions";
import { fmt } from "@/lib/dates";
import { levelOf, nextMission, totalXp } from "@/lib/progress";
import { useData, useStore } from "@/lib/store";
import { useCalm } from "@/lib/use-calm";

export default function Page() {
  const day = Number(useParams<{ day: string }>().day), m = MISSIONS.find((x) => x.day === day);
  return m ? <Mission key={day} day={day} /> : <Empty title="Cette mission n’existe pas" text={`Le programme compte ${MISSIONS.length} missions.`}><Link href="/app/formation" className="btn solid">Voir le programme</Link></Empty>;
}

function Mission({ day }: { day: number }) {
  const m = MISSIONS[day - 1], data = useData(), { put, award } = useStore(), c = data.completions.find((x) => x.day === day), checked = c?.checked ?? [], done = Boolean(c?.completedAt), all = m.steps.every((_, i) => checked.includes(i)), [won, setWon] = useState<{ level: number | null } | null>(null), [busy, setBusy] = useState(false);
  const chapter = CHAPTERS.find((x) => day <= x.days[1])!;
  const tick = (i: number) => put("completions", { id: `day-${day}`, day, completedAt: null, ...c, checked: checked.includes(i) ? checked.filter((x) => x !== i) : [...checked, i] });
  const validate = async () => {
    setBusy(true);
    const before = levelOf(totalXp(data)).level;
    if (await put("completions", { id: `day-${day}`, day, checked, completedAt: new Date().toISOString() })) { await award(`mission:${day}`, m.xp, `Mission ${day} : ${m.title}`); const after = levelOf(totalXp(useStore.getState().data!)).level; setWon({ level: after > before ? after : null }); }
    setBusy(false);
  };
  return (<>
    <Link href="/app/formation" className="btn ghost -ml-4 mb-5"><ArrowLeft size={18} />Le programme</Link>
    <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_400px] lg:gap-16">
      <article><p className="font-semibold text-pink">Mission {day}, {chapter.name.toLowerCase()}</p><h1 className="title mt-3 text-4xl sm:text-5xl">{m.title}</h1><p className="title mt-5 text-xl font-medium text-text/85 sm:text-2xl">{m.goal}</p><p className="mt-8 max-w-[62ch] text-lg leading-relaxed">{m.lesson}</p>{m.link && <Link href={m.link.href} className="btn mt-7">{m.link.label}<ArrowRight size={17} /></Link>}</article>
      <section className="panel h-fit p-6 lg:sticky lg:top-10"><h2 className="title text-xl">Les étapes</h2>
        <ul className="mt-4 space-y-1">{m.steps.map((s, i) => { const on = checked.includes(i); return <li key={i}><label className="flex min-h-12 items-center gap-3.5 rounded-xl px-2 py-2.5 transition-colors hover:bg-white/5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-pink"><input type="checkbox" className="sr-only" checked={on} disabled={done} onChange={() => tick(i)} /><span className={`grid size-7 flex-none place-items-center rounded-lg border-2 transition-colors ${on ? "border-transparent bg-text text-ink" : "border-line-strong"}`}>{on && <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 500, damping: 16 }}><Check size={18} strokeWidth={3.5} /></motion.span>}</span><span className={on ? "text-soft" : ""}>{s}</span></label></li>; })}</ul>
        <div className="mt-6 border-t border-line pt-6">{done ? <><p className="font-semibold">Terminée le {fmt(new Date(c!.completedAt!), { day: "numeric", month: "long" })}</p>{day < MISSIONS.length && <Link href={`/app/formation/${day + 1}`} className="btn solid mt-4 w-full">Mission suivante</Link>}</> : <><Cta onClick={validate} disabled={!all || busy} className="w-full">Valider la mission</Cta><p className="mt-3 text-center text-sm text-soft">{all ? `+${m.xp} XP` : `Encore ${m.steps.length - checked.length} ${m.steps.length - checked.length > 1 ? "étapes" : "étape"}`}</p></>}</div></section>
    </div>
    <AnimatePresence>{won && <Reward day={day} xp={m.xp} level={won.level} next={nextMission(data)?.day ?? null} close={() => setWon(null)} />}</AnimatePresence>
  </>);
}

const COLORS = ["#ff5aa2", "#a06bff", "#4c86ff", "#ffb27a", "#f5f3f8"];
function Reward({ day, xp, level, next, close }: { day: number; xp: number; level: number | null; next: number | null; close: () => void }) {
  const calm = useCalm();
  return (
    <motion.div role="dialog" aria-modal="true" aria-label="Mission accomplie" onKeyDown={(e) => e.key === "Escape" && close()} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[60] grid place-items-center overflow-hidden bg-ink"><div className="absolute inset-0"><Scene speed={5} glow={1} /></div><div className="absolute inset-0 bg-ink/45" />
      {!calm && <div className="pointer-events-none absolute left-1/2 top-[40%]" aria-hidden>{Array.from({ length: 44 }, (_, i) => { const a = (i / 44) * Math.PI * 2, d = 160 + ((i * 53) % 220); return <motion.span key={i} className="absolute h-1 rounded-full" style={{ width: 14 + (i % 4) * 9, background: COLORS[i % 5], rotate: `${(a * 180) / Math.PI}deg` }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * d * 1.7, y: Math.sin(a) * d, opacity: 0 }} transition={{ duration: 1.5, delay: 0.25, ease: [0.1, 0.8, 0.3, 1] }} />; })}</div>}
      <div className="relative px-6 text-center"><p className="text-lg">Mission {day}</p><motion.h2 initial={{ scale: 1.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 18, delay: 0.1 }} className="display mt-3 text-[clamp(2.2rem,9vw,6rem)]">Accomplie</motion.h2>
        <motion.p initial={{ y: 26, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.45 }} className="figure mt-6 text-5xl text-sun">+{xp} XP</motion.p>{level && <motion.p initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.75 }} className="title mt-4 text-2xl">Tu passes au niveau {level}</motion.p>}
        <div className="mt-10 flex flex-col items-center gap-3">{next ? <Cta href={`/app/formation/${next}`}>Mission suivante</Cta> : <Cta href="/app/calendrier">Planifier la suite</Cta>}<button autoFocus className="btn ghost" onClick={close}>Rester ici</button></div></div>
    </motion.div>
  );
}

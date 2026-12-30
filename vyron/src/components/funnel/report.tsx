"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { analyze, HYPOTHESES } from "@/lib/analysis";
import { isActive } from "@/lib/payments";
import { CATEGORIES, LABELS } from "@/lib/labels";
import { draftAnswers, useStore } from "@/lib/store";
import type { Answers } from "@/lib/types";
import { compact, euro, num } from "@/config/app";
import { LineChart } from "../chart";
import { Poster } from "../poster";
import Scene from "../scene";
import { CountUp, Cta, Logo, Reveal, Ring } from "../ui";

const PHASES = ["Analyse de ton profil", "Identification de tes objectifs", "Construction de ta stratégie", "Préparation de ton plan de progression"];
const COLORS = { prudent: "#3D7BFF", intermediaire: "#D6418F", ambitieux: "#8F5BE8" };

export function AnalysisFlow() {
  const router = useRouter(), stored = useStore((s) => s.data?.profile.answers), status = useStore((s) => s.status);
  const [answers, setAnswers] = useState<Answers | null>(null), [phase, setPhase] = useState(0);
  useEffect(() => { if (status === "loading") return; const a = stored ?? draftAnswers(); if (a) setAnswers(a); else router.replace("/lancer"); }, [stored, status, router]);
  useEffect(() => { if (!answers || phase >= PHASES.length) return; const t = setTimeout(() => setPhase(phase + 1), 1500); return () => clearTimeout(t); }, [answers, phase]);
  if (!answers) return <div className="min-h-dvh" />;
  return <AnimatePresence mode="wait">{phase < PHASES.length ? <Loading key="l" phase={phase} answers={answers} skip={() => setPhase(PHASES.length)} /> : <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }}><Report answers={answers} /></motion.div>}</AnimatePresence>;
}

function Loading({ phase, answers: a, skip }: { phase: number; answers: Answers; skip: () => void }) {
  const facts = [
    [LABELS.level[a.level], LABELS.time[a.time] + " par jour", LABELS.gear[a.gear]],
    [`${num(a.views)} vues`, `${num(a.followers)} abonnés`, a.revenue ? `${euro(a.revenue)} par mois` : "Sans objectif financier"],
    [LABELS.style[a.style], LABELS.money[a.money], LABELS.why[a.why]],
    ["28 missions", "3 scénarios", `Délai : ${LABELS.delay[a.delay].toLowerCase()}`],
  ][phase];
  return (
    <motion.div exit={{ opacity: 0, scale: 1.06 }} transition={{ duration: 0.4 }} className="relative grid min-h-dvh place-items-center overflow-hidden">
      <div className="absolute inset-0"><Scene speed={3.4} glow={0.4 + phase * 0.2} /></div><div className="absolute inset-0 bg-ink/65" />
      <div className="relative w-full px-6 text-center">
        <div className="mx-auto mb-10 flex max-w-xs gap-2" aria-hidden>{PHASES.map((p, i) => <span key={p} className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15"><motion.span className="dusk block h-full" initial={{ width: i < phase ? "100%" : 0 }} animate={{ width: i <= phase ? "100%" : 0 }} transition={{ duration: i === phase ? 1.4 : 0.1, ease: "linear" }} /></span>)}</div>
        <div role="status"><AnimatePresence mode="wait"><motion.h1 key={phase} initial={{ opacity: 0, y: 30, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} exit={{ opacity: 0, y: -30, filter: "blur(8px)" }} transition={{ duration: 0.3 }} className="title mx-auto max-w-[16ch] text-[clamp(2rem,6vw,4rem)]">{PHASES[phase]}</motion.h1></AnimatePresence></div>
        <div className="mt-8 flex min-h-24 flex-wrap content-start justify-center gap-2.5" key={phase}>{facts.map((f, i) => <motion.span key={f} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.22, type: "spring", stiffness: 260, damping: 18 }} className="rounded-xl border border-line-strong bg-ink/70 px-4 py-2 font-semibold backdrop-blur">{f}</motion.span>)}</div>
        <button className="btn ghost mt-6 text-text/70" onClick={skip}>Passer l’animation</button>
      </div>
    </motion.div>
  );
}

export function Scenarios({ answers }: { answers: Answers }) {
  const r = useMemo(() => analyze(answers), [answers]), [metric, setMetric] = useState<"followers" | "views" | "revenue">("followers");
  const horizon = Math.max(3, r.horizon), labels = Array.from({ length: horizon + 1 }, (_, i) => `${i}`);
  const M = { followers: ["Abonnés", "", answers.followers], views: ["Vues cumulées", "", answers.views], revenue: ["Revenu mensuel", " €", answers.revenue] } as const, [, unit, goal] = M[metric];
  return (
    <div className="panel p-5 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4"><div className="flex flex-wrap gap-2" role="group" aria-label="Indicateur">{(Object.keys(M) as (keyof typeof M)[]).map((k) => <button key={k} className="chip" aria-pressed={k === metric} onClick={() => setMetric(k)}>{M[k][0]}</button>)}</div><p className="text-sm text-sun">Simulation hypothétique, pas une prévision</p></div>
      <div className="mt-6"><LineChart key={metric} height={280} labels={labels} xTitle="Mois" unit={unit} goal={{ label: "Ton objectif", value: goal }} series={r.scenarios.map((s) => ({ name: s.name, color: COLORS[s.id], values: s[metric].slice(0, horizon + 1) }))} /></div>
      <div className="mt-8 grid gap-px overflow-hidden rounded-2xl bg-line md:grid-cols-3">{r.scenarios.map((s) => <div key={s.id} className="bg-panel p-5"><h3 className="flex items-center gap-2.5 font-semibold"><span className="size-3 rounded-full" style={{ background: COLORS[s.id] }} />{s.name}</h3><p className="mt-1 text-sm text-soft">{s.perWeek} vidéos par semaine, environ {num(s.viewsPerVideo)} vues par vidéo au départ</p><dl className="mt-4 space-y-1.5 text-[15px]">{[["Abonnés", compact(s.followers[horizon])], ["Vues cumulées", compact(s.views[horizon])], ["Revenu du dernier mois", euro(s.revenue[horizon])]].map(([k, v]) => <div key={k} className="flex justify-between gap-3"><dt className="text-soft">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>)}</dl></div>)}</div>
      <details className="mt-5 text-sm text-soft"><summary className="font-semibold text-text">Comment c’est calculé</summary><p className="mt-2 max-w-[80ch]">Chaque scénario part d’un nombre de vues par vidéo choisi par nous, puis le fait évoluer chaque mois. Six nouvelles personnes sur 1 000 vues s’abonnent. Le revenu utilise {euro(HYPOTHESES.rpm, 2)} pour 1 000 vues, sur {HYPOTHESES.eligibleShare * 100} % des vues, à partir de {num(HYPOTHESES.threshold)} abonnés. Si tu envisages d’autres sources, {euro(HYPOTHESES.side.perThousandViews, 2)} pour 1 000 vues s’ajoutent dès {num(HYPOTHESES.side.from)} abonnés. Ce sont des hypothèses, pas des moyennes mesurées. Tes résultats seront différents, et peuvent être nuls.</p></details>
    </div>
  );
}

function Report({ answers: a }: { answers: Answers }) {
  const r = useMemo(() => analyze(a), [a]), member = useStore((s) => isActive(s.data?.subscription ?? null));
  return (
    <div className="pb-32">
      <header className="relative overflow-hidden"><div className="absolute inset-0 opacity-60"><Scene car={false} speed={0.4} sunX={0.72} /></div><div className="absolute inset-0 bg-[linear-gradient(180deg,#07070b99,#07070b80_50%,#07070b)]" />
        <div className="wrap relative pt-6"><Link href="/" aria-label="Accueil"><Logo /></Link>
          <div className="grid items-center gap-10 py-14 lg:grid-cols-[1fr_auto] lg:py-20"><div><p className="text-lg text-text/80">Ton profil de créateur</p><h1 className="display mt-3 text-[clamp(2rem,7vw,5rem)]">{r.archetype.name}</h1><p className="mt-5 max-w-[46ch] text-lg sm:text-xl">{r.archetype.text}</p></div>
            <div className="flex items-center gap-6 lg:flex-col"><Ring value={r.score} max={100} size={200}><CountUp value={r.score} className="figure text-6xl" /><p className="text-sm text-text/75">sur 100</p></Ring><p className="max-w-[20ch] font-semibold lg:text-center">Ton score de préparation</p></div></div></div></header>
      <main className="wrap space-y-16 lg:space-y-24">
        <dl className="grid grid-cols-2 gap-x-6 gap-y-6 border-y border-line py-7 lg:grid-cols-5">{[["Objectif financier", a.revenue ? `${euro(a.revenue)} / mois` : "Aucun"], ["Objectif de vues", num(a.views)], ["Objectif d’abonnés", num(a.followers)], ["Niveau actuel", LABELS.level[a.level]], ["Temps disponible", `${LABELS.time[a.time]} par jour`]].map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="title mt-1 text-lg">{v}</dd></div>)}</dl>

        <section className="grid grid-cols-1 gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div><h2 className="title text-3xl">D’où vient ton score</h2><ul className="mt-7 space-y-6">{r.parts.map((p, i) => <li key={p.label}><div className="flex justify-between font-semibold"><span>{p.label}</span><span className="tabular-nums">{p.value} / {p.max}</span></div><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10"><motion.div className="dusk h-full rounded-full" initial={{ width: 0 }} whileInView={{ width: `${(p.value / p.max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }} /></div><p className="mt-2 text-[15px] text-soft">{p.why}</p></li>)}</ul></div>
          <div className="space-y-10"><div><h2 className="title text-3xl">Tes points forts</h2><ul className="mt-5 space-y-3">{r.strengths.map((s) => <li key={s} className="flex gap-3 text-lg"><span className="dusk mt-2.5 h-1 w-5 flex-none rounded-full" />{s}</li>)}</ul></div><div><h2 className="title text-3xl">À développer</h2><ul className="mt-5 space-y-4">{r.skills.map((s) => <li key={s.name}><p className="text-lg font-semibold">{s.name}</p><p className="text-soft">{s.why}</p></li>)}</ul></div></div>
        </section>

        <section><h2 className="title text-3xl sm:text-4xl">Les vidéos faites pour toi</h2><div className="mt-7 grid grid-cols-3 gap-3 sm:gap-5">{r.categories.map((c, i) => <Reveal key={c} delay={i * 0.1}><Poster id={`rep-${c}`} category={c} text={CATEGORIES[c]} className="aspect-[9/14] w-full sm:aspect-[4/3]" /></Reveal>)}</div></section>

        <section><h2 className="title text-3xl sm:text-4xl">Trois façons d’avancer</h2><p className="mb-7 mt-3 max-w-[64ch] text-lg text-soft">{r.reality}</p><Scenarios answers={a} /></section>

        <section><h2 className="title text-3xl sm:text-4xl">Ta première stratégie</h2><ol className="mt-9 grid gap-8 md:grid-cols-4 md:gap-6">{r.strategy.map((s, i) => { const [w, t] = s.title.split(" : "); return <li key={w} className="relative border-t-2 border-line-strong pt-5"><motion.span className="dusk absolute -top-0.5 left-0 h-0.5" initial={{ width: 0 }} whileInView={{ width: "100%" }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.35 }} /><p className="font-semibold text-pink">{w}</p><h3 className="title mt-1 text-xl first-letter:uppercase">{t}</h3><p className="mt-2 text-soft">{s.text}</p></li>; })}</ol></section>
      </main>
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/92 backdrop-blur-lg"><div className="wrap flex items-center justify-between gap-4 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))]"><p className="hidden font-semibold sm:block">{member ? "Ton espace suit maintenant ce profil." : "Ta stratégie est prête. Il reste à ouvrir ton espace."}</p><Cta href={member ? "/app" : "/abonnement"} className="w-full sm:w-auto">{member ? "Retour à mon espace" : "DÉBLOQUER VYRON"}</Cta></div></div>
    </div>
  );
}

"use client";
import { motion } from "motion/react";
import Link from "next/link";
import { useMemo } from "react";
import { Empty, PageHead } from "@/components/app/shell";
import { Scenarios } from "@/components/funnel/report";
import { Poster } from "@/components/poster";
import { Ring } from "@/components/ui";
import { analyze } from "@/lib/analysis";
import { isoDay, addDays, weekStart } from "@/lib/dates";
import { CATEGORIES, LABELS } from "@/lib/labels";
import { useData } from "@/lib/store";

const ROLES = [["Attirer", "Tes vidéos les plus simples à comprendre. Elles font découvrir le compte."], ["Fidéliser", "Celles qui donnent envie de revenir, avec un format reconnaissable."], ["Faire parler", "Celles qui posent une question et remplissent les commentaires."]];
const DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
const RHYTHM: Record<number, number[]> = { 2: [2, 5], 3: [1, 3, 5], 4: [1, 3, 5, 6], 5: [0, 2, 3, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
const MONEY = {
  tiktok: ["Programme de rémunération TikTok", "En général : 18 ans, 10 000 abonnés et des vidéos d’au moins une minute. Les conditions changent, vérifie-les dans TikTok Studio."],
  partenariats: ["Partenariats", "Une marque te paie pour une vidéo. Un public clair compte plus qu’un gros chiffre. Signale toujours le partenariat."],
  affiliation: ["Affiliation", "Tu recommandes un produit que tu utilises et touches une commission. Un lien, une phrase honnête, une mention claire."],
  marque: ["Ta propre marque", "Un nom, un univers, puis un produit simple. À lancer quand des gens te le réclament déjà."],
} as const;

export default function Page() {
  const data = useData(), a = data.profile.answers, r = useMemo(() => a && analyze(a), [a]);
  if (!a || !r) return <Empty title="Ta stratégie attend tes réponses" text="Dix questions suffisent pour construire ton rythme, tes piliers et tes scénarios."><Link href="/lancer" className="btn solid">Répondre au questionnaire</Link></Empty>;
  const monday = weekStart(new Date()), planned = DAYS.map((_, i) => data.posts.filter((p) => p.date === isoDay(addDays(monday, i))).length), days = RHYTHM[r.perWeek] ?? RHYTHM[3], count = planned.reduce((x, y) => x + y, 0);
  const paths = a.money === "multi" ? (Object.keys(MONEY) as (keyof typeof MONEY)[]) : [a.money, ...(Object.keys(MONEY) as (keyof typeof MONEY)[]).filter((k) => k !== a.money)];
  return (<div className="space-y-16">
    <div><PageHead title={r.archetype.name} text={r.archetype.text}><Link href="/analyse" className="btn">Revoir l’analyse</Link><Link href="/lancer" className="btn">Modifier mes réponses</Link></PageHead>
      <div className="flex flex-wrap items-center gap-x-10 gap-y-6 border-y border-line py-7"><Ring value={r.score} max={100} size={116} stroke={9}><span className="figure text-3xl">{r.score}</span></Ring><dl className="grid flex-1 grid-cols-2 gap-x-8 gap-y-4 md:grid-cols-4">{[["Style", LABELS.style[a.style]], ["Temps", `${LABELS.time[a.time]} par jour`], ["Matériel", LABELS.gear[a.gear]], ["Délai visé", LABELS.delay[a.delay]]].map(([k, v]) => <div key={k}><dt className="text-sm text-soft">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl></div></div>

    <section><h2 className="title text-2xl sm:text-3xl">Tes trois piliers</h2><div className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-6">{r.categories.map((c, i) => <Link key={c} href={`/app/bibliotheque?category=${c}`} className="group flex gap-4 md:block"><Poster id={`pil-${c}`} category={c} text={CATEGORIES[c]} className="aspect-square w-28 flex-none md:aspect-[4/3] md:w-full" /><div className="md:mt-4"><h3 className="title text-xl">{ROLES[i][0]}</h3><p className="mt-1.5 text-soft">{ROLES[i][1]}</p><p className="mt-2 font-semibold underline-offset-4 group-hover:underline">Voir les idées</p></div></Link>)}</div></section>

    <section><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="title text-2xl sm:text-3xl">Ta semaine type</h2><p className="mt-2 text-soft">{r.perWeek} vidéos conseillées. Tu en as {count} au calendrier cette semaine.</p></div><Link href="/app/calendrier" className="btn">Remplir ma semaine</Link></div>
      <ol className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-3">{DAYS.map((d, i) => { const on = days.includes(i); return <li key={d} className="text-center"><motion.div initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: i * 0.05, type: "spring", stiffness: 200, damping: 22 }} className={`relative h-28 origin-bottom rounded-xl ${on ? "bg-[linear-gradient(180deg,#ff5aa2,#7f3df0)]" : "bg-white/6"}`}>{planned[i] > 0 && <span className="absolute inset-x-0 bottom-2 mx-auto grid size-7 place-items-center rounded-full bg-text text-sm font-bold text-ink">{planned[i]}</span>}</motion.div><p className="mt-2 text-sm first-letter:uppercase"><span className="sm:hidden" aria-hidden>{d.slice(0, 1).toUpperCase()}</span><span className="sr-only capitalize sm:not-sr-only">{d}</span></p></li>; })}</ol><p className="mt-3 text-sm text-soft">En couleur : les jours conseillés. Pastille : tes vidéos programmées ou publiées.</p></section>

    <section><h2 className="title mb-6 text-2xl sm:text-3xl">Tes scénarios</h2><Scenarios answers={a} /></section>
    <section><h2 className="title text-2xl sm:text-3xl">Tes quatre premières semaines</h2><ol className="mt-6 divide-y divide-line border-y border-line">{r.strategy.map((s) => { const [w, t] = s.title.split(" : "); return <li key={w} className="grid grid-cols-1 gap-1 py-5 md:grid-cols-[130px_240px_1fr] md:gap-6"><span className="font-semibold text-pink">{w}</span><h3 className="title text-lg first-letter:uppercase">{t}</h3><p className="text-soft">{s.text}</p></li>; })}</ol></section>
    <section><h2 className="title text-2xl sm:text-3xl">Gagner de l’argent, sans promesse</h2><p className="mt-2 max-w-[64ch] text-soft">{r.reality}</p><ul className="mt-6 grid grid-cols-1 gap-x-10 gap-y-7 md:grid-cols-2">{paths.map((k) => <li key={k}><h3 className="font-semibold">{MONEY[k][0]}{(a.money === k) && <span className="ml-2 text-sm text-pink">ton choix</span>}</h3><p className="mt-1.5 text-soft">{MONEY[k][1]}</p></li>)}</ul></section>
  </div>);
}

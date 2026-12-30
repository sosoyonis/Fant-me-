"use client";
import { motion } from "motion/react";
import { ArrowRight, Check, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { IDEA_GRID, IdeaCard, IdeaModal, IdeaSkeleton } from "@/components/app/idea";
import { newPost, PostModal } from "@/components/app/post";
import { LineChart } from "@/components/chart";
import Scene from "@/components/scene";
import { CountUp, Cta, Ring } from "@/components/ui";
import { compact, euro, num } from "@/config/app";
import { CHAPTERS, MISSIONS } from "@/data/missions";
import { analyze } from "@/lib/analysis";
import { fmt, isoDay, parseDay } from "@/lib/dates";
import { CATEGORIES } from "@/lib/labels";
import { activeDays, BADGES, doneCount, levelOf, nextMission, QUEST_XP, questsOf, totalXp } from "@/lib/progress";
import { useData, useStore } from "@/lib/store";
import type { Idea, Post, UserData } from "@/lib/types";
import { useIdeas } from "@/lib/use-ideas";

const Head = ({ title, href, link }: { title: string; href?: string; link?: string }) => <div className="mb-5 flex items-baseline justify-between gap-4"><h2 className="title text-2xl">{title}</h2>{href && <Link href={href} className="inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap font-semibold text-soft hover:text-text">{link}<ArrowRight size={17} /></Link>}</div>;

export default function Page() {
  const data = useData(), lv = levelOf(totalXp(data)), next = nextMission(data), done = doneCount(data), chapter = next && CHAPTERS.findIndex((c) => next.day <= c.days[1]);
  return (
    <div className="space-y-14">
      <section className="relative -mx-5 -mt-7 overflow-hidden sm:mx-0 sm:mt-0 sm:rounded-[28px]">
        <div className="absolute inset-0"><Scene speed={0.5} sunX={0.78} car={false} /></div><div className="absolute inset-0 bg-[linear-gradient(95deg,#07070be6,#07070b99_55%,#07070b33),linear-gradient(0deg,#07070bcc,transparent_40%)]" />
        <div className="relative flex flex-col gap-8 p-6 pt-10 sm:p-10 lg:flex-row lg:items-end lg:justify-between lg:p-12">
          <div><p className="text-lg">Salut {data.profile.name || "à toi"}.</p><h1 className="display mt-3 text-[clamp(1.75rem,4.3vw,3.7rem)]">Welcome to<br />your creator<br /><span className="dusk-text">empire.</span></h1>
            {next ? <><p className="mt-6 max-w-[44ch] text-lg">Mission {next.day} : <strong>{next.title}</strong>. {next.goal}</p><Cta href={`/app/formation/${next.day}`} className="mt-6">{data.completions.some((c) => c.day === next.day && c.checked.length) ? "Reprendre la mission" : "Commencer la mission"}</Cta></> : <><p className="mt-6 max-w-[44ch] text-lg">Tu as terminé les 28 missions. Continue ta série.</p><Cta href="/app/calendrier" className="mt-6">Planifier la suite</Cta></>}</div>
          <Link href="/app/formation" className="flex items-center gap-5 lg:flex-col lg:text-center"><Ring value={lv.ratio} max={1} size={148} stroke={10}><p className="text-sm text-text/80">Niveau</p><CountUp value={lv.level} className="figure text-5xl" duration={0.8} /></Ring><span><span className="block font-semibold">{lv.name}</span><span className="block text-sm text-text/80">Encore {num(lv.to - totalXp(data))} XP pour le niveau {lv.level + 1}</span></span></Link>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-12 xl:grid-cols-2 xl:gap-10"><Quests data={data} />
        <section><Head title="Progression" href="/app/formation" link="Le programme" />
          <p className="text-lg"><strong>{done} missions sur {MISSIONS.length}</strong>{chapter !== null && chapter >= 0 && <span className="text-soft">, chapitre « {CHAPTERS[chapter].name} »</span>}</p>
          <div className="mt-4 flex gap-1" aria-hidden>{MISSIONS.map((m, i) => { const ok = data.completions.some((c) => c.day === m.day && c.completedAt); return <motion.span key={m.day} initial={{ scaleY: 0.3, opacity: 0 }} animate={{ scaleY: 1, opacity: 1 }} transition={{ delay: i * 0.015 }} className={`h-9 flex-1 rounded-[3px] ${i % 7 === 6 && i < 27 ? "mr-1.5" : ""} ${ok ? "dusk [background-size:2800%_100%]" : m.day === next?.day ? "bg-white/45" : "bg-white/10"}`} style={ok ? { backgroundPosition: `${(i / 27) * 100}% 0` } : undefined} />; })}</div>
          <div className="mt-6 flex flex-wrap gap-x-10 gap-y-3"><p><strong className="figure text-2xl">{activeDays(data)}</strong> <span className="text-soft">jours actifs</span></p><p><strong className="figure text-2xl">{BADGES.filter((b) => b.earned(data)).length}</strong> <span className="text-soft">badges sur {BADGES.length}</span></p><p><strong className="figure text-2xl">{num(totalXp(data))}</strong> <span className="text-soft">XP</span></p></div></section></div>

      <Recommended data={data} />
      <Upcoming data={data} />
      <Stats data={data} />
    </div>
  );
}

function Quests({ data }: { data: UserData }) {
  const award = useStore((s) => s.award), today = isoDay(), quests = questsOf(today);
  return (
    <section><Head title="Missions du jour" /><ul className="divide-y divide-line border-y border-line">{quests.map((q) => { const ok = data.xp.some((x) => x.id === `quete:${today}:${q.id}`); return (
      <li key={q.id} className="flex min-h-[66px] items-center gap-4"><span className={`grid size-7 flex-none place-items-center rounded-full border-2 ${ok ? "border-transparent bg-text text-ink" : "border-line-strong"}`}>{ok && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={17} strokeWidth={3.5} /></motion.span>}</span>
        <Link href={q.href} className={`flex-1 py-3 font-semibold ${ok ? "text-soft" : ""}`}>{q.label}</Link>
        {ok ? <span className="text-sm text-soft">Fait</span> : q.auto ? <span className="whitespace-nowrap text-sm font-semibold text-sun">+{QUEST_XP} XP</span> : <button className="btn" onClick={() => award(`quete:${today}:${q.id}`, QUEST_XP, "Quête du jour")}>C’est fait</button>}</li>); })}</ul><p className="mt-3 text-sm text-soft">Trois nouvelles demain. Sauter un jour n’enlève rien.</p></section>
  );
}

function Recommended({ data }: { data: UserData }) {
  const cats = useMemo(() => (data.profile.answers ? analyze(data.profile.answers).categories : (["gameplay", "drole", "theorie"] as const)), [data.profile.answers]);
  const day = Math.floor(Date.now() / 864e5), [open, setOpen] = useState<Idea | null>(null);
  const a = useIdeas({ category: cats[0], perPage: 3, page: 1 + (day * 7) % 110 }), b = useIdeas({ category: cats[1], perPage: 1, page: 1 + (day * 13) % 330 }), c = useIdeas({ category: cats[2], perPage: 1, page: 1 + (day * 17) % 330 });
  const items = [...(a.data?.items.slice(0, 3) ?? []), ...(b.data?.items ?? []), ...(c.data?.items ?? [])];
  return <section><Head title="Choisies pour ton profil" href="/app/idees" link="En tirer d’autres" />{a.error ? <p className="text-soft">Les idées ne se chargent pas. <button className="font-semibold text-text underline" onClick={a.retry}>Réessayer</button></p> : <div className={IDEA_GRID}>{items.length ? items.map((i) => <IdeaCard key={i.id} idea={i} onOpen={() => setOpen(i)} />) : <IdeaSkeleton n={5} />}</div>}<IdeaModal idea={open} onClose={() => setOpen(null)} /></section>;
}

function Upcoming({ data }: { data: UserData }) {
  const [post, setPost] = useState<Post | null>(null), today = isoDay();
  const list = data.posts.filter((p) => !p.published).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 4);
  return (
    <section><Head title="Prochaines étapes" href="/app/calendrier" link="Calendrier" />
      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">{list.map((p) => { const d = parseDay(p.date); return <li key={p.id}><button onClick={() => setPost(p)} className="panel flex w-full items-center gap-4 p-4 text-left transition-colors hover:border-line-strong"><span className="w-12 flex-none text-center"><span className="figure block text-2xl leading-none">{d.getDate()}</span><span className="text-sm text-soft">{fmt(d, { month: "short" })}</span></span><span className="min-w-0"><span className="block truncate font-semibold">{p.title}</span><span className={`text-sm ${p.date < today ? "text-sun" : "text-soft"}`}>{p.date < today ? "À publier ou à déplacer" : p.date === today ? `Aujourd’hui à ${p.time}` : `${fmt(d, { weekday: "long" })} à ${p.time}`} · {CATEGORIES[p.category]}</span></span></button></li>; })}
        <li><button onClick={() => setPost(newPost({ date: today }))} className="flex h-full min-h-[78px] w-full items-center justify-center gap-2 rounded-[20px] border border-dashed border-line-strong font-semibold text-soft hover:text-text"><Plus size={19} />{list.length ? "Programmer une vidéo" : "Programmer ta première vidéo"}</button></li></ul><PostModal post={post} onClose={() => setPost(null)} /></section>
  );
}

function Stats({ data }: { data: UserData }) {
  const pub = data.posts.filter((p) => p.published), read = pub.filter((p) => p.views !== null).sort((a, b) => a.date.localeCompare(b.date)), views = read.reduce((s, p) => s + p.views!, 0), gained = pub.reduce((s, p) => s + (p.followers ?? 0), 0), a = data.profile.answers;
  return (
    <section><Head title="Tes statistiques" />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.5fr_1fr]">
        <div className="panel p-5 sm:p-7">{read.length > 1 ? <><p className="font-semibold">Vues par vidéo publiée</p><p className="mb-5 text-sm text-soft">Moyenne : {num(views / read.length)} vues</p><LineChart height={220} xTitle="Vidéo du" labels={read.map((p) => fmt(parseDay(p.date), { day: "numeric", month: "short" }))} series={[{ name: "Vues", color: "#D6418F", values: read.map((p) => p.views!) }]} /></> : <div className="grid h-full min-h-52 place-items-center text-center"><div><p className="title text-lg">Ta courbe apparaîtra ici</p><p className="mx-auto mt-2 max-w-sm text-soft">Marque deux vidéos comme publiées et recopie leurs vues.</p><Link href="/app/calendrier" className="btn mt-5">Ouvrir le calendrier</Link></div></div>}</div>
        <div><h3 className="font-semibold">Tes objectifs</h3>{a ? <ul className="mt-4 space-y-6">{([["Vues cumulées", views, a.views], ["Abonnés gagnés", gained, a.followers]] as const).map(([k, v, g]) => <li key={k}><div className="flex justify-between gap-3"><span>{k}</span><span className="tabular-nums"><strong>{compact(v)}</strong> <span className="text-soft">/ {compact(g)}</span></span></div><div className="mt-2 h-2.5 overflow-hidden rounded-full bg-white/10"><motion.div className="dusk h-full rounded-full" initial={{ width: 0 }} whileInView={{ width: `${Math.min(100, (v / g) * 100)}%` }} viewport={{ once: true }} transition={{ duration: 1 }} /></div></li>)}<li className="flex justify-between gap-3"><span>Revenu visé</span><strong>{a.revenue ? `${euro(a.revenue)} / mois` : "Aucun"}</strong></li></ul> : <p className="mt-3 text-soft">Réponds au questionnaire pour fixer tes objectifs. <Link href="/lancer" className="font-semibold text-text underline">Commencer</Link></p>}<p className="mt-6 text-sm text-soft">Ces chiffres viennent uniquement des résultats que tu saisis.</p></div>
      </div></section>
  );
}

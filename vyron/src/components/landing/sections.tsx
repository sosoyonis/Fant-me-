"use client";
import { AnimatePresence, motion, useScroll, useTransform } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, RefreshCw } from "lucide-react";
import { CATEGORIES, DIFFICULTIES } from "@/lib/labels";
import type { Idea, IdeaCategory } from "@/lib/types";
import { compact, IDEA_COUNT_LABEL } from "@/config/app";
import { socialProof, type CaseStudy } from "@/config/social-proof";
import { Avatar, Poster } from "../poster";
import { CountUp, Cta, DemoTag, follow, Reveal } from "../ui";
import { LineChart } from "../chart";
import Scene from "../scene";

export function Hero() {
  const ref = useRef<HTMLElement>(null), { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 140]), fade = useTransform(scrollYProgress, [0.15, 0.85], [1, 0]);
  return (
    <section ref={ref} className="relative flex min-h-[640px] flex-col overflow-hidden lg:h-[100svh] lg:max-h-[1000px]">
      <motion.div className="absolute inset-0" style={{ y }}><Scene sunX={0.68} /></motion.div>
      <div className="absolute inset-0 bg-[linear-gradient(180deg,#07070bb0_0%,#07070b66_55%,transparent_72%)] lg:bg-[linear-gradient(90deg,#07070be6_0%,#07070ba8_34%,transparent_62%)]" />
      <motion.div style={{ opacity: fade }} className="wrap relative flex min-h-[100svh] flex-1 flex-col pb-14 pt-28 sm:pt-32 lg:min-h-0 lg:justify-center lg:pt-24">
        <h1 className="display max-w-[15ch] text-[clamp(1.6rem,9vw,3.6rem)] lg:text-[clamp(3.4rem,5.5vw,5.4rem)]">
          {["GTA VI is", "your next big", "opportunity."].map((l, i) => <span key={l} className="block overflow-hidden pb-[0.06em]"><motion.span className={`block ${i === 2 ? "dusk-text" : ""}`} initial={{ y: "105%" }} animate={{ y: 0 }} transition={{ duration: 0.9, delay: 0.1 + i * 0.09, ease: [0.16, 1, 0.3, 1] }}>{l}</motion.span></span>)}
        </h1>
        <p className="mt-5 max-w-[34ch] text-lg font-medium leading-snug sm:text-xl">Transforme ta passion pour GTA VI en un véritable projet de création de contenu.</p>
        <p className="mt-3 hidden max-w-[44ch] text-text/80 sm:block">Des milliers d’idées. Une stratégie personnalisée. Un copilote IA. Tout pour construire ton univers de créateur.</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-3 pt-8 lg:mt-9 lg:pt-0">
          <Cta href="/lancer" className="w-full !min-h-[60px] text-lg sm:w-auto sm:!px-10">SE LANCER</Cta>
          <span className="w-full text-center text-sm text-text/85 [text-shadow:0_1px_8px_#000] sm:w-auto">10 questions, 2 minutes</span>
        </div>
      </motion.div>
    </section>
  );
}

const WORDS = "Un État entier vient d’ouvrir. Des plages, des marais, une ville qui ne dort pas, et des milliers d’inconnus qui vivent leur vie. Tout reste à filmer.".split(" ");
export function Opportunity() {
  const ref = useRef<HTMLDivElement>(null), { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.55"] });
  return (
    <section className="wrap pb-14 pt-24 lg:pb-20 lg:pt-28">
      <div ref={ref}><h2 className="title max-w-[22ch] text-[clamp(2rem,6vw,4.4rem)]" aria-label={WORDS.join(" ")}>{WORDS.map((w, i) => <Word key={i} p={scrollYProgress} from={i / WORDS.length} to={(i + 2) / WORDS.length}>{w}</Word>)}</h2></div>
      <div className="mt-16 grid gap-x-12 gap-y-10 border-t border-line pt-10 md:grid-cols-3">
        {[["Le jeu est neuf", "Sorti le 19 novembre 2026 sur PS5 et Xbox Series. Les formats de référence n’existent pas encore : c’est le moment de créer le tien."],
          ["Le sujet ne s’épuise pas", "Un lieu, un véhicule, un passant : chaque élément du jeu peut devenir une vidéo, une théorie ou un épisode."],
          ["Un téléphone suffit pour débuter", "Voix, montage, publication : tout peut se faire depuis ta poche, avec une source d’images du jeu."]].map(([t, d], i) => <Reveal key={t} delay={i * 0.08}><h3 className="title text-xl">{t}</h3><p className="mt-2 text-soft">{d}</p></Reveal>)}
      </div>
    </section>
  );
}
function Word({ children, p, from, to }: { children: string; p: ReturnType<typeof useScroll>["scrollYProgress"]; from: number; to: number }) {
  const o = useTransform(p, [from, Math.min(1, to)], [0.22, 1]);
  return <><motion.span style={{ opacity: o }}>{children}</motion.span>{" "}</>;
}

const STEPS = [
  ["Réponds", "Dix questions sur tes objectifs, ton temps et ton matériel."],
  ["Découvre ton profil", "Un score de préparation, tes points forts et trois scénarios simulés."],
  ["Suis le programme", "Une mission par jour, à ton rythme. Rien ne se perd si tu fais une pause."],
  ["Publie et progresse", "Tu entres tes résultats, VYRON t’aide à choisir la suite."],
];
export function How() {
  const ref = useRef<HTMLOListElement>(null), { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.7"] });
  return (
    <section id="comment" className="wrap py-14 lg:py-20">
      <Reveal><h2 className="title max-w-[18ch] text-[clamp(2rem,5vw,3.5rem)]">De la première idée au rendez-vous hebdomadaire</h2></Reveal>
      <ol ref={ref} className="relative mt-14 grid gap-10 md:grid-cols-4 md:gap-8">
        <span className="absolute bottom-0 left-[5px] top-0 w-0.5 bg-line md:bottom-auto md:left-0 md:right-0 md:top-[5px] md:h-0.5 md:w-auto" aria-hidden />
        <motion.span className="dusk absolute bottom-0 left-[5px] top-0 w-0.5 origin-top md:hidden" style={{ scaleY: scrollYProgress }} aria-hidden />
        <motion.span className="dusk absolute left-0 right-0 top-[5px] hidden h-0.5 origin-left md:block" style={{ scaleX: scrollYProgress }} aria-hidden />
        {STEPS.map(([t, d], i) => <li key={t} className="relative pl-9 md:pl-0 md:pt-9"><span className="absolute left-0 top-1.5 size-3 rounded-full bg-text shadow-[0_0_0_5px_#07070b,0_0_18px_4px_#ff5aa288] md:top-0" aria-hidden /><Reveal delay={i * 0.06}><h3 className="title text-2xl">{t}</h3><p className="mt-2 text-soft">{d}</p></Reveal></li>)}
      </ol>
    </section>
  );
}

const HOOKS = ["Tu l’as vu dix fois. Tu ne l’as jamais remarqué.", "Il restait trois secondes. Trois.", "L’un des deux ment. À toi de trouver.", "Interdiction de changer de véhicule."];
function Typing() {
  const [i, setI] = useState(0), [n, setN] = useState(0), ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { setN(99); return; }
    const t = setTimeout(() => { if (n < HOOKS[i].length) setN(n + 1); else { setN(0); setI((i + 1) % HOOKS.length); } }, n < HOOKS[i].length ? 42 : 2200);
    return () => clearTimeout(t);
  }, [i, n]);
  return <p ref={ref} aria-hidden className="title min-h-[3.4em] text-[clamp(1.4rem,2.6vw,2.1rem)]">{HOOKS[i].slice(0, n)}<span className="caret text-pink">|</span></p>;
}
const Card = ({ children, className = "", title, text }: { children: React.ReactNode; className?: string; title: string; text: string }) => (
  <Reveal className={className}><div onPointerMove={follow} className="panel lit flex h-full flex-col overflow-hidden p-6 transition-colors hover:border-line-strong sm:p-7"><h3 className="title text-xl sm:text-2xl">{title}</h3><p className="mt-1.5 max-w-[46ch] text-soft">{text}</p><div className="mt-auto pt-7">{children}</div></div></Reveal>
);
export function Tools() {
  return (
    <section id="fonctionnalites" className="wrap py-14 lg:py-20">
      <Reveal><h2 className="title max-w-[20ch] text-[clamp(2rem,5vw,3.5rem)]">Tout ton atelier de création, au même endroit</h2></Reveal>
      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-6">
        <Card className="md:col-span-4" title="Des scripts prêts à tourner" text="Hook, voix off, scènes minutées, texte à l’écran et conseils de montage. Tu modifies tout."><Typing /></Card>
        <Card className="md:col-span-2" title="Un programme quotidien" text="28 missions, des niveaux et des badges. Aucune pénalité si tu fais une pause.">
          <ul className="space-y-2.5">{["Écrire dix hooks", "Préparer ta vidéo", "Publier"].map((m, i) => <li key={m} className="flex items-center gap-3"><span className={`grid size-6 flex-none place-items-center rounded-full ${i < 2 ? "dusk text-ink" : "border-2 border-line-strong"}`}>{i < 2 && <Check size={14} strokeWidth={3.5} />}</span><span className={i < 2 ? "text-soft line-through" : "font-semibold"}>{m}</span></li>)}</ul>
        </Card>
        <Card className="md:col-span-2" title="Un calendrier clair" text="Vue semaine ou mois, scripts attachés et suivi des performances.">
          <div className="grid grid-cols-7 gap-1.5" aria-hidden>{Array.from({ length: 21 }, (_, i) => <span key={i} className={`aspect-square rounded-md ${[2, 5, 9, 12].includes(i) ? "dusk" : [16, 19].includes(i) ? "border border-dashed border-pink" : "bg-white/7"}`} />)}</div>
        </Card>
        <Card className="md:col-span-4" title="Une bibliothèque qui se filtre en une seconde" text={`Plus de ${IDEA_COUNT_LABEL} idées détaillées, dans 15 catégories. Chacune avec son hook, son déroulement et son montage.`}>
          <div className="noscroll -mx-6 flex gap-2 overflow-x-auto px-6 [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_90%,transparent)] sm:-mx-7 sm:px-7" aria-hidden>{(Object.keys(CATEGORIES) as IdeaCategory[]).slice(0, 9).map((c) => <Poster key={c} id={`t-${c}`} category={c} text={CATEGORIES[c]} className="aspect-[9/14] w-24 flex-none sm:w-28" />)}</div>
        </Card>
      </div>
    </section>
  );
}

const PICKS: IdeaCategory[] = ["theorie", "drole", "cinematique", "secret", "challenge", "histoire", "short", "comparaison"];
export function IdeaPreview() {
  const [cat, setCat] = useState<IdeaCategory>("theorie"), [idea, setIdea] = useState<Idea | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(false), seq = useRef(0);
  async function draw(c: IdeaCategory) {
    const id = ++seq.current; setCat(c); setBusy(true); setError(false);
    try {
      const get = async (page: number) => { const r = await fetch(`/api/ideas?category=${c}&perPage=1&page=${page}`); if (!r.ok) throw 0; return r.json(); };
      const pages = (totals.current[c] ??= (await get(1)).pages), res = await get(1 + Math.floor(Math.random() * pages));
      if (id === seq.current) setIdea(res.items[0]);
    } catch { if (id === seq.current) setError(true); } finally { if (id === seq.current) setBusy(false); }
  }
  const totals = useRef<Partial<Record<IdeaCategory, number>>>({});
  useEffect(() => { draw("theorie"); }, []); // eslint-disable-line
  return (
    <section className="wrap py-14 lg:py-20">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1fr_1.15fr] lg:gap-16">
        <div>
          <Reveal><h2 className="title text-[clamp(2rem,5vw,3.5rem)]">Essaie tout de suite. Tire une idée.</h2><p className="mt-4 max-w-[46ch] text-lg text-soft">Ce n’est pas une maquette : chaque tirage vient de la vraie bibliothèque de VYRON.</p></Reveal>
          <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Catégorie">{PICKS.map((c) => <button key={c} className="chip" aria-pressed={c === cat} onClick={() => draw(c)}>{CATEGORIES[c]}</button>)}</div>
          <button className="btn solid mt-6" onClick={() => draw(cat)} disabled={busy}><RefreshCw size={17} className={busy ? "animate-spin" : ""} />Tirer une autre idée</button>
        </div>
        <div className="panel min-h-[380px] p-4 sm:p-6" aria-live="polite">
          {error ? <p className="py-20 text-center text-soft">Le tirage n’a pas abouti. Relance avec le bouton.</p> : !idea ? <div className="grid h-[340px] animate-pulse grid-cols-[38%_1fr] gap-5"><div className="rounded-xl bg-white/7" /><div className="space-y-4 pt-3"><div className="h-7 rounded bg-white/7" /><div className="h-7 w-2/3 rounded bg-white/7" /><div className="h-24 rounded bg-white/7" /></div></div> :
            <AnimatePresence mode="wait"><motion.div key={idea.id} initial={{ opacity: 0, rotateY: -14, x: 24 }} animate={{ opacity: 1, rotateY: 0, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.32, ease: [0.2, 0.8, 0.2, 1] }} style={{ transformPerspective: 1100 }} className="grid grid-cols-[32%_1fr] gap-4 sm:grid-cols-[38%_1fr] sm:gap-6">
              <Poster id={idea.id} category={idea.category} text={idea.overlay} className="aspect-[9/16] w-full self-start" />
              <div className="min-w-0 py-1"><h3 className="title text-lg leading-tight sm:text-2xl">{idea.title}</h3><p className="mt-2 text-sm text-soft">{idea.duration} secondes, {DIFFICULTIES[idea.difficulty].toLowerCase()}</p><p className="mt-4 text-lg font-semibold leading-snug sm:text-xl">« {idea.hook} »</p><ol className="mt-4 hidden space-y-1.5 text-[15px] text-soft xs:block">{idea.steps.map((s) => <li key={s} className="border-l-2 border-line-strong pl-3">{s}</li>)}</ol></div>
            </motion.div></AnimatePresence>}
        </div>
      </div>
    </section>
  );
}

const TALK = [
  { me: true, t: "J’ai 30 minutes ce soir et juste mon téléphone. Je filme quoi ?" },
  { me: false, t: "Une vidéo de 9 secondes, un seul plan. Hook : « Rien ne se passe. Attends. » Tu suis un passant sans bouger, et tu coupes pile quand il se retourne." },
  { me: true, t: "Et si personne ne la regarde ?" },
  { me: false, t: "Tu auras appris une chose utile : à quelle seconde les gens partent. Entre le chiffre dans ton calendrier et on corrige ça demain." },
];
export function Assistant() {
  return (
    <section className="wrap py-14 lg:py-20">
      <div className="grid items-end gap-12 lg:grid-cols-[1.1fr_1fr]">
        <div className="order-2 space-y-3 lg:order-1">{TALK.map((m, i) => <Reveal key={i} delay={i * 0.12} className={`flex ${m.me ? "justify-end" : ""}`}><p className={`max-w-[88%] rounded-2xl px-5 py-3.5 text-[16px] sm:text-[17px] ${m.me ? "rounded-br-md bg-text text-ink" : "rounded-bl-md border border-line-strong bg-raised"}`}>{m.t}</p></Reveal>)}<p className="pt-1 text-sm text-soft">Exemple de conversation</p></div>
        <Reveal className="order-1 lg:order-2 lg:pb-12"><h2 className="title text-[clamp(2rem,5vw,3.5rem)]">Un assistant qui connaît ton projet</h2><p className="mt-4 text-lg text-soft">Il a lu tes réponses. Il sait combien de temps tu as, avec quoi tu filmes et ce que tu veux construire. Il propose, corrige tes hooks et lit les statistiques que tu lui donnes.</p><p className="mt-4 text-lg text-soft">Quand il ne sait pas, il le dit. Il n’invente ni tendance, ni secret du jeu.</p></Reveal>
      </div>
    </section>
  );
}

export function DashboardPreview() {
  const ref = useRef<HTMLDivElement>(null), { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center 0.55"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [26, 0]), scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  return (
    <section className="relative overflow-hidden py-14 lg:py-20">
      <div className="pointer-events-none absolute inset-x-0 top-1/3 h-2/3 bg-[radial-gradient(60%_55%_at_50%_50%,#7f3df03d,transparent)]" />
      <div className="wrap relative">
        <Reveal className="text-center"><h2 className="title mx-auto max-w-[18ch] text-[clamp(2rem,5vw,3.5rem)]">Ouvre ton espace. Vois quoi faire aujourd’hui.</h2></Reveal>
        <div ref={ref} className="mt-12" style={{ perspective: 1400 }}>
          <motion.div style={{ rotateX, scale }} className="overflow-hidden rounded-3xl border border-line-strong bg-panel shadow-[0_40px_120px_-30px_#7f3df088]">
            <div className="relative h-36 sm:h-48"><Scene car={false} sunX={0.8} speed={0.4} /><div className="absolute inset-0 bg-gradient-to-r from-ink/90 to-transparent" /><div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8"><p className="display max-w-[14ch] text-xl sm:text-3xl">Welcome to your creator empire.</p></div></div>
            <div className="grid grid-cols-1 gap-4 p-4 sm:p-6 md:grid-cols-[1.5fr_1fr]">
              <div className="rounded-2xl border border-line p-5"><div className="mb-3 flex items-center justify-between gap-2"><p className="font-semibold">Vues par vidéo</p><DemoTag>Données d’exemple</DemoTag></div><LineChart height={190} labels={["1", "2", "3", "4", "5", "6"]} xTitle="Vidéo" series={[{ name: "Vues", color: "#3D7BFF", values: [640, 1180, 920, 2740, 1510, 3890] }]} /></div>
              <div className="rounded-2xl border border-line p-5"><p className="font-semibold">Tes missions du jour</p><ul className="mt-4 space-y-3">{["Repérer une idée et la garder", "Écrire ou retoucher un script", "Dire trois hooks à voix haute"].map((q, i) => <li key={q} className="flex items-center gap-3"><span className={`grid size-6 flex-none place-items-center rounded-full ${i === 0 ? "dusk text-ink" : "border-2 border-line-strong"}`}>{i === 0 && <Check size={14} strokeWidth={3.5} />}</span><span className={i === 0 ? "text-soft line-through" : ""}>{q}</span></li>)}</ul><div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10"><div className="dusk h-full w-3/5 rounded-full" /></div><p className="mt-2 text-sm text-soft">Niveau 3, Pilote</p></div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export function Proof() {
  const { testimonials, stats, cases } = socialProof;
  return (<>
    {testimonials.length > 0 && <section className="overflow-hidden py-14 lg:py-20">
      <div className="wrap"><Reveal className="flex flex-wrap items-end justify-between gap-4"><h2 className="title max-w-[18ch] text-[clamp(2rem,5vw,3.5rem)]">Huit créateurs, huit façons d’avancer</h2><DemoTag>Profils inventés pour la démo</DemoTag></Reveal></div>
      <div className="marquee-mask mt-10 overflow-hidden"><div className="marquee">{[0, 1].map((k) => <ul key={k} aria-hidden={k === 1} className="flex gap-4 pr-4">{testimonials.map((t) => (
        <li key={t.name} className="panel flex w-[300px] flex-col p-6 sm:w-[380px]"><p className="text-[17px] leading-relaxed">{t.quote}</p><div className="mt-auto pt-6">{t.result && <p className="mb-4 rounded-lg bg-white/6 px-3 py-2 text-sm">{t.result}</p>}<div className="flex items-center gap-3"><Avatar name={t.name + k} hue={t.hue} /><div><p className="font-semibold">{t.name} <DemoTag className="ml-1">Fictif</DemoTag></p><p className="text-sm text-soft">{compact(t.followers)} abonnés, {t.growth}</p></div></div></div></li>))}</ul>)}</div></div>
    </section>}
    {stats.length > 0 && <section className="wrap py-14"><div className="flex flex-wrap items-end justify-between gap-4"><h2 className="title text-2xl sm:text-3xl">VYRON en chiffres simulés</h2><DemoTag>Chiffres simulés, sauf les idées</DemoTag></div>
      <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 border-t border-line pt-8 lg:grid-cols-5">{[{ label: "idées disponibles (réel)", value: 5433 }, ...stats].map((s) => <div key={s.label} className="flex flex-col-reverse justify-end"><dt className="mt-1 text-soft">{s.label}</dt><dd className="figure whitespace-nowrap text-[clamp(1.6rem,3vw,2.2rem)] leading-none"><CountUp value={s.value} />{"suffix" in s && s.suffix}</dd></div>)}</dl></section>}
    {cases.length > 0 && <Cases cases={cases} />}
  </>);
}

function Cases({ cases }: { cases: CaseStudy[] }) {
  const [i, setI] = useState(0), c = cases[i], labels = c.views.map((_, k) => `${k + 1}`), unit = c.timeline[0].when.split(" ")[0];
  return (
    <section className="wrap py-14 lg:py-20">
      <Reveal className="flex flex-wrap items-end justify-between gap-4"><h2 className="title max-w-[20ch] text-[clamp(2rem,5vw,3.5rem)]">Trois parcours, étape par étape</h2><DemoTag>Études de cas fictives</DemoTag></Reveal>
      <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Choisir un parcours">{cases.map((x, k) => <button key={x.name} aria-pressed={k === i} className="chip" onClick={() => setI(k)}>{x.name}</button>)}</div>
      <motion.div key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className="panel mt-5 grid grid-cols-1 gap-10 p-6 sm:p-8 lg:grid-cols-2">
        <div><div className="flex items-center gap-4"><Avatar name={c.name} hue={c.hue} size={60} /><div><h3 className="title text-2xl">{c.name}</h3><p className="text-soft">{c.summary}</p></div></div>
          <dl className="mt-6 grid gap-4 sm:grid-cols-2"><div><dt className="text-sm text-soft">Objectif</dt><dd className="font-semibold">{c.goal}</dd></div><div><dt className="text-sm text-soft">Revenus simulés</dt><dd className="font-semibold">{c.revenue}</dd></div></dl>
          <ol className="mt-7 space-y-5 border-l-2 border-line-strong pl-5">{c.timeline.map((t) => <li key={t.when} className="relative"><span className="dusk absolute -left-[27px] top-1.5 size-3 rounded-full" /><p className="text-sm font-semibold text-pink">{t.when}</p><p>{t.what}</p></li>)}</ol></div>
        <div className="space-y-7"><div><p className="mb-2 font-semibold">Vues par {unit.toLowerCase()}</p><LineChart height={170} labels={labels} xTitle={unit} series={[{ name: "Vues", color: "#3D7BFF", values: c.views }]} /></div><div><p className="mb-2 font-semibold">Abonnés</p><LineChart height={170} labels={labels} xTitle={unit} series={[{ name: "Abonnés", color: "#D6418F", values: c.followers }]} /></div></div>
      </motion.div>
    </section>
  );
}

const VERSUS = [
  ["Trouver quoi filmer", "Une heure à faire défiler des vidéos", "Une idée détaillée en quelques secondes"],
  ["Écrire", "Une page blanche", "Un script découpé, à réécrire avec tes mots"],
  ["Publier", "Quand tu y penses", "Un calendrier avec tes scripts attachés"],
  ["Progresser", "Au hasard des vidéos", "Une mission par jour, dans un ordre logique"],
  ["Comprendre tes chiffres", "« Ça n’a pas marché »", "Tes vidéos comparées entre elles"],
];
export function Versus() {
  return (
    <section className="wrap py-14 lg:py-20">
      <Reveal><h2 className="title max-w-[16ch] text-[clamp(2rem,5vw,3.5rem)]">Seul, ou avec un système</h2></Reveal>
      <div className="mt-10 hidden grid-cols-[0.8fr_1fr_1.2fr] items-end pb-3 text-lg font-semibold md:grid"><span /><span className="px-6 text-soft">Seul</span><span className="px-6">Avec VYRON</span></div>
      <dl className="mt-8 md:mt-0">{VERSUS.map(([k, a, b], i) => <Reveal key={k} delay={i * 0.05}><div className="grid border-t border-line py-5 md:grid-cols-[0.8fr_1fr_1.2fr] md:items-stretch md:py-0"><dt className="title text-xl md:py-6">{k}</dt><dd className="mt-1.5 text-soft md:mt-0 md:px-6 md:py-6"><span className="md:sr-only">Seul : </span>{a}</dd><dd className="mt-1 font-semibold md:mt-0 md:bg-gradient-to-r md:from-[#db2f7c33] md:to-[#7f3df01c] md:px-6 md:py-6"><span className="text-pink md:sr-only">Avec VYRON : </span>{b}</dd></div></Reveal>)}</dl>
    </section>
  );
}

const FAQ = [
  ["Est-ce que je vais gagner de l’argent ?", "Personne ne peut te le garantir. VYRON t’aide à produire mieux et plus régulièrement. Les projections affichées sont des simulations hypothétiques, et beaucoup de créateurs ne gagnent rien les premiers mois."],
  ["Faut-il posséder GTA VI ?", "C’est mieux : tes propres images t’appartiennent davantage et te distinguent. Sans le jeu, tu peux travailler les théories, les histoires et les classements avec ta voix, en respectant les règles de Rockstar sur l’utilisation des images."],
  ["Puis-je tout faire avec mon téléphone ?", "Oui pour la voix, le montage et la publication. Pour les images du jeu, la fonction de capture de la console suffit."],
  ["L’assistant connaît-il les tendances du moment ?", "Non. Il n’a pas accès à TikTok en direct. L’onglet Tendances propose des formats durables, et indique clairement quand une source externe est connectée."],
  ["Puis-je essayer sans payer ?", "Il n’y a pas de version gratuite. Dans cette version de démonstration, le paiement est simulé : aucune carte n’est demandée et rien n’est prélevé."],
  ["VYRON est-il lié à Rockstar Games ou à TikTok ?", "Non. VYRON est un projet indépendant, sans affiliation avec Rockstar Games, Take-Two Interactive ou TikTok."],
];
export function Faq() {
  return (
    <section id="faq" className="wrap grid gap-10 py-20 lg:grid-cols-[1fr_1.7fr] lg:py-28">
      <Reveal><h2 className="title text-[clamp(2rem,5vw,3.5rem)]">Avant de te lancer</h2></Reveal>
      <div>{FAQ.map(([q, a]) => <details key={q} name="faq" className="group border-t border-line last:border-b"><summary className="flex list-none items-center justify-between gap-6 py-5 text-lg font-semibold [&::-webkit-details-marker]:hidden">{q}<span aria-hidden className="relative size-4 flex-none before:absolute before:inset-x-0 before:top-1/2 before:h-0.5 before:bg-pink after:absolute after:inset-y-0 after:left-1/2 after:w-0.5 after:-translate-x-1/2 after:bg-pink after:transition-transform group-open:after:scale-y-0" /></summary><p className="max-w-[62ch] pb-6 text-soft">{a}</p></details>)}</div>
    </section>
  );
}

export function Final() {
  return (
    <section className="relative mt-10 flex min-h-[620px] items-start overflow-hidden lg:min-h-[720px]">
      <div className="absolute inset-0"><Scene sunX={0.5} speed={1.7} /></div><div className="absolute inset-0 bg-[linear-gradient(180deg,#07070b_0%,#07070b99_38%,transparent_66%)]" />
      <div className="wrap relative pt-20 text-center"><h2 className="display mx-auto max-w-[14ch] text-[clamp(2.2rem,7vw,5rem)]">La route est ouverte.</h2><p className="mx-auto mt-5 max-w-[40ch] text-lg">Dix questions pour savoir par où commencer. Ton profil est prêt dans deux minutes.</p><Cta href="/lancer" className="mt-8 !min-h-[60px] !px-10 text-lg">SE LANCER</Cta></div>
    </section>
  );
}
export function Footer() {
  return <footer className="wrap flex flex-col gap-5 py-10 text-sm text-soft md:flex-row md:items-start md:justify-between"><p className="max-w-[64ch]">VYRON est un projet indépendant. Grand Theft Auto et GTA sont des marques de Take-Two Interactive. TikTok est une marque de ByteDance. Aucune affiliation ni approbation.</p><nav className="flex gap-6" aria-label="Pied de page"><Link href="/transparence" className="hover:text-text">Transparence et données</Link><Link href="/connexion" className="hover:text-text">Connexion</Link></nav></footer>;
}

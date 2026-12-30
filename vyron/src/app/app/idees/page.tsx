"use client";
import { animate, motion, type PanInfo, useMotionValue, useTransform } from "motion/react";
import { Heart, RotateCcw, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { IdeaMeta, IdeaModal } from "@/components/app/idea";
import { Empty, PageHead } from "@/components/app/shell";
import { Poster } from "@/components/poster";
import { analyze } from "@/lib/analysis";
import { CATEGORIES } from "@/lib/labels";
import { api, messageOf, useData, useStore } from "@/lib/store";
import type { Idea, IdeaCategory } from "@/lib/types";
import { fetchIdeas } from "@/lib/use-ideas";
import { useAiStatus } from "@/lib/use-status";

const shuffle = <T,>(l: T[]) => l.map((x) => [Math.random(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

export default function Page() {
  const data = useData(), { put, toast } = useStore(), ai = useAiStatus();
  const mine = data.profile.answers ? analyze(data.profile.answers).categories : (["gameplay", "drole", "theorie"] as IdeaCategory[]);
  const [cat, setCat] = useState<IdeaCategory>(mine[0]), [deck, setDeck] = useState<Idea[]>([]), [state, setState] = useState<"load" | "ok" | "error">("load"), [last, setLast] = useState<Idea | null>(null), [open, setOpen] = useState<Idea | null>(null), [kept, setKept] = useState<Idea[]>([]);
  const [brief, setBrief] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState(""), seen = useRef(new Set<string>()), wanted = useRef(cat);

  const draw = useCallback(async (c: IdeaCategory) => {
    wanted.current = c; setState("load");
    try {
      const { total } = await fetchIdeas({ category: c, perPage: 1 }), pages = Math.ceil(total / 12);
      const batches = await Promise.all([0, 1].map(() => fetchIdeas({ category: c, perPage: 12, page: 1 + Math.floor(Math.random() * pages) })));
      if (wanted.current !== c) return;
      const ids = new Set<string>(), all = shuffle(batches.flatMap((b) => b.items).filter((i) => !ids.has(i.id) && ids.add(i.id))), fresh = all.filter((i) => !seen.current.has(i.id));
      setDeck((fresh.length ? fresh : all).slice(0, 14)); setState("ok");
    } catch { if (wanted.current === c) setState("error"); }
  }, []);
  useEffect(() => { draw(cat); }, [cat, draw]);

  const top = deck[0];
  const decide = (keep: boolean) => {
    if (!top) return;
    seen.current.add(top.id); setLast(top); setDeck((d) => d.slice(1));
    if (deck.length === 1) draw(cat);
    if (keep) { if (top.source === "ia") put("ideas", top); if (!data.favorites.some((f) => f.id === top.id)) put("favorites", { id: top.id, createdAt: new Date().toISOString() }); setKept((k) => [top, ...k.filter((x) => x.id !== top.id)]); }
  };
  const create = async () => {
    setBusy(true); setError("");
    try {
      const { ideas } = (await (await api("/api/ai/ideas", { category: cat, brief: brief.trim(), avoid: [...deck, ...data.ideas].slice(0, 40).map((i) => i.title), answers: data.profile.answers })).json()) as { ideas: Idea[] };
      if (!ideas.length) throw new Error();
      setDeck((d) => [...ideas, ...d]); toast(`${ideas.length} idées créées pour toi`);
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };

  return (<>
    <PageHead title="Générateur d’idées" text="Glisse à droite pour garder, à gauche pour passer. Touche la carte pour tout voir." />
    <div className="noscroll -mx-5 mb-8 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0" role="group" aria-label="Catégorie">{[...mine, ...(Object.keys(CATEGORIES) as IdeaCategory[]).filter((c) => !mine.includes(c))].map((c) => <button key={c} className="chip" aria-pressed={c === cat} onClick={() => { setLast(null); setCat(c); }}>{CATEGORIES[c]}</button>)}</div>
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,400px)_1fr] lg:gap-16">
      <section aria-label="Idées à trier" className="mx-auto w-full max-w-[400px]">
        {state === "error" ? <Empty title="Le tirage a échoué" text="Vérifie ta connexion, puis réessaie."><button className="btn solid" onClick={() => draw(cat)}>Réessayer</button></Empty> : <>
          <div className="relative aspect-[9/13]">{!top && <div className="absolute inset-0 animate-pulse rounded-3xl bg-white/6" />}{deck.slice(0, 3).map((i, n) => ({ i, n })).reverse().map(({ i, n }) => <Swipe key={i.id} idea={i} depth={n} onDecide={decide} onOpen={() => setOpen(i)} />)}</div>
          <div className="mt-8 flex items-center justify-center gap-5"><button className="btn icon !size-16 !rounded-full" aria-label="Passer cette idée" disabled={!top} onClick={() => decide(false)}><X size={26} /></button><button className="btn icon !rounded-full" aria-label="Revenir à l’idée précédente" disabled={!last} onClick={() => { if (last) { setDeck((d) => [last, ...d]); setLast(null); } }}><RotateCcw size={19} /></button><button className="cta !size-16 !min-h-0 !rounded-full !p-0 before:!rounded-full" aria-label="Garder cette idée" disabled={!top} onClick={() => decide(true)}><Heart size={26} className="fill-white" /></button></div>
          <p className="mt-5 text-center text-sm text-soft">{top?.source === "ia" ? "Idée inédite, créée par l’IA" : "Idée tirée de la bibliothèque"}</p></>}
      </section>
      <div className="space-y-12">
        <section><h2 className="title text-2xl">Créer des idées inédites</h2><p className="mt-2 text-soft">{ai && !ai.ai ? "L’IA n’est pas connectée sur cette installation. En attendant, le tirage puise dans la bibliothèque." : "L’IA part de ton profil et de ton envie. Relis toujours avant de tourner."}</p>
          <form className="mt-5" onSubmit={(e) => { e.preventDefault(); create(); }}><label className="block"><span className="mb-1.5 block text-sm font-semibold">Ton envie du moment (facultatif)</span><textarea className="field" rows={3} maxLength={500} value={brief} disabled={!ai?.ai} onChange={(e) => setBrief(e.target.value)} placeholder="Une série de courses la nuit, sans parler" /></label>
            {error && <p role="alert" className="mt-3 rounded-xl border border-bad/50 bg-bad/10 px-4 py-3">{error}</p>}
            {ai && !ai.ai ? <Link href="/app/parametres#ia" className="btn mt-4">Comment la connecter</Link> : <button className="btn solid mt-4" disabled={busy || !ai}><Sparkles size={18} />{busy ? "Création en cours…" : "Créer 4 idées"}</button>}</form></section>
        <section><div className="flex items-baseline justify-between"><h2 className="title text-2xl">Gardées à l’instant</h2><Link href="/app/bibliotheque?vue=favoris" className="font-semibold text-soft hover:text-text">Tous mes favoris</Link></div>
          {kept.length ? <ul className="mt-4 divide-y divide-line border-y border-line">{kept.map((i) => <motion.li key={i.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-4 py-3"><Poster id={i.id} category={i.category} className="h-16 w-12 flex-none !rounded-lg" /><button className="min-w-0 flex-1 text-left" onClick={() => setOpen(i)}><span className="block font-semibold leading-snug">{i.title}</span><IdeaMeta idea={i} /></button><Link href={`/app/scripts?idee=${i.id}`} className="btn">Script</Link></motion.li>)}</ul> : <p className="mt-3 text-soft">Les idées que tu gardes arrivent ici, prêtes à devenir des scripts.</p>}</section>
      </div>
    </div>
    <IdeaModal idea={open} onClose={() => setOpen(null)} />
  </>);
}

function Swipe({ idea, depth, onDecide, onOpen }: { idea: Idea; depth: number; onDecide: (keep: boolean) => void; onOpen: () => void }) {
  const x = useMotionValue(0), rotate = useTransform(x, [-220, 220], [-11, 11]), yes = useTransform(x, [30, 120], [0, 1]), no = useTransform(x, [-120, -30], [1, 0]), dragged = useRef(false);
  const end = (_: unknown, i: PanInfo) => {
    const go = Math.abs(i.offset.x) > 110 || Math.abs(i.velocity.x) > 600, dir = Math.sign(i.offset.x);
    if (go) animate(x, dir * 520, { duration: 0.22 }).then(() => onDecide(dir > 0)); else animate(x, 0, { type: "spring", stiffness: 420, damping: 30 });
    setTimeout(() => { dragged.current = false; });
  };
  return (
    <motion.div style={{ x, rotate, zIndex: 10 - depth }} initial={{ scale: 0.88, y: 44, opacity: 0 }} animate={{ scale: 1 - depth * 0.055, y: depth * 20, opacity: 1 }} transition={{ type: "spring", stiffness: 260, damping: 26 }} drag={depth ? false : "x"} onDragStart={() => { dragged.current = true; }} onDragEnd={end} inert={depth > 0} className="absolute inset-0 touch-pan-y select-none overflow-hidden rounded-3xl border border-line-strong shadow-2xl shadow-black/60">
      <Poster id={idea.id} category={idea.category} text={depth ? undefined : idea.overlay} className="h-full !rounded-none" /><div className="absolute inset-0 bg-[linear-gradient(0deg,#07070bf2_8%,#07070ba6_36%,transparent_60%)]" />
      <button type="button" onClick={() => !dragged.current && onOpen()} className="absolute inset-0 flex flex-col justify-end p-6 text-left -outline-offset-8"><span className="title text-xl">{idea.title}</span><span className="mt-2 text-text/85">« {idea.hook} »</span><span className="mt-3"><IdeaMeta idea={idea} /></span></button>
      <motion.span style={{ opacity: yes }} className="pointer-events-none absolute left-5 top-5 rounded-xl bg-text px-4 py-2 font-bold text-ink">Je garde</motion.span><motion.span style={{ opacity: no }} className="pointer-events-none absolute right-5 top-5 rounded-xl bg-ink/85 px-4 py-2 font-bold">Je passe</motion.span>
    </motion.div>
  );
}

"use client";
import { motion } from "motion/react";
import { ArrowLeft, CalendarPlus, Plus, RefreshCw, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { newPost, PostModal } from "@/components/app/post";
import { Empty, PageHead } from "@/components/app/shell";
import { CopyButton, Cta, DemoTag, Labeled } from "@/components/ui";
import { fmt } from "@/lib/dates";
import { pushUrl } from "@/lib/platform";
import { SCRIPT_OPTIONS, scriptToText } from "@/lib/script-template";
import { api, messageOf, useData, useStore } from "@/lib/store";
import type { Idea, IdeaCategory, Post, Scene, Script, ScriptContent, ScriptParams } from "@/lib/types";
import { fetchIdeas, findIdea } from "@/lib/use-ideas";
import { useAiStatus } from "@/lib/use-status";

type Seed = Pick<Idea, "title" | "concept" | "hook" | "steps" | "editing" | "overlay" | "caption" | "hashtags">;
const goTo = (q: string) => pushUrl(`/app/scripts${q}`);
export default function Page() { return <Suspense><Scripts /></Suspense>; }

function Scripts() {
  const sp = useSearchParams(), data = useData(), id = sp.get("script"), idea = sp.get("idee"), script = id ? data.scripts.find((s) => s.id === id) : null;
  if (id && !script) return <Empty title="Ce script n’existe plus" text="Il a peut-être été supprimé."><button className="btn solid" onClick={() => goTo("")}>Voir mes scripts</button></Empty>;
  return script ? <Editor key={script.id} script={script} /> : <Generator key={idea ?? ""} ideaId={idea} />;
}

const ownSeed = (t: string): Seed => ({ title: t, concept: t, hook: t.length > 90 ? "Regarde bien ce qui arrive." : t, steps: ["Montre le point de départ", "Fais monter l’enjeu", "Le moment où tout bascule", "Le résultat, sans commentaire"], editing: "Coupe dès que l’action est comprise.", overlay: t.split(" ").slice(0, 5).join(" "), caption: "Tu aurais fait pareil ?", hashtags: ["#gta6", "#gtavi", "#gaming"] });

function Generator({ ideaId }: { ideaId: string | null }) {
  const data = useData(), { put } = useStore(), ai = useAiStatus();
  const [idea, setIdea] = useState<Idea | null>(null), [missing, setMissing] = useState(false), [own, setOwn] = useState(""), [results, setResults] = useState<Idea[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const [p, setP] = useState<ScriptParams>({ type: "Voix off", duration: 30, tone: "Intense", style: "Rapide et découpé", goal: "Garder l'attention", hookType: "Celui de l'idée" });
  useEffect(() => { if (!ideaId) return; let on = true; findIdea(ideaId).then((i) => { if (!on) return; if (!i) return setMissing(true); setIdea(i); setP((o) => ({ ...o, duration: SCRIPT_OPTIONS.duration.reduce((a, b) => (Math.abs(b - i.duration) < Math.abs(a - i.duration) ? b : a)) })); }, () => on && setMissing(true)); return () => { on = false; }; }, [ideaId]);
  useEffect(() => { const q = own.trim(); if (idea || q.length < 3) { setResults([]); return; } let on = true; const t = setTimeout(() => fetchIdeas({ q, perPage: 4 }).then((r) => on && setResults(r.items), () => {}), 250); return () => { on = false; clearTimeout(t); }; }, [own, idea]);

  const generate = async () => {
    const seed: Seed | null = idea ?? (own.trim() ? ownSeed(own.trim()) : null);
    if (!seed) return setError("Choisis une idée, ou écris la tienne.");
    setBusy(true); setError("");
    try {
      const { title, concept, hook, steps, editing, overlay, caption, hashtags } = seed;
      const r = (await (await api("/api/ai/script", { idea: { title, concept, hook, steps, editing, overlay, caption, hashtags }, params: p, answers: data.profile.answers })).json()) as { source: Script["source"]; content: ScriptContent };
      const now = new Date().toISOString(), s: Script = { id: crypto.randomUUID(), ideaId: idea?.id ?? null, params: p, content: r.content, source: r.source, createdAt: now, updatedAt: now };
      if (await put("scripts", s)) { goTo(`?script=${s.id}`); scrollTo({ top: 0 }); }
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  const group = (k: keyof ScriptParams, label: string, f = (v: string | number) => String(v)) => <fieldset><legend className="mb-2.5 font-semibold">{label}</legend><div className="flex flex-wrap gap-2">{SCRIPT_OPTIONS[k].map((v) => <button type="button" key={v} className="chip" aria-pressed={p[k] === v} onClick={() => setP({ ...p, [k]: v })}>{f(v)}</button>)}</div></fieldset>;
  const list = [...data.scripts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return (<>
    <PageHead title="Générateur de scripts" text="Une idée, six réglages, et tu obtiens le hook, la voix off, les scènes et les textes à afficher. Tout reste modifiable." />
    <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_340px] lg:gap-14">
      <form className="space-y-8" onSubmit={(e) => { e.preventDefault(); generate(); }}>
        <div><h2 className="title mb-3 text-xl">Ton idée</h2>{ideaId && !idea && !missing ? <div className="h-24 animate-pulse rounded-2xl bg-white/6" />
          : idea ? <div className="panel flex items-start justify-between gap-4 p-5"><div><p className="font-semibold">{idea.title}</p><p className="mt-1 text-soft">« {idea.hook} »</p></div><button type="button" className="btn icon ghost -mr-2 -mt-2" aria-label="Changer d’idée" onClick={() => { setIdea(null); setOwn(""); goTo(""); }}><X size={20} /></button></div>
            : <>{missing && <p role="alert" className="mb-3 text-sun">Cette idée est introuvable. Choisis-en une autre.</p>}<textarea className="field text-lg" rows={2} maxLength={300} aria-label="Ton idée" placeholder="Écris ton idée, ou cherche dans la bibliothèque" value={own} onChange={(e) => setOwn(e.target.value)} />{results.length > 0 && <div className="mt-3"><p className="text-sm text-soft">Déjà dans la bibliothèque</p><ul className="mt-1 divide-y divide-line">{results.map((r) => <li key={r.id}><button type="button" className="min-h-11 w-full py-2.5 text-left font-semibold hover:text-pink" onClick={() => goTo(`?idee=${r.id}`)}>{r.title}</button></li>)}</ul></div>}{!own && <Link href="/app/bibliotheque" className="mt-3 inline-block font-semibold underline underline-offset-4">Parcourir la bibliothèque</Link>}</>}</div>
        {group("type", "Type de vidéo")}{group("duration", "Durée", (v) => (v === 60 ? "1 min" : v === 90 ? "1 min 30" : `${v} s`))}{group("tone", "Ton")}{group("style", "Style de montage")}{group("goal", "Objectif")}{group("hookType", "Type de hook")}
        {error && <p role="alert" className="rounded-xl border border-bad/50 bg-bad/10 px-4 py-3">{error}</p>}
        <div><Cta type="submit" disabled={busy || Boolean(ideaId && !idea && !missing)} className="w-full sm:w-auto">{busy ? "Écriture en cours…" : "Créer le script"}</Cta><p className="mt-3 text-sm text-soft">{ai ? (ai.ai ? "Écrit par l’IA à partir de ton profil. Compte quelques dizaines de secondes." : "Sans IA connectée, le script vient d’un modèle rempli avec ton idée et tes réglages.") : " "}</p></div>
      </form>
      <section><h2 className="title mb-3 text-xl">Mes scripts</h2>{list.length ? <ul className="divide-y divide-line border-y border-line">{list.map((s) => <li key={s.id}><button className="w-full py-3.5 text-left hover:text-pink" onClick={() => { goTo(`?script=${s.id}`); scrollTo({ top: 0 }); }}><span className="block font-semibold leading-snug">{s.content.title}</span><span className="text-sm text-soft">{s.params.duration} s, modifié le {fmt(new Date(s.updatedAt), { day: "numeric", month: "long" })}</span></button></li>)}</ul> : <p className="text-soft">Tes scripts seront enregistrés ici.</p>}</section>
    </div>
  </>);
}

function Editor({ script }: { script: Script }) {
  const { put, remove, toast } = useStore(), [c, setC] = useState(script.content), [state, setState] = useState<"saved" | "dirty" | "error">("saved"), [plan, setPlan] = useState<Post | null>(null), [sure, setSure] = useState(false), pending = useRef<ScriptContent | null>(null), deleted = useRef(false);
  const flush = useCallback(async () => { const x = pending.current; if (!x || deleted.current) return; pending.current = null; const ok = await put("scripts", { ...script, content: x, updatedAt: new Date().toISOString() }); if (!ok) pending.current ??= x; if (!pending.current || !ok) setState(ok ? "saved" : "error"); }, [put, script]);
  const flushRef = useRef(flush); flushRef.current = flush;
  useEffect(() => { if (!pending.current) return; const t = setTimeout(() => flushRef.current(), 700); return () => clearTimeout(t); }, [c]);
  useEffect(() => { const leave = () => { flushRef.current(); }; addEventListener("pagehide", leave); return () => { removeEventListener("pagehide", leave); leave(); }; }, []);
  const set = (x: Partial<ScriptContent>) => { const n = { ...c, ...x }; pending.current = n; setState("dirty"); setC(n); };
  const scene = (i: number, x: Partial<Scene>) => set({ scenes: c.scenes.map((s, k) => (k === i ? { ...s, ...x } : s)) });
  const post = async () => { const i = script.ideaId ? await findIdea(script.ideaId).catch(() => null) : null; setPlan(newPost({ title: c.title, scriptId: script.id, category: i?.category ?? ("short" as IdeaCategory) })); };
  return (<>
    <button className="btn ghost -ml-4 mb-4" onClick={() => goTo("")}><ArrowLeft size={18} />Mes scripts</button>
    <div className="mb-8 flex flex-wrap items-start justify-between gap-4"><div className="min-w-0 flex-1 basis-80"><textarea aria-label="Titre" rows={1} className="title w-full resize-none rounded-lg bg-transparent text-3xl [field-sizing:content] sm:text-4xl" value={c.title} onChange={(e) => set({ title: e.target.value })} /><p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-soft"><span>{script.params.type}, {script.params.duration} s, ton {script.params.tone.toLowerCase()}</span><DemoTag>{script.source === "ia" ? "Écrit par l’IA, à relire" : "Modèle rempli, sans IA"}</DemoTag><span role="status" className={state === "error" ? "text-bad" : ""}>{state === "saved" ? "Enregistré" : state === "dirty" ? "Enregistrement…" : "Non enregistré"}</span></p></div>
      <div className="flex flex-wrap gap-2.5"><CopyButton text={scriptToText(c)} label="Tout copier" className="solid" /><button className="btn" onClick={post}><CalendarPlus size={18} />Programmer</button></div></div>
    <div className="grid grid-cols-1 gap-10 xl:grid-cols-[1fr_360px]">
      <div className="min-w-0 space-y-8">
        <div className="rounded-3xl bg-[linear-gradient(120deg,#db2f7c33,#7f3df026_60%,#2f62f026)] p-5 sm:p-7"><div className="flex items-center justify-between"><h2 className="font-semibold">Hook</h2><CopyButton text={c.hook} className="ghost" /></div><textarea aria-label="Hook" rows={1} className="title mt-2 w-full resize-none rounded-lg bg-transparent text-2xl leading-snug [field-sizing:content]" value={c.hook} onChange={(e) => set({ hook: e.target.value })} /></div>
        <section><h2 className="title mb-4 text-2xl">Scènes</h2><ol className="space-y-3">{c.scenes.map((s, i) => <motion.li key={i} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.06 }} className="panel p-4 sm:p-5"><div className="mb-3 flex items-center justify-between gap-3"><input aria-label={`Minutage de la scène ${i + 1}`} className="figure w-44 rounded-lg bg-transparent text-pink" value={s.time} onChange={(e) => scene(i, { time: e.target.value })} /><button className="btn ghost icon -my-2 -mr-2" aria-label={`Supprimer la scène ${i + 1}`} disabled={c.scenes.length === 1} onClick={() => set({ scenes: c.scenes.filter((_, k) => k !== i) })}><X size={18} /></button></div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{([["visual", "À l’image"], ["voice", "Voix"], ["onScreen", "Texte affiché"]] as const).map(([k, l]) => <Labeled key={k} label={l}><textarea className="field [field-sizing:content] md:min-h-20" rows={2} value={s[k]} onChange={(e) => scene(i, { [k]: e.target.value })} /></Labeled>)}</div></motion.li>)}</ol><button className="btn mt-3" onClick={() => set({ scenes: [...c.scenes, { time: "", visual: "", voice: "", onScreen: "" }] })}><Plus size={18} />Ajouter une scène</button></section>
      </div>
      <div className="space-y-7">
        <section><div className="mb-2 flex items-center justify-between"><h2 className="title text-xl">Voix off</h2><CopyButton text={c.voiceover} className="ghost" /></div><textarea aria-label="Voix off" className="field min-h-40 [field-sizing:content]" value={c.voiceover} placeholder="Pas de voix off pour ce format" onChange={(e) => set({ voiceover: e.target.value })} /></section>
        <section><h2 className="title mb-2 text-xl">Montage</h2><textarea aria-label="Conseils de montage, un par ligne" className="field min-h-32 [field-sizing:content]" value={c.editing.join("\n")} onChange={(e) => set({ editing: e.target.value.split("\n") })} /></section>
        <section><div className="mb-2 flex items-center justify-between"><h2 className="title text-xl">Publication</h2><CopyButton text={`${c.caption}\n${c.hashtags.join(" ")}`} className="ghost" /></div><textarea aria-label="Description" className="field [field-sizing:content]" rows={2} value={c.caption} onChange={(e) => set({ caption: e.target.value })} /><input aria-label="Hashtags" className="field mt-2.5" value={c.hashtags.join(" ")} onChange={(e) => set({ hashtags: e.target.value.split(" ") })} /></section>
        <div className="flex flex-wrap gap-2.5 border-t border-line pt-6">{script.ideaId && <button className="btn" onClick={() => goTo(`?idee=${script.ideaId}`)}><RefreshCw size={17} />Autre version</button>}{sure ? <button className="btn border-bad/60 text-bad" onClick={async () => { deleted.current = true; if (await remove("scripts", script.id)) { goTo(""); toast("Script supprimé"); } else deleted.current = false; }}>Confirmer la suppression</button> : <button className="btn" onClick={() => setSure(true)}><Trash2 size={17} />Supprimer</button>}</div>
      </div>
    </div>
    <PostModal post={plan} onClose={() => setPlan(null)} />
  </>);
}

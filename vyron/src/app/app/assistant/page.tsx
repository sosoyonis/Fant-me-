"use client";
import { ArrowUp, Square, Trash2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { RichText } from "@/components/app/rich-text";
import { PageHead } from "@/components/app/shell";
import { CopyButton, DemoTag } from "@/components/ui";
import { analyze } from "@/lib/analysis";
import { api, messageOf, useData, useStore } from "@/lib/store";
import type { ChatMessage } from "@/lib/types";
import { useAiStatus } from "@/lib/use-status";

const ASKS = ["Donne-moi trois idées à tourner ce soir", "Écris cinq hooks pour une course poursuite", "Analyse mes dernières vidéos", "Comment améliorer mon montage ?", "Aide-moi à créer une série", "Quelle stratégie pour cette semaine ?"];

export default function Page() {
  const data = useData(), { put, remove } = useStore(), ai = useAiStatus(), [text, setText] = useState(""), [live, setLive] = useState<ChatMessage | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(""), [sure, setSure] = useState(false), ctrl = useRef<AbortController | null>(null), end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null);
  const list = [...data.messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt)), a = data.profile.answers;
  useEffect(() => () => ctrl.current?.abort(), []);
  useEffect(() => { if (list.length || live) end.current?.scrollIntoView({ block: "end" }); }, [list.length, live?.content]); // eslint-disable-line react-hooks/exhaustive-deps

  const reply = async (history: ChatMessage[]) => {
    setBusy(true); setError("");
    const c = (ctrl.current = new AbortController()), m: ChatMessage = { id: crypto.randomUUID(), role: "assistant", content: "", source: null, createdAt: new Date().toISOString() };
    let content = "", failed: unknown = null;
    try {
      const posts = [...data.posts].sort((x, y) => y.date.localeCompare(x.date)).slice(0, 40).map(({ title, date, category, published, views, likes, comments, shares, followers }) => ({ title, date, category, published, views, likes, comments, shares, followers }));
      const res = await api("/api/ai/chat", { messages: history.slice(-30).map(({ role, content }) => ({ role, content })), answers: a, name: data.profile.name, posts }, c.signal);
      m.source = res.headers.get("X-Vyron-Source") === "ia" ? "ia" : "modele";
      const reader = res.body!.getReader(), dec = new TextDecoder();
      for (let r = await reader.read(); !r.done; r = await reader.read()) { content += dec.decode(r.value, { stream: true }); setLive({ ...m, content }); }
    } catch (e) { if (!c.signal.aborted) failed = e; }
    if (content.trim()) await put("messages", { ...m, content }); // une réponse interrompue reste utile
    setLive(null); setBusy(false);
    if (failed) setError(content ? "La réponse a été coupée. Tu peux la relancer." : messageOf(failed));
    else if (!content.trim() && !c.signal.aborted) setError("La réponse est vide. Réessaie.");
  };
  const send = async (t: string) => {
    const content = t.trim();
    if (!content || busy) return;
    const m: ChatMessage = { id: crypto.randomUUID(), role: "user", content, source: null, createdAt: new Date().toISOString() };
    setText("");
    if (await put("messages", m)) await reply([...list, m]); else setText(content);
  };
  const retry = () => { const i = list.findLastIndex((m) => m.role === "user"); if (i >= 0) reply(list.slice(0, i + 1)); };
  const shown = live && !list.some((m) => m.id === live.id) ? [...list, live] : list;

  return (<div className="flex min-h-[calc(100dvh-230px)] flex-col lg:min-h-[calc(100dvh-104px)]">
    <PageHead title="Assistant VYRON" text={a ? `Il connaît ton profil : ${analyze(a).archetype.name.toLowerCase()}, ${analyze(a).perWeek} vidéos par semaine. Il lit aussi les résultats que tu saisis.` : "Pose tes questions sur tes idées, tes hooks ou ton montage."}>{list.length > 0 && !busy && (sure ? <button className="btn border-bad/60 text-bad" onClick={async () => { await remove("messages", ...list.map((m) => m.id)); setSure(false); }}>Confirmer l’effacement</button> : <button className="btn" onClick={() => setSure(true)}><Trash2 size={17} />Effacer</button>)}</PageHead>
    {ai && !ai.ai && <p className="mb-6 rounded-2xl border border-dashed border-sun/45 bg-sun/5 px-5 py-3.5">Aucune IA n’est connectée. Les réponses viennent de fiches préparées et de tes propres données.</p>}
    <div className="mx-auto w-full max-w-3xl flex-1 space-y-6" aria-live="polite" aria-busy={busy}>
      {!shown.length && <div className="pt-4"><h2 className="title text-2xl">On commence par quoi ?</h2><ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">{ASKS.map((q, i) => <li key={q} className={i > 3 ? "hidden sm:block" : ""}><button className="panel min-h-16 w-full px-5 py-4 text-left font-semibold transition-colors hover:border-line-strong hover:bg-raised" onClick={() => send(q)}>{q}</button></li>)}</ul></div>}
      {shown.map((m) => m.role === "user" ? <div key={m.id} className="ml-auto w-fit max-w-[85%] whitespace-pre-wrap rounded-3xl rounded-br-md bg-[#5b2fb8] px-5 py-3 [overflow-wrap:anywhere]">{m.content}</div>
        : <div key={m.id} className="[overflow-wrap:anywhere]"><RichText text={m.content} />{m === live ? <span className="caret ml-0.5 inline-block h-4 w-2 bg-pink" aria-hidden /> : <div className="mt-2 flex flex-wrap items-center gap-2"><DemoTag>{m.source === "ia" ? "IA, à vérifier" : "Fiche préparée, sans IA"}</DemoTag><CopyButton text={m.content} className="ghost !min-h-9 text-soft" /></div>}</div>)}
      {busy && !live && <p className="caret text-soft">Réflexion en cours…</p>}
      {error && <div role="alert" className="rounded-xl border border-bad/50 bg-bad/10 px-4 py-3"><p>{error}</p><button className="mt-1 min-h-9 font-semibold underline underline-offset-4" onClick={retry}>Relancer</button></div>}
      <div ref={end} className="scroll-mb-48" />
    </div>
    <form className="sticky bottom-[84px] mx-auto mt-6 w-full max-w-3xl lg:bottom-6" onSubmit={(e) => { e.preventDefault(); send(text); }}><div className="flex items-end gap-2 rounded-3xl border border-line-strong bg-raised p-2 shadow-2xl shadow-black/60 focus-within:border-violet"><textarea ref={box} rows={1} aria-label="Ton message" maxLength={4000} className="max-h-48 min-h-11 flex-1 resize-none bg-transparent px-3.5 py-2.5 outline-none [field-sizing:content]" placeholder="Écris ta question" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia("(pointer: fine)").matches) { e.preventDefault(); send(text); } }} />
      {busy ? <button type="button" className="btn solid icon !rounded-full" aria-label="Arrêter la réponse" onClick={() => ctrl.current?.abort()}><Square size={16} className="fill-ink" /></button> : <button className="btn solid icon !rounded-full" aria-label="Envoyer" disabled={!text.trim()}><ArrowUp size={21} /></button>}</div></form>
  </div>);
}

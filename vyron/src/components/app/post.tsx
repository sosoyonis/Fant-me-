"use client";
import { Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { addDays, isoDay } from "@/lib/dates";
import { CATEGORIES } from "@/lib/labels";
import { useStore } from "@/lib/store";
import type { IdeaCategory, Post } from "@/lib/types";
import { Labeled, Modal } from "../ui";

export const newPost = (p: Partial<Post> = {}): Post => ({ id: crypto.randomUUID(), title: "", date: isoDay(addDays(new Date(), 1)), time: "18:00", category: "gameplay", scriptId: null, notes: "", published: false, views: null, likes: null, comments: null, shares: null, followers: null, ...p });
const STATS = [["views", "Vues"], ["likes", "J’aime"], ["comments", "Commentaires"], ["shares", "Partages"], ["followers", "Abonnés gagnés"]] as const;

export function PostModal({ post, onClose }: { post: Post | null; onClose: () => void }) {
  const exists = useStore((s) => Boolean(post && s.data?.posts.some((p) => p.id === post.id)));
  return <Modal open={Boolean(post)} onClose={onClose} title={exists ? "Ta vidéo" : "Programmer une vidéo"}>{post && <PostForm key={post.id} post={post} exists={exists} onClose={onClose} />}</Modal>;
}

function PostForm({ post, exists, onClose }: { post: Post; exists: boolean; onClose: () => void }) {
  const { data, put, remove, award, toast } = useStore(), [p, setP] = useState(post), [sure, setSure] = useState(false), [error, setError] = useState("");
  const set = (x: Partial<Post>) => setP((o) => ({ ...o, ...x }));
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = p.title.trim();
    if (!title) return setError("Donne un titre à ta vidéo.");
    const clean = { ...p, title, ...(!p.published && { views: null, likes: null, comments: null, shares: null, followers: null }) };
    if (!(await put("posts", clean))) return;
    onClose();
    if (p.published) await award(`publiee:${p.id}`, 40, "Vidéo publiée");
    if (p.published && p.views !== null) await award(`resultats:${p.id}`, 20, "Résultats enregistrés");
    if (!p.published) toast(exists ? "Vidéo mise à jour" : "Vidéo ajoutée au calendrier");
  };
  return (
    <form onSubmit={save} className="space-y-4" noValidate>
      <Labeled label="Titre" error={error}><input className="field" value={p.title} maxLength={200} onChange={(e) => { set({ title: e.target.value }); setError(""); }} aria-invalid={Boolean(error)} /></Labeled>
      <div className="grid grid-cols-1 gap-4 xs:grid-cols-2"><Labeled label="Date"><input type="date" className="field" required value={p.date} onChange={(e) => e.target.value && set({ date: e.target.value })} /></Labeled><Labeled label="Heure"><input type="time" className="field" required value={p.time} onChange={(e) => e.target.value && set({ time: e.target.value })} /></Labeled></div>
      <div className="grid grid-cols-1 gap-4 xs:grid-cols-2"><Labeled label="Catégorie"><select className="field" value={p.category} onChange={(e) => set({ category: e.target.value as IdeaCategory })}>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Labeled>
        <Labeled label="Script"><select className="field" value={p.scriptId ?? ""} onChange={(e) => set({ scriptId: e.target.value || null })}><option value="">Aucun</option>{data!.scripts.map((s) => <option key={s.id} value={s.id}>{s.content.title}</option>)}</select></Labeled></div>
      {p.scriptId && data!.scripts.some((s) => s.id === p.scriptId) && <Link href={`/app/scripts?script=${p.scriptId}`} className="inline-block text-[15px] font-semibold underline underline-offset-4">Ouvrir le script</Link>}
      <Labeled label="Notes"><textarea className="field" rows={2} maxLength={2000} value={p.notes} onChange={(e) => set({ notes: e.target.value })} /></Labeled>
      <label className="flex min-h-12 items-center gap-3 rounded-xl border border-line-strong px-4 font-semibold"><input type="checkbox" checked={p.published} onChange={(e) => set({ published: e.target.checked })} className="size-5 accent-pink" />Vidéo publiée</label>
      {p.published && <fieldset className="rounded-2xl bg-white/5 p-4"><legend className="sr-only">Résultats</legend><p className="font-semibold">Tes résultats</p><p className="mb-3 text-sm text-soft">Recopie-les depuis TikTok. Tu peux le faire plus tard.</p><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{STATS.map(([k, label]) => <Labeled key={k} label={label}><input type="number" inputMode="numeric" min={0} max={9_999_999_999} className="field" value={p[k] ?? ""} onChange={(e) => set({ [k]: e.target.value === "" ? null : Math.max(0, Math.min(9_999_999_999, Math.round(Number(e.target.value)))) })} /></Labeled>)}</div></fieldset>}
      <div className="flex flex-wrap gap-2.5 pt-2"><button type="submit" className="btn solid flex-1">Enregistrer</button>{exists && (sure ? <button type="button" className="btn border-bad/60 text-bad" onClick={async () => { if (await remove("posts", p.id)) { onClose(); toast("Vidéo supprimée"); } }}>Confirmer la suppression</button> : <button type="button" className="btn icon" aria-label="Supprimer la vidéo" onClick={() => setSure(true)}><Trash2 size={18} /></button>)}</div>
    </form>
  );
}

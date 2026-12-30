"use client";
import { create } from "zustand";
import { DEMO_MODE } from "@/config/app";
import { backend, type Row, UserError, usesSupabase } from "./backend";
import { buildSampleData } from "./sample-data";
import { storage } from "./storage";
import type { Answers, Collection, PlanId, Profile, Subscription, UserData } from "./types";

type Toast = { id: number; text: string; tone: "ok" | "error" | "reward" };
type State = {
  status: "loading" | "guest" | "ready" | "error";
  data: UserData | null;
  toasts: Toast[];
  init(): Promise<void>;
  signUp(i: { name: string; email: string; password: string }): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  enterDemo(): Promise<void>;
  signOut(): Promise<void>;
  deleteAccount(): Promise<void>;
  subscribe(plan: PlanId): Promise<Subscription>;
  saveProfile(patch: Partial<Pick<Profile, "name" | "answers">>): Promise<boolean>;
  put<C extends Collection>(c: C, ...rows: Row<C>[]): Promise<boolean>;
  remove(c: Collection, ...ids: string[]): Promise<boolean>;
  award(id: string, amount: number, label: string): Promise<void>;
  toast(text: string, tone?: Toast["tone"]): void;
  dismiss(id: number): void;
};

const DRAFT = "vyron:draft";
export type Draft = { answers: Partial<Answers>; step: number; done: boolean; plan: PlanId | null };
export const readDraft = (): Draft => {
  const empty: Draft = { answers: {}, step: 0, done: false, plan: null };
  try { return { ...empty, ...JSON.parse(storage.getItem(DRAFT) ?? "{}") }; } catch { return empty; }
};
export const writeDraft = (d: Partial<Draft>) => { try { storage.setItem(DRAFT, JSON.stringify({ ...readDraft(), ...d })); } catch { /* navigation privée : le parcours continue sans brouillon */ } };
export const draftAnswers = (): Answers | null => { const d = readDraft(); return d.done ? (d.answers as Answers) : null; };

export const messageOf = (e: unknown) => (e instanceof UserError ? e.message : "Quelque chose n'a pas marché. Vérifie ta connexion et réessaie.");
let toastId = 0;

export const useStore = create<State>((set, get) => {
  async function refresh() {
    const b = await backend();
    const data = await b.load();
    if (data && !data.profile.answers && draftAnswers()) { data.profile.answers = draftAnswers(); await b.saveProfile({ answers: data.profile.answers }); }
    set({ data, status: data ? "ready" : "guest" });
  }
  /** Affiche le changement tout de suite, puis l'enregistre. En cas d'échec, revient en arrière et prévient. */
  async function optimistic(next: (d: UserData) => UserData, undo: (d: UserData) => UserData, save: () => Promise<void>) {
    const prev = get().data;
    if (!prev) return false;
    set({ data: next(prev) });
    try { await save(); return true; } catch (e) {
      const now = get().data;
      if (now) set({ data: undo(now) });
      get().toast(messageOf(e), "error");
      return false;
    }
  }
  const upsert = (list: { id: string }[], rows: { id: string }[]) => { const ids = new Map(rows.map((r) => [r.id, r])); return [...list.map((x) => ids.get(x.id) ?? x), ...rows.filter((r) => !list.some((x) => x.id === r.id))]; };

  return {
    status: "loading", data: null, toasts: [],
    async init() { try { await refresh(); } catch (e) { console.error(e); set({ status: "error" }); } },
    async signUp(i) { const r = await (await backend()).signUp({ ...i, answers: draftAnswers() }); if (!r.needsConfirmation) await refresh(); return r; },
    async signIn(email, password) { await (await backend()).signIn(email, password); await refresh(); },
    async enterDemo() {
      if (!DEMO_MODE || usesSupabase) throw new UserError("Le compte d'exemple n'est pas disponible ici.");
      const b = await backend();
      const creds = { email: "alex@demo.vyron", password: "vyron-demo" };
      try { await b.signIn(creds.email, creds.password); } catch {
        const sample = buildSampleData();
        await b.signUp({ ...creds, name: "Alex", answers: sample.answers });
        await b.saveSubscription(sample.subscription);
        for (const c of ["favorites", "scripts", "posts", "completions", "xp"] as const) await b.put(c, sample[c] as never);
      }
      await refresh();
    },
    async signOut() { await (await backend()).signOut(); set({ data: null, status: "guest" }); },
    async deleteAccount() { await (await backend()).deleteAccount(); storage.removeItem(DRAFT); set({ data: null, status: "guest" }); },
    async subscribe(plan) {
      const b = await backend(), token = await b.token();
      const res = await fetch("/api/checkout", { method: "POST", headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify({ plan }) });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new UserError(json?.error ?? "Le paiement simulé a échoué. Réessaie.");
      await b.saveSubscription(json.subscription);
      const d = get().data;
      if (d) set({ data: { ...d, subscription: json.subscription } });
      return json.subscription;
    },
    async saveProfile(patch) {
      const before = get().data?.profile;
      return optimistic((d) => ({ ...d, profile: { ...d.profile, ...patch } }), (d) => ({ ...d, profile: before! }), async () => (await backend()).saveProfile(patch));
    },
    async put(c, ...rows) {
      const before = (get().data?.[c] ?? []) as { id: string }[];
      const ids = new Set(rows.map((r) => r.id));
      const old = before.filter((x) => ids.has(x.id));
      return optimistic((d) => ({ ...d, [c]: upsert(d[c], rows) }), (d) => ({ ...d, [c]: upsert((d[c] as { id: string }[]).filter((x) => !ids.has(x.id)), old) }), async () => (await backend()).put(c, rows));
    },
    async remove(c, ...ids) {
      const old = ((get().data?.[c] ?? []) as { id: string }[]).filter((x) => ids.includes(x.id));
      return optimistic((d) => ({ ...d, [c]: (d[c] as { id: string }[]).filter((x) => !ids.includes(x.id)) }), (d) => ({ ...d, [c]: upsert(d[c], old) }), async () => (await backend()).remove(c, ids));
    },
    async award(id, amount, label) {
      const d = get().data;
      if (!d || d.xp.some((x) => x.id === id)) return;
      if (await get().put("xp", { id, amount, label, createdAt: new Date().toISOString() })) get().toast(`+${amount} XP : ${label}`, "reward");
    },
    toast(text, tone = "ok") { const id = ++toastId; set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] })); setTimeout(() => get().dismiss(id), tone === "error" ? 7000 : 3500); },
    dismiss(id) { set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })); },
  };
});

/** Données de l'utilisateur connecté. À n'utiliser que sous /app, protégé par la garde d'accès. */
export const useData = () => useStore((s) => s.data)!;

/** Appel à nos routes avec le jeton de session quand il existe. */
export async function api(path: string, body: unknown, signal?: AbortSignal) {
  const token = await (await backend()).token();
  const res = await fetch(path, { method: "POST", signal, headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) }, body: JSON.stringify(body) });
  if (!res.ok) throw new UserError((await res.json().catch(() => null))?.error ?? "Le serveur ne répond pas. Réessaie.");
  return res;
}

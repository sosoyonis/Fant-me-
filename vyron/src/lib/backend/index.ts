import type { Answers, Collection, Profile, Subscription, UserData } from "@/lib/types";

export type Row<C extends Collection> = UserData[C][number];
export interface Backend {
  kind: "local" | "supabase";
  signUp(i: { name: string; email: string; password: string; answers: Answers | null }): Promise<{ needsConfirmation: boolean }>;
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  /** Supabase : envoie un e-mail. Local : change directement le mot de passe du compte de ce navigateur. */
  resetPassword(email: string, newPassword?: string): Promise<void>;
  updatePassword(password: string): Promise<void>;
  deleteAccount(): Promise<void>;
  token(): Promise<string | null>;
  load(): Promise<UserData | null>;
  saveProfile(patch: Partial<Pick<Profile, "name" | "answers">>): Promise<void>;
  /** Enregistre l'abonnement renvoyé par /api/checkout. Avec Supabase, le serveur l'a déjà écrit. */
  saveSubscription(s: Subscription | null): Promise<void>;
  put<C extends Collection>(c: C, rows: Row<C>[]): Promise<void>;
  remove(c: Collection, ids: string[]): Promise<void>;
}
export class UserError extends Error {}

export const emptyData = (profile: Profile): UserData => ({ profile, subscription: null, favorites: [], ideas: [], scripts: [], posts: [], completions: [], xp: [], messages: [] });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const usesSupabase = Boolean(url && key);

let instance: Promise<Backend> | null = null;
export const backend = () => (instance ??= usesSupabase
  ? import("./supabase").then((m) => m.createSupabaseBackend(url!, key!))
  : import("./local").then((m) => m.localBackend));

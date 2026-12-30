import { type AuthError, createClient, type PostgrestError } from "@supabase/supabase-js";
import { type Backend, emptyData, UserError } from "./index";
import { fromRow, toRow } from "./rows";
import type { Collection, Profile, Subscription, UserData } from "@/lib/types";

const COLLECTIONS: Collection[] = ["favorites", "ideas", "scripts", "posts", "completions", "xp", "messages"];

function authMessage(e: AuthError) {
  switch (e.code) {
    case "invalid_credentials": return "E-mail ou mot de passe incorrect.";
    case "email_not_confirmed": return "Confirme d'abord ton adresse avec le lien reçu par e-mail.";
    case "user_already_exists": case "email_exists": return "Un compte existe déjà avec cet e-mail. Connecte-toi.";
    case "weak_password": return "Mot de passe trop simple. Allonge-le.";
    case "same_password": return "Choisis un mot de passe différent de l'ancien.";
    case "over_email_send_rate_limit": case "over_request_rate_limit": return "Trop de tentatives. Attends quelques minutes.";
    default: return "La connexion au service a échoué. Réessaie.";
  }
}

export function createSupabaseBackend(url: string, key: string): Backend {
  const db = createClient(url, key);
  const auth = <T extends { error: AuthError | null }>(r: T) => { if (r.error) throw new UserError(authMessage(r.error)); return r; };
  const ok = <T extends { error: PostgrestError | null }>(r: T) => { if (r.error) { console.error(r.error); throw new UserError("La sauvegarde a échoué. Vérifie ta connexion et réessaie."); } return r; };
  const uid = async () => { const { data } = await db.auth.getSession(); if (!data.session) throw new UserError("Ta session est terminée. Reconnecte-toi."); return data.session.user.id; };

  /** PostgREST limite chaque réponse à 1 000 lignes : on lit donc par pages. */
  async function all(c: Collection) {
    const rows: object[] = [];
    for (let from = 0; ; from += 1000) {
      const { data } = ok(await db.from(c).select("*").order("id").range(from, from + 999));
      rows.push(...(data ?? []));
      if ((data?.length ?? 0) < 1000) return rows;
    }
  }

  const b: Backend = {
    kind: "supabase",
    async signUp({ name, email, password, answers }) {
      const { data } = auth(await db.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: `${location.origin}/connexion` } }));
      if (!data.session) return { needsConfirmation: true };
      await b.saveProfile({ name, answers });
      return { needsConfirmation: false };
    },
    async signIn(email, password) { auth(await db.auth.signInWithPassword({ email, password })); },
    async signOut() { auth(await db.auth.signOut({ scope: "local" })); },
    async resetPassword(email) { auth(await db.auth.resetPasswordForEmail(email, { redirectTo: `${location.origin}/mot-de-passe?etape=nouveau` })); },
    async updatePassword(password) { auth(await db.auth.updateUser({ password })); },
    async deleteAccount() {
      const res = await fetch("/api/account", { method: "DELETE", headers: { Authorization: `Bearer ${await b.token()}` } });
      if (!res.ok) throw new UserError((await res.json().catch(() => null))?.error ?? "Suppression impossible. Réessaie.");
      await db.auth.signOut({ scope: "local" });
    },
    async token() { return (await db.auth.getSession()).data.session?.access_token ?? null; },
    async load() {
      const { data: s } = await db.auth.getSession();
      if (!s.session) return null;
      const [p, sub, ...lists] = await Promise.all([
        db.from("profiles").select("*").eq("id", s.session.user.id).single(),
        db.from("subscriptions").select("*").eq("user_id", s.session.user.id).maybeSingle(),
        ...COLLECTIONS.map(all),
      ]);
      const data = emptyData(fromRow<Profile>(ok(p).data!));
      data.subscription = ok(sub).data ? fromRow<Subscription>(sub.data!) : null;
      COLLECTIONS.forEach((c, i) => { (data as Record<string, unknown>)[c] = (lists[i] as object[]).map((r) => fromRow(r)); });
      data.messages.sort((x, y) => x.createdAt.localeCompare(y.createdAt));
      return data satisfies UserData;
    },
    async saveProfile(patch) { ok(await db.from("profiles").update(patch).eq("id", await uid())); },
    async saveSubscription() { /* écrit par /api/checkout avec la clé serveur */ },
    async put(c, rows) { const user_id = await uid(); ok(await db.from(c).upsert(rows.map((r) => ({ ...toRow(r), user_id })), { onConflict: "user_id,id" })); },
    async remove(c, ids) { ok(await db.from(c).delete().eq("user_id", await uid()).in("id", ids)); },
  };
  return b;
}

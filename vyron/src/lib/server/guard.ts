import "server-only";
import { createClient } from "@supabase/supabase-js";

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseEnabled = Boolean(URL_ && ANON);

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

/** Client administrateur : réservé au serveur, il contourne les règles de sécurité de la base. */
export function adminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!URL_ || !key) throw new HttpError(500, "SUPABASE_SERVICE_ROLE_KEY manque dans la configuration du serveur.");
  return createClient(URL_, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

/** Identifie l'utilisateur par son jeton Supabase. Sans Supabase, renvoie null (démo locale). */
export async function getUser(req: Request) {
  if (!supabaseEnabled) return null;
  const token = req.headers.get("authorization")?.replace(/^Bearer /i, "");
  if (!token) throw new HttpError(401, "Connecte-toi pour utiliser cet outil.");
  const db = createClient(URL_!, ANON!, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, "Ta session a expiré. Reconnecte-toi.");
  return { user: data.user, db };
}

const hits = new Map<string, number[]>();
/** Limite simple par instance de serveur. Pour plusieurs instances, remplacer par un compteur partagé. */
export function rateLimit(key: string, max = 20, windowMs = 60_000) {
  const now = Date.now();
  if (hits.size > 5000) for (const [k, v] of hits) if (now - (v.at(-1) ?? 0) > windowMs) hits.delete(k);
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) throw new HttpError(429, "Trop de demandes à la suite. Attends une minute.");
  hits.set(key, [...recent, now]);
}

/** Accès aux outils IA : session valide + abonnement en cours (si Supabase est actif) + limite de débit. */
export async function requireAiAccess(req: Request) {
  const who = await getUser(req);
  rateLimit(who?.user.id ?? req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "local");
  if (who) {
    const { data } = await who.db.from("subscriptions").select("ends_at").eq("user_id", who.user.id).maybeSingle();
    if (!data || new Date(data.ends_at) < new Date()) throw new HttpError(402, "Ton abonnement n'est plus actif.");
  }
}

export function errorResponse(e: unknown) {
  if (e instanceof Error && "status" in e && typeof e.status === "number") return Response.json({ error: e.message }, { status: e.status });
  console.error(e);
  return Response.json({ error: "Une erreur est survenue. Réessaie." }, { status: 500 });
}

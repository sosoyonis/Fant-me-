import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { z } from "zod";
import { DIFFICULTIES, LABELS } from "@/lib/labels";
import type { Answers } from "@/lib/types";

export const AI_MODEL = process.env.VYRON_AI_MODEL || "claude-opus-5-6";
type Effort = "low" | "medium" | "high";
const EFFORT: Effort = (["low", "medium", "high"] as const).find((e) => e === process.env.VYRON_AI_EFFORT) ?? "low";

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);
let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

const FALLBACK = { betas: ["server-side-fallback-2026-07-01" as const], fallbacks: "default" as const };

export class AiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function toAiError(e: unknown): AiError {
  if (e instanceof AiError) return e;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) return new AiError(502, "La clé API de l'IA est refusée. Vérifie ANTHROPIC_API_KEY.");
  if (e instanceof Anthropic.RateLimitError) return new AiError(429, "L'IA reçoit trop de demandes. Réessaie dans une minute.");
  if (e instanceof Anthropic.APIConnectionError) return new AiError(504, "L'IA ne répond pas. Vérifie la connexion et réessaie.");
  if (e instanceof Anthropic.APIError) return new AiError(502, "L'IA n'a pas pu répondre. Réessaie dans un instant.");
  return new AiError(502, "La réponse de l'IA est inutilisable. Relance la génération.");
}

export const SYSTEM = `Tu es l'assistant de VYRON, une application qui aide des créateurs francophones à faire des vidéos TikTok sur GTA VI.

Contexte : GTA VI est sorti le 19 novembre 2026 sur PS5 et Xbox Series X|S. Il se déroule dans l'État de Leonida (Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, Mount Kalaga), avec Jason et Lucia. Aucune version PC n'a été annoncée à ta connaissance.

Ton travail : idées, scripts, hooks, montage, séries, stratégie, lecture des statistiques que la personne te donne.

Règles :
- Tu n'as pas accès à TikTok ni au web. Tu ne connais pas les tendances du moment : dis-le si on te les demande, puis propose des formats durables.
- N'invente ni mécanique, ni secret, ni date du jeu. Quand tu n'es pas sûr, présente l'élément comme une chose à vérifier en jeu.
- Ne promets jamais de vues ou de revenus. Les chiffres du profil sont des souhaits, pas des prévisions.
- Rappelle, seulement si c'est utile, qu'une vidéo de fiction ou une rumeur doit être présentée comme telle.
- Réponds en français simple, en tutoyant, avec des phrases courtes. Va droit au but. Donne du concret que l'on peut tourner aujourd'hui.`;

export function profileBlock(a: Answers | null | undefined, name?: string) {
  if (!a) return "Profil : non renseigné.";
  return `Profil du créateur${name ? ` (${name})` : ""} :
- Niveau : ${LABELS.level[a.level]}
- Temps par jour : ${LABELS.time[a.time]}
- Matériel : ${LABELS.gear[a.gear]}
- Univers : ${LABELS.style[a.style]}
- Motivation : ${LABELS.why[a.why]}
- Revenus envisagés : ${LABELS.money[a.money]}
- Souhaits : ${a.followers} abonnés, ${a.views} vues, ${a.revenue} € (délai : ${LABELS.delay[a.delay]})`;
}
export const difficultyList = Object.entries(DIFFICULTIES).map(([k, v]) => `${k} = ${v}`).join(", ");

export async function generateObject<T extends z.ZodType>(schema: T, prompt: string): Promise<z.infer<T>> {
  const res = await getClient().beta.messages.parse({
    model: AI_MODEL, max_tokens: 16000, system: SYSTEM,
    output_config: { effort: EFFORT, format: zodOutputFormat(schema) },
    messages: [{ role: "user", content: prompt }],
    ...FALLBACK,
  });
  if (res.stop_reason === "refusal") throw new AiError(422, "L'IA a refusé cette demande. Reformule-la autrement.");
  if (res.stop_reason !== "end_turn" || !res.parsed_output) throw new AiError(502, "La réponse de l'IA est incomplète. Relance la génération.");
  return res.parsed_output as z.infer<T>;
}

export function streamChat(messages: { role: "user" | "assistant"; content: string }[], context: string, signal: AbortSignal) {
  return getClient().beta.messages.stream({
    model: AI_MODEL, max_tokens: 16000,
    system: [{ type: "text", text: SYSTEM }, { type: "text", text: context }],
    output_config: { effort: EFFORT },
    messages, ...FALLBACK,
  }, { signal });
}

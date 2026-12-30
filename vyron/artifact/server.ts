import { z } from "zod";
import { queryIdeas } from "@/data/ideas/engine";
import { SUGGESTED_TRENDS } from "@/data/trends";
import { analyze } from "@/lib/analysis";
import { offlineReply } from "@/lib/offline-assistant";
import { buildSubscription } from "@/lib/payments";
import { chatContext, ideasPrompt, scriptPrompt, SYSTEM } from "@/lib/prompts";
import { AiIdeaSchema, ScriptContentSchema } from "@/lib/schemas";
import { templateScript } from "@/lib/script-template";
import type { Idea } from "@/lib/types";
import { aiOff, aiOn, sample } from "./use-status";

/** Joue le rôle des routes /api dans la page : mêmes adresses, mêmes réponses. */
const OFF = ["not_granted", "sampling_disabled", "not_declared", "capability_disabled", "capability_removed"];
const TEXT: Record<string, string> = {
  rate_limited: "Claude reçoit trop de demandes, ou tu as atteint la limite de ton compte. Réessaie plus tard.",
  session_expired: "Ta session Claude a expiré. Reconnecte-toi, puis réessaie.",
  refused: "L'IA a refusé cette demande. Reformule-la autrement.",
  invalid_json: "La réponse de l'IA est inutilisable. Relance la génération.",
};
const codeOf = (e: unknown) => String((e as { code?: string })?.code ?? "");
const fail = (error: string, status = 502) => Response.json({ error }, { status });
const failFrom = (e: unknown) => fail(TEXT[codeOf(e)] ?? "L'IA n'a pas pu répondre. Réessaie dans un instant.");
const claude = async () => { const s = await sample; return s && aiOn() ? s : null; };
async function generate<T extends z.ZodType>(schema: T, prompt: string): Promise<z.infer<T> | null> {
  const s = await claude();
  if (!s) return null;
  try {
    const raw = await s.json(`${SYSTEM}\n\n${prompt}\n\nRéponds uniquement avec un objet JSON conforme à ce schéma :\n${JSON.stringify(z.toJSONSchema(schema))}`, { cache: false });
    const r = schema.safeParse(raw);
    if (!r.success) throw { code: "invalid_json" };
    return r.data;
  } catch (e) { if (OFF.includes(codeOf(e))) { aiOff(); return null; } throw e; }
}

/* eslint-disable @typescript-eslint/no-explicit-any */
const routes: Record<string, (b: any, q: URLSearchParams, signal?: AbortSignal | null) => Response | Promise<Response>> = {
  "/api/ideas": (_, p) => { const n = (k: string) => Number(p.get(k)) || undefined; return Response.json(queryIdeas({ q: p.get("q") ?? undefined, category: p.get("category") || undefined, goal: p.get("goal") || undefined, difficulty: n("difficulty"), maxDuration: n("maxDuration"), page: n("page"), perPage: n("perPage"), ids: p.has("ids") ? p.get("ids")!.split(",") : undefined })); },
  "/api/trends": () => Response.json({ live: false, provider: "Suggestions VYRON", updatedAt: null, items: SUGGESTED_TRENDS }),
  "/api/checkout": (b) => Response.json({ subscription: buildSubscription(b.plan, "simulation") }),
  async "/api/ai/ideas"(b) {
    try {
      const r = await generate(z.object({ ideas: z.array(AiIdeaSchema) }), ideasPrompt(b));
      if (!r) return fail("L'accès à Claude n'est pas autorisé sur cette page. Les idées de la bibliothèque restent disponibles.", 503);
      return Response.json({ ideas: r.ideas.slice(0, 4).map((i): Idea => ({ ...i, duration: Math.max(1, Math.round(i.duration)), id: `ia-${crypto.randomUUID()}`, category: b.category, source: "ia" })) });
    } catch (e) { return failFrom(e); }
  },
  async "/api/ai/script"(b) {
    try {
      const content = await generate(ScriptContentSchema, scriptPrompt(b));
      return Response.json(content ? { source: "ia", content } : { source: "modele", content: templateScript(b.idea, b.params) });
    } catch (e) { return failFrom(e); }
  },
  async "/api/ai/chat"(b, _, signal) {
    const text = (body: BodyInit, source: string) => new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Vyron-Source": source } });
    const offline = () => {
      const cats = b.answers ? analyze(b.answers).categories : (["gameplay", "drole", "theorie"] as const);
      const ideas = cats.map((category) => { const q = { category, perPage: 1 }; return queryIdeas({ ...q, page: 1 + Math.floor(Math.random() * queryIdeas(q).total) }).items[0]; });
      return text(offlineReply(b.messages.at(-1).content, b.answers, b.posts, ideas), "modele");
    };
    const s = await claude();
    if (!s) return offline();
    const enc = new TextEncoder(), turns = b.messages.slice(b.messages.findIndex((m: { role: string }) => m.role === "user"));
    return new Promise<Response>((resolve) => {
      let out: ReadableStreamDefaultController<Uint8Array> | null = null;
      s([{ role: "user", content: `${SYSTEM}\n\n${chatContext(b)}` }, ...turns], {
        cache: false, signal: signal ?? undefined,
        onText({ delta }) { if (!out) resolve(text(new ReadableStream<Uint8Array>({ start(c) { out = c; } }), "ia")); out!.enqueue(enc.encode(delta)); },
      }).then((r) => { if (r.truncated) out?.enqueue(enc.encode("\n\n(Réponse coupée : demande-moi la suite.)")); out?.close(); }, (e) => {
        if (out) return out.error(e);
        if (OFF.includes(codeOf(e))) { aiOff(); return resolve(offline()); }
        resolve(failFrom(e));
      });
    });
  },
};

const real = window.fetch.bind(window);
window.fetch = async (input, init) => {
  const [path, query = ""] = String(input instanceof Request ? input.url : input).split("?"), route = routes[path];
  if (!route) return real(input, init);
  try { return await route(init?.body ? JSON.parse(String(init.body)) : null, new URLSearchParams(query), init?.signal); } catch (e) { console.error(e); return fail("Quelque chose n'a pas marché. Réessaie.", 500); }
};

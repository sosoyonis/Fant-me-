import { z } from "zod";
import { queryIdeas } from "@/data/ideas/engine";
import { analyze } from "@/lib/analysis";
import { offlineReply } from "@/lib/offline-assistant";
import { AnswersSchema, CategorySchema } from "@/lib/schemas";
import { aiEnabled, profileBlock, streamChat, toAiError } from "@/lib/server/ai";
import { errorResponse, HttpError, requireAiAccess } from "@/lib/server/guard";
import type { Post } from "@/lib/types";

const n = z.number().nullable();
const Body = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(20_000) })).min(1).max(60),
  answers: AnswersSchema.nullable(), name: z.string().max(80),
  posts: z.array(z.object({ title: z.string().max(300), date: z.string().max(10), category: CategorySchema, published: z.boolean(), views: n, likes: n, comments: n, shares: n, followers: n })).max(60),
});

export async function POST(req: Request) {
  try {
    await requireAiAccess(req);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success || body.data.messages.at(-1)!.role !== "user") throw new HttpError(400, "Message illisible. Recharge la page et réessaie.");
    const { messages, answers, name, posts } = body.data;

    if (!aiEnabled()) {
      const cats = answers ? analyze(answers).categories : (["gameplay", "drole", "theorie"] as const);
      const ideas = cats.map((c) => { const total = queryIdeas({ category: c, perPage: 1 }).total; return queryIdeas({ category: c, perPage: 1, page: 1 + Math.floor(Math.random() * total) }).items[0]; });
      return new Response(offlineReply(messages.at(-1)!.content, answers, posts as Post[], ideas), { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Vyron-Source": "modele" } });
    }

    const stats = posts.length ? `Vidéos enregistrées par le créateur (chiffres saisis à la main) : ${JSON.stringify(posts)}` : "Le créateur n'a encore enregistré aucune vidéo.";
    const first = messages.findIndex((m) => m.role === "user");
    const stream = streamChat(messages.slice(first), `${profileBlock(answers, name)}\n\n${stats}`, req.signal);
    const events = stream[Symbol.asyncIterator]();
    // On attend le premier événement pour pouvoir renvoyer un vrai code d'erreur si l'API refuse la requête.
    const head = await events.next().catch((e) => { throw toAiError(e); });
    const enc = new TextEncoder();
    const out = new ReadableStream<Uint8Array>({
      async start(c) {
        let sent = false;
        try {
          for (let ev = head; !ev.done; ev = await events.next()) {
            const v = ev.value;
            if (v.type === "content_block_delta" && v.delta.type === "text_delta") { c.enqueue(enc.encode(v.delta.text)); sent = true; }
            if (v.type === "message_delta" && v.delta.stop_reason === "refusal") c.enqueue(enc.encode(`${sent ? "\n\n" : ""}Je ne peux pas répondre à cette demande. Essaie de la reformuler.`));
          }
          c.close();
        } catch (e) { if (!req.signal.aborted) c.error(toAiError(e)); }
      },
      cancel() { stream.abort(); },
    });
    return new Response(out, { headers: { "Content-Type": "text/plain; charset=utf-8", "X-Vyron-Source": "ia", "Cache-Control": "no-store" } });
  } catch (e) { return errorResponse(e); }
}

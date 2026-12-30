import { z } from "zod";
import { ideasPrompt } from "@/lib/prompts";
import { aiEnabled, generateObject, toAiError } from "@/lib/server/ai";
import { errorResponse, HttpError, requireAiAccess } from "@/lib/server/guard";
import { AiIdeaSchema, AnswersSchema, CategorySchema } from "@/lib/schemas";
import type { Idea } from "@/lib/types";

const Body = z.object({ category: CategorySchema, brief: z.string().max(500), avoid: z.array(z.string().max(300)).max(40), answers: AnswersSchema.nullable() });

export async function POST(req: Request) {
  try {
    await requireAiAccess(req);
    if (!aiEnabled()) throw new HttpError(503, "Aucune IA n'est configurée. Ajoute ANTHROPIC_API_KEY pour créer des idées inédites.");
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new HttpError(400, "La demande est incomplète.");
    const { category } = body.data;
    const { ideas } = await generateObject(z.object({ ideas: z.array(AiIdeaSchema) }), ideasPrompt(body.data))
      .catch((e) => { throw toAiError(e); });
    return Response.json({ ideas: ideas.slice(0, 4).map((i): Idea => ({ ...i, duration: Math.max(1, Math.round(i.duration)), id: `ia-${crypto.randomUUID()}`, category, source: "ia" })) });
  } catch (e) { return errorResponse(e); }
}

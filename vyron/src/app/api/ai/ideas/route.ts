import { z } from "zod";
import { aiEnabled, difficultyList, generateObject, profileBlock, toAiError } from "@/lib/server/ai";
import { errorResponse, HttpError, requireAiAccess } from "@/lib/server/guard";
import { AiIdeaSchema, AnswersSchema, CategorySchema } from "@/lib/schemas";
import { CATEGORIES } from "@/lib/labels";
import type { Idea } from "@/lib/types";

const Body = z.object({ category: CategorySchema, brief: z.string().max(500), avoid: z.array(z.string().max(300)).max(40), answers: AnswersSchema.nullable() });

export async function POST(req: Request) {
  try {
    await requireAiAccess(req);
    if (!aiEnabled()) throw new HttpError(503, "Aucune IA n'est configurée. Ajoute ANTHROPIC_API_KEY pour créer des idées inédites.");
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new HttpError(400, "La demande est incomplète.");
    const { category, brief, avoid, answers } = body.data;
    const { ideas } = await generateObject(z.object({ ideas: z.array(AiIdeaSchema) }), `${profileBlock(answers)}

Propose exactement 4 idées de vidéos TikTok originales, catégorie « ${CATEGORIES[category]} ».
${brief ? `Envie du créateur : <envie>${brief}</envie>` : ""}
${avoid.length ? `Déjà vues, à ne pas refaire : <vues>${JSON.stringify(avoid)}</vues>` : ""}

Chaque idée : un hook de moins de 3 secondes, 3 à 5 étapes de déroulement, un conseil de montage, un texte à l'écran de six mots au maximum, une description, 4 à 6 hashtags avec #, une durée en secondes (5 à 90), une difficulté (${difficultyList}). Les quatre idées doivent être très différentes entre elles.`)
      .catch((e) => { throw toAiError(e); });
    return Response.json({ ideas: ideas.slice(0, 4).map((i): Idea => ({ ...i, duration: Math.max(1, Math.round(i.duration)), id: `ia-${crypto.randomUUID()}`, category, source: "ia" })) });
  } catch (e) { return errorResponse(e); }
}

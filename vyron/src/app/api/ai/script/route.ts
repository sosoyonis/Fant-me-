import { z } from "zod";
import { aiEnabled, generateObject, profileBlock, toAiError } from "@/lib/server/ai";
import { errorResponse, HttpError, requireAiAccess } from "@/lib/server/guard";
import { AnswersSchema, IdeaSeedSchema, ScriptContentSchema, ScriptParamsSchema } from "@/lib/schemas";
import { templateScript } from "@/lib/script-template";

const Body = z.object({ idea: IdeaSeedSchema, params: ScriptParamsSchema, answers: AnswersSchema.nullable() });

export async function POST(req: Request) {
  try {
    await requireAiAccess(req);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new HttpError(400, "La demande est incomplète. Vérifie l'idée et les réglages.");
    const { idea, params: p, answers } = body.data;
    if (!aiEnabled()) return Response.json({ source: "modele", content: templateScript(idea, p) });
    const content = await generateObject(ScriptContentSchema, `${profileBlock(answers)}

Transforme cette idée en script TikTok complet et prêt à tourner.
<idee>${JSON.stringify(idea)}</idee>
Réglages : type ${p.type} ; durée totale ${p.duration} secondes ; ton ${p.tone} ; style ${p.style} ; objectif ${p.goal} ; type de hook ${p.hookType}.

Consignes : les scènes couvrent toute la durée, minutage au format « 0:00 – 0:03 ». Le hook tient en 3 secondes. "voiceover" reprend toute la voix off, une phrase par ligne, et reste vide si le type n'en utilise pas. "onScreen" : six mots au maximum. "editing" : 3 à 5 conseils précis. "hashtags" : 4 à 6, avec #.`)
      .catch((e) => { throw toAiError(e); });
    return Response.json({ source: "ia", content });
  } catch (e) { return errorResponse(e); }
}

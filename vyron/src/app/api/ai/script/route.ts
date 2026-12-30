import { z } from "zod";
import { scriptPrompt } from "@/lib/prompts";
import { aiEnabled, generateObject, toAiError } from "@/lib/server/ai";
import { errorResponse, HttpError, requireAiAccess } from "@/lib/server/guard";
import { AnswersSchema, IdeaSeedSchema, ScriptContentSchema, ScriptParamsSchema } from "@/lib/schemas";
import { templateScript } from "@/lib/script-template";

const Body = z.object({ idea: IdeaSeedSchema, params: ScriptParamsSchema, answers: AnswersSchema.nullable() });

export async function POST(req: Request) {
  try {
    await requireAiAccess(req);
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new HttpError(400, "La demande est incomplète. Vérifie l'idée et les réglages.");
    const { idea, params: p } = body.data;
    if (!aiEnabled()) return Response.json({ source: "modele", content: templateScript(idea, p) });
    const content = await generateObject(ScriptContentSchema, scriptPrompt(body.data))
      .catch((e) => { throw toAiError(e); });
    return Response.json({ source: "ia", content });
  } catch (e) { return errorResponse(e); }
}

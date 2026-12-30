import { z } from "zod";

export const AnswersSchema = z.object({
  revenue: z.number().min(0).max(10_000), delay: z.enum(["30j", "3m", "6m", "12m", "long"]), views: z.number().min(1000).max(10_000_000), followers: z.number().min(100).max(1_000_000),
  level: z.enum(["zero", "debut", "actif", "audience"]), time: z.enum(["15", "30", "60", "120", "121"]), gear: z.enum(["phone", "pc", "console", "multi"]),
  style: z.enum(["clips", "gameplay", "drole", "theories", "histoires", "cinematiques", "actus", "comparaisons", "challenges", "multi"]),
  money: z.enum(["tiktok", "partenariats", "affiliation", "marque", "multi"]), why: z.enum(["compte", "activite", "communaute", "pro"]),
});
export const CategorySchema = z.enum(["cinematique", "gameplay", "drole", "theorie", "secret", "challenge", "comparaison", "histoire", "scenario", "short", "serie", "educatif", "actualite", "communaute", "classement"]);
export const GoalSchema = z.enum(["vues", "abonnes", "commentaires", "partages", "retention", "communaute"]);

export const ScriptParamsSchema = z.object({ type: z.string().max(60), duration: z.number().min(5).max(180), tone: z.string().max(60), style: z.string().max(60), goal: z.string().max(60), hookType: z.string().max(60) });
export const ScriptContentSchema = z.object({
  title: z.string(), hook: z.string(), voiceover: z.string(),
  scenes: z.array(z.object({ time: z.string(), visual: z.string(), voice: z.string(), onScreen: z.string() })),
  editing: z.array(z.string()), caption: z.string(), hashtags: z.array(z.string()),
});
export const AiIdeaSchema = z.object({
  title: z.string(), concept: z.string(), hook: z.string(), steps: z.array(z.string()), editing: z.string(), overlay: z.string(), caption: z.string(),
  duration: z.number(), difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]), goal: GoalSchema, hashtags: z.array(z.string()),
});
const t = z.string().max(1200);
export const IdeaSeedSchema = z.object({ title: t.min(1), concept: t, hook: t, steps: z.array(t).min(1).max(8), editing: t, overlay: t, caption: t, hashtags: z.array(z.string().max(60)).max(12) });

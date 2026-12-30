import { z } from "zod";
import { SUGGESTED_TRENDS, type Trend } from "@/data/trends";

export type TrendsResult = { live: boolean; provider: string; updatedAt: string | null; items: Trend[]; warning?: string };

const CATS = ["cinematique", "gameplay", "drole", "theorie", "secret", "challenge", "comparaison", "histoire", "scenario", "short", "serie", "educatif", "actualite", "communaute", "classement"] as const;
/** Format attendu d'une source externe (TRENDS_FEED_URL). */
export const FeedSchema = z.object({
  provider: z.string().min(1).max(80),
  updatedAt: z.string().min(1),
  items: z.array(z.object({
    id: z.string(), kind: z.enum(["format", "hook", "montage", "concept"]), title: z.string().max(200), why: z.string().max(500), how: z.string().max(500),
    category: z.enum(CATS), source: z.string().max(100).optional(), url: z.url({ protocol: /^https?$/ }).optional(),
  })).min(1).max(100),
});

const suggestions = (warning?: string): TrendsResult => ({ live: false, provider: "Suggestions VYRON", updatedAt: null, items: SUGGESTED_TRENDS, warning });

export async function getTrends(): Promise<TrendsResult> {
  const url = process.env.TRENDS_FEED_URL;
  if (!url) return suggestions();
  try {
    const res = await fetch(url, {
      headers: process.env.TRENDS_FEED_TOKEN ? { Authorization: `Bearer ${process.env.TRENDS_FEED_TOKEN}` } : {},
      signal: AbortSignal.timeout(8000), next: { revalidate: 900 },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return { live: true, ...FeedSchema.parse(await res.json()) };
  } catch (e) {
    console.error("[tendances] source externe indisponible :", e instanceof Error ? e.message : e);
    return suggestions("La source externe ne répond pas. Voici nos suggestions en attendant.");
  }
}

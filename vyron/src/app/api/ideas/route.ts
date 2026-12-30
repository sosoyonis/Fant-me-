import { queryIdeas } from "@/data/ideas/engine";

export function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const n = (k: string) => Number(p.get(k)) || undefined;
  return Response.json(queryIdeas({
    q: p.get("q")?.slice(0, 100), category: p.get("category") || undefined, goal: p.get("goal") || undefined,
    difficulty: n("difficulty"), maxDuration: n("maxDuration"), page: n("page"), perPage: n("perPage"),
    ids: p.has("ids") ? p.get("ids")!.split(",").slice(0, 1000) : undefined,
  }), { headers: { "Cache-Control": "public, max-age=300" } });
}

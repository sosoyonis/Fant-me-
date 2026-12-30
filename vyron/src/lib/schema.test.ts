import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { toRow } from "./backend/rows";
import { buildSampleData } from "./sample-data";
import { allIdeas } from "@/data/ideas/engine";

const sql = readFileSync("supabase/migrations/0001_init.sql", "utf8");
const table = (n: string) => sql.match(new RegExp(`create table public\\.${n} \\(([\\s\\S]*?)\\n\\);`))![1];
test("chaque champ envoyé à Supabase existe dans la table", () => {
  const s = buildSampleData();
  const rows: Record<string, object> = {
    favorites: s.favorites[0], scripts: s.scripts[0], posts: s.posts[0], completions: s.completions[0], xp: s.xp[0], ideas: allIdeas()[0], subscriptions: s.subscription!,
    messages: { id: "", role: "user", content: "", source: null, createdAt: "" }, profiles: { id: "", email: "", name: "", answers: null, createdAt: "" },
  };
  for (const [t, r] of Object.entries(rows)) for (const col of Object.keys(toRow(r))) expect(table(t), `${t}.${col}`).toMatch(new RegExp(`\\b${col} (text|jsonb|integer|smallint|bigint|boolean|date|timestamptz|uuid)`));
});

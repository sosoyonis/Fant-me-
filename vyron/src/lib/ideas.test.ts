import { expect, test } from "vitest";
import { allIdeas, queryIdeas } from "@/data/ideas/engine";

const ideas = allIdeas();
test("au moins 5 000 idées, 15 catégories, champs complets", () => {
  expect(ideas.length).toBeGreaterThanOrEqual(5000);
  expect(new Set(ideas.map((i) => i.category)).size).toBe(15);
  for (const i of ideas) {
    expect(i.steps.length).toBeGreaterThanOrEqual(3);
    for (const v of [i.title, i.concept, i.hook, i.editing, i.overlay, i.caption]) expect(v.length).toBeGreaterThan(0);
    expect(JSON.stringify(i)).not.toMatch(/\{[a-zA-Z]{1,2}\}|undefined/);
  }
});
test("aucun doublon de titre, de concept ou d'identifiant", () => {
  for (const k of ["id", "title", "concept"] as const) expect(new Set(ideas.map((i) => i[k])).size).toBe(ideas.length);
});
test("contractions françaises correctes", () => {
  for (const i of ideas) {
    // « de le suivre » (pronom + infinitif) reste correct : on ne vérifie « de le / à le » que dans les titres.
    expect(i.title).not.toMatch(/(^|\s)(de|à) (le|les)\s/i);
    expect(`${i.concept} ${i.steps.join(" ")}`).not.toMatch(/(^|\s)(de|que) une? |jusqu'à les? |liée? à les? /i);
  }
});
test("recherche insensible aux accents, filtres et pagination", () => {
  const r = queryIdeas({ q: "hydroglisseur", perPage: 10 });
  expect(r.total).toBeGreaterThan(10);
  expect(r.items).toHaveLength(10);
  expect(queryIdeas({ q: "fete foraine" }).total).toBeGreaterThan(0);
  expect(queryIdeas({ category: "theorie", difficulty: 3 }).items.every((i) => i.category === "theorie" && i.difficulty === 3)).toBe(true);
  expect(queryIdeas({ page: 9999 }).page).toBe(queryIdeas({}).pages);
});

test("la recherche accepte le pluriel et propose des résultats proches", () => {
  const near = queryIdeas({ q: "course poursuite" });
  expect(near.approx).toBe(true);
  expect(near.total).toBeGreaterThan(0);
  expect(queryIdeas({ q: "secrets" }).total).toBeGreaterThan(0);
  expect(queryIdeas({ q: "zzzz qqqq" }).total).toBe(0);
});

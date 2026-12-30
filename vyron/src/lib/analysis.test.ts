import { expect, test } from "vitest";
import { analyze } from "./analysis";
import { LABELS } from "./labels";
import type { Answers } from "./types";
import { PLANS, discount } from "@/config/app";

const base: Answers = { revenue: 1000, delay: "6m", views: 100000, followers: 10000, level: "zero", time: "60", gear: "phone", style: "theories", money: "multi", why: "communaute" };

test("score entre 0 et 100 pour toutes les combinaisons de choix", () => {
  for (const level of Object.keys(LABELS.level)) for (const time of Object.keys(LABELS.time)) for (const style of Object.keys(LABELS.style)) for (const gear of Object.keys(LABELS.gear)) {
    const a = { ...base, level, time, style, gear } as Answers;
    const r = analyze(a);
    expect(r.score).toBeGreaterThan(0);
    expect(r.score).toBeLessThanOrEqual(100);
    expect(r.categories).toHaveLength(3);
  }
});
test("scénarios ordonnés, aucun revenu avant le seuil d'audience", () => {
  const [p, i, a] = analyze(base).scenarios;
  expect(p.followers[12]).toBeLessThan(i.followers[12]);
  expect(i.followers[12]).toBeLessThan(a.followers[12]);
  expect(p.revenue[1]).toBe(0);
});
test("un objectif irréaliste baisse le score et est signalé", () => {
  const wild = analyze({ ...base, revenue: 10000, views: 10_000_000, followers: 1_000_000, delay: "30j" });
  expect(wild.score).toBeLessThan(analyze(base).score);
  expect(wild.reality).toContain("n'atteint pas");
});
test("l'offre annuelle a la plus forte réduction", () => {
  expect(PLANS.map(discount)).toEqual([0, 21, 43]);
});

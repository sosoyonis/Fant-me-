import { expect, test } from "vitest";
import { MISSIONS, CHAPTERS } from "@/data/missions";
import { emptyData } from "./backend";
import { buildSubscription, isActive } from "./payments";
import { BADGES, levelOf, questsOf, xpFor } from "./progress";
import { buildSampleData } from "./sample-data";
import { templateScript, SCRIPT_OPTIONS } from "./script-template";
import { allIdeas } from "@/data/ideas/engine";

test("28 missions réparties en 4 chapitres", () => { expect(MISSIONS).toHaveLength(28); expect(CHAPTERS.at(-1)!.days[1]).toBe(28); });
test("niveaux", () => { expect(levelOf(0).level).toBe(1); expect(levelOf(149).level).toBe(1); expect(levelOf(150).level).toBe(2); expect(xpFor(3)).toBe(450); expect(levelOf(1e6).name).toBe("Légende de Leonida"); });
test("trois quêtes différentes chaque jour", () => { for (let i = 1; i < 366; i++) expect(new Set(questsOf(new Date(2027, 0, i).toISOString().slice(0, 10)).map((q) => q.id)).size).toBe(3); });
test("fin d'abonnement, y compris en fin de mois", () => {
  expect(buildSubscription("monthly", "simulation", new Date("2027-01-31T10:00:00Z")).endsAt).toBe("2027-02-28T10:00:00.000Z");
  expect(buildSubscription("yearly", "simulation", new Date("2026-12-30T10:00:00Z")).endsAt.slice(0, 10)).toBe("2027-12-30");
  expect(isActive(null)).toBe(false);
});
test("le compte d'exemple référence de vraies idées et gagne des badges", () => {
  const s = buildSampleData(), ids = new Set(allIdeas().map((i) => i.id));
  for (const f of s.favorites) expect(ids.has(f.id)).toBe(true);
  const d = { ...emptyData({ id: "x", email: "", name: "", answers: s.answers, createdAt: "" }), ...s };
  expect(BADGES.filter((b) => b.earned(d)).map((b) => b.id)).toContain("chapitre-1");
});
test("le modèle de script couvre toute la durée, pour chaque réglage", () => {
  const idea = allIdeas()[0];
  for (const type of SCRIPT_OPTIONS.type) for (const duration of SCRIPT_OPTIONS.duration) for (const tone of SCRIPT_OPTIONS.tone) for (const hookType of SCRIPT_OPTIONS.hookType) {
    const c = templateScript(idea, { type, duration, tone, hookType, style: SCRIPT_OPTIONS.style[0], goal: SCRIPT_OPTIONS.goal[0] });
    const end = c.scenes.at(-1)!.time.split("– ")[1], [m, s] = end.split(":").map(Number);
    expect(m * 60 + s).toBe(duration);
    expect(JSON.stringify(c)).not.toContain("undefined");
    expect(Boolean(c.voiceover)).toBe(type === "Voix off" || type === "Face caméra");
  }
});

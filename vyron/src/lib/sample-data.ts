import { addDays, isoDay } from "./dates";
import { buildSubscription } from "./payments";
import { templateScript } from "./script-template";
import type { Answers, Post, Script, ScriptParams, UserData } from "./types";

/** Compte d'exemple « Alex ». Toutes ces données sont FICTIVES. */
export function buildSampleData(): Pick<UserData, "subscription" | "favorites" | "scripts" | "posts" | "completions" | "xp"> & { answers: Answers } {
  const now = new Date(), at = (n: number) => addDays(now, n).toISOString();
  const params: ScriptParams = { type: "Voix off", duration: 45, tone: "Mystérieux", style: "Cinématique", goal: "Faire réagir", hookType: "Celui de l'idée" };
  const idea = {
    title: "Le plan que personne n'a mis en pause : les faux réseaux sociaux du jeu", concept: "", hook: "Mets pause à la troisième seconde.",
    steps: ["Séquence à vitesse normale", "Image arrêtée", "Agrandissement des comptes qui se répondent entre eux", "Deux explications possibles"],
    editing: "Arrêt sur image propre, loupe animée, son coupé pendant la pause.", overlay: "PAUSE", caption: "Tu l'avais vu avant que je le montre ?", hashtags: ["#gta6", "#gtavi", "#theorie", "#mystere"],
  };
  const script: Script = { id: "demo-script", ideaId: null, params, content: templateScript(idea, params), source: "modele", createdAt: at(-3), updatedAt: at(-3) };
  const post = (n: number, title: string, category: Post["category"], r?: [number, number, number, number, number]): Post => ({
    id: `demo-post-${n}`, title, category, date: isoDay(addDays(now, n)), time: "18:30", scriptId: null, notes: "", published: Boolean(r),
    views: r?.[0] ?? null, likes: r?.[1] ?? null, comments: r?.[2] ?? null, shares: r?.[3] ?? null, followers: r?.[4] ?? null,
  });
  return {
    answers: { revenue: 800, delay: "6m", views: 250_000, followers: 12_000, level: "debut", time: "60", gear: "multi", style: "theories", money: "multi", why: "communaute" },
    subscription: buildSubscription("quarterly", "simulation", addDays(now, -12)),
    favorites: ["theorie-1-4", "secret-4-9", "cinematique-7-6", "actualite-3-27", "theorie-5-2"].map((id, i) => ({ id, createdAt: at(-i - 1) })),
    scripts: [script],
    posts: [
      post(-20, "J'ai cherché pendant des heures : les fonds marins", "secret", [640, 41, 9, 3, 6]), post(-17, "Trois indices sur le passé de Lucia", "theorie", [1180, 96, 31, 12, 14]),
      post(-13, "Vrai secret ou fausse rumeur ? Port Gellhorn", "secret", [920, 70, 22, 8, 9]), post(-10, "Deux camps s'affrontent sur la fin de l'histoire", "theorie", [2740, 251, 118, 40, 38]),
      post(-6, "Info ou intox : les animaux introuvables", "actualite", [1510, 122, 47, 15, 17]), post(-2, "Et si on se trompait tous sur Jason ?", "theorie", [3890, 402, 163, 71, 55]),
      { ...post(1, idea.title, "theorie"), scriptId: script.id }, post(3, "Le tribunal des théories, épisode 1", "serie"), post(6, "Le point de la semaine", "actualite"),
    ],
    completions: [1, 2, 3, 4, 5, 6, 7, 8].map((day) => ({ id: `day-${day}`, day, checked: [0, 1, 2, 3], completedAt: at(day - 10) })),
    xp: [1, 2, 3, 4, 5, 6, 7, 8].map((day) => ({ id: `mission:${day}`, amount: day === 7 ? 120 : 60, label: `Mission du jour ${day}`, createdAt: at(day - 10) })),
  };
}

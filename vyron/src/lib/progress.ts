import { CHAPTERS, MISSIONS } from "@/data/missions";
import { isoDay } from "./dates";
import type { UserData } from "./types";

export const LEVEL_NAMES = ["Passager", "Conducteur", "Pilote", "Cascadeur", "Réalisateur", "Showrunner", "Légende de Leonida"];
export const xpFor = (level: number) => 75 * level * (level - 1);
export function levelOf(xp: number) {
  let level = 1;
  while (xp >= xpFor(level + 1)) level++;
  const from = xpFor(level), to = xpFor(level + 1);
  return { level, name: LEVEL_NAMES[Math.min(level, LEVEL_NAMES.length) - 1], from, to, ratio: (xp - from) / (to - from) };
}
export const totalXp = (d: UserData) => d.xp.reduce((s, x) => s + x.amount, 0);
export const isDone = (d: UserData, day: number) => d.completions.some((c) => c.day === day && c.completedAt);
export const doneCount = (d: UserData) => MISSIONS.filter((m) => isDone(d, m.day)).length;
export const nextMission = (d: UserData) => MISSIONS.find((m) => !isDone(d, m.day)) ?? null;

export type Badge = { id: string; name: string; how: string; earned: (d: UserData) => boolean };
export const BADGES: Badge[] = [
  { id: "repere", name: "Repérage", how: "Mettre 5 idées en favoris", earned: (d) => d.favorites.length >= 5 },
  { id: "plume", name: "Première plume", how: "Écrire un script", earned: (d) => d.scripts.length >= 1 },
  { id: "enligne", name: "En ligne", how: "Publier une vidéo", earned: (d) => d.posts.some((p) => p.published) },
  { id: "rythme", name: "Le rythme", how: "Publier 5 vidéos", earned: (d) => d.posts.filter((p) => p.published).length >= 5 },
  { id: "analyste", name: "Œil d'analyste", how: "Entrer les résultats de 3 vidéos", earned: (d) => d.posts.filter((p) => p.views !== null).length >= 3 },
  ...CHAPTERS.map((c, i): Badge => ({ id: `chapitre-${i + 1}`, name: c.badge, how: `Terminer « ${c.name} »`, earned: (d) => MISSIONS.every((m) => m.day < c.days[0] || m.day > c.days[1] || isDone(d, m.day)) })),
];

export type Quest = { id: string; label: string; href: string; auto?: (d: UserData, today: string) => boolean };
const on = (iso: string | null, today: string) => Boolean(iso && isoDay(new Date(iso)) === today);
const QUESTS: Quest[] = [
  { id: "fav", label: "Repérer une idée et la garder", href: "/app/bibliotheque", auto: (d, t) => d.favorites.some((f) => on(f.createdAt, t)) },
  { id: "script", label: "Écrire ou retoucher un script", href: "/app/scripts", auto: (d, t) => d.scripts.some((s) => on(s.updatedAt, t)) },
  { id: "mission", label: "Terminer une mission du programme", href: "/app/formation", auto: (d, t) => d.completions.some((c) => on(c.completedAt, t)) },
  { id: "plan", label: "Avoir deux vidéos programmées", href: "/app/calendrier", auto: (d, t) => d.posts.filter((p) => !p.published && p.date >= t).length >= 2 },
  { id: "hooks", label: "Dire trois hooks à voix haute", href: "/app/idees" },
  { id: "watch", label: "Noter la structure d'une vidéo aimée", href: "/app/tendances" },
  { id: "reply", label: "Répondre à trois commentaires", href: "/app/assistant" },
  { id: "mute", label: "Revoir ta dernière vidéo sans le son", href: "/app/calendrier" },
];
export const QUEST_XP = 15;
/** Trois quêtes par jour, choisies par la date : identiques sur tous les appareils, sans pénalité si on les saute. */
export function questsOf(today: string): Quest[] {
  const n = [...today].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
  const auto = QUESTS.filter((q) => q.auto), manual = QUESTS.filter((q) => !q.auto);
  return [auto[n % 4], auto[(n + 1 + (n % 3)) % 4], manual[n % 4]];
}
export const activeDays = (d: UserData) => new Set(d.xp.map((x) => isoDay(new Date(x.createdAt)))).size;

import { LABELS } from "@/lib/labels";
import type { Answers } from "@/lib/types";
import { euro, num } from "@/config/app";

type SliderQ = { kind: "slider"; key: "revenue" | "views" | "followers"; title: string; help: string; min: number; max: number; start: number; log: boolean; format: (n: number) => string; unit: string; say: (n: number) => string };
type ChoiceQ = { kind: "choice"; key: keyof typeof LABELS; title: string; help: string };
export type Question = SliderQ | ChoiceQ;

export const QUESTIONS: Question[] = [
  { kind: "slider", key: "revenue", title: "Combien aimerais\u2060-\u2060tu générer grâce à ton activité GTA VI ?", help: "Un souhait par mois, pas une promesse.", min: 0, max: 10_000, start: 500, log: false, format: (n) => euro(n), unit: "par mois", say: (n) => n === 0 ? "Pour le plaisir de créer" : n <= 300 ? "De quoi financer ton matériel" : n <= 1500 ? "Un vrai complément" : n <= 4000 ? "Une activité à part entière" : "Un objectif très ambitieux, rare chez les créateurs" },
  { kind: "choice", key: "delay", title: "Dans combien de temps aimerais\u2060-\u2060tu atteindre ton objectif ?", help: "Le délai change le rythme conseillé." },
  { kind: "slider", key: "views", title: "Combien de vues aimerais\u2060-\u2060tu atteindre ?", help: "Toutes vidéos confondues.", min: 1000, max: 10_000_000, start: 100_000, log: true, format: num, unit: "vues", say: (n) => n < 20_000 ? "Un premier cercle de spectateurs" : n < 200_000 ? "Un stade plein, plusieurs fois" : n < 2_000_000 ? "Une ville entière devant ton écran" : "L'échelle d'un pays" },
  { kind: "slider", key: "followers", title: "Combien d'abonnés souhaites\u2060-\u2060tu avoir ?", help: "Des gens qui attendent ta prochaine vidéo.", min: 100, max: 1_000_000, start: 5000, log: true, format: num, unit: "abonnés", say: (n) => n < 1000 ? "Une petite bande fidèle" : n < 10_000 ? "Une communauté qui se reconnaît" : n < 100_000 ? "Le seuil où certaines options de revenus s'ouvrent" : "Un compte de référence" },
  { kind: "choice", key: "level", title: "Où en es\u2060-\u2060tu actuellement ?", help: "Aucune réponse n'est un mauvais départ." },
  { kind: "choice", key: "time", title: "Combien de temps peux\u2060-\u2060tu consacrer à ton projet chaque jour ?", help: "Sois honnête : un petit rythme tenu vaut mieux qu'un grand abandonné." },
  { kind: "choice", key: "gear", title: "Avec quel équipement vas\u2060-\u2060tu créer tes vidéos ?", help: "On adapte les conseils de montage." },
  { kind: "choice", key: "style", title: "Quel univers souhaites\u2060-\u2060tu développer ?", help: "Celui que tu regarderais toi-même." },
  { kind: "choice", key: "money", title: "Comment souhaites\u2060-\u2060tu développer tes revenus ?", help: "Tu pourras changer d'avis à tout moment." },
  { kind: "choice", key: "why", title: "Pourquoi veux\u2060-\u2060tu te lancer ?", help: "Dernière question. C'est la plus importante." },
];
export const choicesOf = (q: ChoiceQ) => Object.entries(LABELS[q.key]) as [Answers[keyof typeof LABELS] & string, string][];

/** Position du curseur (0 à 1000) vers valeur arrondie à deux chiffres significatifs, et inversement. */
export const toValue = (q: SliderQ, pos: number) => {
  if (!q.log) return Math.round((q.min + (pos / 1000) * (q.max - q.min)) / 50) * 50;
  const raw = q.min * (q.max / q.min) ** (pos / 1000), p = 10 ** (Math.floor(Math.log10(raw)) - 1);
  return Math.min(q.max, Math.max(q.min, Math.round(raw / p) * p));
};
export const toPos = (q: SliderQ, v: number) => Math.round(1000 * (q.log ? Math.log(v / q.min) / Math.log(q.max / q.min) : (v - q.min) / (q.max - q.min)));

import type { PlanId } from "@/lib/types";

/**
 * Configuration centrale de VYRON.
 * Pour le lancement commercial : NEXT_PUBLIC_DEMO_MODE=false. Témoignages, statistiques et études de cas
 * fictifs disparaissent alors du site, le compte d'exemple est désactivé et le paiement simulé est refusé.
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE !== "false";

export const IDEA_COUNT_LABEL = "5 400";

export type Plan = {
  id: PlanId;
  name: string;
  months: number;
  /** Prix total facturé, en euros. */
  price: number;
  tagline: string;
  recommended?: boolean;
};

export const PLANS: Plan[] = [
  { id: "monthly", name: "Mensuel", months: 1, price: 29, tagline: "Pour tester ton idée de compte" },
  { id: "quarterly", name: "3 mois", months: 3, price: 69, tagline: "Le temps d'installer un rythme", recommended: true },
  { id: "yearly", name: "Annuel", months: 12, price: 199, tagline: "Pour construire sur la durée" },
];

export const PLAN_FEATURES = [
  `Bibliothèque de plus de ${IDEA_COUNT_LABEL} idées GTA VI`,
  "Générateur de scripts complet, scène par scène",
  "Assistant VYRON qui connaît ton profil",
  "Programme de 28 missions, avec niveaux et badges",
  "Calendrier de publication et suivi des performances",
  "Stratégie construite à partir de tes réponses",
];

export const getPlan = (id: PlanId) => PLANS.find((p) => p.id === id)!;
export const perMonth = (p: Plan) => p.price / p.months;
export const discount = (p: Plan) => Math.round((1 - perMonth(p) / perMonth(PLANS[0])) * 100);
export const euro = (n: number, digits = Number.isInteger(n) ? 0 : 2) =>
  new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
export const num = (n: number) => new Intl.NumberFormat("fr-FR").format(Math.round(n));
export const compact = (n: number) => new Intl.NumberFormat("fr-FR", { notation: "compact", maximumFractionDigits: 1 }).format(n);

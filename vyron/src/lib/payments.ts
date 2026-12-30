import { getPlan } from "@/config/app";
import type { PlanId, Subscription } from "./types";

/** Calcule la période d'abonnement. Partagé par la simulation et, plus tard, par le webhook Stripe. */
export function buildSubscription(plan: PlanId, provider: Subscription["provider"], from = new Date()): Subscription {
  const end = new Date(from);
  const day = end.getUTCDate();
  end.setUTCMonth(end.getUTCMonth() + getPlan(plan).months);
  if (end.getUTCDate() !== day) end.setUTCDate(0); // 31 janvier + 1 mois = dernier jour de février
  return { plan, provider, status: provider === "simulation" ? "simulated" : "active", startedAt: from.toISOString(), endsAt: end.toISOString() };
}
export const isActive = (s: Subscription | null, now = new Date()) => Boolean(s && new Date(s.endsAt) > now);

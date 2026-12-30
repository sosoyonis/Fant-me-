import { z } from "zod";
import { DEMO_MODE } from "@/config/app";
import { buildSubscription } from "@/lib/payments";
import { adminClient, errorResponse, getUser, HttpError, rateLimit } from "@/lib/server/guard";

const Body = z.object({ plan: z.enum(["monthly", "quarterly", "yearly"]) });

/**
 * Point d'entrée unique du paiement.
 * PAYMENT_PROVIDER=simulation (défaut) : aucun prélèvement, réservé à DEMO_MODE.
 * PAYMENT_PROVIDER=stripe : à brancher ici (session Checkout en mode test), puis activer l'abonnement
 * depuis le webhook signé avec buildSubscription(plan, "stripe"). Voir README, section Stripe.
 */
export async function POST(req: Request) {
  try {
    const body = Body.safeParse(await req.json().catch(() => null));
    if (!body.success) throw new HttpError(400, "Choisis une offre avant de continuer.");
    if ((process.env.PAYMENT_PROVIDER ?? "simulation") !== "simulation") throw new HttpError(501, "Le paiement Stripe n'est pas encore branché.");
    if (!DEMO_MODE) throw new HttpError(403, "Le paiement simulé est désactivé hors du mode démonstration.");
    const who = await getUser(req);
    rateLimit(`pay:${who?.user.id ?? "local"}`, 30);
    const s = buildSubscription(body.data.plan, "simulation");
    if (who) {
      const { error } = await adminClient().from("subscriptions").upsert({ user_id: who.user.id, plan: s.plan, status: s.status, provider: s.provider, started_at: s.startedAt, ends_at: s.endsAt });
      if (error) throw new HttpError(500, "L'abonnement simulé n'a pas pu être enregistré.");
    }
    return Response.json({ subscription: s });
  } catch (e) { return errorResponse(e); }
}

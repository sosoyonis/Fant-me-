import { adminClient, errorResponse, getUser, HttpError } from "@/lib/server/guard";

/** Supprime définitivement le compte ; les lignes liées partent en cascade. */
export async function DELETE(req: Request) {
  try {
    const who = await getUser(req);
    if (!who) throw new HttpError(400, "Aucun compte en ligne à supprimer.");
    const { error } = await adminClient().auth.admin.deleteUser(who.user.id);
    if (error) throw new HttpError(500, "Le compte n'a pas pu être supprimé. Réessaie.");
    return Response.json({ ok: true });
  } catch (e) { return errorResponse(e); }
}

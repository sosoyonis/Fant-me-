import { useState } from "react";
import { Cta, Labeled } from "@/components/ui";
import { messageOf, useStore } from "@/lib/store";

/** Pas de mot de passe ici : c'est le compte Claude du visiteur qui protège son espace. */
export function AuthForm({ mode, onDone }: { mode: "signup" | "signin"; onDone: () => void }) {
  const { signUp, signIn, enterDemo } = useStore(), [busy, setBusy] = useState(false), [error, setError] = useState(""), up = mode === "signup";
  const run = async (f: () => Promise<unknown>) => { setBusy(true); setError(""); try { await f(); onDone(); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); } };
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get("name") ?? "").trim(); run(() => (up ? signUp({ name, email: "", password: "" }) : signIn("", ""))); }}>
      {up && <Labeled label="Prénom ou pseudo"><input className="field" name="name" required maxLength={40} autoComplete="nickname" /></Labeled>}
      {error && <p role="alert" className="rounded-xl border border-bad/50 bg-bad/10 px-4 py-3 text-[15px]">{error}</p>}
      <Cta type="submit" disabled={busy} className="w-full">{busy ? "Un instant…" : up ? "Créer mon espace" : "Ouvrir mon espace"}</Cta>
      {!up && <button type="button" className="btn w-full" disabled={busy} onClick={() => run(enterDemo)}>Visiter avec le compte d’exemple</button>}
      <p className="text-sm text-soft">Aucun e-mail ni mot de passe à donner : ton espace est lié à ton compte Claude.</p>
    </form>
  );
}

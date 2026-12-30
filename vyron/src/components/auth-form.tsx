"use client";
import Link from "next/link";
import { useState } from "react";
import { messageOf, useStore } from "@/lib/store";
import { usesSupabase } from "@/lib/backend";
import { DEMO_MODE } from "@/config/app";
import { Cta, Labeled } from "./ui";

export function AuthForm({ mode, onDone }: { mode: "signup" | "signin"; onDone: () => void }) {
  const { signUp, signIn, enterDemo } = useStore(), [busy, setBusy] = useState(false), [error, setError] = useState(""), [sent, setSent] = useState(false), up = mode === "signup";
  const run = async (f: () => Promise<boolean | void>) => { setBusy(true); setError(""); try { if ((await f()) !== false) onDone(); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); } };
  if (sent) return <div role="status"><h2 className="title text-2xl">Regarde tes e-mails</h2><p className="mt-2 text-soft">Clique sur le lien reçu pour confirmer ton adresse, puis connecte-toi. Tes réponses et ton offre sont gardées sur cet appareil.</p><Link href="/connexion" className="btn mt-5">Aller à la connexion</Link></div>;
  return (
    <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? ""); run(async () => { if (!up) return signIn(g("email"), g("password")); if ((await signUp({ name: g("name").trim(), email: g("email"), password: g("password") })).needsConfirmation) { setSent(true); return false; } }); }}>
      {up && <Labeled label="Prénom ou pseudo"><input className="field" name="name" required maxLength={40} autoComplete="nickname" /></Labeled>}
      <Labeled label="E-mail" hint={up && !usesSupabase ? "Démo : aucun message ne sera envoyé." : undefined}><input className="field" name="email" type="email" required autoComplete="email" /></Labeled>
      <Labeled label="Mot de passe" hint={up ? "8 caractères minimum." : undefined}><input className="field" name="password" type="password" required minLength={up ? 8 : 1} autoComplete={up ? "new-password" : "current-password"} /></Labeled>
      {error && <p role="alert" className="rounded-xl border border-bad/50 bg-bad/10 px-4 py-3 text-[15px]">{error}</p>}
      <Cta type="submit" disabled={busy} className="w-full">{busy ? "Un instant…" : up ? "Créer mon compte" : "Me connecter"}</Cta>
      {!up && DEMO_MODE && !usesSupabase && <button type="button" className="btn w-full" disabled={busy} onClick={() => run(enterDemo)}>Visiter avec le compte d’exemple</button>}
      {!usesSupabase && <p className="text-sm text-soft">Version démo : ton compte et tes données restent dans ce navigateur.</p>}
    </form>
  );
}

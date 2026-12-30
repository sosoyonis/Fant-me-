"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Cta, Labeled, Logo } from "@/components/ui";
import { backend, usesSupabase } from "@/lib/backend";
import { messageOf } from "@/lib/store";

export default function Page() {
  const [step, setStep] = useState<"ask" | "new">("ask"), [busy, setBusy] = useState(false), [error, setError] = useState(""), [done, setDone] = useState("");
  useEffect(() => { if (new URLSearchParams(location.search).get("etape") === "nouveau") setStep("new"); }, []);
  const askNew = !usesSupabase || step === "new", askMail = !usesSupabase || step === "ask";
  return (
    <div className="wrap flex min-h-dvh flex-col py-6"><Link href="/" aria-label="Accueil"><Logo /></Link><main className="m-auto w-full max-w-md py-12"><h1 className="title text-4xl">Nouveau mot de passe</h1>
      {done ? <div role="status"><p className="mt-4 text-lg">{done}</p><Link href="/connexion" className="btn solid mt-6">Aller à la connexion</Link></div> :
        <form className="mt-7 space-y-4" onSubmit={async (e) => { e.preventDefault(); const f = new FormData(e.currentTarget), mail = String(f.get("email") ?? ""), pw = String(f.get("password") ?? ""); setBusy(true); setError(""); try { const b = await backend(); if (usesSupabase && step === "new") { await b.updatePassword(pw); setDone("Ton mot de passe est changé."); } else { await b.resetPassword(mail, pw); setDone(usesSupabase ? "Si un compte existe avec cette adresse, un lien vient de partir. Pense à vérifier les indésirables." : "Ton mot de passe est changé sur ce navigateur."); } } catch (x) { setError(messageOf(x)); } finally { setBusy(false); } }}>
          {askMail && <Labeled label="E-mail"><input className="field" type="email" name="email" required autoComplete="email" /></Labeled>}
          {askNew && <Labeled label="Nouveau mot de passe" hint="8 caractères minimum."><input className="field" type="password" name="password" required minLength={8} autoComplete="new-password" /></Labeled>}
          {!usesSupabase && <p className="text-sm text-soft">Version démo : aucun e-mail n’est envoyé, le compte est modifié directement dans ce navigateur.</p>}
          {error && <p role="alert" className="rounded-xl border border-bad/50 bg-bad/10 px-4 py-3">{error}</p>}
          <Cta type="submit" disabled={busy} className="w-full">{askNew ? "Changer le mot de passe" : "Recevoir un lien"}</Cta></form>}
    </main></div>
  );
}

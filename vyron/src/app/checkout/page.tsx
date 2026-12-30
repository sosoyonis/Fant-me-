"use client";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AuthForm } from "@/components/auth-form";
import Scene from "@/components/scene";
import { Cta, DemoTag, Logo } from "@/components/ui";
import { DEMO_MODE, discount, euro, getPlan, perMonth } from "@/config/app";
import { fmt } from "@/lib/dates";
import { buildSubscription } from "@/lib/payments";
import { messageOf, readDraft, useStore } from "@/lib/store";
import type { PlanId, Subscription } from "@/lib/types";

export default function Page() {
  const router = useRouter(), { status, data, subscribe, signOut } = useStore();
  const [plan, setPlan] = useState<PlanId | null>(null), [stage, setStage] = useState<"form" | "work" | "done">("form"), [error, setError] = useState(""), [sub, setSub] = useState<Subscription | null>(null), [login, setLogin] = useState(false), alive = useRef(true);
  useEffect(() => { alive.current = true; const p = readDraft().plan; if (p) setPlan(p); else router.replace("/abonnement"); return () => { alive.current = false; }; }, [router]);
  useEffect(() => { if (stage !== "done") return; const t = setTimeout(() => router.push("/app"), 3600); return () => clearTimeout(t); }, [stage, router]);
  if (!plan || status === "loading") return <div className="min-h-dvh" />;
  const p = getPlan(plan), preview = buildSubscription(plan, "simulation");
  const pay = async () => {
    setError(""); setStage("work");
    try { const [s] = await Promise.all([subscribe(plan), new Promise((r) => setTimeout(r, 2600))]); if (alive.current) { setSub(s); setStage("done"); } } catch (e) { if (alive.current) { setError(messageOf(e)); setStage("form"); } }
  };

  if (stage !== "form") return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden"><div className="absolute inset-0"><Scene speed={stage === "work" ? 0.6 : 5} glow={stage === "work" ? 0.05 : 1} /></div><motion.div className="absolute inset-0 bg-ink" animate={{ opacity: stage === "work" ? 0.72 : 0.42 }} />
      <div className="relative px-6 text-center" role="status">
        <svg viewBox="0 0 120 120" className="mx-auto size-36" aria-hidden><defs><linearGradient id="ok"><stop stopColor="#ff5aa2" /><stop offset="1" stopColor="#4c86ff" /></linearGradient></defs><circle cx="60" cy="60" r="52" fill="#07070bcc" stroke="#ffffff22" strokeWidth="6" />
          {stage === "work" ? <motion.circle cx="60" cy="60" r="52" fill="none" stroke="url(#ok)" strokeWidth="6" strokeLinecap="round" strokeDasharray="90 240" animate={{ rotate: 360 }} style={{ originX: "60px", originY: "60px" }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} />
            : <><motion.circle cx="60" cy="60" r="52" fill="none" stroke="url(#ok)" strokeWidth="6" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} /><motion.path d="M38 62l15 15 30-33" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.45, duration: 0.4 }} /></>}</svg>
        <AnimatePresence mode="wait">{stage === "work" ? <motion.div key="w" exit={{ opacity: 0 }}><h1 className="title mt-8 text-3xl sm:text-4xl">Simulation du paiement</h1><p className="mt-3 text-text/80">Aucune somme n’est débitée.</p></motion.div>
          : <motion.div key="d" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}><h1 className="display mt-8 text-[clamp(2rem,7vw,4.4rem)]">Accès débloqué</h1><p className="mt-4 text-lg">Offre {p.name.toLowerCase()}, active jusqu’au {fmt(new Date(sub!.endsAt), { day: "numeric", month: "long", year: "numeric" })}.</p><p className="mt-3"><DemoTag>Statut : paiement simulé</DemoTag></p><Cta href="/app" className="mt-8">Entrer dans mon espace</Cta><p className="mt-3 text-sm text-text/75">Ouverture automatique dans quelques secondes.</p></motion.div>}</AnimatePresence>
      </div></div>
  );

  return (
    <div className="wrap min-h-dvh py-6"><Link href="/" aria-label="Accueil"><Logo /></Link>
      <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 py-10 lg:grid-cols-[1.15fr_1fr] lg:gap-16 lg:py-16">
        <div>{status !== "ready" ? <><h1 className="title text-3xl sm:text-4xl">{login ? "Connecte-toi" : "Crée ton compte"}</h1><p className="mb-7 mt-2 text-soft">Ton analyse et ta stratégie y seront enregistrées.</p><AuthForm key={String(login)} mode={login ? "signin" : "signup"} onDone={() => {}} /><button className="btn ghost mt-3 w-full" onClick={() => setLogin(!login)}>{login ? "Je n’ai pas encore de compte" : "J’ai déjà un compte"}</button></>
          : <><h1 className="title text-3xl sm:text-4xl">Paiement simulé</h1><p className="mt-2 text-soft">Compte : {data!.profile.email}. <button className="font-semibold text-text underline underline-offset-4" onClick={signOut}>Changer</button></p>
            <div className="mt-7 rounded-2xl border border-dashed border-sun/50 bg-sun/5 p-5"><p className="font-semibold text-sun">Ceci est une démonstration</p><p className="mt-1">Aucune carte bancaire n’est demandée et aucun prélèvement n’est effectué. Le bouton ouvre simplement ton accès, avec le statut « simulé ».</p></div>
            {!DEMO_MODE && <p role="alert" className="mt-5 text-bad">Le paiement simulé est désactivé. Le paiement réel n’est pas encore ouvert.</p>}
            {error && <p role="alert" className="mt-5 rounded-xl border border-bad/50 bg-bad/10 px-4 py-3">{error}</p>}
            <Cta onClick={pay} disabled={!DEMO_MODE} className="mt-7 w-full !min-h-[60px] text-lg">SIMULER LE PAIEMENT</Cta></>}</div>
        <aside className="panel order-first h-fit p-6 sm:p-7 lg:order-none"><h2 className="title text-xl">Ton offre</h2>
          <dl className="mt-5 space-y-3">{[["Offre", p.name], ["Durée", p.months === 1 ? "1 mois" : `${p.months} mois`], ["Accès jusqu’au", fmt(new Date(preview.endsAt), { day: "numeric", month: "long", year: "numeric" })], ["Soit par mois", euro(perMonth(p))], ...(discount(p) ? [["Réduction", `${discount(p)} %`]] : [])].map(([k, v]) => <div key={k} className="flex justify-between gap-4"><dt className="text-soft">{k}</dt><dd className="text-right font-semibold">{v}</dd></div>)}</dl>
          <div className="mt-5 flex items-end justify-between border-t border-line pt-5"><span>Total simulé</span><span className="figure text-4xl">{euro(p.price)}</span></div><Link href="/abonnement" className="mt-5 inline-block font-semibold underline underline-offset-4">Changer d’offre</Link></aside>
      </div></div>
  );
}

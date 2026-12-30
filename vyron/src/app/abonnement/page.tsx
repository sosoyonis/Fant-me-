"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Plans } from "@/components/plans";
import Scene from "@/components/scene";
import { Cta, Logo } from "@/components/ui";
import { analyze } from "@/lib/analysis";
import { draftAnswers, readDraft, useStore, writeDraft } from "@/lib/store";
import type { Answers, PlanId } from "@/lib/types";

export default function Page() {
  const router = useRouter(), { data, status } = useStore(), [answers, setAnswers] = useState<Answers | null>(null), [plan, setPlan] = useState<PlanId | null>(null);
  useEffect(() => { setPlan(readDraft().plan); }, []);
  useEffect(() => { const a = draftAnswers() ?? data?.profile.answers ?? null; if (a) setAnswers(a); else if (status !== "loading") router.replace("/lancer"); }, [data, status, router]);
  const r = useMemo(() => answers && analyze(answers), [answers]);
  if (!r) return <div className="min-h-dvh" />;
  return (
    <div className="relative pb-20">
      <div className="absolute inset-x-0 top-0 h-[560px] overflow-hidden opacity-70"><Scene car={false} speed={0.6} /><div className="absolute inset-0 bg-[linear-gradient(180deg,#07070ba6,#07070b80_45%,#07070b)]" /></div>
      <div className="wrap relative pt-6"><Link href="/" aria-label="Accueil"><Logo /></Link>
        <header className="mx-auto max-w-4xl py-12 text-center lg:py-16"><h1 className="display text-[clamp(1.75rem,5.4vw,3.9rem)]">Your future creator journey starts now.</h1><p className="mx-auto mt-5 max-w-[52ch] text-lg">Ton profil est analysé. Ta stratégie est préparée. Il ne reste plus qu’à débloquer ton espace VYRON.</p><p className="mt-5 text-text/80">Profil : <strong className="text-text">{r.archetype.name}</strong>, score de préparation <strong className="text-text">{r.score} / 100</strong>. <Link href="/analyse" className="underline underline-offset-4">Revoir mon analyse</Link></p></header>
        <Plans selected={plan} onSelect={(p) => { setPlan(p); writeDraft({ plan: p }); }} />
        <div className="mt-8 text-center"><Cta disabled={!plan} onClick={() => router.push("/checkout")} className="w-full !min-h-[60px] text-lg sm:w-auto sm:!px-10">DÉBLOQUER MON ACCÈS</Cta><p className="mt-3 text-sm text-soft">{plan ? "Étape suivante : ton compte, puis le paiement simulé." : "Sélectionne une offre pour continuer."}</p></div>
      </div>
    </div>
  );
}

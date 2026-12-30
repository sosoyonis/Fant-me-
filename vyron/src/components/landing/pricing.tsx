"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { readDraft, useStore, writeDraft } from "@/lib/store";
import type { PlanId } from "@/lib/types";
import { Plans } from "../plans";
import { Cta, Reveal } from "../ui";

export function Pricing() {
  const [plan, setPlan] = useState<PlanId>("quarterly"), router = useRouter(), profile = useStore((s) => s.data?.profile);
  const go = () => { writeDraft({ plan }); router.push(readDraft().done || profile?.answers ? "/abonnement" : "/lancer"); };
  return (
    <section id="tarifs" className="wrap py-20 lg:py-28">
      <Reveal className="text-center"><h2 className="title mx-auto max-w-[18ch] text-[clamp(2rem,5vw,3.5rem)]">Une offre, trois durées</h2><p className="mx-auto mt-4 max-w-[48ch] text-lg text-soft">Mêmes outils partout. Plus tu t’engages longtemps, moins tu paies par mois.</p></Reveal>
      <div className="mt-10"><Plans selected={plan} onSelect={setPlan} /></div>
      <div className="mt-8 text-center"><Cta onClick={go} className="w-full sm:w-auto">SE LANCER</Cta><p className="mt-3 text-sm text-soft">Le questionnaire vient d’abord, le choix définitif ensuite.</p></div>
    </section>
  );
}

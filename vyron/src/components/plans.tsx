"use client";
import { Check } from "lucide-react";
import { discount, euro, perMonth, PLAN_FEATURES, PLANS } from "@/config/app";
import type { PlanId } from "@/lib/types";
import { DemoTag, follow } from "./ui";
import { DEMO_MODE } from "@/config/app";

export function Plans({ selected, onSelect }: { selected: PlanId | null; onSelect: (p: PlanId) => void }) {
  return (<>
    <div role="radiogroup" aria-label="Choisis ton offre" className="grid gap-4 pt-4 lg:grid-cols-3 lg:items-center">
      {PLANS.map((p) => { const on = selected === p.id, off = discount(p); return (
        <label key={p.id} onPointerMove={follow} className={`lit relative block rounded-3xl p-[2px] transition-transform duration-300 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-pink ${p.recommended ? "order-first lg:order-none lg:-my-2" : ""} ${on ? "dusk shadow-[0_24px_90px_-24px_#a06bffaa]" : p.recommended ? "bg-[linear-gradient(160deg,#ff5aa2aa,#a06bff55_40%,#ffffff1c)]" : "bg-line-strong/60"}`}>
          <input type="radio" name="plan" value={p.id} checked={on} onChange={() => onSelect(p.id)} className="sr-only" />
          {p.recommended && <span className="absolute -top-3.5 left-6 z-10 rounded-full bg-text px-3 py-1 text-sm font-bold text-ink">Recommandée</span>}
          <span className={`relative flex flex-col overflow-hidden rounded-[22px] bg-panel p-6 sm:p-7 ${p.recommended ? "lg:py-12" : ""}`}>
            {p.recommended && <span className="pointer-events-none absolute -right-16 -top-20 size-60 rounded-full bg-[radial-gradient(circle,#ff5aa255,transparent_65%)]" />}
            <span className="flex items-center justify-between gap-3"><span className="title text-2xl">{p.name}</span><span className={`grid size-7 place-items-center rounded-full border-2 ${on ? "border-transparent bg-text text-ink" : "border-line-strong"}`}>{on && <Check size={17} strokeWidth={3.5} />}</span></span>
            <span className="mt-1 text-soft">{p.tagline}</span>
            <span className="mt-6 flex items-baseline gap-2"><span className="figure text-5xl">{euro(perMonth(p))}</span><span className="text-soft">par mois</span></span>
            <span className="mt-2 text-[15px]">{p.months === 1 ? "Accès pendant un mois" : `${euro(p.price)} pour ${p.months} mois d’accès`}</span>
            <span className={`mt-5 w-fit rounded-lg px-3 py-1.5 text-[15px] font-semibold ${off ? "bg-[#db2f7c40] text-[#ffb3d3]" : "bg-white/6 text-soft"}`}>{off ? `${off} % de moins que le mensuel` : "Tarif de référence"}</span>
          </span>
        </label>); })}
    </div>
    <div className="panel mt-6 p-6 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-3"><h3 className="title text-xl">Tout est inclus, dans chaque offre</h3>{DEMO_MODE && <DemoTag>Prix de démonstration, aucun prélèvement</DemoTag>}</div><ul className="mt-5 grid gap-x-10 gap-y-3 sm:grid-cols-2">{PLAN_FEATURES.map((f) => <li key={f} className="flex gap-3"><Check size={19} strokeWidth={2.6} className="mt-0.5 flex-none text-pink" />{f}</li>)}</ul></div>
  </>);
}

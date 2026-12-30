"use client";
import { motion } from "motion/react";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Empty, PageHead } from "@/components/app/shell";
import { Poster } from "@/components/poster";
import { DemoTag } from "@/components/ui";
import type { Trend } from "@/data/trends";
import { fmt } from "@/lib/dates";
import { CATEGORIES } from "@/lib/labels";
import type { TrendsResult } from "@/lib/trends";

const KINDS: Record<Trend["kind"], string> = { format: "Formats", hook: "Hooks", montage: "Montage", concept: "Concepts" };
export default function Page() {
  const [res, setRes] = useState<TrendsResult | null>(null), [error, setError] = useState(false), [kind, setKind] = useState<Trend["kind"] | "">("");
  const load = useCallback(() => { setError(false); fetch("/api/trends").then((r) => { if (!r.ok) throw new Error(); return r.json(); }).then(setRes, () => setError(true)); }, []);
  useEffect(load, [load]);
  const items = res?.items.filter((t) => !kind || t.kind === kind) ?? [], date = res?.updatedAt ? new Date(res.updatedAt) : null;
  return (<>
    <PageHead title="Tendances" text={res?.live ? `Source : ${res.provider}${date && !Number.isNaN(+date) ? `, mise à jour le ${fmt(date, { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}` : ""}.` : "Des formats, des hooks et des styles de montage qui tiennent dans la durée, adaptés à GTA VI."} />
    {res && !res.live && <div className="mb-7 rounded-2xl border border-dashed border-sun/45 bg-sun/5 px-5 py-4"><p className="font-semibold text-sun">Suggestions, pas des données en direct</p><p className="mt-0.5">{res.warning ?? "VYRON n’est relié à aucune source TikTok pour l’instant. Pour savoir ce qui monte aujourd’hui, regarde l’onglet Inspiration de TikTok Studio."}</p></div>}
    <div className="mb-8 flex flex-wrap gap-2" role="group" aria-label="Type"><button className="chip" aria-pressed={!kind} onClick={() => setKind("")}>Tout</button>{(Object.keys(KINDS) as Trend["kind"][]).map((k) => <button key={k} className="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{KINDS[k]}</button>)}</div>
    {error ? <Empty title="Les tendances ne se chargent pas" text="Vérifie ta connexion, puis réessaie."><button className="btn solid" onClick={load}>Réessayer</button></Empty>
      : !res ? <div className="space-y-4">{[0, 1, 2, 3].map((i) => <div key={i} className="h-40 animate-pulse rounded-3xl bg-white/6" />)}</div>
        : !items.length ? <Empty title="Rien dans cette rubrique" text="La source ne propose aucun élément de ce type pour l’instant." />
          : <ul className="grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-2">{items.map((t, i) => <motion.li key={t.id} layout="position" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(i, 8) * 0.04 }} className="flex gap-5"><Poster id={`t-${t.id}`} category={t.category} className="h-40 w-24 flex-none sm:h-48 sm:w-28" />
            <div className="min-w-0"><p className="text-sm font-semibold text-pink">{KINDS[t.kind].replace(/s$/, "")}</p><h2 className="title mt-1 text-xl">{t.title}</h2><p className="mt-2 text-soft">{t.why}</p><p className="mt-2">{t.how}</p><div className="mt-3 flex flex-wrap items-center gap-3"><Link href={`/app/bibliotheque?category=${t.category}`} className="font-semibold underline underline-offset-4">Idées : {CATEGORIES[t.category]}</Link>{t.url && <a href={t.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-soft underline underline-offset-4">{t.source ?? "Source"}<ExternalLink size={14} /></a>}{!res.live && <DemoTag>Suggestion</DemoTag>}</div></div></motion.li>)}</ul>}
  </>);
}

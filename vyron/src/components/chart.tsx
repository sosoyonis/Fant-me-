"use client";
import { useEffect, useId, useRef, useState } from "react";
import { compact, num } from "@/config/app";

type Series = { name: string; color: string; values: number[] };
const nice = (m: number) => { if (m <= 0) return 1; const p = 10 ** Math.floor(Math.log10(m)); return ([1, 1.5, 2, 3, 4, 5, 6, 8, 10].find((k) => k * p >= m) ?? 10) * p; };

/** Courbe : un seul axe, légende dès deux séries, curseur au survol ou au clavier, tableau pour lecteurs d'écran. */
export function LineChart({ series, labels, height = 240, xTitle, unit = "", goal }: { series: Series[]; labels: string[]; height?: number; xTitle: string; unit?: string; goal?: { label: string; value: number } }) {
  const box = useRef<HTMLDivElement>(null), id = useId(), [w, setW] = useState(600), [at, setAt] = useState<number | null>(null);
  useEffect(() => { const ro = new ResizeObserver(([e]) => setW(e.contentRect.width)); ro.observe(box.current!); return () => ro.disconnect(); }, []);
  const max = nice(Math.max(1, ...series.flatMap((s) => s.values))), showGoal = goal && goal.value > 0 && goal.value <= max;
  const L = 46, R = 14, T = 12, B = 26, n = labels.length, x = (i: number) => (n < 2 ? (L + w - R) / 2 : L + (i * (w - L - R)) / (n - 1)), y = (v: number) => T + (1 - v / max) * (height - T - B);
  const every = Math.ceil(n / Math.max(2, Math.floor((w - L) / 44)));
  const pick = (cx: number) => { const r = box.current!.getBoundingClientRect(); setAt(Math.max(0, Math.min(n - 1, Math.round(((cx - r.left - L) / Math.max(1, w - L - R)) * (n - 1))))); };
  return (
    <div>
      {series.length > 1 && <ul className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">{series.map((s) => <li key={s.name} className="flex items-center gap-2"><span className="h-0.5 w-4 rounded" style={{ background: s.color }} />{s.name}</li>)}</ul>}
      <div ref={box} className="relative touch-pan-y outline-offset-4" style={{ height }} tabIndex={0} role="group" aria-label={`Graphique : ${series.map((s) => s.name).join(", ")}. Flèches gauche et droite pour lire les valeurs.`}
        onPointerMove={(e) => pick(e.clientX)} onPointerDown={(e) => pick(e.clientX)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); setAt((a) => Math.max(0, Math.min(n - 1, a === null ? 0 : a + (e.key === "ArrowRight" ? 1 : -1)))); } }}>
        <svg width={w} height={height} className="block overflow-visible" aria-hidden>
          <defs>{series.map((s, i) => <linearGradient key={i} id={`${id}${i}`} x1="0" x2="0" y1="0" y2="1"><stop stopColor={s.color} stopOpacity=".26" /><stop offset="1" stopColor={s.color} stopOpacity="0" /></linearGradient>)}</defs>
          {[0, 0.5, 1].map((k) => <g key={k}><line x1={L} x2={w - R} y1={y(max * k)} y2={y(max * k)} stroke="#ffffff17" /><text x={L - 8} y={y(max * k) + 4} textAnchor="end" fontSize="12" fill="#aaa5ba">{compact(max * k)}</text></g>)}
          {labels.map((l, i) => i % every === 0 && <text key={i} x={x(i)} y={height - 6} textAnchor="middle" fontSize="12" fill="#aaa5ba">{l}</text>)}
          {showGoal && <g><line x1={L} x2={w - R} y1={y(goal.value)} y2={y(goal.value)} stroke="#f5f3f8" strokeDasharray="4 5" strokeOpacity=".6" /><text x={L + 4} y={y(goal.value) - 6} fontSize="12" fill="#f5f3f8">{goal.label}</text></g>}
          {series.map((s, i) => { const d = s.values.map((v, k) => `${k ? "L" : "M"}${x(k)} ${y(v)}`).join(""); return <g key={s.name}>{series.length === 1 && <path d={`${d}L${x(n - 1)} ${y(0)}L${x(0)} ${y(0)}Z`} fill={`url(#${id}${i})`} />}<path d={d} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" /><circle cx={x(n - 1)} cy={y(s.values[n - 1])} r="4.5" fill={s.color} stroke="#0f0f17" strokeWidth="2" /></g>; })}
          {at !== null && <g><line x1={x(at)} x2={x(at)} y1={T} y2={height - B} stroke="#ffffff55" />{series.map((s) => <circle key={s.name} cx={x(at)} cy={y(s.values[at])} r="5" fill={s.color} stroke="#0f0f17" strokeWidth="2" />)}</g>}
        </svg>
        {at !== null && <div className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-xl border border-line-strong bg-raised px-3 py-2 text-sm shadow-xl" style={x(at) > w / 2 ? { right: w - x(at) + 12 } : { left: x(at) + 12 }} aria-live="polite"><p className="text-soft">{xTitle} {labels[at]}</p>{series.map((s) => <p key={s.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: s.color }} /><strong className="tabular-nums">{num(s.values[at])}{unit}</strong><span className="text-soft">{s.name}</span></p>)}</div>}
      </div>
      {goal && goal.value > max && <p className="mt-2 text-sm text-soft">{goal.label} ({num(goal.value)}{unit}) dépasse l’échelle de ce graphique.</p>}
      <div className="sr-only"><table><caption>{series.map((s) => s.name).join(", ")}</caption><thead><tr><th>{xTitle}</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead><tbody>{labels.map((l, i) => <tr key={i}><th>{l}</th>{series.map((s) => <td key={s.name}>{num(s.values[i])}{unit}</td>)}</tr>)}</tbody></table></div>
    </div>
  );
}

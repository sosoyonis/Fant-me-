"use client";
import { animate, motion, useInView, useMotionValue, useTransform } from "motion/react";
import Link from "next/link";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCalm } from "@/lib/use-calm";
import { DEMO_MODE } from "@/config/app";

export function Logo({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg width="30" height="26" viewBox="0 0 30 26" aria-hidden>
        <defs><linearGradient id={id} x1="0" x2="1"><stop stopColor="#ff5aa2" /><stop offset=".55" stopColor="#a06bff" /><stop offset="1" stopColor="#4c86ff" /></linearGradient></defs>
        <path d="M0 0h8.6L15 14.4 12.2 26z" fill={`url(#${id})`} /><path d="M30 0h-9.4L12.2 26h4.4z" fill="#f5f3f8" />
      </svg>
      <span className="display text-[21px]">Vyron</span>
    </span>
  );
}

export function Cta({ href, onClick, children, disabled, className = "", type = "button" }: { href?: string; onClick?: () => void; children: ReactNode; disabled?: boolean; className?: string; type?: "button" | "submit" }) {
  const inner = <>{children}<span className="arrow" aria-hidden>→</span></>;
  return href ? <Link href={href} onClick={onClick} className={`cta ${className}`}>{inner}</Link> : <button type={type} onClick={onClick} disabled={disabled} className={`cta ${className}`}>{inner}</button>;
}

/** Le contenu est visible par défaut côté serveur ; seule la position est animée à l'arrivée. */
export function Reveal({ children, delay = 0, className = "" }: { children: ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null), seen = useInView(ref, { once: true, margin: "0px 0px -12% 0px" }), calm = useCalm();
  return <motion.div ref={ref} className={className} initial={false} animate={calm || seen ? { opacity: 1, y: 0 } : { opacity: 0.001, y: 28 }} transition={{ duration: 0.75, delay, ease: [0.2, 0.8, 0.2, 1] }}>{children}</motion.div>;
}

const fr = (n: number) => new Intl.NumberFormat("fr-FR").format(n);
export function CountUp({ value, format = fr, className = "", duration = 1.4 }: { value: number; format?: (n: number) => string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null), seen = useInView(ref, { once: true }), calm = useCalm(), mv = useMotionValue(0);
  const text = useTransform(mv, (v) => format(Math.round(v)));
  useEffect(() => { if (!seen) return; if (calm) { mv.set(value); return; } const c = animate(mv, value, { duration, ease: [0.16, 1, 0.3, 1] }); return () => c.stop(); }, [seen, value, calm, mv, duration]);
  return <span ref={ref} className={className}><motion.span aria-hidden>{text}</motion.span><span className="sr-only">{format(value)}</span></span>;
}

/** Halo qui suit le pointeur sur les cartes `.lit`. */
export const follow = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };

export function DemoTag({ children = "Exemple fictif", className = "" }: { children?: ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-dashed border-sun/50 px-2 py-0.5 text-xs font-medium text-sun ${className}`}>{children}</span>;
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null), id = useId();
  useEffect(() => { const d = ref.current!; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  useEffect(() => { if (!open) return; const s = document.body.style; s.overflow = "hidden"; return () => { s.overflow = ""; }; }, [open]);
  return (
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={onClose} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      {open && <div className="p-5 sm:p-7">
        <div className="mb-5 flex items-start justify-between gap-4"><h2 id={id} className="title text-xl sm:text-2xl">{title}</h2><button type="button" className="btn ghost icon -mr-2 -mt-2" onClick={onClose} aria-label="Fermer"><X size={20} /></button></div>
        {children}
      </div>}
    </dialog>
  );
}

export function Labeled({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-sm font-semibold">{label}</span>{children}{error ? <span role="alert" className="mt-1.5 block text-sm text-bad">{error}</span> : hint && <span className="mt-1.5 block text-sm text-soft">{hint}</span>}</label>;
}

export function Toasts() {
  const { toasts, dismiss } = useStore();
  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex flex-col items-center gap-2 lg:bottom-8" aria-live="polite">
      {toasts.map((t) => (
        <motion.button key={t.id} layout initial={{ opacity: 0, y: 20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} onClick={() => dismiss(t.id)}
          className={`pointer-events-auto max-w-md rounded-2xl px-5 py-3 text-left text-[15px] font-semibold shadow-2xl shadow-black/60 ${t.tone === "error" ? "border border-bad/60 bg-[#2a1118]" : t.tone === "reward" ? "bg-gradient-to-r from-[#db2f7c] to-[#7f3df0]" : "border border-line-strong bg-raised"}`}>{t.text}</motion.button>
      ))}
    </div>
  );
}

export function Ring({ value, max, size = 180, stroke = 12, children }: { value: number; max: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, len = 2 * Math.PI * r, id = useId();
  return (
    <div className="relative grid flex-none place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <defs><linearGradient id={id}><stop stopColor="#4c86ff" /><stop offset=".5" stopColor="#a06bff" /><stop offset="1" stopColor="#ff5aa2" /></linearGradient></defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#ffffff14" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={`url(#${id})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={len} initial={{ strokeDashoffset: len }} animate={{ strokeDashoffset: len * (1 - Math.min(1, value / max)) }} transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }} />
      </svg>
      <div className="text-center">{children}</div>
    </div>
  );
}

export function CopyButton({ text, label = "Copier", className = "" }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false), toast = useStore((s) => s.toast);
  return <button type="button" className={`btn ${className}`} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1800); } catch { toast("La copie est bloquée par le navigateur. Sélectionne le texte à la main.", "error"); } }}>{done ? "Copié" : label}</button>;
}

export function DemoBar() {
  return DEMO_MODE ? <p className="bg-raised px-4 py-1.5 text-center text-[13px] leading-snug text-soft">Version de démonstration : témoignages, chiffres et paiements sont fictifs. <Link href="/transparence" className="whitespace-nowrap font-semibold text-text underline underline-offset-2">En savoir plus</Link></p> : null;
}

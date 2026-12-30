"use client";
import { AnimatePresence, motion, useSpring, useTransform } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, X } from "lucide-react";
import { readDraft, useStore, writeDraft } from "@/lib/store";
import type { Answers } from "@/lib/types";
import Scene from "../scene";
import { Cta } from "../ui";
import { choicesOf, QUESTIONS, toPos, toValue, type Question } from "./questions";

const N = QUESTIONS.length;

export function Quiz() {
  const router = useRouter(), [ready, setReady] = useState(false), [step, setStep] = useState(0), [dir, setDir] = useState(1), [answers, setAnswers] = useState<Partial<Answers>>({});
  const lock = useRef(false), timer = useRef<ReturnType<typeof setTimeout>>(undefined), title = useRef<HTMLHeadingElement>(null);
  useEffect(() => { const d = readDraft(); setAnswers(d.answers); setStep(d.done ? 0 : Math.min(d.step, N)); setReady(true); return () => clearTimeout(timer.current); }, []);
  useEffect(() => { lock.current = false; if (ready) title.current?.focus({ preventScroll: true }); scrollTo({ top: 0 }); }, [step, ready]);

  const save = (a: Partial<Answers>, s: number) => writeDraft({ answers: a, step: s, done: false });
  const go = (s: number, a = answers) => { setDir(s > step ? 1 : -1); setStep(s); save(a, s); };
  const set = (k: keyof Answers, v: unknown) => { const a = { ...answers, [k]: v } as Partial<Answers>; setAnswers(a); return a; };
  const choose = (k: keyof Answers, v: string) => { if (lock.current) return; lock.current = true; const a = set(k, v); save(a, step); timer.current = setTimeout(() => go(step + 1, a), 420); };
  const saveProfile = useStore((s) => s.saveProfile);
  const finish = async () => {
    const missing = QUESTIONS.findIndex((q) => answers[q.key] === undefined);
    if (missing >= 0) return go(missing);
    writeDraft({ answers, step: N, done: true });
    if (useStore.getState().data) await saveProfile({ answers: answers as Answers });
    router.push("/analyse");
  };
  const q = QUESTIONS[step] as Question | undefined;

  useEffect(() => {
    if (q?.kind !== "choice") return;
    const f = (e: KeyboardEvent) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const c = choicesOf(q)[e.key === "0" ? 9 : Number(e.key) - 1]; if (/^\d$/.test(e.key) && c) choose(q.key, c[0]); };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  });

  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden">
      <div className="fixed inset-0"><Scene glow={0.08 + (0.92 * step) / N} speed={0.7 + (step / N) * 1.6} car={step === N} /></div>
      <div className={`fixed inset-0 transition-opacity duration-700 ${step === N ? "opacity-55" : ""} bg-[linear-gradient(180deg,#07070be0,#07070bb8_55%,#07070bd9)]`} />
      <header className="wrap relative z-10 pt-5">
        <div className="flex items-center gap-3">
          <button className="btn ghost icon -ml-3" onClick={() => go(step - 1)} disabled={step === 0} aria-label="Question précédente"><ArrowLeft size={20} /></button>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={N} aria-valuenow={step} aria-label="Progression du questionnaire"><motion.div className="dusk h-full rounded-full shadow-[0_0_20px_#ff5aa2]" animate={{ width: `${(step / N) * 100}%` }} transition={{ type: "spring", stiffness: 90, damping: 20 }} /></div>
          <span className="figure w-14 text-right text-sm">{Math.min(step + 1, N)} / {N}</span>
          <Link href="/" className="btn ghost icon -mr-3" aria-label="Quitter le questionnaire"><X size={20} /></Link>
        </div>
      </header>
      <main className="wrap relative z-10 flex flex-1 items-center py-8">
        {ready && <AnimatePresence mode="wait" custom={dir} initial={false}>
          <motion.div key={step} className="w-full" custom={dir} variants={{ in: (d: number) => ({ opacity: 0, x: d * 70, filter: "blur(6px)" }), on: { opacity: 1, x: 0, filter: "blur(0px)" }, out: (d: number) => ({ opacity: 0, x: d * -70, filter: "blur(6px)" }) }} initial="in" animate="on" exit="out" transition={{ duration: 0.34, ease: [0.2, 0.8, 0.2, 1] }}>
            {q ? <><h1 ref={title} tabIndex={-1} className={`title mx-auto max-w-[20ch] text-center text-[clamp(1.7rem,5vw,3.4rem)] !outline-none`}>{q.title}</h1><p className="mx-auto mt-3 max-w-[46ch] text-center text-text/75">{q.help}</p>
              {q.kind === "slider" ? <Slide q={q} value={answers[q.key] ?? q.start} onChange={(v) => set(q.key, v)} onNext={(v) => go(step + 1, set(q.key, v))} />
                : <Choices q={q} value={answers[q.key] as string | undefined} onPick={(v) => choose(q.key, v)} />}</>
              : <div className="text-center"><h1 ref={title} tabIndex={-1} className="display text-[clamp(2.1rem,7.4vw,5rem)] !outline-none">Tout est là.</h1><p className="mx-auto mt-5 max-w-[36ch] text-lg">Tes dix réponses vont devenir un profil, un score et une première stratégie.</p><Cta onClick={finish} className="mt-9 !min-h-[60px] !px-7 text-[clamp(0.95rem,4vw,1.125rem)]">ANALYSER MON POTENTIEL</Cta></div>}
          </motion.div>
        </AnimatePresence>}
      </main>
    </div>
  );
}

function Slide({ q, value, onChange, onNext }: { q: Extract<Question, { kind: "slider" }>; value: number; onChange: (v: number) => void; onNext: (v: number) => void }) {
  const [pos, setPos] = useState(() => toPos(q, value));
  const spring = useSpring(value, { stiffness: 420, damping: 42 }), text = useTransform(spring, (v) => q.format(Math.max(q.min, Math.min(q.max, Math.round(v / (q.log ? 1 : 10)) * (q.log ? 1 : 10)))));
  useEffect(() => { spring.set(value); }, [value, spring]);
  return (
    <div className="mx-auto mt-10 max-w-3xl text-center">
      <p aria-hidden className="figure whitespace-nowrap text-[clamp(3rem,13vw,7.5rem)] leading-none [text-shadow:0_0_70px_#ff5aa299]"><motion.span>{text}</motion.span></p>
      <p className="mt-2 text-lg text-text/80">{q.unit}</p>
      <div className="h-14 pt-3"><AnimatePresence mode="wait"><motion.p key={q.say(value)} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }} className="font-semibold text-sun">{q.say(value)}</motion.p></AnimatePresence></div>
      <input type="range" className="slider mt-4" min={0} max={1000} step={q.log ? 1 : 5} value={pos} aria-label={q.title} aria-valuetext={`${q.format(value)} ${q.unit}`} style={{ "--p": `${pos / 10}%` } as React.CSSProperties} onChange={(e) => { const p = Number(e.target.value); setPos(p); onChange(toValue(q, p)); }} onKeyDown={(e) => e.key === "Enter" && onNext(value)} />
      <div className="flex justify-between text-sm text-text/70"><span>{q.format(q.min)}</span><span>{q.format(q.max)}</span></div>
      <Cta onClick={() => onNext(value)} className="mt-8 w-full sm:w-auto sm:!px-12">Continuer</Cta>
    </div>
  );
}

function Choices({ q, value, onPick }: { q: Extract<Question, { kind: "choice" }>; value?: string; onPick: (v: string) => void }) {
  const list = choicesOf(q), many = list.length > 5;
  return (
    <div role="radiogroup" aria-label={q.title} className={`mx-auto mt-8 grid gap-2.5 sm:gap-3 ${many ? "max-w-4xl grid-cols-2 lg:mt-10" : "max-w-xl grid-cols-1"}`}>
      {list.map(([v, l], i) => { const on = value === v; return (
        <motion.button key={v} role="radio" aria-checked={on} onClick={() => onPick(v)} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0, scale: on ? 1.02 : 1 }} transition={{ delay: 0.04 * i, duration: 0.35 }} whileTap={{ scale: 0.97 }}
          className={`group relative flex items-center gap-3 rounded-2xl border px-4 text-left font-semibold backdrop-blur-md transition-colors duration-200 ${many ? "min-h-[58px] text-[15px] leading-tight sm:min-h-[64px] sm:text-lg" : "min-h-[62px] text-[17px] sm:text-lg"} ${on ? "border-transparent bg-[linear-gradient(100deg,#db2f7c,#7f3df0)] shadow-[0_10px_50px_-10px_#ff5aa2]" : "border-line-strong bg-ink/60 hover:border-text/60 hover:bg-raised/80"}`}>
          <span className={`hidden size-7 flex-none place-items-center rounded-lg text-sm sm:grid ${on ? "bg-white text-ink" : "bg-white/10 text-soft group-hover:text-text"}`} aria-hidden>{on ? <Check size={16} strokeWidth={3.5} /> : (i + 1) % 10}</span>{l}
        </motion.button>); })}
    </div>
  );
}

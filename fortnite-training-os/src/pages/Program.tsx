import { useEffect, useMemo, useState } from 'react';
import { ChevronDown, Coffee, Play } from 'lucide-react';
import { MAPS, MAP } from '../data/maps';
import { fmtMin, SKILL } from '../data/skills';
import { cycleDay, localCoach, phaseOf, PHASES, type CoachInput } from '../engine/coach';
import { generatePlan, hasRemoteCoach } from '../engine/provider';
import { stats, useStore } from '../store';
import { Alloc, MAP_ICON, Panel, TimePicker } from '../components/ui';
import type { Plan, Step } from '../types';

export function usePlan(day: number): Plan {
  const { s } = useStore();
  const input = useMemo<CoachInput>(() => ({ profile: s.profile, sessions: s.sessions, day, minutes: s.profile.minutes, breaks: s.profile.breaks }), [s.profile, s.sessions, day]);
  const local = useMemo(() => localCoach(input), [input]);
  const [remote, set] = useState<{ input: CoachInput; plan: Plan } | null>(null);
  useEffect(() => { if (!hasRemoteCoach()) return; let ok = true; void generatePlan(input).then((plan) => ok && set({ input, plan })); return () => { ok = false; }; }, [input]);
  return remote?.input === input ? remote.plan : local;
}

export const clock = (m: number) => `${String(m).padStart(2, '0')}:00`;
export const Diff = ({ n }: { n: number }) => <span className="diff" role="img" aria-label={`Difficulté ${n} sur 5`}>{[1, 2, 3, 4, 5].map((i) => <i key={i} className={i <= n ? 'on' : ''} />)}</span>;

export function ExerciseBody({ step }: { step: Pick<Step, 'ex' | 'target'> }) {
  const e = step.ex!;
  return (
    <div className="exbody">
      <div><h4>Consignes</h4><ol>{e.steps.map((x) => <li key={x}>{x}</li>)}</ol></div>
      <div><h4>Erreur à éviter</h4><p>{e.mistake}</p><h4>Objectif mesurable</h4><p className="target">{step.target}</p></div>
    </div>
  );
}

/** Regroupe les étapes en blocs de map. Une pause prise au milieu d'un bloc reste dans ce bloc. */
export function groups(steps: Step[]) {
  const out: { map?: Step['map']; steps: Step[] }[] = [];
  steps.forEach((s, i) => {
    const g = out.at(-1), map = s.map ?? (g?.map && g.map === steps[i + 1]?.map ? g.map : undefined);
    if (g?.map && g.map === map) g.steps.push(s); else out.push({ map, steps: [s] });
  });
  return out;
}
const PauseRow = ({ s }: { s: Step }) => <div className="pause"><Coffee size={18} /><b>Pause de {s.min} min</b><span className="dim">{s.note}</span></div>;

export function PlanView({ plan, onStart, startLabel }: { plan: Plan; onStart: () => void; startLabel: string }) {
  return (
    <>
      <Panel className="planhead" title={`Répartition de ${fmtMin(plan.total)}`} aside={<button className="btn main" onClick={onStart}><Play size={18} fill="currentColor" />{startLabel}</button>}>
        <Alloc plan={plan} />
        <table>
          <thead><tr><th>Entraînement</th><th>Pourquoi</th><th>Durée</th></tr></thead>
          <tbody>
            {MAPS.map((m) => <tr key={m.id}><td><i className={`key tex ${m.id}`} />{m.name}</td><td className="dim">{plan.mapReasons[m.id]}</td><td>{plan.alloc[m.id]} min</td></tr>)}
            {plan.breakMin > 0 && <tr><td><i className="key tex rest" />Pauses</td><td className="dim">Limiter la fatigue</td><td>{plan.breakMin} min</td></tr>}
          </tbody>
          <tfoot><tr><td>Total</td><td /><td>{plan.total} min</td></tr></tfoot>
        </table>
      </Panel>
      <div className="two">
        <Panel title="L’analyse du coach">
          {plan.reasons.map((r) => <p key={r}>{r}</p>)}
          {plan.pairs?.map((r) => <p key={r}>{r}</p>)}
          {plan.priority && <p>Compétence prioritaire : <b>{SKILL[plan.priority].name}</b>.</p>}
          {plan.advice.map((r) => <p key={r} className="dim">{r}</p>)}
        </Panel>
        <Panel title="Ce qui a pesé dans le calcul">
          <div className="factors">{MAPS.map((m) => (
            <details key={m.id}><summary><b>{m.short}</b><span>{plan.alloc[m.id]} min</span><ChevronDown size={18} /></summary>
              <ul>{plan.factors[m.id].slice(0, 7).map((f, i) => <li key={i}><span>{f.label}</span><b>{f.value > 0 ? '+' : '−'}{Math.abs(f.value).toFixed(2).replace('.', ',')}</b></li>)}</ul></details>
          ))}</div>
        </Panel>
      </div>
      <Panel title="Déroulé minute par minute">
        <div className="timeline">{groups(plan.steps).map((g, i) => {
          if (!g.map) return <PauseRow key={i} s={g.steps[0]} />;
          const Icon = MAP_ICON[g.map], work = (a: Step[]) => a.reduce((n, x) => n + (x.ex ? x.min : 0), 0);
          return (
            <section key={i} className="block">
              <h3><Icon size={22} strokeWidth={1.6} />{MAP[g.map].name}<span>{work(g.steps)} min</span></h3>
              {g.steps.map((x, k) => !x.ex ? <PauseRow key={k} s={x} /> : (
                <details key={k}>
                  <summary><time>{clock(work(g.steps.slice(0, k)))} – {clock(work(g.steps.slice(0, k + 1)))}</time><b>{x.ex!.title}</b><Diff n={x.ex!.difficulty} /><span>{x.min} min</span><ChevronDown size={18} /></summary>
                  <p>{x.ex!.goal}</p><ExerciseBody step={x} />
                </details>
              ))}
            </section>
          );
        })}</div>
      </Panel>
    </>
  );
}

export function ProgramPage() {
  const { s, setProfile, launch } = useStore();
  const today = stats(s).day, base = today - cycleDay(today);
  const [sel, pick] = useState(today), day = sel < today ? today : sel;
  const plan = usePlan(day);
  const start = () => { if (!s.run || s.run.finished) launch(plan); location.hash = 'train'; };
  return (
    <>
      <h1>Programme du jour {cycleDay(day)}</h1>
      <p className="lead">Phase {phaseOf(day).name} : {phaseOf(day).desc} {day > today && 'Aperçu : ce jour sera recalculé avec tes prochains résultats.'}</p>
      <Panel title="Ton temps aujourd’hui"><TimePicker minutes={s.profile.minutes} breaks={s.profile.breaks} onChange={(minutes, breaks) => setProfile({ minutes, breaks })} /></Panel>
      <PlanView plan={plan} onStart={start} startLabel={s.run ? 'Reprendre la session en cours' : 'Lancer la session'} />
      <Panel title="Parcours de 30 jours" aside={<span className="dim">Un jour validé par session terminée</span>}>
        <div className="days">{PHASES.map((ph) => (
          <div key={ph.name}><h3>{ph.name}</h3><p className="dim">{ph.desc}</p><div>
            {Array.from({ length: ph.to - ph.from + 1 }, (_, i) => base + ph.from + i).map((d) => (
              <button key={d} disabled={d < today} aria-pressed={d === day} className={d < today ? 'done' : d === today ? 'today' : ''} aria-label={`Jour ${cycleDay(d)}${d < today ? ', terminé' : d === today ? ", aujourd'hui" : ', aperçu'}`} onClick={() => { pick(d); scrollTo({ top: 0, behavior: 'smooth' }); }}>{cycleDay(d)}</button>
            ))}</div></div>
        ))}</div>
        <p className="dim">La progression dépend de ta régularité et de ton repos. Le coach mesure et ajuste, il ne garantit aucun résultat.</p>
      </Panel>
    </>
  );
}

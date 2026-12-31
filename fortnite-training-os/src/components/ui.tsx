import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import {
  Activity, ArrowUpFromLine, Blocks, Box, BrickWall, BrainCircuit, Check, Copy, Crosshair, Focus, Footprints, Gauge, Grid2x2, Grid3x3, HeartPulse,
  Layers, Map as MapIcon, Package, PencilRuler, Puzzle, Repeat, Scan, Shield, Split, Swords, Target, Timer, TrendingUp, Zap, type LucideIcon,
} from 'lucide-react';
import { SKILLS, TIMES, fmtMin } from '../data/skills';
import { MAPS } from '../data/maps';
import { copy } from '../store';
import type { MapId, Plan, Side, SkillPick } from '../types';

export const SKILL_ICON: Record<string, LucideIcon> = {
  aim: Crosshair, shotgun: Target, ar: Focus, tracking: Scan, flicks: Zap, edits: PencilRuler, tripleEdits: Grid3x3, doubleEdits: Grid2x2, build: Blocks, freebuild: Layers, retakes: Repeat,
  piece: Puzzle, boxfight: Box, buildfight: Swords, realistic: MapIcon, prefire: Timer, movement: Footprints, height: ArrowUpFromLine, mats: Package, walltake: BrickWall, defense: Shield,
  reflex: Activity, precision: Crosshair, mechspeed: Gauge, consistency: TrendingUp, gamesense: BrainCircuit, pressure: HeartPulse, decision: Split,
};
export const MAP_ICON: Record<MapId, LucideIcon> = { box: Box, build: Layers, piece: Puzzle, real: MapIcon };

export const Panel = ({ title, aside, children, className = '' }: { title?: string; aside?: ReactNode; children: ReactNode; className?: string }) => (
  <section className={`panel ${className}`}>{title && <header><h2>{title}</h2>{aside}</header>}{children}</section>
);

export function CountUp({ to }: { to: number }) {
  const [v, set] = useState(to); const from = useRef(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { set(to); return; }
    const a = from.current, t0 = performance.now(); let r = 0;
    const f = (n: number) => { const k = Math.min(1, (n - t0) / 700); set(Math.round(a + (to - a) * (1 - (1 - k) ** 3))); if (k < 1) r = requestAnimationFrame(f); };
    r = requestAnimationFrame(f); from.current = to; return () => cancelAnimationFrame(r);
  }, [to]);
  return <>{v.toLocaleString('fr-FR')}</>;
}

export const Bar = ({ value, label }: { value: number; label: string }) => (
  <div className="bar" role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ transform: `scaleX(${Math.min(1, value)})` }} /></div>
);

export function CopyButton({ text, label = 'Copier' }: { text: string; label?: string }) {
  const [st, set] = useState<null | boolean>(null);
  return <button className="btn sm" onClick={async () => { set(await copy(text)); setTimeout(() => set(null), 1600); }}>{st ? <Check size={16} /> : <Copy size={16} />}{st === null ? label : st ? 'Copié' : 'Copie refusée'}</button>;
}

export const Slider = ({ id, label, value, onChange, min = 1, max = 10, unit = '/10' }: { id: string; label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; unit?: string }) => (
  <div className="slider">
    <label htmlFor={id}>{label}</label><output htmlFor={id}>{value}{unit}</output>
    <input id={id} type="range" min={min} max={max} value={value} style={{ '--p': `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties} onChange={(e) => onChange(+e.target.value)} />
  </div>
);

export const Chips = <T extends string | number>({ items, on, toggle, label }: { items: { id: T; name: string }[]; on: (id: T) => boolean; toggle: (id: T) => void; label: string }) => (
  <div className="chips" role="group" aria-label={label}>{items.map((i) => <button key={i.id} type="button" aria-pressed={on(i.id)} onClick={() => toggle(i.id)}>{i.name}</button>)}</div>
);

// ---------- Sélecteur de compétences ----------
export function SkillPicker({ side, skills, onChange }: { side: Side; skills: Record<string, SkillPick>; onChange: (s: Record<string, SkillPick>) => void }) {
  const click = (id: string) => {
    const n = { ...skills };
    if (n[id]?.side === side) delete n[id]; else n[id] = { side, lvl: side === 'strong' ? 7 : 4 };
    onChange(n);
  };
  return (
    <div className={`skills ${side}`}>
      {SKILLS.map((k) => {
        const s = skills[k.id], on = s?.side === side, other = s && !on, Icon = SKILL_ICON[k.id];
        return (
          <div key={k.id} className={`skill ${on ? 'on' : ''} ${other ? 'other' : ''}`} onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`); }}>
            <button type="button" aria-pressed={on} onClick={() => click(k.id)}>
              <Icon size={24} strokeWidth={1.6} /><b>{k.name}</b>
              {other && <small>{side === 'strong' ? 'Point faible' : 'Point fort'}</small>}
            </button>
            {on && (
              <div className="lvl">
                <input type="range" min={1} max={10} value={s.lvl} aria-label={`Niveau en ${k.name}`} style={{ '--p': `${((s.lvl - 1) / 9) * 100}%` } as React.CSSProperties} onChange={(e) => onChange({ ...skills, [k.id]: { side, lvl: +e.target.value } })} />
                <span>{s.lvl}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ---------- Temps ----------
export function TimePicker({ minutes, breaks, onChange }: { minutes: number; breaks: boolean; onChange: (m: number, b: boolean) => void }) {
  const [txt, set] = useState(String(minutes)); const id = useId();
  useEffect(() => set(String(minutes)), [minutes]);
  const n = Number(txt), ok = Number.isInteger(n) && n >= 5 && n <= 720;
  return (
    <div className="time">
      <Chips label="Temps d'entraînement" items={TIMES.map((t) => ({ id: t, name: fmtMin(t) }))} on={(t) => t === minutes} toggle={(t) => onChange(t, breaks)} />
      <div className="row">
        <div className="field inline"><label htmlFor={id}>Durée précise en minutes</label>
          <input id={id} type="number" inputMode="numeric" min={5} max={720} value={txt} aria-invalid={!ok} onChange={(e) => { set(e.target.value); const v = Number(e.target.value); if (Number.isInteger(v) && v >= 5 && v <= 720) onChange(v, breaks); }} /></div>
        <label className="switch"><input type="checkbox" checked={breaks} onChange={(e) => onChange(minutes, e.target.checked)} /><i />Pauses incluses dans le temps</label>
      </div>
      {!ok && <p className="warn" role="alert">Entre un nombre entier de 5 à 720 minutes.</p>}
      {ok && breaks && minutes < 60 && <p className="dim">Sous une heure, aucune pause n’est nécessaire.</p>}
    </div>
  );
}

/** Barre de répartition : chaque map garde sa trame, quelle que soit sa taille. */
export const Alloc = ({ plan }: { plan: Plan }) => (
  <div className="alloc" role="img" aria-label={MAPS.map((m) => `${m.short} ${plan.alloc[m.id]} minutes`).join(', ')}>
    {MAPS.filter((m) => plan.alloc[m.id]).map((m) => <div key={m.id} className={`tex ${m.id}`} style={{ flexGrow: plan.alloc[m.id] }} title={`${m.name} : ${plan.alloc[m.id]} min`} />)}
    {plan.breakMin > 0 && <div className="tex rest" style={{ flexGrow: plan.breakMin }} title={`Pauses : ${plan.breakMin} min`} />}
  </div>
);

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => e.target === ref.current && onClose()}><div>{children}</div></dialog>;
}

const poly = (n: number, r: number, a = -90) => Array.from({ length: n }, (_, i) => { const t = ((a + (360 / n) * i) * Math.PI) / 180; return `${50 + r * Math.cos(t)},${50 + r * Math.sin(t)}`; }).join(' ');
/** Emblème original : le nombre de faces et de lames augmente avec le rang. */
export function Emblem({ rank, size = 96, locked = false }: { rank: number; size?: number; locked?: boolean }) {
  const id = useId(), n = rank + 3, core = [3, 4, 5, 6, 3, 5, 6, 4][rank];
  return (
    <svg className={`emblem ${locked ? 'locked' : ''}`} width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" /><stop offset=".48" stopColor="#8d8d94" /><stop offset=".52" stopColor="#e9e9ee" /><stop offset="1" stopColor="#4a4a50" /></linearGradient></defs>
      {rank >= 3 && <g className="blades">{Array.from({ length: n }, (_, i) => <polygon key={i} points="50,1 53.5,17 46.5,17" fill={`url(#${id})`} transform={`rotate(${(360 / n) * (i + 0.5)} 50 50)`} />)}</g>}
      <polygon points={poly(n, 38)} fill="#0b0b0d" stroke={`url(#${id})`} strokeWidth="5" strokeLinejoin="round" />
      {rank >= 1 && <polygon points={poly(n, 27, -90 + 180 / n)} fill="none" stroke="#9a9aa2" strokeWidth="1.2" />}
      {rank >= 5 && <polygon points={poly(n, 31)} fill="none" stroke="#fff" strokeWidth=".7" />}
      <polygon points={poly(core, rank > 3 ? 21 : 15)} fill={`url(#${id})`} />
      {rank >= 2 && <polygon points={poly(core, rank > 3 ? 9 : 7)} fill="#0b0b0d" />}
    </svg>
  );
}

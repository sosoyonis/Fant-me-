import { useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import { MAPS } from '../data/maps';
import { RANKS, rankIndex } from '../data/ranks';
import { AXES, fmtMin, LEVELS, SKILL } from '../data/skills';
import { axesOf } from '../engine/coach';
import { stats, useStore } from '../store';
import { Alloc, Bar, Chips, CountUp, Emblem, Panel, SKILL_ICON } from '../components/ui';
import { LineChart, Radar, type Point } from '../components/charts';
import { Scene } from '../components/Scene';
import { usePlan } from './Program';
import type { AxisId, Session, Side } from '../types';

const date = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const wl = (x: Session) => Object.values(x.results).reduce((a, r) => ({ w: a.w + r.w, l: a.l + r.l }), { w: 0, l: 0 });
type Metric = 'wr' | 'accuracy' | 'speed' | 'consistency' | 'trained' | AxisId;
const METRICS: { id: Metric; name: string; max?: number; unit: string }[] = [
  { id: 'wr', name: 'Victoires', max: 100, unit: ' %' }, { id: 'accuracy', name: 'Précision', max: 100, unit: ' %' }, { id: 'speed', name: 'Vitesse', max: 10, unit: '/10' },
  { id: 'consistency', name: 'Régularité', max: 10, unit: '/10' }, { id: 'trained', name: 'Temps joué', unit: ' min' },
  ...AXES.map((a) => ({ id: a.id, name: a.name, max: 10, unit: '/10' })),
];

export function Dashboard() {
  const { s } = useStore(), st = stats(s), plan = usePlan(st.day), p = s.profile;
  const [metric, setM] = useState<Metric>('wr'), m = METRICS.find((x) => x.id === metric)!;
  const r = rankIndex(st.xp), nx = RANKS[r + 1];
  const pts = s.sessions.flatMap((x): Point[] => {
    const t = wl(x);
    const y = metric === 'wr' ? (t.w + t.l ? Math.round((t.w / (t.w + t.l)) * 100) : null) : metric === 'accuracy' || metric === 'speed' || metric === 'consistency' || metric === 'trained' ? x[metric] : x.axes[metric] ?? null;
    return y === null ? [] : [{ label: date(x.ts), y }];
  }).slice(-30);
  const PrioIcon = plan.priority ? SKILL_ICON[plan.priority] : null;
  const skillList = (side: Side) => Object.entries(p.skills).filter(([, k]) => k.side === side).sort((a, b) => (side === 'strong' ? b[1].lvl - a[1].lvl : a[1].lvl - b[1].lvl)).slice(0, 6);
  return (
    <>
      <section className="hero">
        <Scene label="Structure de construction en 3D" />
        <div>
          <h1>FORTNITE TRAINING OS</h1>
          <p className="sub">PERSONALIZED COMPETITIVE COACH</p>
          <div className="who"><Emblem rank={r} size={84} /><div><b>{p.name}</b><span>{[LEVELS[p.level], p.platform, p.team].filter(Boolean).join(' · ')}</span></div></div>
          <a className="btn main" href={s.run ? '#train' : '#program'}><Play size={18} fill="currentColor" />{s.run ? 'Reprendre la session' : `Programme du jour, ${fmtMin(plan.total)}`}</a>
        </div>
      </section>
      <dl className="kpis">
        <div><dt>Niveau général</dt><dd>{st.general === null ? '–' : <CountUp to={st.general} />}<small>/100</small></dd><span>Moyenne de tes notes</span></div>
        <div><dt>XP</dt><dd><CountUp to={st.xp} /></dd><Bar value={nx ? (st.xp - RANKS[r].xp) / (nx.xp - RANKS[r].xp) : 1} label="Progression vers le rang suivant" /><span>{nx ? `${(nx.xp - st.xp).toLocaleString('fr-FR')} XP avant ${nx.name}` : 'Rang maximal'}</span></div>
        <div><dt>Temps d’entraînement</dt><dd>{fmtMin(Math.round(st.trained))}</dd><span>Hors pauses</span></div>
        <div><dt>Sessions terminées</dt><dd><CountUp to={st.count} /></dd><span>Jour {plan.day} du parcours</span></div>
        <div><dt>Taux de victoire</dt><dd>{st.wr === null ? '–' : <><CountUp to={st.wr} /><small> %</small></>}</dd><span>{st.wr === null ? 'Après ta première session' : `${st.w} victoires, ${st.l} défaites`}</span></div>
      </dl>
      <div className="two">
        <Panel title="Radar des compétences" aside={<a href="#skills">Modifier</a>}>
          <Radar sets={[{ name: p.name, v: axesOf(p) }]} />
          {Object.keys(axesOf(p)).length < 6 && <p className="dim">Un tiret signale un axe sans compétence notée.</p>}
        </Panel>
        <div className="stack2">
          <Panel title="Compétence prioritaire" className="invert">{plan.priority && PrioIcon ? <div className="prio"><PrioIcon size={56} strokeWidth={1.2} /><div><b>{SKILL[plan.priority].name}</b><span>{p.skills[plan.priority] ? `Niveau actuel : ${p.skills[plan.priority].lvl}/10` : 'Repérée dans tes commentaires'}</span></div></div> : <p>Choisis un point faible pour définir ta priorité.</p>}</Panel>
          <Panel title="Programme du jour" aside={<a href="#program">Détail <ArrowRight size={16} /></a>}>
            <Alloc plan={plan} />
            <ul className="mini">{MAPS.filter((x) => plan.alloc[x.id]).map((x) => <li key={x.id}><i className={`key tex ${x.id}`} />{x.name}<b>{plan.alloc[x.id]} min</b></li>)}{plan.breakMin > 0 && <li><i className="key tex rest" />Pauses<b>{plan.breakMin} min</b></li>}</ul>
          </Panel>
        </div>
      </div>
      <div className="two">
        {(['strong', 'weak'] as const).map((side) => <Panel key={side} title={side === 'strong' ? 'Points forts' : 'Points faibles'}>
          {skillList(side).length ? <ul className={`levels ${side}`}>{skillList(side).map(([id, k]) => <li key={id}><span>{SKILL[id].name}</span><Bar value={k.lvl / 10} label={SKILL[id].name} /><b>{k.lvl}</b></li>)}</ul> : <p className="dim">Aucune compétence sélectionnée. <a href="#skills">Choisir</a></p>}
        </Panel>)}
      </div>
      <Panel title="Progression">
        <Chips label="Mesure affichée" items={METRICS} on={(x) => x === metric} toggle={setM} />
        {pts.length ? <LineChart data={pts} max={m.max ?? Math.max(10, Math.ceil(Math.max(...pts.map((x) => x.y)) / 10) * 10)} unit={m.unit} name={m.name} /> : <p className="empty dim">Aucune donnée pour cette mesure. La courbe commence avec ton premier bilan de session.</p>}
      </Panel>
      <Panel title="Historique">
        {s.sessions.length ? <div className="scroll"><table className="hist"><thead><tr><th>Date</th><th>Session</th><th>Joué</th><th>V / D</th><th>Précision</th><th>XP</th></tr></thead>
          <tbody>{[...s.sessions].reverse().slice(0, 40).map((x) => { const t = wl(x); return <tr key={x.id}><td>{date(x.ts)}</td><td>{x.kind === 'team' ? 'Équipe' : `Jour ${((x.day - 1) % 30) + 1}`}</td><td>{Math.round(x.trained)} / {x.planned} min</td><td>{t.w} / {t.l}</td><td>{x.accuracy} %</td><td>+{x.xp}</td></tr>; })}</tbody></table></div>
          : <p className="dim">Tes sessions terminées apparaîtront ici.</p>}
      </Panel>
    </>
  );
}

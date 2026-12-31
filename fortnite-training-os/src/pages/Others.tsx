import { useState } from 'react';
import { ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react';
import { EXERCISES, MAP, MAPS } from '../data/maps';
import { RANKS, rankIndex } from '../data/ranks';
import { AXES, ROLES, SKILL } from '../data/skills';
import { axesOf, targetFor, teamCoach } from '../engine/coach';
import { stats, useStore } from '../store';
import { Bar, CopyButton, Emblem, Panel, SKILL_ICON, Slider, TimePicker } from '../components/ui';
import { Radar } from '../components/charts';
import { Scene } from '../components/Scene';
import { Diff, ExerciseBody, PlanView, usePlan } from './Program';
import { SkillSections } from './Setup';
import type { AxisId, MapId, Player } from '../types';

export function SkillsPage() {
  return <><h1>Compétences</h1><p className="lead">Ton programme est recalculé à chaque changement. <a href="#program">Voir le programme</a></p><SkillSections /></>;
}

export function MapsPage() {
  const { s } = useStore(), plan = usePlan(stats(s).day);
  return (
    <><h1>Les quatre maps</h1>
      <div className="maps">{MAPS.map((m) => (
        <a key={m.id} href={`#map-${m.id}`} className="mapcard"><Scene set={m.id} label={`Illustration : ${m.name}`} /><div><h2>{m.name}</h2><p>{m.tag}</p><span>{plan.alloc[m.id] ? `${plan.alloc[m.id]} min aujourd’hui` : 'Pas au programme aujourd’hui'}<ArrowRight size={20} /></span></div></a>
      ))}</div></>
  );
}

const fmtCode = (v: string) => v.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1-');
export function MapPage({ id }: { id: MapId }) {
  const { s, set } = useStore(), m = MAP[id], st = stats(s), r = st.byMap[id];
  const [label, setL] = useState(''), [code, setC] = useState('');
  const ok = /^\d{4}-\d{4}-\d{4}$/.test(code), codes = s.codes[id];
  return (
    <>
      <a className="back" href="#maps"><ArrowLeft size={18} />Les quatre maps</a>
      <section className="hero map"><Scene set={id} label={`Illustration : ${m.name}`} /><div><h1>{m.name}</h1><p>{m.desc}</p>{r && r.w + r.l > 0 && <p><b>{Math.round((r.w / (r.w + r.l)) * 100)} %</b> de victoires sur {r.w + r.l} parties renseignées</p>}</div></section>
      <div className="two">
        <Panel title="Objectifs"><ul className="goals">{m.goals.map((g) => <li key={g}>{g}</li>)}</ul></Panel>
        <Panel title="Codes de map">
          <p className="dim">Ajoute les codes que tu utilises. Aucun n’est proposé ici, car ils ne peuvent pas être vérifiés.</p>
          <ul className="codes">{codes.map((c) => <li key={c.id}><div><b>{c.code}</b><span>{c.label}</span></div><CopyButton text={c.code} /><button className="btn sm" aria-label={`Supprimer ${c.code}`} onClick={() => set((x) => ({ ...x, codes: { ...x.codes, [id]: x.codes[id].filter((y) => y.id !== c.id) } }))}><Trash2 size={16} /></button></li>)}</ul>
          <form className="codeform" onSubmit={(e) => { e.preventDefault(); if (!ok) return; set((x) => ({ ...x, codes: { ...x.codes, [id]: [...x.codes[id], { id: String(Date.now()), code, label: label.trim() || m.short }] } })); setC(''); setL(''); }}>
            <div className="field"><label htmlFor="code">Code à 12 chiffres</label><input id="code" inputMode="numeric" value={code} onChange={(e) => setC(fmtCode(e.target.value))} placeholder="0000-0000-0000" /></div>
            <div className="field"><label htmlFor="clabel">Nom (facultatif)</label><input id="clabel" maxLength={40} value={label} onChange={(e) => setL(e.target.value)} /></div>
            <button className="btn main" disabled={!ok}><Plus size={18} />Enregistrer</button>
          </form>
        </Panel>
      </div>
      <Panel title="Compétences travaillées"><ul className="tags">{m.skills.map((k) => { const I = SKILL_ICON[k], v = s.profile.skills[k]; return <li key={k} className={v?.side ?? ''}><I size={20} strokeWidth={1.6} />{SKILL[k].name}{v && <b>{v.lvl}/10</b>}</li>; })}</ul></Panel>
      <Panel title="Exercices"><div className="timeline"><section className="block">{EXERCISES.filter((e) => e.map === id).map((e) => (
        <details key={e.id}><summary><b>{e.title}</b><Diff n={e.difficulty} /></summary><p>{e.goal}</p><ExerciseBody step={{ ex: e, target: targetFor(e, s.profile.level, st.day) }} /></details>
      ))}</section></div></Panel>
    </>
  );
}

export function RanksPage() {
  const { s } = useStore(), { xp } = stats(s), r = rankIndex(xp), nx = RANKS[r + 1];
  return (
    <><h1>Rangs</h1><p className="lead">Ces rangs mesurent ton assiduité sur ce site. Ils sont indépendants du classement officiel de Fortnite.</p>
      <Panel className="rankhead"><Emblem rank={r} size={190} /><div><h2>{RANKS[r].name}</h2><p>{xp.toLocaleString('fr-FR')} XP</p><Bar value={nx ? (xp - RANKS[r].xp) / (nx.xp - RANKS[r].xp) : 1} label="Progression du rang" /><p className="dim">{nx ? `Encore ${(nx.xp - xp).toLocaleString('fr-FR')} XP avant ${nx.name}.` : 'Tu as atteint le dernier rang.'} 2 XP par minute jouée, 5 par victoire, 50 si tu joues au moins 90 % du programme.</p></div></Panel>
      <ol className="ranks">{RANKS.map((k, i) => <li key={k.name} className={i === r ? 'cur' : ''}><Emblem rank={i} size={96} locked={i > r} /><b>{k.name}</b><span>{k.xp.toLocaleString('fr-FR')} XP</span></li>)}</ol></>
  );
}

const flat = (n: number) => Object.fromEntries(AXES.map((a) => [a.id, n])) as Record<AxisId, number>;
export function TeamPage() {
  const { s, set, launch } = useStore(), t = s.team;
  const [name, setN] = useState(''), [min, setMin] = useState(60), [br, setBr] = useState(true), [show, setShow] = useState(false), [open, setOpen] = useState<string | null>(null);
  const mine = axesOf(s.profile);
  const me: Player = { id: 'me', name: s.profile.name, role: 'Toi', axes: Object.fromEntries(AXES.map((a) => [a.id, mine[a.id] ?? 5])) as Record<AxisId, number> };
  const all = [me, ...t.players];
  const up = (id: string, p: Partial<Player>) => set((x) => ({ ...x, team: { ...x.team, players: x.team.players.map((y) => (y.id === id ? { ...y, ...p } : y)) } }));
  const avg = AXES.map((a) => ({ ...a, v: all.reduce((n, p) => n + p.axes[a.id], 0) / all.length })).sort((a, b) => b.v - a.v);
  const guess = AXES.filter((a) => mine[a.id] == null);
  const plan = all.length > 1 ? teamCoach(all, min, br, s.profile.level, stats(s).day) : null;
  return (
    <><h1>{t.name || 'Ta team'}</h1>
      <p className="lead">La team est enregistrée sur cet appareil seulement. Tes coéquipiers ne sont pas connectés : tu saisis leurs niveaux toi-même, idéalement avec eux.</p>
      <Panel title="Effectif">
        <div className="form"><div className="field"><label htmlFor="tname">Nom de la team</label><input id="tname" maxLength={32} value={t.name} onChange={(e) => set((x) => ({ ...x, team: { ...x.team, name: e.target.value } }))} /></div>
          <form className="field" onSubmit={(e) => { e.preventDefault(); const n = name.trim(); if (!n) return; const id = String(Date.now()); set((x) => ({ ...x, team: { ...x.team, players: [...x.team.players, { id, name: n, role: ROLES[1], axes: flat(5) }] } })); setN(''); setOpen(id); }}>
            <label htmlFor="pname">Ajouter un joueur</label><div className="join"><input id="pname" maxLength={32} value={name} onChange={(e) => setN(e.target.value)} placeholder="Pseudo" /><button className="btn main" disabled={!name.trim() || t.players.length >= 7}><Plus size={18} />Ajouter</button></div></form></div>
        <ul className="roster">
          <li><b>{me.name}</b><span className="dim">Toi, selon tes compétences{guess.length > 0 && ` (5 par défaut en ${guess.map((g) => g.name).join(', ')})`}</span></li>
          {t.players.map((p) => <li key={p.id}><b>{p.name}</b>
            <select aria-label={`Rôle de ${p.name}`} value={p.role} onChange={(e) => up(p.id, { role: e.target.value })}>{ROLES.map((r) => <option key={r}>{r}</option>)}</select>
            <button className="btn sm" aria-expanded={open === p.id} onClick={() => setOpen(open === p.id ? null : p.id)}>Niveaux</button>
            <button className="btn sm" aria-label={`Retirer ${p.name}`} onClick={() => set((x) => ({ ...x, team: { ...x.team, players: x.team.players.filter((y) => y.id !== p.id) } }))}><Trash2 size={16} /></button>
            {open === p.id && <div className="axes">{AXES.map((a) => <Slider key={a.id} id={`${p.id}-${a.id}`} label={a.name} value={p.axes[a.id]} onChange={(v) => up(p.id, { axes: { ...p.axes, [a.id]: v } })} />)}</div>}
          </li>)}
        </ul>
      </Panel>
      {plan ? <>
        <div className="two">
          <Panel title="Comparaison"><Radar sets={all.slice(0, 4).map((p) => ({ name: p.name, v: p.axes }))} />{all.length > 4 && <p className="dim">Le radar montre les quatre premiers joueurs, le tableau les montre tous.</p>}
            <div className="scroll"><table className="hist"><thead><tr><th>Joueur</th>{AXES.map((a) => <th key={a.id}>{a.name}</th>)}</tr></thead><tbody>{all.map((p) => <tr key={p.id}><td>{p.name}</td>{AXES.map((a) => <td key={a.id}>{p.axes[a.id]}</td>)}</tr>)}</tbody></table></div></Panel>
          <Panel title="Forces et faiblesses collectives"><ul className="levels strong">{avg.map((a) => <li key={a.id}><span>{a.name}</span><Bar value={a.v / 10} label={a.name} /><b>{a.v.toFixed(1).replace('.', ',')}</b></li>)}</ul>
            <p>Point fort : <b>{avg[0].name}</b>. À travailler ensemble : <b>{avg[5].name}</b>.</p></Panel>
        </div>
        <Panel title="Entraînement d’équipe"><TimePicker minutes={min} breaks={br} onChange={(m, b) => { setMin(m); setBr(b); }} />{!show && <button className="btn main" onClick={() => setShow(true)}>Générer l’entraînement</button>}</Panel>
        {show && <PlanView plan={plan} startLabel={s.run ? 'Reprendre la session en cours' : 'Lancer en équipe'} onStart={() => { if (!s.run) launch(plan); location.hash = 'train'; }} />}
      </> : <Panel className="empty"><p>Ajoute au moins un coéquipier pour comparer les niveaux et générer un entraînement d’équipe.</p></Panel>}
    </>
  );
}

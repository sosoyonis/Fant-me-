import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import { MAP, MAPS } from '../data/maps';
import { SKILL, SKILLS } from '../data/skills';
import { disk, elapsed, stats, useStore } from '../store';
import { Bar, Chips, CopyButton, Panel, Slider } from '../components/ui';
import { Ring } from '../components/charts';
import { ExerciseBody, usePlan } from './Program';
import type { MapId, MapResult, Run } from '../types';

export const mmss = (ms: number) => { const t = Math.ceil(ms / 1000 - 0.05), h = Math.floor(t / 3600); return `${h ? `${h}:` : ''}${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

export function useNow(on: boolean) {
  const [n, set] = useState(Date.now);
  useEffect(() => { set(Date.now()); if (!on) return; const t = setInterval(() => set(Date.now()), 200); return () => clearInterval(t); }, [on]);
  return n;
}
export function progress(r: Run, now: number) {
  const e = elapsed(r, Math.max(now, r.since ?? 0)), st = r.plan.steps[r.idx];
  const done = st.start * 60000 + e, total = r.plan.total * 60000;
  return { e, st, left: st.min * 60000 - e, pct: st.min ? e / (st.min * 60000) : 0, done, total };
}

export function TrainPage() {
  const { s, launch } = useStore();
  const plan = usePlan(stats(s).day);
  if (!s.run) return (
    <>
      <h1>Chronomètre</h1>
      <Panel className="empty"><p>Aucune session en cours. Ton programme du jour {plan.day} est prêt : {plan.total} minutes, en commençant par {MAP[plan.steps[0].map!].name}.</p>
        <div className="row"><button className="btn main" onClick={() => launch(plan)}><Play size={18} fill="currentColor" />Préparer la session</button><a className="btn" href="#program">Voir le programme</a></div></Panel>
    </>
  );
  return s.run.finished ? <ResultForm key="r" /> : <Timer run={s.run} />;
}

function Timer({ run }: { run: Run }) {
  const { s, set, toggle, skip, restart, finish, quit } = useStore();
  const now = useNow(!!run.since), p = progress(run, now), [end, ask] = useState(false);
  const { st } = p, after = run.plan.steps[run.idx + 1];
  const nextMap = run.plan.steps.slice(run.idx + 1).find((x) => x.map && x.map !== st.map)?.map;
  const code = st.map && s.codes[st.map][0];
  const fresh = !run.since && run.acc === 0;
  return (
    <div className="train">
      <section className="cockpit">
        <Ring value={p.pct}>
          <small>{st.map ? MAP[st.map].name : 'Récupération'}</small>
          <strong role="timer">{mmss(p.left)}</strong>
          <small>sur {st.min} min</small>
        </Ring>
        <div className="ctl">
          <button className="btn main big" onClick={toggle}>{run.since ? <><Pause size={22} fill="currentColor" />Pause</> : <><Play size={22} fill="currentColor" />{fresh ? 'Démarrer' : 'Reprendre'}</>}</button>
          <button className="btn" onClick={restart}><RotateCcw size={18} />Recommencer</button>
          <button className="btn" onClick={skip}><SkipForward size={18} />{after ? 'Exercice suivant' : 'Terminer'}</button>
        </div>
      </section>
      <section className="brief">
        {run.waitMap && st.map && <div className="callout" role="status"><b>{run.idx ? 'Bloc terminé. Lance maintenant' : 'Commence par'} {MAP[st.map].name}.</b>
          {code ? <span>Code : <b>{code.code}</b> <CopyButton text={code.code} /></span> : <a href={`#map-${st.map}`}>Ajouter un code pour cette map</a>}</div>}
        <h1>{st.ex?.title ?? 'Pause'}</h1>
        <p className="lead">{st.ex?.goal ?? st.note}</p>
        {st.ex && <ExerciseBody step={st} />}
        <dl className="global">
          <div><dt>Programme terminé</dt><dd>{Math.floor((p.done / p.total) * 100)} %</dd></div>
          <div><dt>Temps restant total</dt><dd>{mmss(p.total - p.done)}</dd></div>
          <div><dt>Ensuite</dt><dd>{after ? after.ex?.title ?? `Pause de ${after.min} min` : 'Fin de session'}</dd></div>
          <div><dt>Prochaine map</dt><dd>{nextMap ? MAP[nextMap].short : 'Dernière map'}</dd></div>
        </dl>
        <Bar value={p.done / p.total} label="Progression du programme" />
        <div className="segs" aria-hidden>{run.plan.steps.map((x, i) => <i key={i} style={{ flexGrow: x.min }} className={`${i < run.idx ? 'done' : i === run.idx ? 'cur' : ''} ${x.kind}`} />)}</div>
        <div className="row">
          <button className="btn sm" onClick={() => set((x) => ({ ...x, sound: !x.sound }))}>{s.sound ? <Volume2 size={16} /> : <VolumeX size={16} />}{s.sound ? 'Son activé' : 'Son coupé'}</button>
          <label className="switch"><input type="checkbox" checked={s.autoChain} onChange={(e) => set((x) => ({ ...x, autoChain: e.target.checked }))} /><i />Enchaîner les maps</label>
          {end ? <><button className="btn sm" onClick={finish}>Enregistrer mes résultats</button><button className="btn sm" onClick={quit}>Abandonner sans enregistrer</button><button className="btn sm" onClick={() => ask(false)}>Annuler</button></>
            : <button className="btn sm" onClick={() => ask(true)}>Arrêter la session</button>}
        </div>
      </section>
    </div>
  );
}

const FEEL = ['Épuisé', 'Difficile', 'Correct', 'Bien', 'Excellent'];
interface Draft { results: Partial<Record<MapId, MapResult>>; accuracy: number; speed: number; consistency: number; feeling: number; struggles: string[]; note: string; ratings: Record<string, number> }
const DKEY = 'fortnite-training-os.v1.draft';

function ResultForm() {
  const { s, saveSession, quit } = useStore(), run = s.run!;
  const maps = MAPS.filter((m) => run.plan.alloc[m.id]);
  const focus = Object.entries(s.profile.skills).filter(([, k]) => k.side === 'weak').sort((a, b) => a[1].lvl - b[1].lvl).slice(0, 5).map(([id]) => id);
  const [d, setD] = useState<Draft>(() => { try { const x = JSON.parse(disk.get(DKEY) ?? ''); if (x.results) return x; } catch { /* aucun brouillon */ } return { results: {}, accuracy: 50, speed: 5, consistency: 5, feeling: 3, struggles: [], note: '', ratings: {} }; });
  const [drop, ask] = useState(false);
  useEffect(() => disk.set(DKEY, JSON.stringify(d)), [d]);
  const up = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const res = (m: MapId, k: 'w' | 'l', v: string) => { const n = Math.min(999, Math.max(0, Math.floor(Number(v)) || 0)); up({ results: { ...d.results, [m]: { ...(d.results[m] ?? { w: 0, l: 0 }), [k]: n } } }); };
  const close = () => { disk.del(DKEY); };
  return (
    <>
      <h1>Bilan de session</h1>
      <p className="lead">{mmss(run.trained)} d’entraînement effectif. Ces réponses règlent le programme de demain.</p>
      <Panel title="Victoires et défaites par map">
        <div className="wl">{maps.map((m) => (
          <fieldset key={m.id}><legend>{m.name}</legend>
            {(['w', 'l'] as const).map((k) => <div key={k} className="field"><label htmlFor={`${m.id}-${k}`}>{k === 'w' ? 'Victoires' : 'Défaites'}</label><input id={`${m.id}-${k}`} type="number" inputMode="numeric" min={0} value={d.results[m.id]?.[k] || ''} placeholder="0" onChange={(e) => res(m.id, k, e.target.value)} /></div>)}
          </fieldset>
        ))}</div>
      </Panel>
      <div className="two">
        <Panel title="Sensations">
          <Slider id="acc" label="Précision" value={d.accuracy} min={0} max={100} unit=" %" onChange={(accuracy) => up({ accuracy })} />
          <Slider id="spd" label="Vitesse" value={d.speed} onChange={(speed) => up({ speed })} />
          <Slider id="con" label="Régularité" value={d.consistency} onChange={(consistency) => up({ consistency })} />
          <div className="field"><span>Ressenti</span><Chips label="Ressenti" items={FEEL.map((name, i) => ({ id: i + 1, name }))} on={(x) => d.feeling === x} toggle={(feeling) => up({ feeling })} /></div>
        </Panel>
        {focus.length > 0 && <Panel title="Réévalue tes points faibles"><p className="dim">Note-toi honnêtement : ces valeurs alimentent ton radar et le coach.</p>
          {focus.map((id) => <Slider key={id} id={`r-${id}`} label={SKILL[id].name} value={d.ratings[id] ?? s.profile.skills[id].lvl} onChange={(n) => up({ ratings: { ...d.ratings, [id]: n } })} />)}</Panel>}
      </div>
      <Panel title="Difficultés rencontrées">
        <Chips label="Difficultés" items={SKILLS} on={(x) => d.struggles.includes(x)} toggle={(x) => up({ struggles: d.struggles.includes(x) ? d.struggles.filter((y) => y !== x) : [...d.struggles, x] })} />
        <div className="field"><label htmlFor="note">Note libre (facultatif)</label><textarea id="note" rows={3} maxLength={600} value={d.note} onChange={(e) => up({ note: e.target.value })} placeholder="Exemple : je rate mes retakes quand il a la hauteur" /></div>
        <div className="row">
          <button className="btn main" onClick={() => { close(); saveSession(d); location.hash = 'dashboard'; }}>Enregistrer et adapter demain</button>
          <button className="btn" onBlur={() => ask(false)} onClick={() => { if (drop) { close(); quit(); } else ask(true); }}>{drop ? 'Confirmer : supprimer cette session' : 'Ne pas enregistrer'}</button>
        </div>
      </Panel>
    </>
  );
}

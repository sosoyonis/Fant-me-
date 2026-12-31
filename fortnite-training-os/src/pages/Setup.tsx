import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Volume2 } from 'lucide-react';
import { GOALS, LEVELS, PLATFORMS } from '../data/skills';
import { beep, copy, EMPTY, parseBackup, storageOk, useStore } from '../store';
import { Chips, Panel, SkillPicker, TimePicker } from '../components/ui';
import { Scene } from '../components/Scene';
import type { Level, Side } from '../types';

export function Identity() {
  const { s: { profile: p }, setProfile } = useStore();
  return (
    <div className="form">
      <div className="field"><label htmlFor="name">Pseudo Fortnite</label><input id="name" maxLength={32} autoComplete="off" value={p.name} onChange={(e) => setProfile({ name: e.target.value })} placeholder="Ton pseudo en jeu" /></div>
      <div className="field"><label htmlFor="team">Team (facultatif)</label><input id="team" maxLength={32} autoComplete="off" value={p.team} onChange={(e) => setProfile({ team: e.target.value })} placeholder="Nom de ta team" /></div>
      <div className="field"><span>Plateforme</span><Chips label="Plateforme" items={PLATFORMS.map((x) => ({ id: x, name: x }))} on={(x) => p.platform === x} toggle={(platform) => setProfile({ platform })} /></div>
      <div className="field"><span>Niveau</span><Chips label="Niveau" items={LEVELS.map((name, id) => ({ id, name }))} on={(x) => p.level === x} toggle={(l) => setProfile({ level: l as Level })} /></div>
      <div className="field"><label htmlFor="years">Années d’expérience</label><input id="years" type="number" inputMode="decimal" min={0} max={15} step={0.5} value={p.years} onChange={(e) => setProfile({ years: Math.min(15, Math.max(0, Number(e.target.value) || 0)) })} /></div>
    </div>
  );
}

export function Goals() {
  const { s: { profile: p }, setProfile } = useStore();
  return (
    <div className="form one">
      <div className="field"><span>Tes objectifs</span><Chips label="Objectifs" items={GOALS} on={(g) => p.goals.includes(g)} toggle={(g) => setProfile({ goals: p.goals.includes(g) ? p.goals.filter((x) => x !== g) : [...p.goals, g] })} /></div>
      <div className="field"><label htmlFor="goalText">Un objectif plus précis (facultatif)</label><input id="goalText" value={p.goalText} maxLength={200} onChange={(e) => setProfile({ goalText: e.target.value })} placeholder="Exemple : mieux gérer mes matériaux en fin de partie" /></div>
    </div>
  );
}

export function SkillSections() {
  const { s: { profile: p }, setProfile } = useStore();
  const n = (d: Side) => Object.values(p.skills).filter((x) => x.side === d).length;
  const sec = (side: Side, title: string, help: string, key: 'strongText' | 'weakText', label: string, ph: string) => (
    <Panel className="skillsec" title={title} aside={<span className="count">{n(side)} sélectionnée{n(side) > 1 ? 's' : ''}</span>}>
      <p className="dim">{help}</p>
      <SkillPicker side={side} skills={p.skills} onChange={(skills) => setProfile({ skills })} />
      <div className="field"><label htmlFor={key}>{label}</label><textarea id={key} rows={3} maxLength={600} value={p[key]} onChange={(e) => setProfile({ [key]: e.target.value })} placeholder={ph} /></div>
    </Panel>
  );
  return (
    <div className="two">
      {sec('strong', 'Mes points forts', 'Touche une carte, puis règle ton niveau de 1 à 10.', 'strongText', 'Décris tes points forts', 'Exemple : je suis très rapide en free build')}
      {sec('weak', 'Mes points faibles', 'Une compétence déjà choisie en point fort bascule ici si tu la touches.', 'weakText', 'Décris tes points faibles', 'Exemple : je rate mes edits sous pression et je perds souvent mes box fights')}
    </div>
  );
}

export function Onboarding() {
  const { s, set, setProfile } = useStore();
  const [step, go] = useState(0);
  const p = s.profile;
  const steps = ['Accueil', 'Identité', 'Compétences', 'Objectifs et temps'];
  const bad = step === 1 ? (!p.name.trim() ? 'Entre ton pseudo pour continuer.' : !p.platform ? 'Choisis ta plateforme pour continuer.' : '')
    : step === 2 && !Object.values(p.skills).some((k) => k.side === 'weak') && !p.weakText.trim() ? 'Choisis au moins un point faible, ou décris-le, pour personnaliser ton programme.' : '';
  const move = (n: number) => { go(n); scrollTo(0, 0); };
  if (step === 0) return (
    <main className="intro">
      <Scene label="Structure de construction en 3D qui s’assemble pièce par pièce" />
      <div className="introtext">
        <h1>FORTNITE TRAINING OS</h1>
        <p className="sub">PERSONALIZED COMPETITIVE COACH</p>
        <p>Indique tes forces, tes faiblesses et ton temps. Tu reçois un programme minuté sur quatre maps 1v1, qui s’ajuste après chaque session.</p>
        <button className="btn main" onClick={() => move(1)}>{p.name ? 'Reprendre mon profil' : 'Créer mon profil'}<ArrowRight size={20} /></button>
      </div>
      <p className="legal">Projet de fan, sans lien avec Epic Games.</p>
    </main>
  );
  return (
    <main className="setup">
      <div className="steps">{steps.slice(1).map((x, i) => <span key={x} className={i + 1 <= step ? 'on' : ''} aria-current={i + 1 === step ? 'step' : undefined}>{x}</span>)}</div>
      <div className="page" key={step}>
        <h1>{['', 'Qui joue ?', 'Ton profil de jeu', 'Ton cadre'][step]}</h1>
        {step === 1 && <Panel><Identity /></Panel>}
        {step === 2 && <SkillSections />}
        {step === 3 && <><Panel><Goals /></Panel><Panel title="Temps disponible par jour"><TimePicker minutes={p.minutes} breaks={p.breaks} onChange={(minutes, breaks) => setProfile({ minutes, breaks })} /></Panel></>}
      </div>
      <footer className="dock">
        <button className="btn" onClick={() => move(step - 1)}><ArrowLeft size={18} />Retour</button>
        <span className="dim" aria-live="polite">{bad}</span>
        <button className="btn main" disabled={!!bad} onClick={() => { if (step < 3) move(step + 1); else { set((x) => ({ ...x, ready: true, profile: { ...x.profile, name: x.profile.name.trim() } })); location.hash = 'program'; scrollTo(0, 0); } }}>{step < 3 ? 'Continuer' : 'Générer mon programme'}<ArrowRight size={18} /></button>
      </footer>
    </main>
  );
}

export function ProfilePage() {
  const { s, set, setProfile } = useStore();
  const [back, setBack] = useState(''), [msg, setMsg] = useState(''), [sure, setSure] = useState(false);
  return (
    <>
      <h1>Profil</h1>
      <p className="lead">Chaque modification est enregistrée automatiquement.</p>
      <Panel title="Identité"><Identity /></Panel>
      <Panel title="Objectifs"><Goals /></Panel>
      <Panel title="Temps disponible par jour"><TimePicker minutes={s.profile.minutes} breaks={s.profile.breaks} onChange={(minutes, breaks) => setProfile({ minutes, breaks })} /></Panel>
      <Panel title="Chronomètre">
        <div className="row">
          <label className="switch"><input type="checkbox" checked={s.sound} onChange={(e) => set((x) => ({ ...x, sound: e.target.checked }))} /><i />Signal sonore à chaque changement</label>
          <label className="switch"><input type="checkbox" checked={s.autoChain} onChange={(e) => set((x) => ({ ...x, autoChain: e.target.checked }))} /><i />Enchaîner les maps sans attendre</label>
          <button className="btn sm" onClick={() => beep([880, 880])}><Volume2 size={16} />Tester le son</button>
        </div>
      </Panel>
      <Panel title="Sauvegarde">
        <p className="dim">{storageOk ? 'Tes données restent dans ce navigateur, sur cet appareil. Copie-les pour les transférer ou les garder en sécurité.' : 'Ce navigateur bloque la sauvegarde. Copie tes données avant de fermer la page.'}</p>
        <div className="row">
          <button className="btn" onClick={async () => setMsg((await copy(JSON.stringify(s))) ? 'Sauvegarde copiée. Colle-la dans une note.' : 'Copie refusée par le navigateur.')}>Copier ma sauvegarde</button>
        </div>
        <div className="field"><label htmlFor="restore">Restaurer une sauvegarde</label><textarea id="restore" rows={3} value={back} onChange={(e) => setBack(e.target.value)} placeholder="Colle ici le texte copié" /></div>
        <div className="row">
          <button className="btn" disabled={!back.trim()} onClick={() => { const b = parseBackup(back); if (b) { set(() => b); setBack(''); setMsg('Sauvegarde restaurée.'); } else setMsg('Ce texte n’est pas une sauvegarde valide. Rien n’a changé.'); }}>Restaurer</button>
          <button className="btn" onClick={() => { if (sure) { set(() => EMPTY); location.hash = ''; } else setSure(true); }} onBlur={() => setSure(false)}><RotateCcw size={16} />{sure ? 'Confirmer : tout effacer' : 'Tout effacer'}</button>
        </div>
        <p aria-live="polite">{msg}</p>
      </Panel>
    </>
  );
}

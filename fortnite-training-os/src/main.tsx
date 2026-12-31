import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CalendarRange, Gem, LayoutDashboard, Map as MapIcon, SlidersHorizontal, Timer, UserRound, Users } from 'lucide-react';
import '@fontsource-variable/saira/wght.css';
import '@fontsource/saira-extra-condensed/latin-700.css';
import './styles.css';
import { MAP } from './data/maps';
import { RANKS, rankIndex } from './data/ranks';
import { Particles } from './components/Scene';
import { Emblem, Modal } from './components/ui';
import { beep, Provider, stats, useStore } from './store';
import { Dashboard } from './pages/Dashboard';
import { ProgramPage } from './pages/Program';
import { mmss, progress, TrainPage, useNow } from './pages/Train';
import { MapPage, MapsPage, RanksPage, SkillsPage, TeamPage } from './pages/Others';
import { Onboarding, ProfilePage } from './pages/Setup';
import type { MapId } from './types';

const NAV = [
  ['dashboard', 'Accueil', LayoutDashboard], ['skills', 'Compétences', SlidersHorizontal], ['program', 'Programme', CalendarRange], ['maps', 'Maps', MapIcon],
  ['train', 'Chrono', Timer], ['team', 'Team', Users], ['ranks', 'Rangs', Gem], ['profile', 'Profil', UserRound],
] as const;

function useRoute() {
  const get = () => location.hash.slice(1) || 'dashboard';
  const [r, set] = useState(get);
  useEffect(() => { const f = () => { set(get()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return r;
}

function View({ r }: { r: string }) {
  if (r.startsWith('map-') && r.slice(4) in MAP) return <MapPage id={r.slice(4) as MapId} />;
  switch (r) {
    case 'skills': return <SkillsPage />;
    case 'program': return <ProgramPage />;
    case 'maps': return <MapsPage />;
    case 'train': return <TrainPage />;
    case 'team': return <TeamPage />;
    case 'ranks': return <RanksPage />;
    case 'profile': return <ProfilePage />;
    default: return <Dashboard />;
  }
}

/** Chrono réduit, visible sur les autres pages pendant une session. */
function MiniTimer() {
  const { s: { run } } = useStore(), now = useNow(!!run?.since);
  if (!run) return null;
  const p = progress(run, now);
  return <a className="minitimer" href="#train"><Timer size={18} />{run.finished ? 'Remplir le bilan' : <><b>{mmss(p.left)}</b><span>{p.st.ex?.title ?? 'Pause'}{run.since ? '' : ' (en pause)'}</span></>}</a>;
}

function RankUp() {
  const { s, set } = useStore(), r = rankIndex(stats(s).xp), up = r > s.seenRank;
  const close = () => set((x) => ({ ...x, seenRank: r }));
  useEffect(() => { if (up && s.sound) beep([392, 523, 659, 784, 1047]); }, [up]);
  return up ? <Modal title="Nouveau rang" onClose={close}><div className="unlock"><div className="burst" aria-hidden />{<Emblem rank={r} size={220} />}<h2>{RANKS[r].name}</h2><p>Nouveau rang débloqué.</p><button className="btn main" autoFocus onClick={close}>Continuer</button></div></Modal> : null;
}

function App() {
  const { s } = useStore(), r = useRoute();
  if (!s.ready) return <><Particles /><Onboarding /></>;
  return (
    <><Particles />
      <nav aria-label="Navigation principale"><a className="logo" href="#dashboard" aria-label="Fortnite Training OS, accueil">TOS</a>
        {NAV.map(([id, name, I]) => <a key={id} href={`#${id}`} aria-current={r === id || (id === 'maps' && r.startsWith('map-')) ? 'page' : undefined}><I size={22} strokeWidth={1.6} /><span>{name}</span></a>)}</nav>
      <main className="page" key={r}><View r={r} /></main>
      {r !== 'train' && <MiniTimer />}<RankUp /></>
  );
}

createRoot(document.getElementById('root')!).render(<Provider><App /></Provider>);

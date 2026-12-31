import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { axesOf } from './engine/coach';
import { sessionXp } from './data/ranks';
import type { Plan, Profile, Run, Session, State } from './types';

const KEY = 'fortnite-training-os.v1', BEAT = `${KEY}.beat`;

export const EMPTY: State = {
  ready: false,
  profile: { name: '', platform: '', level: 1, team: '', years: 1, goals: [], goalText: '', minutes: 60, breaks: true, skills: {}, strongText: '', weakText: '' },
  sessions: [], codes: { box: [], build: [], piece: [], real: [] },
  team: { name: '', players: [] }, run: null, seenRank: 0, sound: true, autoChain: false,
};

const merge = (raw: Partial<State>): State => ({
  ...EMPTY, ...raw, profile: { ...EMPTY.profile, ...raw.profile }, codes: { ...EMPTY.codes, ...raw.codes }, team: { ...EMPTY.team, ...raw.team },
});

export let storageOk = true;
export const disk = {
  get(k: string) { try { return localStorage.getItem(k); } catch { storageOk = false; return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { storageOk = false; } },
  del(k: string) { try { localStorage.removeItem(k); } catch { storageOk = false; } },
};

function load(): State {
  try {
    const s = merge(JSON.parse(disk.get(KEY) ?? '{}'));
    // Une session laissée ouverte reprend en pause, à la dernière seconde vue.
    if (s.run?.since) {
      const beat = Number(disk.get(BEAT)) || s.run.since;
      s.run = { ...s.run, acc: s.run.acc + Math.max(0, beat - s.run.since), since: null };
    }
    return s;
  } catch { return EMPTY; }
}

export function parseBackup(text: string): State | null {
  try {
    const o = JSON.parse(text);
    if (!o || typeof o !== 'object' || typeof o.profile?.name !== 'string' || !Array.isArray(o.sessions)) return null;
    return merge({ ...o, run: null });
  } catch { return null; }
}

// ---------- Son ----------
let ctx: AudioContext | null = null;
export function beep(notes: number[]) {
  try {
    ctx ??= new AudioContext(); void ctx.resume();
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * 0.16;
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.25, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + 0.32);
    });
  } catch { /* audio indisponible */ }
}

// ---------- Chronomètre ----------
export const elapsed = (r: Run, now = Date.now()) => Math.min(r.acc + (r.since ? now - r.since : 0), r.plan.steps[r.idx].min * 60000);

function next(r: Run, spent: number, carry: number, auto: boolean, running: boolean, now: number): Run {
  const cur = r.plan.steps[r.idx];
  const trained = r.trained + (cur.kind === 'exercise' ? spent : 0);
  if (r.idx + 1 >= r.plan.steps.length) return { ...r, trained, acc: spent, since: null, finished: true, waitMap: false };
  const nx = r.plan.steps[r.idx + 1];
  const lastMap = r.plan.steps.slice(0, r.idx + 1).findLast((s) => s.map)?.map;
  const wait = nx.kind === 'exercise' && nx.map !== lastMap && !auto;
  return { ...r, idx: r.idx + 1, trained, acc: wait ? 0 : carry, since: wait || !running ? null : now, waitMap: wait };
}

export function advance(r: Run, now: number, auto: boolean): Run {
  let cur = r;
  while (cur.since && !cur.finished) {
    const dur = cur.plan.steps[cur.idx].min * 60000, e = cur.acc + now - cur.since;
    if (e < dur) break;
    cur = next(cur, dur, e - dur, auto, true, now);
  }
  return cur;
}

interface Api {
  s: State;
  set: (f: (s: State) => State) => void;
  setProfile: (p: Partial<Profile>) => void;
  launch: (p: Plan) => void;
  toggle: () => void;
  skip: () => void;
  restart: () => void;
  finish: () => void;
  quit: () => void;
  saveSession: (x: Omit<Session, 'id' | 'ts' | 'axes' | 'xp' | 'kind' | 'day' | 'planned' | 'trained' | 'alloc'>) => void;
}
const Ctx = createContext<Api>(null!);
export const useStore = () => useContext(Ctx);

export function Provider({ children }: { children: ReactNode }) {
  const [s, set] = useState(load);
  const ref = useRef(s); ref.current = s;
  useEffect(() => disk.set(KEY, JSON.stringify(s)), [s]);

  const running = !!s.run?.since;
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      const { run, autoChain, sound } = ref.current;
      if (!run?.since) return;
      const now = Date.now();
      disk.set(BEAT, String(now));
      const n = advance(run, now, autoChain);
      if (n === run) return;
      if (sound) beep(n.finished ? [523, 659, 784, 1047] : n.waitMap ? [659, 880, 1175] : [880, 880]);
      set((x) => ({ ...x, run: n }));
    }, 250);
    return () => clearInterval(t);
  }, [running]);

  const upRun = useCallback((f: (r: Run, st: State) => Run | null) => set((x) => (x.run ? { ...x, run: f(x.run, x) } : x)), []);
  const api = useMemo<Omit<Api, 's'>>(() => ({
    set,
    setProfile: (p) => set((x) => ({ ...x, profile: { ...x.profile, ...p } })),
    launch: (plan) => set((x) => ({ ...x, run: { plan, idx: 0, acc: 0, since: null, trained: 0, waitMap: true, finished: false } })),
    toggle: () => {
      if (ref.current.sound) beep(ref.current.run?.since ? [440] : [660]);
      const now = Date.now();
      upRun((r) => (r.since ? { ...r, acc: elapsed(r, now), since: null } : { ...r, since: now, waitMap: false }));
    },
    skip: () => {
      if (ref.current.sound) beep([880, 880]);
      const now = Date.now();
      upRun((r, x) => next(r, elapsed(r, now), 0, x.autoChain, !!r.since, now));
    },
    restart: () => upRun((r) => ({ ...r, acc: 0, since: r.since ? Date.now() : null })),
    finish: () => {
      const now = Date.now();
      upRun((r) => { const e = elapsed(r, now); return { ...r, trained: r.trained + (r.plan.steps[r.idx].kind === 'exercise' ? e : 0), acc: e, since: null, finished: true, waitMap: false }; });
    },
    quit: () => set((x) => ({ ...x, run: null })),
    saveSession: (d) => set((x) => {
      if (!x.run) return x;
      const { plan, trained } = x.run;
      const skills = { ...x.profile.skills };
      for (const [id, lvl] of Object.entries(d.ratings)) if (skills[id]) skills[id] = { ...skills[id], lvl };
      const profile = { ...x.profile, skills };
      const min = Math.round(trained / 6000) / 10;
      const wins = Object.values(d.results).reduce((t, r) => t + r.w, 0);
      const ses: Session = {
        ...d, id: crypto.randomUUID?.() ?? String(Date.now()), ts: Date.now(), kind: plan.kind, day: plan.day, planned: plan.total, trained: min,
        alloc: plan.alloc, axes: axesOf(profile), xp: sessionXp(min, wins, plan.total - plan.breakMin),
      };
      return { ...x, profile, sessions: [...x.sessions, ses], run: null };
    }),
  }), [upRun]);

  return <Ctx.Provider value={{ s, ...api }}>{children}</Ctx.Provider>;
}

// ---------- Statistiques dérivées, uniquement depuis les données saisies ----------
export function stats(s: State) {
  let w = 0, l = 0;
  const byMap: Record<string, { w: number; l: number }> = {};
  for (const x of s.sessions) for (const [m, r] of Object.entries(x.results)) { w += r.w; l += r.l; const b = (byMap[m] ??= { w: 0, l: 0 }); b.w += r.w; b.l += r.l; }
  const lv = Object.values(s.profile.skills).map((k) => k.lvl);
  return {
    xp: s.sessions.reduce((t, x) => t + x.xp, 0),
    trained: s.sessions.reduce((t, x) => t + x.trained, 0),
    count: s.sessions.length, w, l, byMap,
    wr: w + l ? Math.round((w / (w + l)) * 100) : null,
    general: lv.length ? Math.round((lv.reduce((a, b) => a + b, 0) / lv.length) * 10) : null,
    day: s.sessions.filter((x) => x.kind === 'solo').length + 1,
  };
}

export async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
    document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok;
  }
}

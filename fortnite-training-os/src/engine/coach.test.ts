import { describe, expect, it } from 'vitest';
import { MAP_IDS } from '../data/maps';
import { TIMES } from '../data/skills';
import type { Profile, Session } from '../types';
import { localCoach, readText, teamCoach } from './coach';
import { isExact } from './provider';

const P = (o: Partial<Profile> = {}): Profile => ({ name: 'T', platform: 'PC', level: 1, team: '', years: 2, goals: [], goalText: '', minutes: 120, breaks: false, skills: {}, strongText: '', weakText: '', ...o });
const pick = (strong: string[], weak: string[]) => Object.fromEntries([...strong.map((s) => [s, { side: 'strong', lvl: 8 }]), ...weak.map((s) => [s, { side: 'weak', lvl: 3 }])]);
const S = (o: Partial<Session>): Session => ({ id: '1', ts: 0, kind: 'solo', day: 1, planned: 120, trained: 120, alloc: { box: 30, build: 30, piece: 30, real: 30 }, results: {}, accuracy: 50, speed: 6, consistency: 6, feeling: 3, struggles: [], note: '', ratings: {}, axes: {}, xp: 0, ...o });
const run = (p: Profile, minutes = 120, breaks = false, sessions: Session[] = [], day = 1) => localCoach({ profile: p, sessions, day, minutes, breaks });

describe('coach', () => {
  it('le total est exact pour toute durée, avec ou sans pauses, sur 30 jours', () => {
    const p = P({ skills: pick(['freebuild'], ['boxfight', 'aim']) });
    for (const t of [...TIMES, ...Array.from({ length: 716 }, (_, i) => i + 5)]) for (const b of [true, false]) {
      const plan = run(p, t, b, [], (t % 30) + 1);
      expect(isExact(plan, t), `${t} ${b}`).toBe(true);
      expect(MAP_IDS.reduce((s, m) => s + plan.alloc[m], 0) + plan.breakMin).toBe(t);
      for (const m of MAP_IDS) expect(plan.steps.filter((s) => s.map === m).reduce((x, s) => x + s.min, 0)).toBe(plan.alloc[m]);
      if (t >= 12) expect(MAP_IDS.every((m) => plan.alloc[m] >= 3), `4 maps ${t}`).toBe(true);
    }
  });
  it("exemple du cahier des charges : le box PVP domine, le build fight n'est pas prioritaire", () => {
    const { alloc } = run(P({ skills: pick(['freebuild', 'edits', 'retakes'], ['boxfight', 'aim', 'piece']) }));
    expect(alloc.box).toBeGreaterThan(alloc.piece); expect(alloc.piece).toBeGreaterThan(alloc.build);
  });
  it('profils opposés, programmes opposés', () => {
    expect(run(P({ skills: pick(['boxfight', 'shotgun'], ['freebuild', 'tripleEdits', 'retakes']) })).alloc.build).toBeGreaterThan(50);
    expect(run(P({ skills: pick(['freebuild'], ['gamesense', 'mats', 'realistic']) })).alloc.real).toBeGreaterThan(45);
  });
  it('comprend la phrase exemple', () => {
    const r = readText('Je suis très rapide en free build, mais je rate mes edits sous pression et je perds souvent mes box fights.', 'strong');
    expect(Object.fromEntries(r)).toMatchObject({ freebuild: 'strong', edits: 'weak', pressure: 'weak', boxfight: 'weak' });
    expect(r.has('build')).toBe(false);
  });
  it('perdre en piece control augmente progressivement sa part', () => {
    const p = P({ skills: pick([], ['boxfight', 'piece']) });
    const bad = S({ results: { box: { w: 8, l: 2 }, piece: { w: 1, l: 9 } } });
    const a = [0, 1, 2].map((n) => run(p, 120, false, Array(n).fill(bad), 5).alloc.piece);
    expect(a[1]).toBeGreaterThan(a[0]); expect(a[2]).toBeGreaterThanOrEqual(a[1]);
  });
  it('les jours diffèrent', () => {
    const p = P({ skills: pick([], ['boxfight']) });
    const sig = new Set(Array.from({ length: 30 }, (_, d) => JSON.stringify(run(p, 120, true, [], d + 1).steps.map((s) => [s.ex?.id, s.min, s.target]))));
    expect(sig.size).toBeGreaterThanOrEqual(28);
  });
  it("équipe : cible la faiblesse collective", () => {
    const ax = { aim: 8, build: 8, edit: 8, piece: 2, box: 8, sense: 8 };
    const plan = teamCoach([{ id: 'a', name: 'A', role: '', axes: ax }, { id: 'b', name: 'B', role: '', axes: { ...ax, piece: 4 } }], 90, true, 1, 1);
    expect(isExact(plan, 90)).toBe(true);
    expect(Math.max(...Object.values(plan.alloc))).toBe(plan.alloc.piece);
  });
});

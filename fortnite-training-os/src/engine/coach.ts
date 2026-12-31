import { EXERCISES, MAP, MAP_IDS } from '../data/maps';
import { AXES, fmtMin, GOALS, SKILL, SKILLS } from '../data/skills';
import type { AxisId, Exercise, Factor, MapId, Plan, Player, Profile, Session, Step } from '../types';

export interface CoachInput { profile: Profile; sessions: Session[]; day: number; minutes: number; breaks: boolean }

const zero = (): Record<MapId, number> => ({ box: 0, build: 0, piece: 0, real: 0 });
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export const PHASES = [
  { name: 'Fondations', desc: 'Répétitions propres, vitesse contrôlée.', from: 1, to: 7 },
  { name: 'Correction', desc: 'Pression maximale sur les faiblesses.', from: 8, to: 15 },
  { name: 'Pression', desc: 'Les techniques tiennent-elles en duel ?', from: 16, to: 23 },
  { name: 'Performance', desc: 'Conditions de partie et régularité.', from: 24, to: 30 },
];
export const cycleDay = (day: number) => ((day - 1) % 30) + 1;
export const phaseOf = (day: number) => PHASES.find((p) => cycleDay(day) <= p.to)!;
const PHASE_BONUS: Record<string, Partial<Record<MapId, number>>> = {
  Fondations: { build: 0.25, box: 0.1 }, Correction: {}, Pression: { box: 0.15, real: 0.3 }, Performance: { real: 0.5 },
};
const DAY_FOCUS: MapId[] = ['box', 'piece', 'build', 'real'];

// ---------- Lecture des textes libres ----------
export const normalize = (t: string) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’]/g, "'");
const NEG = /\b(rate|rates|loupe|perd|perds|mal|mauvais|mauvaise|faible|difficile|difficulte|lent|lente|panique|manque|galere|nul|nulle|stress|erreurs?|pas|jamais)\b/;
const POS = /\b(rapide|bon|bonne|bons|bien|fort|forte|maitrise|gagne|facile|excellent|solide|a l'aise)\b/;

/** Compétences citées, avec leur polarité : une phrase « mais je rate mes edits » compte comme faiblesse où qu'elle soit écrite. */
export function readText(text: string, fallback: 'strong' | 'weak') {
  const out = new Map<string, 'strong' | 'weak'>();
  for (const part of normalize(text).split(/[.;!?\n]|\bmais\b|\bpar contre\b|\bcependant\b|\bsauf\b/)) {
    const side = NEG.test(part) ? 'weak' : POS.test(part) ? 'strong' : fallback;
    let rest = part;
    // Les expressions composées d'abord, pour que « free build » ne compte pas aussi comme « build ».
    for (const s of [...SKILLS].sort((a, b) => b.words.source.length - a.words.source.length)) {
      if (s.id === 'build' || s.id === 'edits' || s.id === 'aim') continue;
      if (s.words.test(rest)) { out.set(s.id, side); rest = rest.replace(new RegExp(s.words.source, 'g'), ' '); }
    }
    for (const id of ['build', 'edits', 'aim']) if (SKILL[id].words.test(rest)) out.set(id, side);
  }
  return out;
}

// ---------- Besoin par map ----------
function needs({ profile: p, sessions, day }: CoachInput) {
  const f: Record<MapId, Factor[]> = { box: [], build: [], piece: [], real: [] };
  const add = (m: MapId, label: string, value: number) => { if (Math.abs(value) >= 0.02) f[m].push({ label, value }); };
  const spread = (id: string, k: number, label: string) => {
    for (const m of MAP_IDS) add(m, label, (SKILL[id].w[m] ?? 0) * k);
  };

  const base = [
    { box: 1.0, build: 1.2, piece: 0.8, real: 0.7 }, { box: 1.1, build: 1.0, piece: 1.0, real: 0.8 },
    { box: 1.1, build: 0.9, piece: 1.1, real: 0.9 }, { box: 1.0, build: 0.8, piece: 1.1, real: 1.2 },
  ][p.level];
  for (const m of MAP_IDS) add(m, 'Base de ton niveau', base[m]);

  // On moyenne par nombre de cartes : cocher 12 faiblesses ne doit pas écraser le reste.
  const weak = Object.entries(p.skills).filter(([, s]) => s.side === 'weak');
  const strong = Object.entries(p.skills).filter(([, s]) => s.side === 'strong');
  const wk = 1 / Math.max(1, Math.sqrt(weak.length / 3)), sk = 1 / Math.max(1, Math.sqrt(strong.length / 3));
  for (const [id, s] of weak) spread(id, ((11 - s.lvl) / 10) * 1.5 * wk, `${SKILL[id].name} à renforcer (${s.lvl}/10)`);
  for (const [id, s] of strong) spread(id, (-s.lvl / 10) * 0.3 * sk, `${SKILL[id].name} déjà solide (${s.lvl}/10)`);

  const cited = new Map([...readText(p.strongText, 'strong'), ...readText(p.weakText, 'weak'), ...readText(p.goalText, 'weak')]);
  for (const [id, side] of cited) spread(id, side === 'weak' ? 0.5 : -0.15, `« ${SKILL[id].name} » dans tes commentaires`);

  for (const g of GOALS) if (p.goals.includes(g.id)) for (const m of MAP_IDS) add(m, `Objectif : ${g.name}`, (g.w[m] ?? 0) * 0.6 / Math.sqrt(p.goals.length));

  // Résultats : les plus récents pèsent le plus, et peu de parties = peu de poids.
  const recent = sessions.slice(-6).reverse();
  for (const m of MAP_IDS) {
    let w = 0, n = 0;
    recent.forEach((s, i) => { const r = s.results[m]; if (r) { const k = 0.75 ** i; w += r.w * k; n += (r.w + r.l) * k; } });
    if (n > 0) add(m, `${Math.round((w / n) * 100)} % de victoires récentes`, (0.55 - w / n) * 2.6 * Math.min(1, n / 6));
  }
  const last = recent[0];
  if (last) {
    for (const id of last.struggles) if (SKILL[id]) spread(id, 0.6, `${SKILL[id].name} : difficulté de ta dernière session`);
    for (const id of readText(last.note, 'weak').entries()) if (id[1] === 'weak') spread(id[0], 0.35, `« ${SKILL[id[0]].name} » dans ta dernière note`);
    if (last.accuracy < 40) add('box', `Précision à ${last.accuracy} %`, 0.4);
    if (last.speed <= 4) add('build', `Vitesse à ${last.speed}/10`, 0.4);
    if (last.consistency <= 4) { add('piece', `Régularité à ${last.consistency}/10`, 0.25); add('real', `Régularité à ${last.consistency}/10`, 0.25); }
  }

  const ph = phaseOf(day);
  for (const m of MAP_IDS) add(m, `Phase ${ph.name}`, PHASE_BONUS[ph.name][m] ?? 0);
  add(DAY_FOCUS[(day - 1) % 4], 'Focus tournant du jour', 0.3);
  return f;
}

// ---------- Répartition exacte ----------
export function breaksFor(total: number): number[] {
  if (total < 60) return [];
  const n = Math.max(1, Math.floor((total - 1) / 55));
  return Array.from({ length: n }, (_, i) => (total >= 240 && i % 3 === 2 ? 20 : 5));
}

export function allocate(work: number, score: Record<MapId, number>): Record<MapId, number> {
  const out = zero();
  const order = [...MAP_IDS].sort((a, b) => score[b] - score[a]);
  // Sous 12 min, un bloc de moins de 3 min n'a aucun intérêt : on garde les maps prioritaires.
  const used = order.slice(0, Math.max(1, Math.min(4, Math.floor(work / 3))));
  const step = work >= 60 ? 5 : 1;
  const floor = work < 12 ? Math.min(3, work) : Math.max(3, Math.round((work * 0.1) / step) * step);
  const free = work - floor * used.length;
  const units = Math.floor(free / step);
  const p = used.map((m) => Math.max(0.15, score[m]) ** 1.5), tot = sum(p);
  const raw = p.map((x) => (x / tot) * units), int = raw.map(Math.floor);
  raw.map((x, i) => [x - int[i], i]).sort((a, b) => b[0] - a[0]).slice(0, units - sum(int)).forEach(([, i]) => int[i]++);
  used.forEach((m, i) => { out[m] = floor + int[i] * step; });
  out[used[0]] += free - units * step;
  return out;
}

const noise = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

function splitMinutes(total: number, parts: number, lastBonus: boolean) {
  const w = Array.from({ length: parts }, (_, i) => (lastBonus && parts > 1 && i === parts - 1 ? 1.4 : 1));
  const step = total >= parts * 10 ? 5 : 1;
  const out = w.map((x) => Math.max(1, Math.floor((total * x) / sum(w) / step) * step));
  let rest = total - sum(out);
  for (let i = parts - 1; rest > 0; i = (i - 1 + parts) % parts) { const d = Math.min(step, rest); out[i] += d; rest -= d; }
  return out;
}

export function targetFor(ex: Exercise, level: number, day: number) {
  const a = ex.scale[level], b = ex.scale[Math.min(3, level + 1)];
  const week = Math.min(3, Math.floor((cycleDay(day) - 1) / 7));
  return ex.target.replace('{n}', String(Math.round(a + (b - a) * week * 0.22)));
}

export function buildSteps(alloc: Record<MapId, number>, order: MapId[], breaks: number[], urgency: Record<string, number>, level: number, day: number): Step[] {
  const work = sum(Object.values(alloc));
  const rounds = Math.max(1, Math.ceil(work / 200));
  const used = new Map<string, number>();
  const seq: Step[] = [];
  for (let r = 0; r < rounds; r++) {
    for (const m of order) {
      // Bornes cumulées : la somme des tours redonne exactement le total de la map.
      const mins = Math.round((alloc[m] * (r + 1)) / rounds) - Math.round((alloc[m] * r) / rounds);
      if (mins <= 0) continue;
      const count = mins < 7 ? 1 : mins < 16 ? 2 : mins < 31 ? 3 : Math.min(8, Math.ceil(mins / 13));
      const pool = EXERCISES.filter((e) => e.map === m);
      const rank = (e: Exercise) => sum(e.skills.map((s) => urgency[s] ?? 0)) + noise(`${e.id}-${day}-${r}`) * 1.6 - (used.get(e.id) ?? 0) * 6;
      const pickN = count > 1 ? count - 1 : 1;
      const drills: Exercise[] = [];
      while (drills.length < pickN) {
        const best = pool.filter((e) => !e.duel && e !== drills.at(-1)).sort((a, b) => rank(b) - rank(a))[0];
        drills.push(best); used.set(best.id, (used.get(best.id) ?? 0) + 1);
      }
      if (count > 1) drills.push(pool.find((e) => e.duel)!);
      splitMinutes(mins, count, true).forEach((min, i) => seq.push({ kind: 'exercise', min, start: 0, map: m, ex: drills[i], target: targetFor(drills[i], level, day) }));
    }
  }
  // Chaque pause va à la frontière d'exercice la plus proche de sa position idéale.
  // Une coupure entre deux maps est préférée à une coupure au milieu d'un bloc.
  const bounds: number[] = []; let c = 0;
  for (const s of seq.slice(0, -1)) bounds.push((c += s.min));
  const inside = (k: number) => (seq[k].map === seq[k + 1].map ? 12 : 0);
  const at = new Map<number, number>();
  const spare: number[] = [];
  breaks.forEach((b, i) => {
    const ideal = (work * (i + 1)) / (breaks.length + 1);
    const best = bounds.map((x, k) => [Math.abs(x - ideal) + inside(k), k]).filter(([, k]) => !at.has(k)).sort((a, z) => a[0] - z[0])[0];
    if (best) at.set(best[1], b); else spare.push(b);
  });
  const out: Step[] = []; let t = 0;
  const push = (s: Step) => { out.push({ ...s, start: t }); t += s.min; };
  const rest = (min: number) => push({ kind: 'break', min, start: 0, note: min >= 20 ? 'Quitte l’écran : mange, bois, marche.' : 'Lève-toi, bois, détends poignets et yeux.' });
  seq.forEach((s, i) => { push(s); if (at.has(i)) rest(at.get(i)!); });
  spare.forEach(rest);
  return out;
}

function adviceFor(total: number, breaks: boolean) {
  const a: string[] = [];
  if (total >= 60 && !breaks) a.push('Les pauses sont désactivées. Au-delà d’une heure, active-les : la précision baisse avec la fatigue.');
  if (total >= 60 && breaks) a.push('Profite des pauses pour te lever et regarder au loin.');
  if (total >= 180) a.push('Découpe la journée en deux ou trois sessions plutôt qu’un seul bloc continu.');
  if (total >= 360) a.push('Session très longue : sommeil, repas et activité physique passent avant. Deux à trois heures de travail concentré suffisent souvent.');
  if (total >= 480) a.push('Ne répète pas ce volume tous les jours. Arrête dès que tu ressens une douleur au poignet, à la main ou au dos.');
  if (total <= 30) a.push('Format court : une seule consigne par exercice, sans distraction.');
  return a;
}

export function topPriority(p: Profile, sessions: Session[]): string | null {
  const u = urgencyOf(p, sessions);
  const best = Object.entries(u).sort((a, b) => b[1] - a[1])[0];
  return best && best[1] > 0 ? best[0] : null;
}

function urgencyOf(p: Profile, sessions: Session[]) {
  const u: Record<string, number> = {};
  for (const [id, s] of Object.entries(p.skills)) u[id] = s.side === 'weak' ? (11 - s.lvl) / 5 : -0.4;
  for (const [id, side] of [...readText(p.strongText, 'strong'), ...readText(p.weakText, 'weak'), ...readText(p.goalText, 'weak')]) if (side === 'weak') u[id] = (u[id] ?? 0) + 0.7;
  const last = sessions.at(-1);
  last?.struggles.forEach((id) => { u[id] = (u[id] ?? 0) + 1; });
  return u;
}

const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a.at(-1)}`);

/** Moteur local : déterministe, sans réseau, sans clé API. */
export function localCoach(input: CoachInput, compare = true): Plan {
  const { profile: p, day, minutes: total, breaks: withBreaks } = input;
  const sessions = input.sessions.filter((s) => s.kind === 'solo');
  const factors = needs({ ...input, sessions });
  const score = zero();
  for (const m of MAP_IDS) { score[m] = sum(factors[m].map((x) => x.value)); factors[m].sort((a, b) => Math.abs(b.value) - Math.abs(a.value)); }
  const breaks = withBreaks ? breaksFor(total) : [];
  const breakMin = sum(breaks);
  const alloc = allocate(total - breakMin, score);
  const ranked = [...MAP_IDS].sort((a, b) => alloc[b] - alloc[a] || score[b] - score[a]);
  const [top, second] = ranked, low = ranked[3];
  // Priorité en premier, quand l'attention est fraîche ; le Réalistique clôt pour tout réunir.
  const order = [...ranked.filter((m) => m !== 'real'), 'real' as MapId];
  const urgency = urgencyOf(p, sessions);
  const steps = buildSteps(alloc, order, breaks, urgency, p.level, day);

  const weak = Object.entries(p.skills).filter(([, s]) => s.side === 'weak').sort((a, b) => a[1].lvl - b[1].lvl).map(([id]) => SKILL[id].name);
  const strong = Object.entries(p.skills).filter(([, s]) => s.side === 'strong').sort((a, b) => b[1].lvl - a[1].lvl).map(([id]) => SKILL[id].name);
  const reasons: string[] = [];
  if (strong.length && weak.length) reasons.push(`Tu es déjà à l’aise sur ${list(strong.slice(0, 3))}. Ton entraînement privilégie donc ${MAP[top].name} et ${MAP[second].name} pour corriger ${list(weak.slice(0, 3))}.`);
  else if (weak.length) reasons.push(`Tes faiblesses déclarées (${list(weak.slice(0, 3))}) orientent le programme vers ${MAP[top].name} et ${MAP[second].name}.`);
  else reasons.push('Tu n’as pas encore indiqué de point faible : la répartition suit ton niveau et tes objectifs. Sélectionne tes faiblesses pour un programme plus ciblé.');
  if (alloc[low] > 0) reasons.push(`${MAP[low].name} reçoit le plus petit bloc (${alloc[low]} min) : assez pour entretenir, sans prendre de temps à tes priorités.`);
  const skipped = MAP_IDS.filter((m) => !alloc[m]);
  if (skipped.length) reasons.push(`Session trop courte pour quatre blocs utiles : ${list(skipped.map((m) => MAP[m].name))} attendra. Dès 12 minutes, les quatre maps sont incluses.`);

  if (compare && sessions.length) {
    const prev = localCoach({ ...input, sessions: sessions.slice(0, -1), day: Math.max(1, day - 1) }, false);
    const diff = MAP_IDS.map((m) => ({ m, d: alloc[m] - prev.alloc[m] })).filter((x) => x.d !== 0).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2);
    if (diff.length) reasons.push(`Ajusté après ta dernière session : ${list(diff.map(({ m, d }) => `${MAP[m].short} ${d > 0 ? '+' : '−'}${Math.abs(d)} min`))} par rapport au programme précédent, à durée égale.`);
  }
  const ready = Object.entries(p.skills).filter(([, s]) => s.side === 'weak' && s.lvl >= 7).map(([id]) => SKILL[id].name);
  if (ready.length) reasons.push(`${list(ready)} : tu te notes à 7 ou plus. Pense à les passer en points forts.`);

  const mapReasons = Object.fromEntries(MAP_IDS.map((m) => {
    const up = factors[m].filter((x) => x.value > 0 && x.label !== 'Base de ton niveau').slice(0, 2).map((x) => x.label);
    return [m, up.length ? up.join(' · ') : 'Entretien de tes acquis'];
  })) as Record<MapId, string>;

  return { kind: 'solo', day, phase: phaseOf(day).name, total, breakMin, alloc, steps, priority: topPriority(p, sessions), reasons, mapReasons, factors, advice: adviceFor(total, withBreaks) };
}

// ---------- Profil chiffré ----------
/** Moyenne des compétences évaluées par axe. Un axe sans aucune note reste absent. */
export function axesOf(p: Profile): Partial<Record<AxisId, number>> {
  const out: Partial<Record<AxisId, number>> = {};
  for (const a of AXES) {
    const v = SKILLS.filter((s) => s.axis === a.id && p.skills[s.id]).map((s) => p.skills[s.id].lvl);
    if (v.length) out[a.id] = Math.round((sum(v) / v.length) * 10) / 10;
  }
  return out;
}

// ---------- Équipe ----------
export function teamCoach(players: Player[], minutes: number, breaksOn: boolean, level: number, day: number): Plan {
  const avg = Object.fromEntries(AXES.map((a) => [a.id, sum(players.map((p) => p.axes[a.id])) / players.length])) as Record<AxisId, number>;
  const factors: Record<MapId, Factor[]> = { box: [], build: [], piece: [], real: [] };
  for (const a of AXES) {
    const gap = Math.max(...players.map((p) => p.axes[a.id])) - Math.min(...players.map((p) => p.axes[a.id]));
    const share = AXES.filter((x) => x.map === a.map).length;
    factors[a.map].push({ label: `${a.name} : moyenne ${avg[a.id].toFixed(1)}/10, écart ${gap}`, value: (0.4 + (10 - avg[a.id]) * 0.22 + gap * 0.06) / share });
  }
  const score = zero(); for (const m of MAP_IDS) score[m] = sum(factors[m].map((x) => x.value));
  const breaks = breaksOn ? breaksFor(minutes) : [];
  const alloc = allocate(minutes - sum(breaks), score);
  const order = [...MAP_IDS].sort((a, b) => alloc[b] - alloc[a]);
  const urgency = Object.fromEntries(SKILLS.map((s) => [s.id, (10 - avg[s.axis]) / 5]));
  const sorted = [...AXES].sort((a, b) => avg[a.id] - avg[b.id]);
  const pairs = sorted.slice(0, 3).map((a) => {
    const by = [...players].sort((x, y) => y.axes[a.id] - x.axes[a.id]);
    return by[0].axes[a.id] === by.at(-1)!.axes[a.id]
      ? `${MAP[a.map].name} : niveau égal en ${a.name}, tournez les adversaires à chaque bloc.`
      : `${MAP[a.map].name} : ${by[0].name} (${by[0].axes[a.id]}/10) affronte ${by.at(-1)!.name} (${by.at(-1)!.axes[a.id]}/10) pour l’élever en ${a.name}.`;
  });
  return {
    kind: 'team', day, phase: 'Équipe', total: minutes, breakMin: sum(breaks), alloc,
    steps: buildSteps(alloc, order, breaks, urgency, level, day), priority: null,
    reasons: [`Le point collectif le plus faible est ${sorted[0].name} (${avg[sorted[0].id].toFixed(1)}/10) ; le plus fort est ${sorted[5].name} (${avg[sorted[5].id].toFixed(1)}/10).`],
    mapReasons: Object.fromEntries(MAP_IDS.map((m) => [m, factors[m][0].label])) as Record<MapId, string>,
    factors, advice: adviceFor(minutes, breaksOn), pairs,
  };
}

export const summary = (p: Plan) => `${fmtMin(p.total)} · ${MAP_IDS.filter((m) => p.alloc[m]).length} maps`;

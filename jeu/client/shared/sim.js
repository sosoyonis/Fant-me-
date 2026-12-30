// Moteur de combat DÉTERMINISTE, pas fixe 60 Hz. Interdits ici : Math.random, Date, sin/cos/hypot (résultats variables selon les navigateurs).
import { FIGHTERS } from './fighters.js';
export const B = { L: 1, R: 2, U: 4, D: 8, LA: 16, MA: 32, HA: 64, SP: 128, KI: 256, GU: 512, DA: 1024, GR: 2048, CH: 4096, TR: 8192, UL: 16384, SK: 32768 };
export const W = 1000, CEIL = 820, FAR = 1250;
const ATK = B.LA | B.MA | B.HA, BTN = ATK | B.SP | B.KI | B.DA | B.GR | B.TR | B.UL;
const abs = Math.abs, min = Math.min, max = Math.max, sgn = (v) => (v < 0 ? -1 : 1), clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export const TRT = [0, 900, 1200]; // durée des éveils I et II (images)
const mkP = (c, x, face) => ({ c, x, y: 0, vx: 0, vy: 0, face, hp: FIGHTERS[c].hp, red: 0, ki: 30, st: 100, mom: 0, tg: 0, tr: 0, aw: 0, mec: FIGHTERS[c].id === 'eclipse' ? 100 : 0, hot: 0,
  s: 'idle', f: 0, mv: '', hit: 0, hitF: 0, stun: 0, inv: 0, jumps: 0, fly: 0, gu: 99, buf: 0, bufT: 0, h: [], tapF: 0, tapB: 0, cmb: 0, cdmg: 0, cT: 0, cStart: 0, best: 0, bestD: 0,
  last: [], bounce: 0, wb: 0, chase: 0, tech: 1, hope: 0, trOnce: 0, infi: 0, wins: 0, dx: 0, dy: 0, dmg: 0, armorUsed: 0, seq: [], par: 0, thr: 0, act: 0 });
export function newGame(c0, c1, opt = {}) {
  return { f: 0, phase: 'intro', pt: opt.fast ? 20 : 150, round: 1, time: 99 * 60, stop: 0, slow: 0, p: [mkP(c0, -220, 1), mkP(c1, 220, -1)], pr: [], pid: 1, clash: null, cine: null, skip: 0, winner: -1, last: -1, opt: { inf: 0, rounds: 2, ...opt }, ev: [], wear: 0, perfect: 0 };
}
export function clone(g) {
  const p = (a) => { const o = { ...a }; o.h = a.h.slice(); o.last = a.last.slice(); o.seq = a.seq.slice(); return o; };
  return { ...g, p: [p(g.p[0]), p(g.p[1])], pr: g.pr.map((q) => ({ ...q })), clash: g.clash && { ...g.clash }, cine: g.cine && { ...g.cine }, ev: [] };
}
export function hash(g) {
  let h = 2166136261; const a = (v) => { h = Math.imul(h ^ (Math.round(v * 64) | 0), 16777619); };
  a(g.f); a(g.pt); a(g.round); for (const p of g.p) { a(p.x); a(p.y); a(p.vx); a(p.vy); a(p.hp); a(p.ki); a(p.st); a(p.mom); a(p.mec); a(p.f); a(p.stun); a(p.tr); a(p.aw); a(p.infi); } for (const q of g.pr) { a(q.x); a(q.y); a(q.life); } return h >>> 0;
}
const ev = (g, t, p, o) => g.ev.push({ t, p, f: g.f, ...o });
const set = (p, s, extra) => { p.s = s; p.f = 0; p.hit = 0; p.hitF = 0; if (extra) Object.assign(p, extra); };
export const mvOf = (p) => FIGHTERS[p.c].mv[p.mv];
const F = (p) => FIGHTERS[p.c];
const grounded = (p) => p.y <= 0;
const free = (p) => p.s === 'idle' || p.s === 'walk' || p.s === 'crouch' || p.s === 'air' || p.s === 'fly' || p.s === 'guard' || p.s === 'charge';
const hurt = (p) => p.s === 'hit' || p.s === 'launch' || p.s === 'block' || p.s === 'down' || p.s === 'held';

// ---------- lecture des commandes ----------
const dirOf = (inp, face) => { let x = (inp & B.R ? 1 : 0) - (inp & B.L ? 1 : 0); x *= face; const y = (inp & B.U ? 1 : 0) - (inp & B.D ? 1 : 0); return 5 + x + y * 3; };
const has = (want, d) => want === d || (want === 2 && (d === 1 || d === 3)) || (want === 6 && (d === 9)) || (want === 4 && d === 7);
export function motion(p, seq, win) {
  let i = seq.length - 1; const h = p.h, n = h.length;
  for (let k = 0; k < win && k < n && i >= 0; k++) if (has(seq[i], dirOf(h[n - 1 - k], p.face)) && !(seq[i] === 2 && i > 0 && seq[i - 1] !== 6 && dirOf(h[n - 1 - k], p.face) === 3 && i === seq.length - 2)) i--;
  return i < 0;
}
function pick(p, b, dir) { // bouton(s) -> attaque
  const air = !grounded(p), two = ((b & B.LA) ? 1 : 0) + ((b & B.MA) ? 1 : 0) + ((b & B.HA) ? 1 : 0) > 1;
  if (b & B.UL) return dir === 6 || dir === 3 || dir === 9 ? 'U1' : dir < 4 ? 'U2' : 'UL';
  if (b & ATK) {
    if (motion(p, [2, 3, 6, 2, 3, 6], 34)) return two ? 'UL' : 'U1';
    if (motion(p, [2, 6, 2, 4], 32)) return 'U2';
    if (motion(p, [6, 2, 3], 16)) return '*S3';
    if (motion(p, [2, 3, 6], 16)) return '*S1';
    if (motion(p, [2, 1, 4], 16)) return '*S2';
  }
  if (b & B.SP) return dir === 6 || dir === 9 ? 'S2' : dir < 4 ? 'S3' : dir === 4 || dir === 7 ? 'S4' : 'S1';
  if (b & B.KI) return dir === 6 || dir === 9 ? 'S5' : dir < 4 ? 'S6' : 'KI';
  const k = b & B.HA ? 'H' : b & B.MA ? 'M' : 'L';
  if (air) return 'j' + k;
  if (dir < 4) return '2' + k;
  return k === 'H' && dir === 6 ? '6H' : '5' + k;
}
const TIER = { L: 1, M: 2, H: 3 };
const tier = (id) => (id === 'INF' ? 7 : id === 'UL' ? 6 : id[0] === 'U' ? 5 : id[0] === 'S' ? 4 : id === 'KI' ? 3.5 : TIER[id[1]]);
export function canCancel(g, p, id) {
  const m = mvOf(p); if (!m) return false;
  if (!p.hit || p.f <= m.s) return false;
  const a = tier(p.mv), b = tier(id);
  if (a >= 5) return false;
  if (a === 4) return b >= 5 || (b === 4 && id !== p.mv && p.mom >= 30);
  if (b > a) return true;
  if (b === a && b === 1) return p.seq.filter((x) => x === p.mv).length < 3 && p.hit === 1;
  return b === a && b < 3 && id !== p.mv;
}
export const cancelable = (g, p) => { const m = mvOf(p); return p.s === 'atk' && !!m && !!p.hit && p.f > m.s && tier(p.mv) < 5; };

function start(g, i, idx) {
  const p = g.p[i], e = g.p[1 - i]; let tech = 0; if (idx[0] === '*') { tech = 1; idx = idx.slice(1); }
  const m = F(p).mv[idx]; if (!m) return false;
  if (p.ki < m.ki && !g.opt.inf) { ev(g, 'noki', i); return false; }
  if (!g.opt.inf) p.ki -= m.ki;
  if (p.s !== 'atk') p.seq = [];
  p.seq.push(idx);
  if (p.s !== 'atk' || idx[0] === 'S' || idx[0] === 'U') p.face = e.x === p.x ? p.face : sgn(e.x - p.x);
  const prevAir = !grounded(p);
  p.last.push(idx); if (p.last.length > 5) p.last.shift();
  p.stale = p.last.filter((x) => x === idx).length - 1;
  p.pw = 1 + tech * .15;
  const id = F(p).id;
  if (id === 'kaia' && (idx[0] === 'S' || idx[0] === 'U') && p.mec > 0) { p.pw += .12 * p.mec; p.mec = 0; ev(g, 'mech', i); }
  if (id === 'onyx' && p.mec > 0 && (m.type === 'counter' || idx[1] === 'H')) { p.pw += .25 * p.mec; p.mec = 0; ev(g, 'mech', i); }
  if (id === 'vesper' && idx === 'S1' && p.mec > 0) { p.pw += .25 * p.mec; p.mec = 0; ev(g, 'mech', i); }
  p.mv = idx; set(p, 'atk'); p.armorUsed = 0; p.multi = 0;
  if (m.inv) p.inv = m.inv;
  if (m.type === 'n' && !prevAir) p.vx = 0;
  if (m.type === 'n' && prevAir) { p.vy = max(p.vy, p.fly ? 0 : 1.5); p.vx *= .5; }
  if (m.super || m.type === 'ult') { ev(g, 'super', i, { id: idx }); g.stop = max(g.stop, m.type === 'ult' ? 34 : 24); }
  ev(g, 'atk', i, { id: idx, voice: m.voice || 0, x: p.x, y: p.y });
  return true;
}
const frames = (p, m) => { // durée effective selon mécaniques
  let s = m.s, r = m.r + min(p.stale || 0, 3) * 2; const id = F(p).id;
  if (id === 'solene' && !p.mec) { s = max(3, Math.round(s * .87)); r = Math.round(r * .87); }
  if (p.tr) { s = max(3, s - 1); r = Math.round(r * .9); }
  return { s, a: m.a, r, t: s + m.a + r };
};
const reach = (g, p, m) => (F(p).id === 'neree' && tide(g) > 0 ? 1.25 : 1) * m.w;
export const tide = (g) => (Math.floor(g.f / 360) % 2 ? 1 : 0);
export function moveInfo(g, p) { const m = mvOf(p); if (!m || p.s !== 'atk') return null; const f = frames(p, m); if (F(p).id === 'neree' && !tide(g)) f.r = Math.round(f.r * .85), f.t = f.s + f.a + f.r; return { ...f, m }; }
export const hurtbox = (p) => { const cr = p.s === 'crouch' || (p.s === 'atk' && p.mv[0] === '2') || p.low, k = F(p).scale || 1; return p.s === 'down' ? [p.x - 80, p.y, 160, 45] : [p.x - 34 * k, p.y, 68 * k, (cr ? 108 : 172) * k]; };
export function hitbox(g, p) { const n = moveInfo(g, p); if (!n || !n.m.w || p.f <= n.s || p.f > n.s + n.a || n.m.type === 'proj' || n.m.type === 'beam' || n.m.type === 'counter' || n.m.type === 'wall' || n.m.type === 'stance') return null; const w = reach(g, p, n.m), h = n.m.h, y = p.y + n.m.y - h / 2; return n.m.both ? [p.x - w, y, w * 2, h] : [p.face > 0 ? p.x : p.x - w, y, w, h]; }
const ov = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];

// ---------- impact ----------
function gain(p, v) { p.ki = min(100, p.ki + v * (p.hope ? 1.4 : 1)); }
function endCombo(p) { p.cmb = 0; p.cdmg = 0; }
function strike(g, i, m, src) { // i = attaquant ; renvoie 0 raté, 1 touché, 2 gardé, 3 contré
  const a = g.p[i], d = g.p[1 - i], sx = src ? src.x : a.x, isP = !!src;
  if (d.s === 'ko' || d.s === 'wake' || (d.s === 'held' && !m.held)) return 0;
  if (d.s === 'down') return 0;
  if (d.inv > 0) {
    if (d.s === 'dash' && !d.van && d.f <= 10) { // FAILLE : esquive au dernier moment -> dans le dos
      d.van = 1; d.x = clamp(a.x - a.face * 95, -W, W); d.y = a.y; d.vx = d.vy = 0; d.face = sgn(a.x - d.x); d.fly = d.y > 0 ? 1 : 0; set(d, d.fly ? 'fly' : 'idle'); d.inv = 14; gain(d, 8); d.mom = min(100, d.mom + 15); d.act = g.f;
      if (!isP) { a.vx *= .3; } g.slow = 22; ev(g, 'vanish', 1 - i, { x: d.x, y: d.y });
    }
    return 0;
  }
  if (d.s === 'atk') {
    const n = moveInfo(g, d);
    if (n.m.type === 'counter' && d.f > n.s && d.f <= n.s + n.a && !m.unblock) {
      d.x = clamp(a.x - a.face * 90, -W, W); d.y = a.y; d.face = sgn(a.x - d.x); g.stop = 16; ev(g, 'counter', 1 - i, { x: a.x, y: a.y + 90 });
      if (abs(sx - a.x) > 400 && isP) return 3;
      a.inv = 0; damage(g, 1 - i, { ...n.m, crit: 1 }, a.x, 0); d.f = n.s + n.a; d.hit = 1; return 3;
    }
    if (n.m.type === 'wall' && d.f > n.s && d.f <= n.s + n.a && isP) return 3;
    const heavy = F(d).id === 'otso' && d.mec >= 50 && (d.mv[1] === 'H' || n.m.type === 'rush');
    if ((n.m.armor || heavy) && !d.armorUsed && !m.unblock && !m.super && m.type !== 'ult') { d.armorUsed = 1; d.hp = max(1, d.hp - m.d * .6); g.stop = 6; ev(g, 'armor', 1 - i, { x: d.x, y: d.y + 100 }); if (heavy) d.mec -= 20; return 2; }
  }
  const canG = d.s === 'guard' || d.s === 'block', front = (sx - d.x) * d.face >= -5 || abs(sx - d.x) < 5;
  if (canG && front && !m.unblock && m.type !== 'throw') {
    const low = d.low, airG = !grounded(d);
    if (airG || !((m.lv === 'low' && !low) || (m.lv === 'over' && low))) {
      if (d.gu <= 7 && d.s === 'guard') { // parade parfaite
        d.inv = 12; gain(d, 12); d.mom = min(100, d.mom + 25); d.st = min(100, d.st + 20); d.par++; g.stop = 14; d.gu = 0; d.act = g.f;
        if (F(d).id === 'onyx') d.mec = min(3, d.mec + 1);
        ev(g, 'parry', 1 - i, { x: d.x + d.face * 45, y: d.y + 110 });
        if (!isP && m.type !== 'beam') { if (airG || !grounded(a)) { set(a, 'launch', { stun: 40, vx: d.face * 5, vy: -22, bounce: 0 }); a.hp = max(1, a.hp - 40); ev(g, 'sky', 1 - i, { x: a.x, y: a.y }); } else { set(a, 'hit', { stun: 28, vx: -a.face * 5 }); } }
        else if (m.type === 'beam') { set(a, 'hit', { stun: 20, vx: 0 }); }
        return 3;
      }
      d.st -= m.d * .22 + 3; d.hp = max(1, d.hp - m.d * (m.ki ? .12 : 0)); gain(a, 2); gain(d, 1);
      set(d, 'block', { stun: m.bs || 12, vx: a.face * (m.type === 'beam' ? 3 : 7) }); if (!isP) a.vx -= a.face * 2; g.stop = max(g.stop, 4);
      ev(g, 'block', 1 - i, { x: d.x + d.face * 40, y: d.y + 100 });
      if (d.st <= 0) { d.st = 40; set(d, 'hit', { stun: 55, vx: a.face * 4 }); g.stop = 18; ev(g, 'break', 1 - i, { x: d.x, y: d.y + 100 }); return 1; }
      return 2;
    }
  }
  damage(g, i, m, sx, isP); return 1;
}
function damage(g, i, m, sx, isP) {
  const a = g.p[i], d = g.p[1 - i], fa = F(a), fd = F(d);
  const combo = d.s === 'hit' || d.s === 'launch' || d.s === 'held';
  if (!combo) { a.cmb = 0; a.cdmg = 0; a.cStart = g.f; d.bounce = 0; d.wb = 0; a.cseq = ''; }
  const counter = !combo && d.s === 'atk', punish = counter && d.f > (moveInfo(g, d)?.s || 0), crit = m.crit || (counter && (m.pw === 3 || m.type === 'rise'));
  a.cmb++; a.cT = g.f; const key = m.id || 'X'; if (!a.cseq || !a.cseq.endsWith(key + ',')) a.cseq = (a.cseq || '') + key + ',';
  let k = max(.22, 1 - .06 * max(0, a.cmb - 2)) * (a.pw || 1) * (1 - .08 * min(a.stale || 0, 3));
  if (counter) k *= 1.1; if (crit) k *= 1.2; if (a.tr) k *= a.aw > 1 ? 1.22 : 1.12; if (d.tr) k *= d.aw > 1 ? .88 : .95; if (a.hope) k *= 1.08;
  if (fa.id === 'brann') { k *= 1 + a.mec * .0025; if (!a.hot) { a.mec = min(100, a.mec + 6); if (a.mec >= 100) { a.hot = 300; ev(g, 'mech', i); } } }
  if (fd.id === 'brann' && d.hot) k *= 1.2;
  if (fa.id === 'solene' && a.mec) k *= 1.15;
  if (fd.id === 'eclipse' && d.hot) k *= 1.25;
  if (fa.id === 'otso') k *= 1 + a.mec * .0012;
  const dm = m.d * k; d.hp -= g.opt.inf && g.opt.infHp ? 0 : dm; a.cdmg += dm; a.dmg += dm; g.lastDmg = dm;
  if (fd.id === 'otso') d.mec = min(100, d.mec + dm * .14);
  if (fa.id === 'rouille' || m.drain) { const s = min(d.ki, m.drain || (m.pw ? 2 + m.pw * 2 : 3)); d.ki -= s; a.ki = min(100, a.ki + s); }
  if (fa.id === 'izel' && isP && m.p && !m.p.v) a.mec = min(3, a.mec + 1);
  gain(a, 2.2 + dm * .035); gain(d, dm * .05); a.tg = min(100, a.tg + (1.6 + dm * .04) * (a.tr && a.aw === 1 ? 1.5 : 1)); d.tg = min(100, d.tg + dm * .07);
  a.mom = min(100, a.mom + (a.stale ? 2 : 6)); d.mom = max(0, d.mom - 3); a.act = g.f;
  const decay = max(.45, 1 - .022 * a.cmb), dir = m.both || isP ? (d.x === sx ? a.face : sgn(d.x - sx)) : a.face;
  let kx = m.kb[0], ky = m.kb[1]; const air = !grounded(d) || m.launch;
  if (!m.launch && !grounded(d)) { ky = max(ky, 5); kx = min(kx, 5); }
  if (a.cmb > 24) ky *= .6;
  set(d, air ? 'launch' : 'hit', { stun: Math.round(m.hs * decay * (crit ? 1.35 : 1)), vx: dir * kx, vy: air ? ky : 0, fly: 0, van: 0 }); d.face = -dir; d.low = 0;
  a.chase = m.launch ? 26 : 0; if (d.hp < fd.hp * .25 && !d.hope && d.hp > 0) { d.hope = 1; d.mom = min(100, d.mom + 50); if (fd.id === 'eclipse') { d.mec = 100; d.hot = 0; } ev(g, 'hope', 1 - i, { x: d.x, y: d.y }); }
  const pw = m.type === 'ult' ? 5 : m.super ? 3 : m.pw || (m.d > 60 ? 3 : 2);
  g.stop = max(g.stop, crit ? 20 : [0, 5, 8, 12, 14, 18][pw]); if (m.type === 'beam' || m.multi < 10) g.stop = min(g.stop, 3);
  g.wear = min(1000, g.wear + dm * .35);
  ev(g, 'hit', i, { x: (d.x + a.x) / 2 + (d.x - (d.x + a.x) / 2) * (isP ? 1 : .6), y: d.y + (m.lv === 'low' ? 35 : 100), pw, crit: crit ? 1 : 0, punish: punish ? 1 : 0, dm, id: key, dir, launch: air ? ky : 0 });
  if (a.cmb > a.best) a.best = a.cmb; if (a.cdmg > a.bestD) a.bestD = a.cdmg;
}

function spawn(g, i, m) {
  const p = g.p[i], q = m.p, n = q.n || 1;
  for (let k = 0; k < n; k++) g.pr.push({ id: g.pid++, o: i, m: p.mv, x: p.x + p.face * (q.off || 60), y: max(q.r * .5, p.y + (q.oy || 100) - (m.lv === 'low' ? 55 : 0)), vx: p.face * q.v, vy: (q.vy || 0) + (n > 1 ? (k - 1) * (q.sp || 0) : 0), r: q.r, life: q.life, arm: q.arm || 0, hits: q.hits || 1, cd: 0, pw: p.pw, st: p.stale || 0, age: 0 });
  const mine = g.pr.filter((q) => q.o === i); if (mine.length > 6) mine[0].life = 0;
  ev(g, 'shot', i, { x: p.x + p.face * 60, y: p.y + 100, id: p.mv });
}
const beamOf = (g, i) => { const p = g.p[i], n = moveInfo(g, p); if (!n || n.m.type !== 'beam' || p.f <= n.s || p.f > n.s + n.a) return null; const len = min(1500, (p.f - n.s) * 70); return { x: p.x + p.face * 50, y: p.y + 105, len, r: n.m.beamR * (p.tr ? p.aw > 1 ? 1.3 : 1.15 : 1), face: p.face, m: n.m }; };
export { beamOf };

function stepAttack(g, i) {
  const p = g.p[i], e = g.p[1 - i], n = moveInfo(g, p), m = n.m, f = p.f, act = f > n.s && f <= n.s + n.a;
  const air = !grounded(p);
  if (f === n.s + 1) {
    ev(g, 'swing', i, { id: p.mv, pw: m.pw || 3 });
    if (m.type === 'proj') spawn(g, i, m);
    if (m.type === 'tele' ) { p.x = clamp(e.x + e.face * -80, -W, W); p.y = e.y; p.fly = p.y > 0 ? 1 : 0; p.face = p.x === e.x ? p.face : sgn(e.x - p.x); p.vx = p.vy = 0; ev(g, 'tele', i, { x: p.x, y: p.y }); }
    if (m.type === 'stance') { p.mec = p.mec ? 0 : 1; ev(g, 'mech', i); }
    if (m.type === 'rise') { p.vy = m.up; p.vx = p.face * 3; p.fly = 0; }
    if (m.type === 'slam') { p.vy = air ? -26 : 0; }
    if (m.adv && !air) p.vx = p.face * m.adv;
    if (m.type === 'beam') { ev(g, 'beam', i, { x: p.x, y: p.y }); g.shakeB = 1; }
    if (m.type === 'area') ev(g, 'area', i, { x: p.x, y: p.y, id: p.mv });
  }
  if (m.type === 'slam' && f === 4 && !air) { p.vy = 19; p.fly = 0; }
  if (act) {
    if (m.type === 'rush' || m.type === 'ult') {
      const dy = e.y - p.y, near = abs(e.x - p.x) < 60; p.vx = near && !m.pass ? 0 : p.face * m.v; p.vy = air || dy > 60 ? clamp(dy * .18, -m.v, m.v) : 0; if (p.vy > 0 && !p.fly && dy > 60) p.fly = 1;
    }
    if (m.type === 'slam') { p.vx = clamp((e.x - p.x) * .06, -9, 9); if (grounded(p) && f > n.s + 2) { p.f = n.s + n.a; ev(g, 'slam', i, { x: p.x, y: 0, pw: 3 }); g.wear += 6; } }
    if (m.type === 'beam') {
      p.vx = 0; p.vy = 0; const b = beamOf(g, i), o = beamOf(g, 1 - i), hb = hurtbox(e), bx = [b.face > 0 ? b.x : b.x - b.len, b.y - b.r, b.len, b.r * 2];
      if (o && !g.clash && o.face !== b.face && abs(o.y - b.y) < 130 && (e.x - p.x) * p.face > 0) { g.clash = { t: 0, pos: 0, s0: 0, s1: 0, lk0: 0, lk1: 0, y: b.y }; ev(g, 'clash', i, { x: (p.x + e.x) / 2, y: b.y }); return; }
      if (f % 5 === 0 && ov(bx, hb)) { const r = strike(g, i, m, { x: p.x }); if (r) { p.hit = 1; if (r === 1) e.vy = max(e.vy, .5); } }
      for (const q of g.pr) if (q.o !== i && abs(q.y - b.y) < b.r + q.r && (q.x - p.x) * p.face > 0 && abs(q.x - p.x) < b.len) q.life = 0;
    }
    if (m.type === 'grab' || m.type === 'throw') { const h = hitbox(g, p); if (!p.hit && ov(h, hurtbox(e)) && e.s !== 'launch' ) { const r = strike(g, i, m); if (r) { p.hit = r; if (r === 1) { if (m.w > 200) { const s = sgn(p.x - e.x); e.x = clamp(p.x - s * 110, -W, W); e.y = p.y; e.vx = 0; ev(g, 'pull', i, { x: e.x, y: e.y }); } } } } }
    else if (['n', 'rush', 'rise', 'tele', 'slam', 'area', 'ult'].includes(m.type) && m.d) {
      const h = hitbox(g, p), hm = m.multi || 99;
      if ((!p.hit || (f - p.hitF >= hm)) && h && ov(h, hurtbox(e))) {
        const lastHit = f + hm > n.s + n.a;
        const mm = m.multi && m.multi < 10 ? (lastHit ? { ...m, launch: 1, kb: m.type === 'rise' ? m.kb : [15, 9], hs: 34 } : { ...m, launch: 0, kb: m.type === 'rise' ? [2, p.vy + 2] : [m.v * .7, 1.5], hs: 20 }) : m;
        const r = strike(g, i, mm);
        if (r) { p.hit = max(p.hit === 1 ? 1 : 0, r === 1 ? 1 : 2); p.hitF = f;
          if (p.mv === 'INF' && r === 1) { e.hp = 0; g.cine = { i, t: 0, full: 1, len: 3600, kind: 'inf' }; g.stop = 0; ev(g, 'cine', i, { full: 1, inf: 1 }); } // INFINI : touché = K.O.
          else if (m.type === 'ult' && r === 1) { const ko = e.hp <= 0; g.cine = { i, t: 0, full: ko ? 1 : 0, len: ko ? 1500 : 150, kind: 'ult' }; g.stop = 0; ev(g, 'cine', i, { full: ko ? 1 : 0 }); }
          if (r === 3) return; }
      }
    }
    if (m.type === 'wall') for (const q of g.pr) if (q.o !== i && abs(q.x - p.x) < 150 && abs(q.y - p.y - 90) < 150 + q.r) { ev(g, 'reflect', i, { x: q.x, y: q.y }); if (F(p).id === 'vesper') { p.mec = min(3, p.mec + 1); q.life = 0; } else { q.o = i; q.vx = -q.vx * 1.2; q.m = 'KI'; q.life = 80; q.arm = 0; } gain(p, 5); }
  }
  if (!grounded(p) && !p.fly && m.type !== 'beam' && !(m.type === 'slam' && f < n.s)) p.vy -= m.type === 'n' ? .7 : .85; else if (m.type === 'slam' && f < n.s && air) p.vy = max(p.vy - .9, 0);
  else if (p.fly && !act) { p.vx *= .88; p.vy *= .88; }
  if (grounded(p) && !act) p.vx *= .8;
  if (f >= n.t) { p.stale = p.stale || 0; if (grounded(p)) { p.y = 0; set(p, 'idle'); p.jumps = 0; p.fly = 0; } else set(p, p.fly ? 'fly' : 'air'); }
  else if (grounded(p) && p.mv[0] === 'j' && f > 3) { p.y = 0; p.vy = 0; p.fly = 0; p.jumps = 0; set(p, 'land'); }
}

function stepPlayer(g, i, inp) {
  const p = g.p[i], e = g.p[1 - i], c = F(p), prev = p.h.length > 1 ? p.h[p.h.length - 2] : 0, press = inp & ~prev;
  let d = dirOf(inp, p.face); const x = (inp & B.R ? 1 : 0) - (inp & B.L ? 1 : 0), y = (inp & B.U ? 1 : 0) - (inp & B.D ? 1 : 0), sp = c.walk * (p.tr ? p.aw > 1 ? 1.22 : 1.15 : 1);
  p.f++; if (p.inv > 0) p.inv--; if (p.chase > 0) p.chase--; if (p.hot > 0) { p.hot--; if (!p.hot && c.id === 'brann') p.mec = 0; }
  if (press & BTN) { p.buf = (p.bufT > 0 ? p.buf : 0) | (press & BTN); p.bufT = 7; } else if (p.bufT > 0 && --p.bufT === 0) p.buf = 0;
  // garde
  if (inp & B.GU) p.gu = press & B.GU ? 1 : min(99, p.gu + 1); else p.gu = 99;
  // double-tape avant/arrière
  let dbl = 0; if (y < 0) p.tapF = 0; else if (press & (B.L | B.R)) { const s = press & B.R ? 1 : 2; if (p.tapF === s && g.f - p.tapB < 14) { dbl = s === 1 ? 1 : -1; p.tapF = 0; } else { p.tapF = s; p.tapB = g.f; } }
  // jauges
  if (p.tr > 0) { p.tr--; if (!p.tr) { p.aw = 0; p.infi = 0; ev(g, 'untrans', i); } }
  if (g.opt.inf) { p.ki = 100; p.st = 100; p.tg = 100; p.mom = 100; }
  if (p.s !== 'dash' && p.s !== 'guard' && p.s !== 'block') p.st = min(100, p.st + .42);
  if (free(p)) p.ki = min(100, p.ki + .025 * (p.hope ? 1.5 : 1));
  if (g.f - p.act > 90) p.mom = max(0, p.mom - .15);
  if (c.id === 'eclipse') { if (g.f - p.act > 40) p.mec = min(100, p.mec + .35); if (p.hot && p.mec < 40) p.hot = 2; else p.hot = 0; }
  if (c.id === 'otso' && p.mec > 0) p.mec -= .03;
  if (p.cmb && !(e.s === 'hit' || e.s === 'launch' || e.s === 'held' || e.s === 'down')) { if (p.cmb > 1) ev(g, 'combo', i, { n: p.cmb, d: p.cdmg, t: p.cT - p.cStart, seq: p.cseq }); endCombo(p); }

  const b = p.buf, eat = () => { p.buf = 0; p.bufT = 0; };
  const canAct = free(p) || (p.s === 'land' && p.f > 3) || (p.s === 'dash' && p.f > 6);
  // --- évasion : consomme 100 de momentum (ou un leurre d'Izel)
  if ((p.s === 'hit' || p.s === 'launch') && (inp & B.GU) && (press & B.DA) && !g.cine) {
    const iz = c.id === 'izel' && p.mec > 0; if (iz || p.mom >= 100) { if (iz) p.mec--; else p.mom = 0; ev(g, 'burst', i, { x: p.x, y: p.y + 90 }); p.inv = 26; p.fly = p.y > 0 ? 1 : 0; set(p, p.fly ? 'fly' : 'idle'); p.vx = p.vy = 0; if (abs(e.x - p.x) < 320 && abs(e.y - p.y) < 320 && e.s !== 'down') set(e, 'launch', { stun: 24, vx: sgn(e.x - p.x) * 16, vy: 7, fly: 0 }); eat(); return; }
  }
  // --- traque : poursuite d'un adversaire projeté (interruptible par garde au bon moment)
  if (p.chase > 0 && (b & B.DA) && e.s === 'launch' && (p.s === 'atk' ? p.hit === 1 : free(p)) && (p.ki >= 10 || g.opt.inf)) {
    p.ki -= g.opt.inf ? 0 : 10; p.chase = 0; eat(); set(p, 'chase'); p.inv = 6; p.fly = 1; ev(g, 'chase', i, { x: p.x, y: p.y }); return;
  }
  if (p.s === 'atk') {
    if (b && p.hit) {
      if ((b & B.DA) && p.mom >= 30 && mvOf(p).type !== 'ult') { p.mom -= 30; eat(); ev(g, 'mcancel', i, { x: p.x, y: p.y }); startDash(g, i, x || p.face, y); return; }
      if (b & ~(B.DA | B.GR | B.TR)) { const id = pick(p, b, d), raw = id[0] === '*' ? id.slice(1) : id; if (canCancel(g, p, raw) && F(p).mv[raw].type) { const ok = start(g, i, id); eat(); if (ok) return; } }
    }
    if (p.hit === 1 && p.mv === '2H' && (press & B.U || inp & B.U) && p.f > 10) { p.vy = 20; p.vx = p.face * 3; p.jumps = 1; p.y = max(p.y, 1); p.fly = 0; set(p, 'air'); ev(g, 'jump', i); return; }
    stepAttack(g, i); return;
  }
  if (canAct) {
    if (p.s !== 'guard' && p.s !== 'dash' && e.x !== p.x) { p.face = sgn(e.x - p.x); d = dirOf(inp, p.face); }
    if (b & B.TR && p.tg >= 100 && (!p.tr || p.aw === 1)) { // 1re jauge pleine : éveil I ; les suivantes : éveil II, même pendant l'éveil I
      eat(); const lv = p.trOnce ? 2 : 1, full = p.trOnce < 2; p.trOnce = lv; p.aw = lv; p.infi = lv > 1 ? 1 : 0; p.tg = 0; p.tr = TRT[lv]; p.inv = 60; if (p.hp < c.hp) p.hp = min(c.hp, p.hp + c.hp * (lv > 1 ? .08 : .04)); p.vx = p.vy = 0; set(p, grounded(p) ? 'idle' : 'fly'); g.cine = { i, t: 0, full: full ? 1 : 0, len: full ? lv > 1 ? 840 : 310 : 70, kind: 'trans', lv }; ev(g, 'trans', i, { full, lv }); if (abs(e.x - p.x) < 260 && !hurt(e)) set(e, 'launch', { stun: 16, vx: sgn(e.x - p.x) * 12, vy: 5, fly: 0 }); return; }
    if (b & B.TR && p.aw > 1 && p.infi) { eat(); p.infi = 0; if (start(g, i, 'INF')) return; } // une seule tentative par éveil II
    else if (b & B.TR && p.tg < 100) { eat(); ev(g, 'noki', i); }
    if (b & B.GR) { eat(); set(p, 'grab'); p.vx = 0; ev(g, 'swing', i, { id: 'GR', pw: 1 }); return; }
    if ((b & B.DA || dbl)) { eat(); if (startDash(g, i, dbl || x || (b & B.DA && !y ? p.face : 0), dbl ? 0 : y)) return; }
    if (b & (ATK | B.SP | B.KI | B.UL)) { const id = pick(p, b, d); eat(); if (start(g, i, id)) return; }
    if (inp & B.GU && p.s !== 'dash') { if (p.s !== 'guard') set(p, 'guard'); p.low = grounded(p) && (inp & B.D) ? 1 : 0; p.vx *= .8; if (!grounded(p)) { if (!p.fly) p.vy -= .7; else p.vy *= .85; } p.st = min(100, p.st + .1); land(g, i); return; }
    p.low = 0;
    if (inp & B.CH && p.s !== 'dash') { if (p.s !== 'charge') { set(p, 'charge'); ev(g, 'charge', i); } p.vx *= .8; p.vy = grounded(p) ? 0 : p.vy * .8; if (!grounded(p)) p.fly = 1; p.ki = min(100, p.ki + (c.id === 'rouille' ? .42 : .6) * (p.f > 20 ? 1.4 : 1) * (p.hope ? 1.3 : 1)); return; }
    if (p.s === 'guard' || p.s === 'charge') set(p, grounded(p) ? 'idle' : p.fly ? 'fly' : 'air');
  }
  switch (p.s) {
    case 'idle': case 'walk': case 'crouch':
      if (y > 0 && (press & B.U || p.f > 6)) { set(p, 'air'); p.vy = 17.5; p.vx = x * sp * 1.15; p.jumps = 1; p.y = 1; ev(g, 'jump', i); break; }
      if (y < 0) { if (p.s !== 'crouch') set(p, 'crouch'); p.vx *= .6; } else if (x) { if (p.s !== 'walk') set(p, 'walk'); p.vx = p.vx * .6 + x * sp * (x === p.face ? 1 : .8) * .4; } else { if (p.s !== 'idle') set(p, 'idle'); p.vx *= .7; }
      break;
    case 'air':
      if (press & B.U && p.jumps < 2) { p.jumps = 2; p.vy = 11; p.fly = 1; set(p, 'fly'); ev(g, 'fly', i, { x: p.x, y: p.y }); break; }
      p.vy -= .85; p.vx += x * .35; p.vx = clamp(p.vx, -sp * 1.6, sp * 1.6); land(g, i); break;
    case 'fly': { // vol libre
      const v = sp * 1.75, dg = x && y ? .7072 : 1; p.vx += (x * v * dg - p.vx) * .12; p.vy += (y * v * dg - p.vy) * .12; if (p.f > 10) land(g, i); break; }
    case 'dash': {
      const nn = p.air ? 15 : 13; if (p.f <= 9) { p.vx = p.dx * c.dash * (p.tr ? p.aw > 1 ? 1.18 : 1.12 : 1); p.vy = p.dy * c.dash * .8; } else { p.vx *= .8; p.vy *= .8; if (!grounded(p) && !p.fly) p.vy -= .4; }
      if (p.f >= nn) { if (inp & B.DA && (x || y) && p.st > 6) { p.f = 5; p.st -= 2.2; const dg = x && y ? .7072 : 1; p.dx = x * dg; p.dy = y * dg; if (y > 0) { p.fly = 1; p.air = 1; } } else { set(p, grounded(p) ? 'idle' : p.fly ? 'fly' : 'air'); if (grounded(p)) p.y = 0; } }
      if (p.y < 0) p.y = 0; break; }
    case 'chase': {
      const tx = e.x - sgn(e.vx || p.face) * -70, ty = e.y; p.x += (clamp(tx, -W, W) - p.x) * .35; p.y += (max(0, ty) - p.y) * .35; p.face = e.x === p.x ? p.face : sgn(e.x - p.x); p.vx = p.vy = 0;
      if (p.f >= 9) { const ei = g.p[1 - i].h, en = ei.length;
        let brk = 0; for (let k = 1; k <= 7; k++) if (en - k > 0 && (ei[en - k] & B.GU) && !(ei[en - k - 1] & B.GU)) brk = 1;
        if (brk) { ev(g, 'cbreak', 1 - i, { x: e.x, y: e.y + 90 }); set(e, 'fly', { fly: 1, vx: 0, vy: 0, inv: 16 }); set(p, 'launch', { stun: 22, vx: -p.face * 14, vy: 5, fly: 0 }); break; }
        e.stun = max(e.stun, 16); e.vx *= .25; e.vy = 3; set(p, 'fly'); p.fly = 1; ev(g, 'tele', i, { x: p.x, y: p.y }); if (p.buf & (ATK | B.SP)) { const id = pick(p, p.buf, d); eat(); start(g, i, id); } }
      break; }
    case 'grab':
      if (p.f > 5 && p.f <= 8 && abs(e.x - p.x) < 105 && abs(e.y - p.y) < 90 && e.inv <= 0 && !hurt(e) && e.s !== 'ko' && e.s !== 'wake') { set(p, 'throw', { thr: 1 }); set(e, 'held', { stun: 99, vx: 0, vy: 0, fly: 0 }); p.vx = p.vy = 0; ev(g, 'grab', i, { x: e.x, y: e.y }); break; }
      if (!grounded(p)) { if (!p.fly) p.vy -= .7; p.vx *= .9; } if (p.f > 28) { set(p, grounded(p) ? 'idle' : p.fly ? 'fly' : 'air'); if (grounded(p)) p.y = 0; } break;
    case 'throw':
      e.x = clamp(p.x + p.face * 62, -W, W); e.y = p.y; if (p.f <= 11 && g.p[1 - i].bufT > 0 && g.p[1 - i].buf & B.GR) { ev(g, 'tech', 1 - i, { x: e.x, y: e.y + 100 }); set(e, grounded(e) ? 'idle' : 'air', { vx: p.face * 11 }); set(p, grounded(p) ? 'idle' : 'air', { vx: -p.face * 11 }); break; }
      if (p.f === 22) { const back = dirOf(inp, p.face) === 4; if (back) p.face = -p.face; p.pw = 1; p.stale = 0; e.s = 'held'; damage(g, i, { id: 'GR', d: 105 * c.pow, kb: grounded(p) ? [13, 10] : [6, -24], hs: 40, pw: 3, launch: 1, held: 1, lv: 'mid' }, p.x, 0); a0(e, p); }
      if (p.f > 40) { set(p, grounded(p) ? 'idle' : 'fly'); if (grounded(p)) p.y = 0; else p.fly = 1; } break;
    case 'held': if (p.f > 60) set(p, 'air'); break;
    case 'land': p.vx *= .6; if (p.f > 6) set(p, 'idle'); break;
    case 'hit': p.vx *= .86; if (--p.stun <= 0) { set(p, 'idle'); p.vx = 0; } break;
    case 'block': p.vx *= .85; if (!grounded(p) && !p.fly) p.vy -= .5; if (--p.stun <= 0) set(p, inp & B.GU ? 'guard' : grounded(p) ? 'idle' : 'air'), p.gu = 50; break;
    case 'launch':
      p.stun--; p.vy -= .72 + (e.cmb > 18 ? .3 : 0); p.vx *= .985;
      if (p.y + p.vy <= 0 && p.vy < 0) { const v = p.vy; p.y = 0;
        if (v < -14 && !p.bounce) { p.bounce = 1; p.vy = 12; p.stun = max(p.stun, 20); ev(g, 'crater', i, { x: p.x, y: 0, v: -v }); g.stop = 6; g.wear += 14; }
        else if (p.bufT > 0 && p.stun < 14) { eat(); set(p, 'wake', { inv: 18, vx: x * 9, vy: 0 }); ev(g, 'recover', i, { x: p.x, y: 0 }); }
        else { set(p, 'down', { vy: 0 }); ev(g, 'thud', i, { x: p.x, y: 0 }); } }
      else if (p.stun <= 0 && p.y > 20 && (p.bufT > 0 || p.stun < -25)) { eat(); set(p, 'fly', { fly: 1, inv: 12, vy: 2 }); ev(g, 'recover', i, { x: p.x, y: p.y }); }
      break;
    case 'down': p.vx *= .85; if (p.f > (p.hp <= 0 ? 9999 : 22)) set(p, 'wake', { inv: 20 }); break;
    case 'wake': p.vx *= .88; if (p.f > 14) { set(p, 'idle'); p.jumps = 0; } break;
    case 'ko': p.vx *= .97; p.vy -= .7; if (p.y + p.vy <= 0) { p.y = 0; if (p.vy < -9) { p.vy = -p.vy * .4; ev(g, 'crater', i, { x: p.x, y: 0, v: 16 }); } else p.vy = 0; p.vx *= .85; } break;
  }
}
const a0 = (e) => { e.inv = 0; };
function land(g, i) { const p = g.p[i]; if (p.y + p.vy <= 0 && p.vy <= 0 && (p.y > 0 || p.s === 'air' || p.s === 'fly')) { p.y = 0; p.vy = 0; p.jumps = 0; p.fly = 0; if (p.s !== 'guard') set(p, 'land'); ev(g, 'landed', i, { x: p.x }); } }
function startDash(g, i, x, y) {
  const p = g.p[i], ecl = F(p).id === 'eclipse'; if (!x && !y) x = p.face; if (p.st < 14 || (ecl && p.hot)) { ev(g, 'noki', i); return false; }
  if (y < 0 && grounded(p)) y = 0; const dg = x && y ? .7072 : 1; p.st -= 14; p.dx = x * dg; p.dy = y * dg; p.air = grounded(p) && y <= 0 ? 0 : 1; if (p.air) { p.fly = 1; p.y = max(p.y, 1); }
  set(p, 'dash', { van: 0 }); p.inv = ecl ? 14 : x === -p.face ? 9 : 6; if (ecl) { p.mec -= 25; if (p.mec <= 0) { p.mec = 0; p.hot = 2; ev(g, 'mech', i); } }
  if (F(p).id === 'kaia') p.mec = min(3, p.mec + 1); ev(g, 'dash', i, { x: p.x, y: p.y, dx: x, dy: y }); return true;
}

function stepProj(g) {
  for (const q of g.pr) {
    const p = g.p[q.o], e = g.p[1 - q.o], m = F(p).mv[q.m] || F(p).mv.KI, d = m.p || {}; q.age++; q.life--; if (q.cd > 0) q.cd--; if (q.arm > 0) { q.arm--; continue; }
    if (d.hom && q.age < 70) { const ty = e.y + 90 - q.y; q.vy += clamp(ty * .02, -d.hom, d.hom); q.vy = clamp(q.vy, -9, 9); const s = sgn(e.x - q.x); q.vx = clamp(q.vx + s * d.hom * .5, -d.v * 1.2, d.v * 1.2); }
    if (d.g) q.vy -= d.g; if (d.back) q.vx -= sgn(q.vx || 1) * 0 + (q.age === 28 ? q.vx * 2 : 0);
    if (d.pull) { const dx = q.x - e.x; if (abs(dx) < 420 && !hurt(e) && e.s !== 'dash') e.x += sgn(dx) * d.pull * (grounded(e) ? 1 : 2); }
    q.x += q.vx; q.y += q.vy; if (q.y < q.r * .4 && q.vy < 0) { if (d.g || d.oy > 300) { q.life = 0; ev(g, 'slam', q.o, { x: q.x, y: 0, pw: q.r > 100 ? 5 : 3 }); g.wear += 10; if (abs(e.x - q.x) < q.r + 60 && e.y < 80) { p.pw = q.pw; strike(g, q.o, m, q); } } q.y = q.r * .4; q.vy = 0; }
    if (abs(q.x) > W + 200) q.life = 0;
    const hb = hurtbox(e);
    if (q.life > 0 && q.cd <= 0 && ov([q.x - q.r, q.y - q.r, q.r * 2, q.r * 2], hb)) {
      const pw = p.pw, st = p.stale; p.pw = q.pw; p.stale = q.st; const last = q.hits <= 1, r = strike(g, q.o, d.hits > 2 && !last ? { ...m, kb: [3, 4], hs: 22 } : (m.d >= 85 ? { ...m, launch: 1 } : m), q); p.pw = pw; p.stale = st;
      if (r) { q.hits--; q.cd = d.cd || 14; if (q.hits <= 0 || r === 3) { q.life = 0; ev(g, 'boom', q.o, { x: q.x, y: q.y, r: q.r }); } }
    }
  }
  for (let a = 0; a < g.pr.length; a++) for (let b = a + 1; b < g.pr.length; b++) { const q = g.pr[a], r = g.pr[b]; if (q.o !== r.o && q.life > 0 && r.life > 0 && q.arm <= 0 && r.arm <= 0) { const dx = q.x - r.x, dy = q.y - r.y, s = q.r + r.r; if (dx * dx + dy * dy < s * s) { const h = min(q.hits, r.hits); q.hits -= h; r.hits -= h; if (q.hits <= 0) q.life = 0; if (r.hits <= 0) r.life = 0; ev(g, 'boom', q.o, { x: (q.x + r.x) / 2, y: (q.y + r.y) / 2, r: 50 }); } } }
  g.pr = g.pr.filter((q) => q.life > 0);
}
function stepClash(g, I) { // un battement toutes les 30 images : presser une attaque dans la fenêtre ; CHARGE brûle du ki pour pousser
  const c = g.clash; c.t++; const ph = c.t % 30;
  for (let i = 0; i < 2; i++) { const p = g.p[i], h = p.h, press = I[i] & ~(h.length > 1 ? h[h.length - 2] : 0), lk = 'lk' + i, sc = 's' + i; if (c[lk] > 0) c[lk]--;
    if (press & (ATK | B.SP) && !c[lk]) { const off = min(ph, 30 - ph), v = off <= 2 ? 3 : off <= 5 ? 2 : off <= 8 ? 1 : -1; c[sc] += v; c[lk] = 12; ev(g, 'beat', i, { v }); }
    if (I[i] & B.CH && p.ki > 0) { p.ki = max(0, p.ki - .35); c[sc] += .035; } }
  c.pos = clamp((c.s0 - c.s1) * .09, -1, 1);
  if (c.t >= 180 || abs(c.pos) >= 1) { const w = c.s0 === c.s1 ? -1 : c.s0 > c.s1 ? 0 : 1; g.clash = null; ev(g, 'clashend', max(0, w), { x: 0, y: c.y, w });
    for (const p of g.p) { p.f = 999; } if (w < 0) { for (let i = 0; i < 2; i++) set(g.p[i], 'launch', { stun: 24, vx: -g.p[i].face * 15, vy: 8, fly: 0 }); } else { const l = g.p[1 - w]; l.inv = 0; set(l, 'hit', { stun: 1 }); g.p[w].pw = 1; g.p[w].stale = 0; damage(g, w, { id: 'CL', d: 190, kb: [20, 13], hs: 44, launch: 1, lv: 'mid', ki: 0, super: 1 }, g.p[w].x, 0); } }
}
function phase(g, ph, t) { g.phase = ph; g.pt = t; ev(g, 'phase', 0, { ph, round: g.round }); }
function endRound(g, w) { g.last = w; if (w >= 0) { g.p[w].wins++; if (g.p[w].hp >= F(g.p[w]).hp) { g.perfect = w + 1; ev(g, 'perfect', w); } } phase(g, 'ko', 150); }

export function step(g, i0, i1) {
  g.f++; g.ev = []; const I = [i0 | 0, i1 | 0]; for (let i = 0; i < 2; i++) { const h = g.p[i].h; h.push(I[i]); if (h.length > 40) h.shift(); }
  if (g.phase === 'over') return g;
  if (g.cine) { // cinématique : fait partie de la simulation, donc synchronisée en ligne
    const c = g.cine; c.t++; if (I[0] & B.SK) g.skip |= 1; if (I[1] & B.SK) g.skip |= 2; if (g.skip === 3 && c.t > 20 && c.t < c.len - 30) c.t = c.len - 30;
    if (c.t >= c.len) { g.cine = null; g.skip = 0; if (c.kind !== 'trans' && c.full && g.phase === 'ko') { const w = g.p[c.i], l = g.p[1 - c.i]; w.x = clamp(w.x, -W + 260, W - 260); l.x = w.x + w.face * 210; for (const p of [w, l]) { p.y = p.vx = p.vy = 0; p.fly = 0; } w.s = 'idle'; w.f = 0; l.s = 'ko'; l.f = 60; g.pt = 100; g.slow = 0; } ev(g, 'cineend', c.i, { kind: c.kind, full: c.full }); } return g; }
  if (g.phase === 'intro') { if ((I[0] | I[1]) & B.SK) { g.skip |= (I[0] & B.SK ? 1 : 0) | (I[1] & B.SK ? 2 : 0); if (g.skip === 3 && g.pt > 40) g.pt = 40; } if (--g.pt <= 0) { g.skip = 0; phase(g, 'fight', 0); } return g; }
  if (g.stop > 0) { g.stop--; for (let i = 0; i < 2; i++) { const p = g.p[i], pv = p.h[p.h.length - 2] || 0, pr = I[i] & ~pv; if (pr & BTN) { p.buf |= pr & BTN; p.bufT = 9; } if (pr & B.GU) p.gu = 0; } return g; }
  if (g.slow > 0) { g.slow--; if (g.slow % 2) { for (let i = 0; i < 2; i++) { const p = g.p[i], pr = I[i] & ~(p.h[p.h.length - 2] || 0); if (pr & BTN) { p.buf |= pr & BTN; p.bufT = 9; } } return g; } }
  if (g.phase === 'ko') { I[0] = I[1] = 0; if (--g.pt <= 0) { const n = g.opt.rounds; if (g.p[0].wins >= n || g.p[1].wins >= n || g.round >= 5) { g.winner = g.p[0].wins === g.p[1].wins ? 2 : g.p[0].wins > g.p[1].wins ? 0 : 1; phase(g, 'over', 0); return g; }
    g.round++; const o = g.p; g.p = o.map((q, i) => { const r = mkP(q.c, i ? 220 : -220, i ? -1 : 1); r.wins = q.wins; r.ki = min(60, max(30, q.ki)); r.tg = q.tg; r.best = q.best; r.bestD = q.bestD; r.dmg = q.dmg; r.par = q.par; r.trOnce = q.trOnce; r.h = q.h; return r; }); g.pr = []; g.clash = null; g.time = 99 * 60; phase(g, 'intro', 100); return g; } }
  if (g.clash) { stepClash(g, I); return g; }
  const first = g.f & 1; // alterne la priorité pour ne favoriser personne
  for (const i of first ? [0, 1] : [1, 0]) { stepPlayer(g, i, I[i]); if (g.cine || g.clash) break; }
  stepProj(g);
  for (const p of g.p) { p.x += p.vx; p.y += p.vy; if (p.y > CEIL) { p.y = CEIL; p.vy = min(0, p.vy); } if (p.y < 0) { p.y = 0; if (p.s !== 'launch' && p.s !== 'ko') p.vy = 0; }
    if (abs(p.x) > W) { p.x = sgn(p.x) * W; if (p.s === 'launch' && abs(p.vx) > 9 && !p.wb) { p.wb = 1; p.vx = -p.vx * .55; p.vy = max(p.vy, 7); p.stun = max(p.stun, 18); ev(g, 'wall', g.p.indexOf(p), { x: p.x, y: p.y }); g.stop = 5; g.wear += 12; } else p.vx = 0; } }
  const [a, b] = g.p, dx = b.x - a.x; // les corps se repoussent
  if (abs(dx) < 62 && abs(a.y - b.y) < 130 && !['dash', 'chase', 'throw', 'held', 'down', 'ko'].some((s) => a.s === s || b.s === s) && !(a.s === 'atk' && mvOf(a).pass) && !(b.s === 'atk' && mvOf(b).pass)) { const s = (62 - abs(dx)) / 2 * (dx < 0 ? -1 : 1) * .5; a.x = clamp(a.x - s, -W, W); b.x = clamp(b.x + s, -W, W); }
  if (abs(b.x - a.x) > FAR) { const m = (a.x + b.x) / 2, s = sgn(b.x - a.x); a.x = clamp(m - s * FAR / 2, -W, W); b.x = clamp(m + s * FAR / 2, -W, W); }
  if (g.phase === 'fight') {
    if (g.opt.infHp) { for (let i = 0; i < 2; i++) if (!hurt(g.p[i])) g.p[i].hp = min(F(g.p[i]).hp, g.p[i].hp + 12); for (const p of g.p) p.hp = max(1, p.hp); } else {
      const k0 = a.hp <= 0, k1 = b.hp <= 0;
      if (k0 || k1) { for (const p of g.p) if (p.hp <= 0) { p.hp = 0; p.s = 'ko'; p.f = 0; p.vy = max(p.vy, 9); p.fly = 0; } g.stop = g.cine ? 0 : 26; g.slow = 60; g.pr = []; ev(g, 'ko', k0 ? 1 : 0, { x: k0 ? a.x : b.x, y: k0 ? a.y : b.y }); endRound(g, k0 && k1 ? -1 : k0 ? 1 : 0); }
      else if (!g.opt.notime && --g.time <= 0) { const r0 = a.hp / F(a).hp, r1 = b.hp / F(b).hp; ev(g, 'timeup', 0); endRound(g, r0 === r1 ? -1 : r0 > r1 ? 0 : 1); } }
  }
  return g;
}

// Netcode à retour en arrière (rollback) : on prédit l'adversaire, on corrige dès que ses vraies commandes arrivent
import { step, clone, hash } from '../shared/sim.js';
export class Rollback {
  constructor(g, me, send, delay = 2) { this.me = me; this.send = send; this.delay = delay; this.reset(g); this.stats = { rb: 0, max: 0, stall: 0 }; this.rf = 0; this.rt = 0; this.seen = new Set(); this.skipT = 0; }
  reset(g, inp) { this.g = g; this.st = new Map(); this.I = [new Map(), new Map()]; const f = g.f; for (let k = 0; k < this.delay; k++) { if (f + k < this.delay) { this.I[0].set(f + k, 0); this.I[1].set(f + k, 0); } } if (inp) inp.forEach((l, i) => l.forEach(([k, v]) => this.I[i].set(k, v))); this.mine = f - 1; while (this.I[this.me].has(this.mine + 1)) this.mine++; this.conf = f - 1; this.used = new Map(); this.rb = -1; this.adv(); this.lastIn = this.I[1 - this.me].get(this.conf) || 0; this.hf = f; this.seen?.clear(); }
  adv() { const m = this.I[1 - this.me]; while (m.has(this.conf + 1)) this.conf++; }
  remote(f, a) { const m = this.I[1 - this.me]; a.forEach((v, k) => { const n = f + k; if (n < this.g.f - 40 || m.has(n)) return; m.set(n, v); if (this.used.has(n) && this.used.get(n) !== v && (this.rb < 0 || n < this.rb)) this.rb = n; }); this.adv(); this.lastIn = m.get(this.conf) ?? this.lastIn; this.rf = Math.max(this.rf, f + a.length - 1 - this.delay); }
  _step(n, evs) { const o = 1 - this.me, r = this.I[o].has(n) ? this.I[o].get(n) : this.lastIn; this.used.set(n, r); this.st.set(n, clone(this.g)); const l = this.I[this.me].get(n) ?? 0; step(this.g, this.me ? r : l, this.me ? l : r); for (const e of this.g.ev) { const k = `${e.f}:${e.t}:${e.p}`; if (!this.seen.has(k)) { this.seen.add(k); evs.push(e); } } }
  tick(input, lagF = 0) { const evs = []; const n = this.g.f; // trop en avance sur l'adversaire : on attend
    if (this.rb >= 0) { const to = this.g.f, s = this.st.get(this.rb); if (s) { this.g = clone(s); this.stats.rb++; this.stats.max = Math.max(this.stats.max, to - this.rb); for (let k = this.rb; k < to; k++) this._step(k, evs); } this.rb = -1; }
    const w = Math.min(this.conf + 1, this.g.f - 1); if (w - this.hf >= 60) { const k = Math.floor(w / 60) * 60, s = this.st.get(k); if (s && k > this.hf) { this.hf = k; this.send({ t: 'h', f: k, h: hash(s) }); } }
    const ahead = n - this.rf - lagF; if (n - this.conf > 10) { this.stats.stall++; this.push(); return { evs, stall: true }; } if (ahead > 1.6 && this.skipT-- <= 0) { this.skipT = 8; return { evs, stall: false }; }
    const t = n + this.delay; if (this.mine < t) { for (let k = this.mine + 1; k <= t; k++) this.I[this.me].set(k, input); this.mine = t; this.push(); }
    this._step(n, evs); if (n % 60 === 0) { for (const k of this.st.keys()) if (k < n - 90) { this.st.delete(k); this.used.delete(k); } for (const m of this.I) for (const k of m.keys()) if (k < n - 150) m.delete(k); if (this.seen.size > 900) this.seen = new Set([...this.seen].slice(-400)); } return { evs, stall: false }; }
  push() { const a = [], f = Math.max(0, this.mine - 11); for (let k = f; k <= this.mine; k++) a.push(this.I[this.me].get(k) ?? 0); this.send({ t: 'in', f, a }); }
}

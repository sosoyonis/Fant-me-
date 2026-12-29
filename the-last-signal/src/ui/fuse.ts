import type { Game } from '../core/game';
/** Zone verte (demi-largeur, 0-1) et durée d'un aller du curseur (s), par disjoncteur. */
export const FUSE = { zone: [0.13, 0.11, 0.095, 0.085, 0.075], sweep: [1.25, 1.1, 0.98, 0.88, 0.8], help: 0.025 } as const;
/** Position du curseur, aller-retour régulier entre 0 et 1. */
export const cursor = (t: number, sweep: number) => { const k = (t / sweep) % 2; return k < 1 ? k : 2 - k; };
/** Relever les disjoncteurs un par un : appuyer quand le curseur passe dans la zone verte. Un raté fait sauter le précédent. */
export class FuseGame {
  i = 0; t = 0; private pos: number[]; private helps = 0; private spark = 0; private ok = 0; private c = document.createElement('canvas'); private x = this.c.getContext('2d')!;
  constructor(private g: Game, private n = 4, private hard = 0) { this.pos = Array.from({ length: n }, () => 0.22 + Math.random() * 0.56); this.c.className = 'fusegame'; this.c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4'; }
  get zone() { return FUSE.zone[Math.min(4, this.i + this.hard)] + FUSE.help * this.helps; }
  get at() { return cursor(this.t, FUSE.sweep[Math.min(4, this.i + this.hard)]); }
  /** Vrai si un appui maintenant réussirait. */
  get good() { return Math.abs(this.at - this.pos[this.i]) <= this.zone; }
  async play() {
    const { g } = this, frozen = g.player.frozen, cut = g.cut; let last = g.tl.t; g.cut = true; g.player.frozen = true; g.ui.root.appendChild(this.c); g.fuse = this; g.input.tap = () => this.press();
    try { await g.tl.until(() => { const dt = g.tl.t - last; last = g.tl.t; this.t += dt; this.spark = Math.max(0, this.spark - dt * 2.4); this.ok = Math.max(0, this.ok - dt * 3); this.draw(); return this.i >= this.n; }); await g.tl.wait(0.25); }
    finally { g.input.tap = null; g.fuse = null; this.c.remove(); g.cut = cut; g.player.frozen = frozen; }
  }
  private press() {
    if (this.i >= this.n || this.t < 0.35) return; const { au, player, dir } = this.g;
    if (this.good) { this.i++; this.ok = 1; this.t = 0.36; this.helps = 0; au.play('breaker', { gain: 0.8, rate: 1 + this.i * 0.05 }); }
    else { this.spark = 1; this.helps = Math.min(3, this.helps + 1); if (this.i > 0) this.i--; this.t = 0.36; this.pos[this.i] = 0.22 + Math.random() * 0.56; player.shake = 0.5; dir.spike(34); au.play('breaker', { gain: 1, rate: 0.7 }); au.play('impact', { gain: 0.25, rate: 1.8 }); }
  }
  private draw() {
    const k = Math.min(devicePixelRatio || 1, 1.5), W = this.c.clientWidth || innerWidth, H = this.c.clientHeight || innerHeight, x = this.x, w0 = Math.round(W * k), h0 = Math.round(H * k); if (this.c.width !== w0 || this.c.height !== h0) { this.c.width = w0; this.c.height = h0; } x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, 0, W, H); const s = Math.min(W / 960, H / 540), pw = 560 * s, ph = 330 * s, px = (W - pw) / 2 + (this.spark > 0.5 ? (Math.random() - 0.5) * 9 * s : 0), py = (H - ph) / 2;
    const g = x.createLinearGradient(0, py, 0, py + ph); g.addColorStop(0, '#c9c4b4'); g.addColorStop(1, '#8f8a7c'); x.fillStyle = g; x.beginPath(); x.roundRect(px, py, pw, ph, 12 * s); x.fill(); x.fillStyle = '#17181a'; x.beginPath(); x.roundRect(px + 16 * s, py + 46 * s, pw - 32 * s, ph - 62 * s, 8 * s); x.fill();
    x.fillStyle = '#1b1810'; x.font = `bold ${17 * s}px Arial`; x.textAlign = 'left'; x.fillText('TABLEAU ÉLECTRIQUE', px + 20 * s, py + 30 * s); x.textAlign = 'right'; x.fillText(`${this.i} / ${this.n}`, px + pw - 20 * s, py + 30 * s);
    // Disjoncteurs : manette levée et voyant vert quand ils tiennent
    const bw = 64 * s, gap = 24 * s, bx = px + (pw - this.n * bw - (this.n - 1) * gap) / 2; for (let i = 0; i < this.n; i++) {
      const X = bx + i * (bw + gap), Y = py + 66 * s, on = i < this.i, cur = i === this.i; x.fillStyle = cur ? '#f1ead6' : '#bdb7a6'; x.beginPath(); x.roundRect(X, Y, bw, 118 * s, 6 * s); x.fill(); if (cur) { x.strokeStyle = '#f2c21a'; x.lineWidth = 3 * s; x.stroke(); }
      x.fillStyle = '#33322e'; x.fillRect(X + bw * 0.3, Y + 34 * s, bw * 0.4, 62 * s); x.fillStyle = on ? '#2c2b28' : '#c02a1a'; x.beginPath(); x.roundRect(X + bw * 0.24, Y + (on ? 34 : 68) * s, bw * 0.52, 28 * s, 4 * s); x.fill(); x.fillStyle = on ? '#3fd05a' : '#5c1a14'; x.shadowColor = '#3fd05a'; x.shadowBlur = on ? 12 * s : 0; x.beginPath(); x.arc(X + bw / 2, Y + 17 * s, 7 * s, 0, 7); x.fill(); x.shadowBlur = 0; }
    // Jauge
    const jx = px + 44 * s, jw = pw - 88 * s, jy = py + 214 * s, jh = 34 * s, i = Math.min(this.i, this.n - 1); x.fillStyle = '#3a1512'; x.beginPath(); x.roundRect(jx, jy, jw, jh, 6 * s); x.fill(); if (this.i < this.n) { const z = this.zone; x.fillStyle = this.good ? '#5fe37a' : '#2f9e48'; x.fillRect(jx + jw * (this.pos[i] - z), jy, jw * z * 2, jh); const cx = jx + jw * this.at; x.fillStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 10 * s; x.fillRect(cx - 3 * s, jy - 7 * s, 6 * s, jh + 14 * s); x.shadowBlur = 0; }
    const pad = this.g.input.stick !== null; x.textAlign = 'center'; x.font = `${18 * s}px Georgia,serif`; x.fillStyle = this.spark > 0 ? '#ff8d6b' : '#e9e2cf'; x.fillText(this.spark > 0 ? 'Ça a sauté ! Recommencez' : this.i >= this.n ? 'Courant rétabli' : `${pad ? 'A' : 'E ou clic'} quand le trait est dans le vert`, W / 2, py + 288 * s);
    if (this.spark > 0) { x.strokeStyle = `rgba(255,214,120,${this.spark})`; x.lineWidth = 2.5 * s; const X = bx + i * (bw + gap) + bw / 2, Y = py + 130 * s; for (let q = 0; q < 9; q++) { const a = Math.random() * 6.28, l = (25 + Math.random() * 45) * s; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * l * 0.5 + 5 * s, Y + Math.sin(a) * l * 0.5); x.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); x.stroke(); } }
    if (this.ok > 0) { x.fillStyle = `rgba(95,227,122,${0.13 * this.ok})`; x.fillRect(px, py, pw, ph); }
  }
}

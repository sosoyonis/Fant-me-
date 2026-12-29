import type { Game } from '../core/game';
/** Difficulté moyenne : fenêtre de réussite (s), temps d'approche et écart entre deux traits, du début à la fin. */
export const BEAT = { win: 0.2, travel: [1.5, 1.15], gap: [1.45, 0.88], miss: 3, dur: 30 } as const;
export interface Bar { side: -1 | 1; at: number; hit?: boolean; bad?: boolean; done?: number }
/** Suite de traits : gauche ou droite, de plus en plus serrés, jamais plus de trois fois le même côté. */
export function makeBars(dur: number, rnd: () => number = Math.random): Bar[] {
  const l: Bar[] = []; let t = 2.6, same = 0, side: -1 | 1 = -1; while (t < dur) { const n: -1 | 1 = same >= 2 ? (-side as -1 | 1) : rnd() < 0.5 ? -1 : 1; same = n === side ? same + 1 : 0; side = n; l.push({ side, at: t }); const k = t / dur; t += (BEAT.gap[0] + (BEAT.gap[1] - BEAT.gap[0]) * k) * (rnd() < 0.18 && k > 0.35 ? 0.72 : 1); } return l;
}
/** Juge un clic : la barre touchée, ou celle qui est ratée (mauvais côté ou trop tôt). */
export function judge(bars: Bar[], t: number, side: -1 | 1): 'ok' | 'raté' | null {
  const b = bars.find((q) => q.done === undefined && q.at > t - BEAT.win); if (!b || b.at - t > 0.5) return null;
  b.done = t; if (Math.abs(b.at - t) <= BEAT.win && b.side === side) { b.hit = true; return 'ok'; } b.bad = true; return 'raté';
}
/** Cachette : on tient son cœur au calme pendant que l'autre cherche. Renvoie false après trois ratés. */
export class HeartGame {
  bars: Bar[]; t = 0; fails = 0; private c = document.createElement('canvas'); private x = this.c.getContext('2d')!; private pulse = 0; private red = 0; private good = 0;
  constructor(private g: Game, private dur: number = BEAT.dur) { this.bars = makeBars(dur); this.c.className = 'heartgame'; this.c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:4'; }
  async play(): Promise<boolean> {
    const { g } = this, t0 = g.tl.t; g.ui.root.appendChild(this.c); g.input.beat = (s) => this.press(s); g.heart = this;
    try { await g.tl.until(() => { const t = g.tl.t - t0, dt = t - this.t; this.t = t; for (const b of this.bars) if (b.done === undefined && t > b.at + BEAT.win) { b.done = t; b.bad = true; this.miss(); } this.pulse = Math.max(0, this.pulse - dt * 3.2); this.red = Math.max(0, this.red - dt * 1.6); this.good = Math.max(0, this.good - dt * 4); this.draw(); return this.fails >= BEAT.miss || t > this.dur + 0.8; }); return this.fails < BEAT.miss; }
    finally { g.input.beat = null; g.heart = null; this.c.remove(); }
  }
  private press(s: -1 | 1) { const r = judge(this.bars, this.t, s); if (r === 'ok') { this.pulse = 1; this.good = 1; this.g.au.play('heart', { gain: 0.9 }); } else if (r) this.miss(); }
  private miss() { this.fails++; this.red = 1; this.pulse = 0.5; this.g.player.shake = 0.4; this.g.dir.spike(70 + this.fails * 9); this.g.au.play('breath_in', { gain: 1.1, rate: 1.25 }); this.g.au.play('groan', { gain: 0.35, rate: 1.4 }); }
  private heart(cx: number, cy: number, r: number) { const x = this.x; x.beginPath(); x.moveTo(cx, cy + r * 0.92); x.bezierCurveTo(cx - r * 1.5, cy - r * 0.1, cx - r * 0.95, cy - r * 1.15, cx, cy - r * 0.42); x.bezierCurveTo(cx + r * 0.95, cy - r * 1.15, cx + r * 1.5, cy - r * 0.1, cx, cy + r * 0.92); x.closePath(); }
  private draw() {
    const k = Math.min(devicePixelRatio || 1, 1.5), W = this.c.clientWidth || innerWidth, H = this.c.clientHeight || innerHeight, x = this.x; if (this.c.width !== Math.round(W * k)) { this.c.width = Math.round(W * k); this.c.height = Math.round(H * k); } else if (this.c.height !== Math.round(H * k)) this.c.height = Math.round(H * k); x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, W, H);
    // Lattes de l'armoire, vues de l'intérieur
    const n = 7, h = H / n; for (let i = 0; i <= n; i++) { const y = i * h - h * 0.31, g = x.createLinearGradient(0, y, 0, y + h * 0.62); g.addColorStop(0, '#0b0907'); g.addColorStop(0.12, '#1d1712'); g.addColorStop(0.8, '#0d0a08'); g.addColorStop(1, '#050403'); x.fillStyle = g; x.fillRect(0, y, W, h * 0.62); } x.fillStyle = '#070504'; x.fillRect(0, 0, W * 0.05, H); x.fillRect(W * 0.95, 0, W * 0.05, H); x.fillRect(W / 2 - 5, 0, 10, H);
    const cx = W / 2, cy = H * 0.56, r = Math.min(W, H) * 0.085, rr = r * (1 + 0.2 * this.pulse + 0.03 * Math.sin(this.t * 7)), span = W * 0.44; const gr = x.createRadialGradient(cx, cy, r * 0.4, cx, cy, W * 0.42); gr.addColorStop(0, 'rgba(0,0,0,.72)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, cy - r * 2.6, W, r * 5.2);
    x.strokeStyle = 'rgba(217,205,180,.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - span, cy); x.lineTo(cx - r * 1.3, cy); x.moveTo(cx + r * 1.3, cy); x.lineTo(cx + span, cy); x.stroke(); // Repères où cliquer
    for (const s of [-1, 1]) { x.strokeStyle = `rgba(240,228,204,${0.45 + 0.5 * this.good})`; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r * 1.3, s < 0 ? Math.PI * 0.75 : -Math.PI * 0.25, s < 0 ? Math.PI * 1.25 : Math.PI * 0.25); x.stroke(); }
    for (const b of this.bars) { const q = this.t / this.dur, tr = BEAT.travel[0] + (BEAT.travel[1] - BEAT.travel[0]) * Math.min(1, q), d = (b.at - this.t) / tr; if (d > 1 || (b.done !== undefined && this.t - b.done > 0.3)) continue; const a = b.done === undefined ? Math.min(1, (1 - d) * 4) : 1 - (this.t - b.done) / 0.3, X = cx + b.side * (r * 1.3 + Math.max(-0.12, d) * (span - r * 1.3)), hh = r * (b.hit ? 1.5 : 1.05); x.globalAlpha = Math.max(0, a); x.fillStyle = b.hit ? '#f3e6c8' : b.bad ? '#c3271d' : '#e9dcc0'; x.shadowColor = b.bad ? '#c3271d' : '#e9b26a'; x.shadowBlur = 14; x.beginPath(); x.roundRect(X - 5, cy - hh, 10, hh * 2, 5); x.fill(); x.shadowBlur = 0; x.globalAlpha = 1; }
    this.heart(cx, cy, rr); const f = x.createRadialGradient(cx - rr * 0.35, cy - rr * 0.45, rr * 0.1, cx, cy, rr * 1.3); f.addColorStop(0, '#e2574a'); f.addColorStop(0.55, '#a51d18'); f.addColorStop(1, '#4d0a0a'); x.fillStyle = f; x.shadowColor = 'rgba(200,30,20,.8)'; x.shadowBlur = 18 + 30 * this.pulse; x.fill(); x.shadowBlur = 0; x.lineWidth = 2.5; x.strokeStyle = '#1c0303'; x.stroke();
    const pad = this.g.input.stick !== null, fs = Math.max(13, Math.min(20, W * 0.016)); x.textAlign = 'center'; x.font = `600 ${fs}px Georgia,serif`; x.fillStyle = 'rgba(233,220,192,.92)'; x.fillText(pad ? 'LB ou LT' : 'CLIC GAUCHE', cx - span * 0.62, cy + r * 1.9); x.fillText(pad ? 'RB ou RT' : 'CLIC DROIT', cx + span * 0.62, cy + r * 1.9); x.font = `${fs * 1.15}px Georgia,serif`; if (this.t < 5) { x.globalAlpha = Math.min(1, 5 - this.t); x.fillText('Calmez votre cœur : cliquez du bon côté quand le trait touche le cœur', cx, cy - r * 2.1); x.globalAlpha = 1; }
    for (let i = 0; i < BEAT.miss; i++) { this.heart(cx + (i - 1) * r * 0.62, cy + r * 1.85, r * 0.2); x.fillStyle = i < BEAT.miss - this.fails ? '#b32620' : 'rgba(90,80,75,.45)'; x.fill(); }
    if (this.red > 0) { const v = x.createRadialGradient(cx, H / 2, H * 0.3, cx, H / 2, W * 0.62); v.addColorStop(0, 'rgba(120,0,0,0)'); v.addColorStop(1, `rgba(150,8,4,${0.6 * this.red})`); x.fillStyle = v; x.fillRect(0, 0, W, H); }
  }
}

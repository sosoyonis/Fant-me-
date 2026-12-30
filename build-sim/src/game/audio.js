// Sons synthétisés et pré-calculés en mémoire : lecture immédiate, aucun fichier à charger.
import { cfg, onConfig } from '../core/config.js';
export class Audio {
  constructor() { this.ctx = null; onConfig(() => this.out && (this.out.gain.value = cfg.volume / 100)); }
  unlock() {
    if (this.ctx) { this.ctx.resume(); return; }
    const AC = window.AudioContext; if (!AC) return;
    const c = this.ctx = new AC({ latencyHint: 'interactive' }); this.out = c.createGain(); this.out.gain.value = cfg.volume / 100;
    const comp = c.createDynamicsCompressor(); this.out.connect(comp).connect(c.destination);
    const mk = (d, f) => { const sr = c.sampleRate, b = c.createBuffer(1, d * sr | 0, sr), a = b.getChannelData(0), st = { l: 0, l2: 0 }; for (let i = 0; i < a.length; i++) a[i] = f(i / sr, st); return b; };
    const N = () => Math.random() * 2 - 1, S = (f, t) => Math.sin(6.2832 * f * t), lp = (s, x, k, key = 'l') => s[key] += (x - s[key]) * k;
    this.b = {
      shotgun: mk(.7, (t, s) => 1.5 * lp(s, N(), .35 * Math.exp(-t * 7) + .03) * Math.exp(-t * 8) + .9 * S(75 * Math.exp(-t * 6) + 35, t) * Math.exp(-t * 11) + .5 * N() * Math.exp(-t * 90)),
      ar: mk(.28, (t, s) => 1.1 * lp(s, N(), .5 * Math.exp(-t * 14) + .06) * Math.exp(-t * 18) + .6 * S(130 * Math.exp(-t * 12) + 50, t) * Math.exp(-t * 24) + .4 * N() * Math.exp(-t * 130)),
      wood: mk(.16, (t, s) => .9 * S(210 - 500 * t, t) * Math.exp(-t * 38) + .7 * lp(s, N(), .25) * Math.exp(-t * 45)),
      brick: mk(.16, (t, s) => .5 * S(120, t) * Math.exp(-t * 40) + 1.1 * lp(s, N(), .45) * Math.exp(-t * 40)),
      metal: mk(.35, t => .3 * (S(620, t) + S(987, t) * .7 + S(1530, t) * .5) * Math.exp(-t * 16) + .5 * N() * Math.exp(-t * 110)),
      open: mk(.06, t => .3 * S(900 + 5000 * t, t) * Math.exp(-t * 50)), tick: mk(.03, t => .3 * S(1700, t) * Math.exp(-t * 120)),
      confirm: mk(.11, (t, s) => .4 * S(520 + 2500 * t, t) * Math.exp(-t * 32) + .6 * lp(s, N(), .3) * Math.exp(-t * 55)),
      reset: mk(.1, (t, s) => .4 * S(800 - 3500 * t, t) * Math.exp(-t * 32) + .5 * lp(s, N(), .3) * Math.exp(-t * 60)),
      deny: mk(.12, t => .25 * Math.sign(S(150, t)) * Math.exp(-t * 22)), hit: mk(.07, t => .45 * S(1250, t) * Math.exp(-t * 55)), head: mk(.14, t => .5 * (S(1700, t) + .6 * S(2550, t)) * Math.exp(-t * 30)),
      load: mk(.12, (t, s) => .7 * lp(s, N(), .6) * (Math.exp(-t * 90) + .8 * Math.exp(-Math.abs(t - .06) * 160))), brk: mk(.4, (t, s) => 1.2 * lp(s, N(), .25) * Math.exp(-t * 11)),
    };
  }
  play(n, g = 1, rate = 1) {
    if (!this.ctx || !cfg.volume) return; const s = this.ctx.createBufferSource(), v = this.ctx.createGain(); s.buffer = this.b[n]; s.playbackRate.value = rate; v.gain.value = g; s.connect(v).connect(this.out); s.start();
  }
  build(m) { this.play(m, .7, .94 + Math.random() * .12); }
  editOpen() { this.play('open', .6); } tick() { this.play('tick', .5); } editConfirm() { this.play('confirm', .8); }
  reset() { this.play('reset', .7); } deny() { this.play('deny'); }
}

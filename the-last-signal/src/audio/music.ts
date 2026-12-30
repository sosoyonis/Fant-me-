import type { AudioEngine, Handle } from './engine';
import { Rng, clamp, damp } from '../core/util';
/** Musique générative : nappes selon la tension, notes éparses, longs silences volontaires. */
export class Music {
  private a1: Handle | null = null; private b1: Handle | null = null; private ga = 0; private gb = 0; private next = 14; private rest = 0; private r = new Rng(29); private heart = 0; tension = 0; mood: 'calm' | 'dread' | 'final' | 'end' | 'none' = 'calm'; private phrase: [number, number][] = [];
  constructor(private a: AudioEngine) {}
  private motif: [number, number][][] = [[[2, 0], [3, 1.4], [0, 3.1]], [[5, 0], [4, 1.1], [2, 2.4], [1, 4.3]], [[0, 0], [1, 1.8], [0, 3.9]], [[2, 0], [5, 2.2]]];
  update(dt: number) {
    if (!this.a.ctx || !this.a.ready) return; const T = this.tension / 100, off = this.mood === 'none' || this.a.themeOn; const ta = off ? 0 : this.mood === 'end' ? 0.4 : clamp(0.05 + T * 0.32) * (this.rest > 0 ? 0.15 : 1), tb = off || this.mood === 'end' ? 0 : clamp((T - 0.42) * 0.9) * 0.55; this.ga = damp(this.ga, ta, 0.35, dt); this.gb = damp(this.gb, tb, 0.5, dt); if (this.rest > 0) this.rest -= dt;
    if (this.ga > 0.01 && !this.a1) this.a1 = this.a.play('drone_a', { loop: true, gain: 0.0001, bus: 'music' }); if (this.gb > 0.01 && !this.b1) this.b1 = this.a.play('drone_b', { loop: true, gain: 0.0001, bus: 'music' }); this.a1?.gain(this.ga, 0.4); this.b1?.gain(this.gb, 0.4);
    this.next -= dt; if (this.next <= 0 && !off) { const p = this.r.pick(this.motif); this.phrase = p.map(([n, t]) => [n, t]); this.next = this.mood === 'end' ? 7 : 26 + this.r.range(0, 44); if (this.r.chance(0.3)) this.rest = 25; } if (this.phrase.length) { this.phrase = this.phrase.map(([n, t]) => [n, t - dt]); while (this.phrase.length && this.phrase[0][1] <= 0) { const [n] = this.phrase.shift()!; if (T < 0.75 || this.mood === 'end') this.a.play('note_' + n, { gain: 0.32, bus: 'music', verb: 0.5, jitter: 0.004, rate: this.mood === 'final' ? 0.5 : 1 }); } }
    if (T > 0.72 && !off) { this.heart -= dt; if (this.heart <= 0) { this.heart = 1.25 - T * 0.55; this.a.play('heart', { gain: (T - 0.65) * 1.3, bus: 'music', jitter: 0.02 }); } }
  }
  sting(k: 'soft' | 'hard') { if (k === 'soft') this.a.play('shiver', { gain: 0.5, bus: 'music', verb: 0.4 }); else { this.a.play('impact', { gain: 0.8, bus: 'music' }); this.a.play('shiver', { gain: 0.8, bus: 'music', delay: 0.1 }); } }
  stop() { this.a1?.stop(1.5); this.b1?.stop(1.5); this.a1 = this.b1 = null; this.ga = this.gb = 0; }
}

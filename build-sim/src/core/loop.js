// Boucle de rendu : calée sur l'écran (VSync) ou libre, avec limiteur précis et mesure réelle.
import { cfg } from './config.js';
export class Loop {
  constructor(gl, frame, playing, takeInput) {
    Object.assign(this, { gl, frame, playing, takeInput }); this.last = this.next = performance.now(); this.fps = 0; this.latency = 0; this.n = 0; this.t0 = this.last; this.fences = []; this.lat = [0, 0];
    const ch = new MessageChannel(); this.post = () => ch.port2.postMessage(0); ch.port1.onmessage = () => this.tick(); this.raf = () => this.tick();
  }
  start() { this.schedule(); }
  schedule() {
    if (cfg.vsync || !this.playing()) { requestAnimationFrame(this.raf); return; }
    const wait = this.next - performance.now(); if (cfg.fpsCap && wait > 7) setTimeout(this.raf, wait - 5); else this.post(); // dernier millième en attente active : cadence exacte
  }
  tick() {
    const now = performance.now();
    if (cfg.fpsCap && this.playing()) { if (now < this.next - (cfg.vsync ? 1.5 : .02)) return this.schedule(); const s = 1000 / cfg.fpsCap; this.next = Math.max(this.next + s, now - s); }
    // Au plus 2 images en vol sur le GPU : pas de file d'attente cachée qui ajouterait de l'input lag
    const gl = this.gl; while (this.fences.length && gl.clientWaitSync(this.fences[0], 0, 0) !== gl.TIMEOUT_EXPIRED) gl.deleteSync(this.fences.shift());
    if (this.fences.length >= 2 && !cfg.vsync) return this.schedule();
    const dt = Math.min(.1, (now - this.last) / 1000); this.last = now;
    const input = this.takeInput(); this.frame(dt);
    const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); if (f) this.fences.push(f); gl.flush();
    const end = performance.now(); if (input && end >= input) { this.lat[0] += end - input; this.lat[1]++; }
    this.n++; if (end - this.t0 >= 500) { this.fps = Math.round(this.n * 1000 / (end - this.t0)); this.n = 0; this.t0 = end; if (this.lat[1]) this.latency = this.lat[0] / this.lat[1]; this.lat = [0, 0]; }
    this.schedule();
  }
}

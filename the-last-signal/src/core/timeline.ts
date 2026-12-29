/** Temps de jeu et coroutines annulables pour la narration. */
export class Cancelled extends Error { constructor() { super('cancelled'); } }
interface W { test: () => boolean; ok: () => void; ko: (e: Error) => void; gen: number }
export class Timeline {
  t = 0; private w: W[] = []; private gen = 0;
  update(dt: number) { this.t += dt; if (!this.w.length) return; const l = this.w; this.w = []; for (const x of l) { if (x.gen !== this.gen) { x.ko(new Cancelled()); continue; } let r = false; try { r = x.test(); } catch (e) { x.ko(e as Error); continue; } if (r) x.ok(); else this.w.push(x); } }
  until(test: () => boolean) { const gen = this.gen; return new Promise<void>((ok, ko) => { this.w.push({ test, ok, ko, gen }); }); }
  wait(s: number) { const e = this.t + s; return this.until(() => this.t >= e); }
  /** Attend `test`, au plus `s` secondes ; renvoie true si la condition est remplie. */
  async within(s: number, test: () => boolean) { const e = this.t + s; let r = false; await this.until(() => (r = test()) || this.t >= e); return r; }
  cancel() { this.gen++; const l = this.w; this.w = []; for (const x of l) x.ko(new Cancelled()); }
  get pending() { return this.w.length; }
  /** Lance une coroutine ; l'annulation est silencieuse, toute autre erreur est signalée. */
  run(f: () => Promise<void>) { f().catch((e) => { if (!(e instanceof Cancelled)) console.error(e); }); }
}

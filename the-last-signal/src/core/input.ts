/** Clavier (codes physiques : ZQSD et WASD équivalents), souris verrouillée, actions nommées. */
export type Action = 'interact' | 'phone' | 'torch' | 'pause' | 'journal' | 'drop';
const MAP: Record<string, Action> = { KeyE: 'interact', KeyF: 'torch', Tab: 'phone', KeyP: 'phone', Escape: 'pause', KeyJ: 'journal', KeyG: 'drop' };
export class Input {
  keys = new Set<string>(); dx = 0; dy = 0; wheel = 0; useDown = false; private subs: ((a: Action) => void)[] = []; onLockLost: () => void = () => {}; wantLock = false;
  constructor(private el: HTMLElement) {
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement | null; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT') && e.code !== 'Escape' && e.code !== 'Tab') return;
      if (e.code === 'Tab' || (e.code === 'Space' && this.locked)) e.preventDefault(); if (e.repeat) return; this.keys.add(e.code); const a = MAP[e.code]; if (a === 'interact') this.useDown = true; if (a) this.fire(a);
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (MAP[e.code] === 'interact') this.useDown = false; });
    addEventListener('blur', () => { this.keys.clear(); this.useDown = false; });
    addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    el.addEventListener('mousedown', (e) => { if (!this.locked) { if (this.wantLock) this.lock(); return; } if (e.button === 0) { this.useDown = true; this.fire('interact'); } else if (e.button === 2) this.fire('drop'); });
    addEventListener('mouseup', () => { if (!this.keys.has('KeyE')) this.useDown = false; }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { if (!this.locked && this.wantLock) this.onLockLost(); });
  }
  get locked() { return document.pointerLockElement === this.el; }
  lock() { this.wantLock = true; if (!this.locked) { try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* refusé : un clic réessaiera */ } } }
  unlock() { this.wantLock = false; if (this.locked) document.exitPointerLock(); }
  on(f: (a: Action) => void) { this.subs.push(f); }
  fire(a: Action) { for (const f of this.subs) f(a); }
  axis() { const k = this.keys; return { x: (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y: (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), run: k.has('ShiftLeft') || k.has('ShiftRight'), crouch: k.has('ControlLeft') || k.has('KeyC') }; }
  take() { const r = { dx: this.dx, dy: this.dy, wheel: this.wheel }; this.dx = this.dy = this.wheel = 0; return r; }
}

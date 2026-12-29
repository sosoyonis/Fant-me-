/** Clavier (codes physiques : ZQSD et WASD équivalents), souris verrouillée, actions nommées. */
export type Action = 'interact' | 'phone' | 'torch' | 'pause' | 'journal' | 'drop';
const MAP: Record<string, Action> = { KeyE: 'interact', KeyF: 'torch', Tab: 'phone', KeyP: 'phone', Escape: 'pause', KeyJ: 'journal', KeyG: 'drop' };
export class Input {
  /** Quand il est défini, gauche et droite servent au jeu du cœur et à rien d'autre. */ beat: ((s: -1 | 1) => void) | null = null; /** Quand il est défini, le bouton d'action sert à un mini-jeu et à rien d'autre. */ tap: (() => void) | null = null; /** Saut (course-poursuite) : Espace, ou le bouton d'action de la manette. */ jump: (() => void) | null = null; keys = new Set<string>(); dx = 0; dy = 0; wheel = 0; private mouseUse = false; /** Stick gauche et bouton d'action de la manette. */ stick: { x: number; y: number; run: boolean; crouch: boolean } | null = null; padUse = false; private subs: ((a: Action) => void)[] = []; onLockLost: () => void = () => {}; wantLock = false;
  constructor(private el: HTMLElement) {
    addEventListener('keydown', (e) => {
      const t = e.target as HTMLElement | null; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT') && e.code !== 'Escape' && e.code !== 'Tab') return;
      if (e.code === 'Tab' || (e.code === 'Space' && this.locked)) e.preventDefault(); if (e.repeat) return; if (this.wantLock && !this.locked && e.code !== 'Escape' && e.code !== 'Tab') this.lock(); if (this.jump && e.code === 'Space') { this.jump(); return; } if (this.tap && /^(KeyE|Space|Enter)$/.test(e.code)) { this.tap(); return; } if (this.beat && /^(KeyA|KeyQ|ArrowLeft|KeyD|ArrowRight)$/.test(e.code)) { this.beat(/^(KeyA|KeyQ|ArrowLeft)$/.test(e.code) ? -1 : 1); return; } this.keys.add(e.code); const a = MAP[e.code]; if (a === 'interact') this.mouseUse = true; if (a) this.fire(a);
    });
    addEventListener('keyup', (e) => { this.keys.delete(e.code); if (MAP[e.code] === 'interact') this.mouseUse = false; });
    addEventListener('blur', () => { this.keys.clear(); this.mouseUse = false; });
    addEventListener('mousemove', (e) => { if (this.locked) { this.dx += e.movementX; this.dy += e.movementY; } });
    addEventListener('wheel', (e) => { this.wheel += Math.sign(e.deltaY); }, { passive: true });
    el.addEventListener('mousedown', (e) => { if (this.tap && e.button === 0) { this.tap(); if (!this.locked && this.wantLock) this.lock(); return; } if (this.beat && (e.button === 0 || e.button === 2)) { this.beat(e.button ? 1 : -1); if (!this.locked && this.wantLock) this.lock(); return; } if (!this.locked) { if (this.wantLock) this.lock(); return; } if (e.button === 0) { this.mouseUse = true; this.fire('interact'); } else if (e.button === 2) this.fire('drop'); });
    addEventListener('mouseup', () => { if (!this.keys.has('KeyE')) this.mouseUse = false; }); el.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('pointerlockchange', () => { if (!this.locked && this.wantLock) this.onLockLost(); });
  }
  /** Touche « passer » maintenue. */ padSkip = false; get skip() { return this.padSkip || this.keys.has('Enter') || this.keys.has('NumpadEnter'); }
  get useDown() { return this.mouseUse || this.padUse; } set useDown(v: boolean) { this.mouseUse = v; }
  get locked() { return document.pointerLockElement === this.el; }
  lock() { this.wantLock = true; if (!this.locked) { try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; p?.catch?.(() => {}); } catch { /* refusé : un clic réessaiera */ } } }
  unlock() { this.wantLock = false; if (this.locked) document.exitPointerLock(); }
  on(f: (a: Action) => void) { this.subs.push(f); }
  fire(a: Action) { for (const f of this.subs) f(a); }
  axis() { const k = this.keys, s = this.stick; return { x: (s?.x ?? 0) + (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0), y: (s?.y ?? 0) + (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0), run: k.has('ShiftLeft') || k.has('ShiftRight') || !!s?.run, crouch: k.has('ControlLeft') || k.has('KeyC') || !!s?.crouch }; }
  take() { const r = { dx: this.dx, dy: this.dy, wheel: this.wheel }; this.dx = this.dy = this.wheel = 0; return r; }
}

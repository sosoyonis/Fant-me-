import { XBOX } from './platform';
import { KEYS } from '../ui/ui';
import type { Game } from './game';
/** Boutons de la disposition standard (Xbox / PlayStation). */
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
export interface PadState { buttons: readonly { pressed: boolean; value: number }[]; axes: readonly number[]; id: string; index?: number; mapping: string; connected: boolean; vibrationActuator?: { playEffect?: (t: string, o: object) => Promise<unknown> } | null }
/** Zone morte radiale puis courbe progressive : précis au centre, rapide au bord. */
export function stick(x: number, y: number, dead = 0.16, pow = 1): [number, number] { const l = Math.hypot(x, y); if (!(l > dead)) return [0, 0]; const k = Math.pow(Math.min(1, (l - dead) / (0.95 - dead)), pow) / l; return [x * k, y * k]; }
/**
 * Position de repos d'un axe. Un stick usé, ou une gâchette prise pour un stick (repos à -1), tirait la caméra sans fin :
 * une valeur qui ne bouge plus devient le nouveau zéro. Un vrai geste à fond, lui, n'est jamais oublié (sauf `up`, regard en butée).
 */
export class Rest {
  private rest = 0; private home = 0; private at = NaN; private t = 0; private free = false;
  constructor(private up = false) {}
  read(v: number, dt: number): number {
    if (Number.isNaN(this.at)) { this.at = v; if (Math.abs(v) > 0.12) this.rest = this.home = v; }
    if (Math.abs(v) < 0.45) this.free = true; // déjà vu près du centre : un geste tenu à fond est voulu
    if (Math.abs(v) < 0.1) { this.rest = 0; this.at = v; this.t = 0; return v; }
    if (Math.abs(v - this.at) > 0.06) { this.at = v; this.t = 0; } else this.t += dt;
    const a = Math.abs(v); if (this.t > (a < 0.45 ? 1.2 : !this.free || (Math.abs(this.home) > 0.9 && Math.abs(v - this.home) < 0.03) ? 0.6 : this.up ? 2.5 : Infinity)) this.rest = this.at;
    return Math.max(-1, Math.min(1, (v - this.rest) / Math.max(0.5, 1 - Math.abs(this.rest) * 0.5)));
  }
}
/** Axes du stick droit : hors disposition standard, l'axe 3 est souvent une gâchette et le stick vertical est l'axe 5. */
export const rightAxes = (p: { mapping: string; axes: readonly number[] }): [number, number] => (p.mapping !== 'standard' && p.axes.length > 5 ? [2, 5] : [2, 3]);
const OFF = { pressed: false, value: 0 };
/**
 * Boutons dans l'ordre standard. Hors disposition standard, la croix est un axe « chapeau » (axe 9 : -1 = haut, puis un huitième
 * de tour tous les 2/7, plus de 1 au repos) et les manettes PlayStation commencent par carré, croix, rond.
 */
export function buttonsOf(p: { mapping: string; id: string; axes: readonly number[]; buttons: PadState['buttons'] }): PadState['buttons'] {
  if (p.mapping === 'standard') return p.buttons; const b = Array.from({ length: 17 }, (_, i) => p.buttons[i] ?? OFF);
  if (/054c|playstation|dualshock|dualsense|^wireless controller/i.test(p.id)) [b[0], b[1], b[2]] = [p.buttons[1] ?? OFF, p.buttons[2] ?? OFF, p.buttons[0] ?? OFF];
  const h = p.axes[9]; if (h !== undefined && p.axes.length === 10) { const n = h >= -1.01 && h <= 1.01 && h !== 0 ? Math.round((h + 1) * 3.5) : -1, on = (...k: number[]) => (k.includes(n) ? { pressed: true, value: 1 } : OFF); b[12] = on(7, 0, 1); b[15] = on(1, 2, 3); b[13] = on(3, 4, 5); b[14] = on(5, 6, 7); }
  return b;
}
/** Choisit l'élément voisin dans une direction, d'après la position à l'écran. */
export function nextIn(rects: { x: number; y: number; w: number; h: number }[], cur: number, dx: number, dy: number): number {
  const c = rects[cur]; if (!c) return 0; const cx = c.x + c.w / 2, cy = c.y + c.h / 2; let best = cur, bs = Infinity;
  rects.forEach((r, i) => { if (i === cur) return; const px = Math.max(r.x - cx, 0, cx - r.x - r.w), py = Math.max(r.y - cy, 0, cy - r.y - r.h), vx = r.x + r.w / 2 - cx, vy = r.y + r.h / 2 - cy; const along = dx ? vx * dx : vy * dy, side = dx ? py : px; if (along < 3 || (dx && py > c.h)) return; const s = along + side * (dx ? 2.5 : 0.05); if (s < bs) { bs = s; best = i; } });
  return best;
}
/** Manette : déplacement, regard, actions, navigation dans les menus et le téléphone, vibrations. */
export class Pad {
  active = false; blocked = false; private was: boolean[] = []; private run = false; private crouch = false; private rep = 0; private dir = ''; private id = ''; private last = ''; private pad: PadState | null = null; private quake = 0; private rests = new Map<string, Rest[]>();
  /** Source des manettes, remplaçable dans les tests. */
  source: () => (PadState | null)[] = () => (navigator.getGamepads ? ([...navigator.getGamepads()] as unknown as (PadState | null)[]) : []);
  constructor(private g: Game) {
    // Xbox : demande au navigateur de laisser la manette au jeu au lieu de déplacer un curseur.
    try { if ('gamepadInputEmulation' in navigator) (navigator as unknown as { gamepadInputEmulation: string }).gamepadInputEmulation = 'gamepad'; } catch { /* non pris en charge */ } if (XBOX) this.use(true);
    addEventListener('keydown', (e) => { if (e.isTrusted) this.use(false); }); addEventListener('mousemove', (e) => { if (e.isTrusted && Math.abs(e.movementX) + Math.abs(e.movementY) > 6) this.use(false); });
  }
  private use(v: boolean) { if (v === this.active) return; this.active = v; document.documentElement.classList.toggle('pad', v); if (!v) { this.g.input.stick = null; this.mark(null); } const ps = /054c|playstation|dualshock|dualsense|^wireless controller/i.test(this.id); this.g.ui.keys = v ? (ps ? { act: '✕', phone: '△', crouch: '○', torch: '□', jump: '✕', skip: 'L1' } : { act: 'A', phone: 'Y', crouch: 'B', torch: 'X', jump: 'A', skip: 'LB' }) : KEYS; }
  private mark(e: HTMLElement | null) { document.querySelectorAll('.pf').forEach((x) => { if (x !== e) x.classList.remove('pf'); }); e?.classList.add('pf'); }
  /** Dit dans le menu ce que le navigateur voit : permet de savoir si une panne vient de la manette ou du jeu. */
  private infoT = 0; private heard = '';
  private info(dt: number, all: (PadState | null)[]) {
    if ((this.infoT -= dt) > 0 || this.g.mode === 'play') return; this.infoT = 0.2; const e = document.querySelector<HTMLElement>('[data-pad]'); if (!e) return; const p = this.pad ?? all.find((q) => !!q) ?? null;
    if (p) { const k = p.buttons.findIndex((b) => b.pressed), s = p.axes.findIndex((v, i) => i < 2 && Math.abs(v) > 0.5); if (k >= 0) this.heard = `bouton ${k + 1} reçu`; else if (s >= 0) this.heard = 'stick reçu'; }
    const t = this.blocked ? 'Manette : bloquée par le navigateur' : p ? `Manette détectée : ${p.id.replace(/\s*\(.*$/, '').slice(0, 40) || 'sans nom'} · ${this.heard || 'appuyez sur un bouton pour tester'}` : 'Aucune manette vue par le navigateur : cliquez dans le jeu, puis appuyez sur un bouton de la manette';
    if (e.textContent !== t) e.textContent = t; e.classList.toggle('ok', !!p && !this.blocked);
  }
  /** Lit la manette une fois par image. */
  poll(dt: number) {
    let l: (PadState | null)[]; try { l = this.source(); this.blocked = false; } catch { this.blocked = true; this.info(dt, []); return; } this.info(dt, l);
    const ok = l.filter((p): p is PadState => !!p && p.connected && p.buttons.length >= 4); const p = ok.find((q) => q.buttons.some((b) => b.pressed)) ?? (this.pad && ok.find((q) => q.id === this.pad!.id && q.index === this.pad!.index)) ?? ok.find((q) => Math.hypot(q.axes[0] ?? 0, q.axes[1] ?? 0) > 0.5) ?? ok[0] ?? null;
    if (!p) { if (this.pad) { this.pad = null; this.rests.clear(); this.was = []; this.run = this.crouch = false; this.g.input.stick = null; this.g.input.padUse = false; this.g.input.padSkip = false; if (this.active) { this.use(false); this.g.pause(); } } return; } this.pad = p; this.id = p.id; const rk = p.id + '#' + (p.index ?? 0); let rests = this.rests.get(rk); if (!rests) this.rests.set(rk, (rests = [new Rest(), new Rest(), new Rest(), new Rest(true)]));
    const on = buttonsOf(p).map((b) => b.pressed || b.value > 0.5), hit = (i: number) => !!on[i] && !this.was[i]; const [rx, ry] = rightAxes(p), ax = [0, 1, rx, ry].map((n, k) => rests[k].read(p.axes[n] ?? 0, dt)); const ls = stick(ax[0], ax[1]), rs = stick(ax[2], ax[3], 0.12, 1.8);
    if (on.some((v, i) => v && !this.was[i]) || Math.hypot(...ls) > 0.3 || Math.hypot(...rs) > 0.2) { this.use(true); } if (!this.active) { this.was = on; return; }
    const g = this.g, i = g.input, c = g.phone.calling, menu = g.mode !== 'play', ph = !menu && g.phone.open; if (on.some((v, k) => v && !this.was[k])) g.wakeAudio();
    i.padSkip = !menu && !i.beat && !!on[B.LB];
    if (!menu) {
      if (i.tap && !ph) { if (hit(B.A)) i.tap(); i.stick = { x: 0, y: 0, run: false, crouch: false }; if (hit(B.MENU)) i.fire('pause'); this.was = on; return; }
      if (i.beat && !ph) { if (hit(B.LB) || hit(B.LT) || hit(B.LEFT) || hit(B.X)) i.beat?.(-1); if (hit(B.RB) || hit(B.RT) || hit(B.RIGHT) || hit(B.B)) i.beat?.(1); i.stick = { x: 0, y: 0, run: false, crouch: false }; i.dx += rs[0] * 1350 * dt; if (hit(B.MENU)) i.fire('pause'); this.was = on; return; }
      const dx = (on[B.RIGHT] ? 1 : 0) - (on[B.LEFT] ? 1 : 0), moving = Math.hypot(...ls) > 0.25; if (hit(B.LS)) this.run = !this.run; if (!moving) this.run = false; if ((hit(B.B) && !ph && !c && !g.tuning.on) || hit(B.RS)) this.crouch = !this.crouch;
      i.stick = { x: g.tuning.on ? Math.max(-1, Math.min(1, ls[0] + dx)) : ls[0], y: -ls[1], run: this.run || on[B.LT], crouch: this.crouch }; if (i.stick.run && moving) this.crouch = false;
      if (!ph) { const k = 1350 * dt; i.dx += rs[0] * k * 1.15; i.dy += rs[1] * k * 0.8; }
      if (i.jump && !ph) { if (hit(B.A) || hit(B.RT)) i.jump(); if (hit(B.MENU)) i.fire('pause'); this.was = on; return; }
      if (hit(B.MENU)) i.fire('pause'); else if (hit(B.Y)) i.fire('phone'); else if (hit(B.X) && !ph) i.fire('torch'); else if (hit(B.VIEW) || (hit(B.UP) && !ph)) i.fire('journal'); else if (hit(B.DOWN) && !ph) g.ui.showObjective();
      else if (hit(B.A) || hit(B.RT)) { if (c?.state === 'in') i.fire('interact'); else if (ph) this.press(); else { i.padUse = true; i.fire('interact'); } }
      else if (hit(B.B)) { if (c) i.fire('drop'); else if (ph) this.phoneBack(); else if (g.tuning.on) i.fire('interact'); }
      if (!on[B.A] && !on[B.RT]) i.padUse = false; if (ph && !c && g.mode === 'play') this.nav(dt, on, [0, 0], rs);
    } else {
      i.stick = null; i.padUse = false; if (hit(B.A)) this.press(); else if (hit(B.B) || hit(B.MENU)) this.back(hit(B.MENU)); else this.nav(dt, on, ls, rs);
    }
    this.was = on; if (this.quake > 0) this.quake -= dt;
  }
  private box() { return this.g.mode === 'play' ? this.g.phone.el : this.g.ui.panel; }
  private items() { return [...this.box().querySelectorAll<HTMLElement>('button:not(:disabled),input,select')].filter((e) => e.offsetParent !== null || e.getClientRects().length > 0); }
  private key(e: HTMLElement) { return e.dataset.a ?? e.dataset.go ?? e.dataset.k ?? e.dataset.t ?? e.dataset.n ?? e.dataset.c ?? e.dataset.l ?? e.textContent ?? ''; }
  /** Élément choisi : le curseur survit aux reconstructions de l'écran. */
  private current(l: HTMLElement[]) { const m = l.find((e) => e.classList.contains('pf')) ?? l.find((e) => this.key(e) === this.last && this.last !== 'home' && this.last !== 'back') ?? l.find((e) => /^rep:/.test(e.dataset.a ?? '')) ?? l.find((e) => e.matches('.th,.app,.vm,.lnk,.ch,.row input,.row select')) ?? l[0] ?? null; if (m && !m.classList.contains('pf')) { this.mark(m); m.scrollIntoView({ block: 'nearest' }); } return m; }
  private set(e: HTMLElement) { this.mark(e); this.last = this.key(e); if (!e.matches('input[type=text]')) e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); }
  private nav(dt: number, on: boolean[], s: [number, number], rs: [number, number]) {
    const l = this.items(), cur = this.current(l); if (Math.abs(rs[1]) > 0.05) for (const e of [this.box(), ...this.box().querySelectorAll<HTMLElement>('.pan,.bd,.paper,.txt')]) if (e.scrollHeight > e.clientHeight + 4) e.scrollTop += rs[1] * 900 * dt;
    const d = on[B.UP] || s[1] < -0.55 ? 'u' : on[B.DOWN] || s[1] > 0.55 ? 'd' : on[B.LEFT] || s[0] < -0.55 ? 'l' : on[B.RIGHT] || s[0] > 0.55 ? 'r' : ''; if (d !== this.dir) { this.dir = d; this.rep = 0.38; } else if (!d || (this.rep -= dt) > 0) return; else this.rep = 0.09; if (!d || !cur) return;
    const h = d === 'l' ? -1 : d === 'r' ? 1 : 0, v = d === 'u' ? -1 : d === 'd' ? 1 : 0;
    if (h && cur instanceof HTMLInputElement && cur.type === 'range') { const w = cur.valueAsNumber; if (h > 0) cur.stepUp(); else cur.stepDown(); if (cur.valueAsNumber !== w) cur.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (h && cur instanceof HTMLSelectElement) { const n = cur.selectedIndex + h; if (n >= 0 && n < cur.options.length) { cur.selectedIndex = n; cur.dataset.dirty = '1'; } return; }
    this.leave(cur); const r = l.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }); const n = l[nextIn(r, l.indexOf(cur), h, v)]; if (n && n !== cur) this.set(n);
  }
  /** Une liste n'est appliquée qu'à la validation : changer la qualité recharge la page. */
  private leave(e: HTMLElement) { if (e instanceof HTMLSelectElement && e.dataset.dirty) { delete e.dataset.dirty; e.value = this.g.settings.quality; } }
  private press() { const c = this.current(this.items()); if (!c) return; this.last = this.key(c); if (c instanceof HTMLSelectElement) { if (c.dataset.dirty) { delete c.dataset.dirty; c.dispatchEvent(new Event('change', { bubbles: true })); } } else if (c instanceof HTMLInputElement && c.type === 'text') c.focus(); else if (!(c instanceof HTMLInputElement)) c.click(); }
  private back(menu: boolean) {
    const u = this.g.ui, q = (s: string) => u.panel.querySelector<HTMLElement>(s); if (u.screen === 'main' || u.screen === 'choice' || u.screen === 'load') { if (menu && u.screen === 'main') this.press(); return; }
    const b = u.screen === 'wifi' ? q('[data-go=closewifi]') : u.screen === 'confirm' ? q('.btn:last-child') : u.screen === 'doc' ? q('[data-go=closedoc]') : u.screen === 'pause' ? q('[data-go=resume]') : q('[data-go=back],[data-go=resume]'); this.last = ''; b?.click();
  }
  private phoneBack() { const b = this.g.phone.el.querySelector<HTMLElement>('.hd button[data-a]'); if (b) { this.last = ''; b.click(); } else this.g.togglePhone(false); }
  /** Vibration courte ; `k` de 0 à 1. */
  rumble(k: number, ms: number) { if (!this.active || !this.g.settings.rumble || k < 0.04 || this.quake > 0) return; this.quake = 0.08; try { void this.pad?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: Math.min(1, k), weakMagnitude: Math.min(1, k * 0.7) })?.catch(() => {}); } catch { /* vibration refusée */ } }
}
/** Bruits ressentis dans la manette : force et durée (ms). */
export const FEEL: Record<string, [number, number]> = { scare: [1, 900], thunder: [0.7, 700], knock: [0.65, 130], knock_soft: [0.2, 60], door_metal: [0.45, 220], door_close: [0.3, 110], groan: [0.35, 600], pipe: [0.3, 90], heart: [0.45, 110], crank: [0.25, 160], car_start: [0.4, 600], shutter: [0.3, 180], branch: [0.35, 90], buzz: [0.3, 260] };

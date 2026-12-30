// Entrées : clavier, souris (échantillons bruts regroupés), manette Xbox / PlayStation.
// Les actions partent directement du gestionnaire d'événement : zéro image d'attente.
import { cfg, ACTIONS } from './config.js';

const PS = ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS', 'Pavé'];
const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox'];
const NAMES = { '': '—', Space: 'Espace', Mouse0: 'Clic gauche', Mouse1: 'Clic molette', Mouse2: 'Clic droit', Mouse3: 'Lat. ar.', Mouse4: 'Lat. av.', WheelUp: 'Molette ↑', WheelDown: 'Molette ↓',
  ShiftLeft: 'Maj G', ShiftRight: 'Maj D', ControlLeft: 'Ctrl G', ControlRight: 'Ctrl D', AltLeft: 'Alt G', AltRight: 'Alt D', Enter: 'Entrée', Backspace: 'Retour', Tab: 'Tab', CapsLock: 'Verr. Maj', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' };

export class Input {
  constructor(canvas, { onAction, onMouse, modeOf }) {
    Object.assign(this, { canvas, onAction, onMouse, modeOf });
    this.held = new Map();   // code -> actions déclenchées par ce code
    this.active = new Set(); // actions maintenues
    this.enabled = false; this.capture = null; this.padIndex = -1; this.padPrev = []; this.padId = ''; this.lastDevice = 'kb';
    this.firstInput = 0; this.layout = null; this.mx = 0; this.my = 0; this.boost = 0;
    navigator.keyboard?.getLayoutMap?.().then(m => { this.layout = m; this.onLayout?.(); }).catch(() => {});
    const o = { passive: false };
    addEventListener('keydown', e => {
      if (this.capture) { e.preventDefault(); e.stopPropagation(); if (!e.repeat) this.finishCapture('kb', e.code); return; }
      if (!this.enabled) return;
      if (e.code !== 'Escape' && e.code !== 'F11' && e.code !== 'F12') e.preventDefault();
      if (!e.repeat) this.down(e.code, 'kb', e.timeStamp);
    }, { capture: true });
    addEventListener('keyup', e => { if (this.enabled) e.preventDefault(); this.up(e.code, e.timeStamp); }, true);
    addEventListener('mousedown', e => {
      if (this.capture) { e.preventDefault(); e.stopPropagation(); this.finishCapture('kb', 'Mouse' + e.button); return; }
      if (!this.enabled) return; e.preventDefault(); this.down('Mouse' + e.button, 'kb', e.timeStamp);
    }, { capture: true });
    addEventListener('mouseup', e => { if (this.enabled || e.button > 2) e.preventDefault(); this.up('Mouse' + e.button, e.timeStamp); }, true);
    addEventListener('contextmenu', e => { if (this.enabled || this.capture || this.justCaptured) e.preventDefault(); });
    addEventListener('wheel', e => {
      const code = e.deltaY < 0 ? 'WheelUp' : 'WheelDown';
      if (this.capture) { e.preventDefault(); this.finishCapture('kb', code); return; }
      if (!this.enabled) return; e.preventDefault(); this.down(code, 'kb', e.timeStamp); this.up(code, e.timeStamp);
    }, o);
    addEventListener('pointermove', e => {
      if (!this.enabled) return; this.mark(e.timeStamp);
      const list = e.getCoalescedEvents?.() || []; let sx = 0, sy = 0; for (const c of list) { sx += c.movementX; sy += c.movementY; }
      // Certains navigateurs laissent movementX à 0 sur les sous-échantillons
      if (list.length > 1 && sx === e.movementX && sy === e.movementY) for (const c of list) this.onMouse(c.movementX, c.movementY);
      else this.onMouse(e.movementX, e.movementY);
    });
    addEventListener('blur', () => this.releaseAll());
    addEventListener('gamepadconnected', e => { this.padIndex = e.gamepad.index; this.padId = e.gamepad.id; this.onPad?.(this.padLabel()); });
    addEventListener('gamepaddisconnected', e => { if (e.gamepad.index === this.padIndex) { this.padIndex = -1; this.padPrev = []; this.releaseAll(); this.onPad?.(null); } });
  }
  mark(t) { if (!this.firstInput) this.firstInput = t || performance.now(); }
  isPS() { return /playstation|dualshock|dualsense|054c|wireless controller/i.test(this.padId); }
  padLabel() { return this.padIndex < 0 ? null : this.isPS() ? 'Manette PlayStation' : 'Manette Xbox'; }
  name(code) {
    if (/^B\d+$/.test(code)) { const n = +code.slice(1); return (this.isPS() ? PS : XB)[n] || 'Bouton ' + n; }
    if (NAMES[code]) return NAMES[code];
    const l = this.layout?.get(code); if (l) return l.toUpperCase();
    return code.replace(/^Key|^Digit/, '').replace('Numpad', 'Pavé ') || '—';
  }
  down(code, device, t) {
    if (this.held.has(code)) return;
    this.mark(t); this.lastDevice = device;
    const mode = this.modeOf(), fired = [];
    for (const a of ACTIONS) {
      const b = cfg.binds[a.id], ctx = device === 'pad' ? a.padCtx : a.kbCtx;
      if (!(device === 'pad' ? b[2] === code : b[0] === code || b[1] === code)) continue;
      if (ctx === 'all' || ctx === mode) fired.push(a.id);
    }
    this.held.set(code, fired);
    for (const id of fired) { this.active.add(id); this.onAction(id, true, device, t); }
  }
  up(code, t) {
    const fired = this.held.get(code); if (!fired) return; this.held.delete(code); this.mark(t);
    for (const id of fired) { if ([...this.held.values()].some(l => l.includes(id))) continue; this.active.delete(id); this.onAction(id, false); }
  }
  releaseAll() { for (const c of [...this.held.keys()]) this.up(c); }

  startCapture(device, cb) { this.capture = { device, cb }; }
  finishCapture(device, code) {
    const c = this.capture; if (code !== 'Escape' && c.device !== device) return;
    this.capture = null; this.justCaptured = true; setTimeout(() => this.justCaptured = false, 150); c.cb(code === 'Escape' ? null : code);
  }

  /** Lit la manette. Retourne le déplacement et la rotation (degrés) de cette image. */
  pollPad(dt, { ads, build, edit }) {
    const out = { x: 0, z: 0, yaw: 0, pitch: 0 }, pads = navigator.getGamepads?.() || [];
    let gp = pads[this.padIndex]; if (!gp) { gp = [...pads].find(p => p?.connected); if (!gp) return out; this.padIndex = gp.index; this.padId = gp.id; this.onPad?.(this.padLabel()); }
    const now = performance.now();
    gp.buttons.forEach((b, i) => {
      const on = b.pressed || b.value > .35, was = this.padPrev[i]; this.padPrev[i] = on; if (on === !!was) return;
      if (this.capture) { if (on) this.finishCapture('pad', 'B' + i); return; }
      if (!on) this.up('B' + i, now); else if (this.enabled) this.down('B' + i, 'pad', now); else this.onMenuButton?.(i);
    });
    if (!this.enabled) return out;
    const [lx, ly] = deadzone(gp.axes[0] || 0, gp.axes[1] || 0, cfg.padDeadL / 100), [rx, ry] = deadzone(gp.axes[2] || 0, gp.axes[3] || 0, cfg.padDeadR / 100);
    out.x = lx; out.z = -ly;
    const mag = Math.min(1, Math.hypot(rx, ry));
    if (mag > 0) { this.lastDevice = 'pad'; this.mark(now); } else { this.boost = 0; return out; }
    const curved = responseCurve(mag), nx = rx / mag * curved, ny = ry / mag * curved;
    const r = padRates({ ads, build, edit });
    let bx = 0, by = 0;
    if (cfg.padBoostOn && mag > .95 && !ads) {
      this.boost = cfg.padBoostRamp <= 0 || (cfg.padBoostInstantBuild && (build || edit)) ? 1 : Math.min(1, this.boost + dt / cfg.padBoostRamp);
      bx = cfg.padBoostX / 100 * cfg.padMaxSpeed * this.boost * r.mult; by = cfg.padBoostY / 100 * cfg.padMaxSpeed * this.boost * r.mult;
    } else this.boost = 0;
    out.yaw = -nx * (r.x + bx) * dt; out.pitch = -ny * (r.y + by) * dt * (cfg.padInvertY ? -1 : 1);
    return out;
  }
}
/** Deadzone radiale recalée : la sortie repart de 0 au bord de la zone morte. */
export function deadzone(x, y, dz) {
  const m = Math.hypot(x, y); if (m <= dz || m === 0) return [0, 0];
  const k = Math.min(1, (m - dz) / (1 - dz)) / m; return [x * k, y * k];
}
export const responseCurve = m => cfg.padCurve === 'linear' ? m : Math.pow(m, cfg.padExpo);
/** Vitesse de rotation manette (degrés/s) selon l'état. */
export function padRates({ ads, build, edit }) {
  const mult = edit ? cfg.padEditMult : build ? cfg.padBuildMult : 1;
  return { mult, x: (ads ? cfg.padAdsX : cfg.padX) / 100 * cfg.padMaxSpeed * mult, y: (ads ? cfg.padAdsY : cfg.padY) / 100 * cfg.padMaxSpeed * mult };
}
/** Degrés par count souris. 1 % Fortnite = 0,005555°/count (valeur mesurée par la communauté). */
export const DEG_PER_COUNT = .5555 / 100;
export function mouseRates({ ads, build, edit }) {
  let x = cfg.mouseX, y = cfg.mouseY;
  if (edit) { const m = cfg.mouseEdit / 100 * cfg.mouseEditMult; x *= m; y *= m; }
  else if (build) { const m = cfg.mouseBuild / 100 * cfg.mouseBuildMult; x *= m; y *= m; }
  else if (ads) { x *= cfg.mouseAds / 100 * cfg.mouseAdsX; y *= cfg.mouseAds / 100 * cfg.mouseAdsY; }
  const k = DEG_PER_COUNT * cfg.mouseCalib; return { x: x * k, y: y * k * (cfg.invertY ? -1 : 1) };
}

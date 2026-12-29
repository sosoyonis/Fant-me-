import * as THREE from 'three';
import { Physics, type Box } from '../core/physics';
import { Materials, type MatName } from './materials';
import { Batch, group } from './geo';
import { LampManager, type Circuit } from '../lighting/lamps';
import type { EventBus } from '../core/events';
import { clamp, damp } from '../core/util';

export interface Door { id: string; pivot: THREE.Object3D; box: Box; x: number; y: number; z: number; w: number; h: number; ry: number; swing: number; /** Sens d'ouverture d'origine. */ swing0: number; open: number; target: number; speed: number; locked: string; kind: 'wood' | 'metal'; slide: boolean; last: number }
export interface Interactable { id: string; label: () => string; c: THREE.Vector3; h: THREE.Vector3; ry: number; enabled: () => boolean; use: () => void; hold?: number; reach?: number; follow?: THREE.Object3D; onHold?: (p: number) => void }
export interface Movable { obj: THREE.Object3D; id: string; label: string; r: number; home: THREE.Vector3 }
export interface Slider { id: string; g: THREE.Object3D; home: THREE.Vector3; dir: THREE.Vector3; k: number; target: number; label: string }
export interface Room { id: string; min: THREE.Vector3; max: THREE.Vector3; verb: 'none' | 'small' | 'room' | 'tiled' | 'hall' | 'hangar' | 'car' }
export interface Shutter { id: string; l: THREE.Object3D; r: THREE.Object3D; k: number; target: number; span: number; x: number; y: number; z: number }

/** Registre du monde : portes, lampes, objets, volets, zones. */
export class World {
  phys = new Physics(); doors = new Map<string, Door>(); inter = new Map<string, Interactable>(); items = new Map<string, THREE.Object3D>(); movables: Movable[] = []; shutters = new Map<string, Shutter>(); sliders = new Map<string, Slider>(); switches = new Map<string, { id: string; knob: THREE.Object3D; on: boolean; lamps: string[]; pos: THREE.Vector3 }>(); rooms: Room[] = [];
  anchors = new Map<string, THREE.Vector3>(); tickers: ((dt: number, t: number) => void)[] = []; zones: { name: string; g: THREE.Group; c: THREE.Vector3; far: number }[] = []; statics: THREE.Mesh[] = [];
  onDoorMove: (d: Door) => void = () => {};
  constructor(public scene: THREE.Scene, public mats: Materials, public lamps: LampManager, public bus: EventBus) {}

  zone(name: string, x: number, y: number, z: number, far: number) { const g = new THREE.Group(); g.name = name; this.scene.add(g); const zn = { name, g, c: new THREE.Vector3(x, y, z), far }; this.zones.push(zn); return zn; }
  interact(o: Omit<Interactable, 'label' | 'enabled' | 'c' | 'h' | 'ry'> & { label: string | (() => string); enabled?: () => boolean; x: number; y: number; z: number; w: number; hh: number; d: number; ry?: number }) {
    const l = o.label; this.inter.set(o.id, { id: o.id, label: typeof l === 'string' ? () => l : l, c: new THREE.Vector3(o.x, o.y, o.z), h: new THREE.Vector3(o.w / 2, o.hh / 2, o.d / 2), ry: o.ry ?? 0, enabled: o.enabled ?? (() => true), use: o.use, hold: o.hold, reach: o.reach, follow: o.follow, onHold: o.onHold });
  }
  /** Porte battante : (x,z) = gonds, ry = direction du battant fermé (0 → vers +X). */
  door(o: { id: string; x: number; y: number; z: number; ry: number; w: number; h: number; mat: MatName; swing?: number; locked?: string; kind?: 'wood' | 'metal'; style?: 'panel' | 'glass' | 'steel' | 'cold'; parent: THREE.Object3D; sky?: number; label?: string; open?: number }) {
    const st = o.style ?? 'panel', t = st === 'cold' ? 0.12 : 0.042, hd: MatName = st === 'panel' ? 'brass' : 'steel';
    const g = group(this.mats, (b) => {
      const X = o.w / 2;
      if (st === 'panel' || st === 'glass') {
        const s = 0.11; for (const q of [s / 2, o.w - s / 2]) b.box(o.mat, q, 0, 0, s, o.h, t, { vgrain: true }); for (const [y, hh] of [[0, 0.2], [o.h * 0.42, 0.13], [o.h - 0.12, 0.12]]) b.box(o.mat, X, y, 0, o.w - 2 * s, hh, t);
        b.box(o.mat, X, 0.2, 0, o.w - 2 * s, o.h * 0.42 - 0.2, 0.016, { vgrain: true }); b.box(o.mat, X, 0.26, 0, o.w - 2 * s - 0.1, o.h * 0.42 - 0.32, 0.026, { vgrain: true, bevel: 0.008 });
        if (st === 'panel') { b.box(o.mat, X, o.h * 0.42 + 0.13, 0, o.w - 2 * s, o.h * 0.58 - 0.25, 0.016, { vgrain: true }); b.box(o.mat, X, o.h * 0.42 + 0.19, 0, o.w - 2 * s - 0.1, o.h * 0.58 - 0.37, 0.026, { vgrain: true, bevel: 0.008 }); }
        else { b.box('glassDirty', X, o.h * 0.42 + 0.13, 0, o.w - 2 * s, o.h * 0.58 - 0.25, 0.006); b.box(o.mat, X, o.h * 0.42 + 0.13, 0, 0.03, o.h * 0.58 - 0.25, 0.03, { vgrain: true }); b.box(o.mat, X, o.h * 0.7, 0, o.w - 2 * s, 0.03, 0.03); }
      } else if (st === 'cold') { b.box(o.mat, X, 0, 0, o.w, o.h, t, { bevel: 0.02 }); for (const y of [0.3, o.h - 0.4]) b.box('ironDark', X, y, 0.07, o.w + 0.02, 0.09, 0.03); for (const s of [-1, 1]) b.box('steel', X, o.h * 0.5, s * 0.075, 0.5, 0.05, 0.04); }
      else { b.box(o.mat, X, 0, 0, o.w, o.h, t); for (const s of [-1, 1]) { b.box(o.mat, X, 0.12, s * 0.02, o.w - 0.16, 0.05, 0.03); b.box(o.mat, X, o.h - 0.2, s * 0.02, o.w - 0.16, 0.05, 0.03); b.box(o.mat, X, o.h / 2, s * 0.02, o.w - 0.16, 0.05, 0.03); b.box(o.mat, 0.08, 0.12, s * 0.02, 0.05, o.h - 0.27, 0.03); b.box(o.mat, o.w - 0.08, 0.12, s * 0.02, 0.05, o.h - 0.27, 0.03); } }
      for (const s of [-1, 1]) { b.box(hd, o.w - 0.055, o.h * 0.46, s * (t / 2 + 0.002), 0.035, 0.16, 0.006); b.cyl(hd, o.w - 0.055, o.h * 0.5, s * (t / 2 + 0.02), 0.009, 0.045, { axis: 'z' }); b.box(hd, o.w - 0.1, o.h * 0.5 - 0.009, s * (t / 2 + 0.045), 0.12, 0.018, 0.014, { bevel: 0.006 }); }
      for (const y of [0.2, o.h - 0.3]) b.cyl(hd, 0, y, 0, 0.011, 0.09);
    }, { sky: o.sky ?? 0.1, name: 'door:' + o.id });
    g.position.set(o.x, o.y, o.z); g.rotation.y = o.ry; o.parent.add(g);
    const box = this.phys.addBox(0, 0, 0, o.w, o.h, 0.07, { dynamic: true, surface: 'wood', tag: 'door' });
    const d: Door = { id: o.id, pivot: g, box, x: o.x, y: o.y, z: o.z, w: o.w, h: o.h, ry: o.ry, swing: o.swing ?? 1.65, swing0: o.swing ?? 1.65, open: o.open ?? 0, target: o.open ?? 0, speed: 2.1, locked: o.locked ?? '', kind: o.kind ?? 'wood', slide: false, last: -1 };
    this.doors.set(o.id, d); this.placeDoor(d);
    this.interact({ id: 'door:' + o.id, x: 0, y: 0, z: 0, w: o.w, hh: o.h * 0.9, d: 0.12, label: () => (d.target > 0.5 ? 'Fermer' : d.locked && this.canUnlock(d) ? 'Déverrouiller' : 'Ouvrir') + (o.label ? ' ' + o.label : ''), use: () => this.useDoor(d) });
    this.placeDoor(d); return d;
  }
  canUnlock: (d: Door) => boolean = () => false;
  useDoor: (d: Door) => void = (d) => this.setDoor(d.id, d.target < 0.5);
  /** La porte s'ouvre en s'éloignant du joueur, sauf si un mur ou un meuble l'en empêche. */
  openFrom(d: Door, p: { x: number; z: number }) {
    if (d.open > 0.03) return; const side = Math.sign((p.x - d.x) * -Math.sin(d.ry) + (p.z - d.z) * -Math.cos(d.ry)) || 1; d.swing = d.swing0; if (Math.sign(d.swing0) !== side) return; const m = this.leafRoom(d, -side); if (m >= 1.25) d.swing = -side * m;
  }
  /** Angle maximal du battant de ce côté avant de toucher quelque chose. */
  private leafRoom(d: Door, s: number) {
    const on = d.box.enabled; d.box.enabled = false; let m = 0; try { for (let a = 0.35; a <= 1.56; a += 0.1) { const c = Math.cos(d.ry + s * a), n = -Math.sin(d.ry + s * a); for (let t = 0.3; t <= d.w; t += 0.12) if (!this.phys.free(d.x + c * t, d.z + n * t, d.y + 0.03, 0.03, d.h - 0.1, 0.12)) return m; m = a; } } finally { d.box.enabled = on; } return m;
  }
  setDoor(id: string, open: boolean, speed = 2.1, silent = false) { const d = this.doors.get(id); if (!d) return; const ch = open !== d.target > 0.5; d.target = open ? 1 : 0; d.speed = speed; if (ch && !silent) this.bus.emit('door', { id, open }); }
  /** Joueur ou personnage : une porte ne traverse jamais un corps. */
  body: { x: number; y: number; z: number } | null = null;
  private blocked(d: Door) { const p = this.body!; if (Math.abs(p.y - d.y) > 1.6) return false; const a = d.ry + d.swing * d.open, ux = Math.cos(a), uz = -Math.sin(a), px = p.x - d.x, pz = p.z - d.z, t = clamp(px * ux + pz * uz, 0, d.w); const n = Math.hypot(px - ux * t, pz - uz * t); if (n > 0.31) return false; const b = d.ry + d.swing * d.last, vx = Math.cos(b), vz = -Math.sin(b), q = clamp(px * vx + pz * vz, 0, d.w); return n < Math.hypot(px - vx * q, pz - vz * q); }
  /** Coût d'un point occupé par un battant ouvert (à contourner). */
  leafCost(x: number, y: number, z: number) { for (const d of this.doors.values()) if (d.target > 0.5 && Math.abs(d.y - y) < 1) { const a = d.ry + d.swing, ux = Math.cos(a), uz = -Math.sin(a), px = x - d.x, pz = z - d.z, t = clamp(px * ux + pz * uz, 0, d.w); if (Math.hypot(px - ux * t, pz - uz * t) < 0.29) return Infinity; } return 0; }
  /** Le battant repousse doucement le joueur plutôt que de se bloquer contre lui. */
  private shove(d: Door) { const p = this.body!, a = d.ry + d.swing * d.open, ux = Math.cos(a), uz = -Math.sin(a), px = p.x - d.x, pz = p.z - d.z, t = clamp(px * ux + pz * uz, 0, d.w); let nx = px - ux * t, nz = pz - uz * t; const n = Math.hypot(nx, nz) || 1e-3; nx /= n; nz /= n; const m = Math.min(0.33 - n, 0.12); d.box.enabled = false; this.phys.slide(p, nx * m, nz * m, 0.24, 1.7); d.box.enabled = true; }
  private placeDoor(d: Door) {
    if (d.last === d.open) return; d.last = d.open; const a = d.ry + d.swing * d.open; d.pivot.rotation.y = a;
    const cx = d.x + (Math.cos(a) * d.w) / 2, cz = d.z - (Math.sin(a) * d.w) / 2; this.phys.moveBox(d.box, cx, d.y + d.h / 2, cz, a);
    const it = this.inter.get('door:' + d.id); if (it) { it.c.set(cx, d.y + d.h * 0.48, cz); it.ry = a; } this.onDoorMove(d);
  }
  addSlider(id: string, g: THREE.Object3D, ry: number, len: number, label: string, w: number, h: number) {
    const s: Slider = { id, g, home: g.position.clone(), dir: new THREE.Vector3(Math.sin(ry) * len, 0, Math.cos(ry) * len), k: 0, target: 0, label }; this.sliders.set(id, s);
    this.interact({ id: 'slider:' + id, x: g.position.x, y: g.position.y + h / 2, z: g.position.z, w, hh: h, d: 0.08, ry, label: () => (s.target ? 'Refermer' : 'Ouvrir') + ' — ' + s.label, use: () => this.setSlider(id, !s.target) });
  }
  toggle(id: string, on?: boolean, silent = false) { const s = this.switches.get(id); if (!s) return; const v = on ?? !s.on; if (v === s.on) return; s.on = v; s.knob.rotation.x = v ? 0.18 : -0.18; for (const l of s.lamps) this.lamps.set(l, v); if (!silent) this.bus.emit('door', { id: 'switch:' + id, open: v }); }
  setSlider(id: string, open: boolean) { const s = this.sliders.get(id); if (!s || !!s.target === open) return; s.target = open ? 1 : 0; this.bus.emit('door', { id: 'slider:' + id, open }); }
  roomAt(x: number, y: number, z: number) { for (const e of [0, 0.3]) for (const r of this.rooms) if (x > r.min.x - e && x < r.max.x + e && y > r.min.y - e && y < r.max.y + e && z > r.min.z - e && z < r.max.z + e) return r; return null; }
  addRoom(id: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, verb: Room['verb']) { const r = { id, min: new THREE.Vector3(x0, y0, z0), max: new THREE.Vector3(x1, y1, z1), verb }; this.rooms.push(r); return r; }
  /** Volets battants pilotés de l'intérieur. */
  addShutter(id: string, l: THREE.Object3D, r: THREE.Object3D, x: number, y: number, z: number) { this.shutters.set(id, { id, l, r, k: 0, target: 0, span: 2.9, x, y, z }); }
  addMovable(id: string, label: string, obj: THREE.Object3D, r: number, parent: THREE.Object3D) { parent.add(obj); this.movables.push({ id, obj, label, r, home: obj.position.clone() }); }
  lamp(o: Parameters<LampManager['add']>[0] & { circuit?: Circuit }) { return this.lamps.add(o); }
  bulb(x: number, y: number, z: number, r: number, parent: THREE.Object3D, color = 0xffc98a) { const m = this.mats.clone('bulb'); m.emissive.set(color); m.emissiveIntensity = 0; const s = new THREE.Mesh(BULB, m); s.scale.setScalar(r); s.position.set(x, y, z); s.castShadow = false; parent.add(s); return m; }
  batch() { return new Batch(this.phys); }
  update(dt: number, t: number, cam: THREE.Vector3, k: number) {
    let mv = false;
    for (const d of this.doors.values()) if (d.open !== d.target) { const dl = d.target - d.open; const was = d.open; d.open = Math.abs(dl) < 0.004 ? d.target : d.open + Math.sign(dl) * Math.min(Math.abs(dl), dt * d.speed * (0.25 + 1.3 * Math.sin(clamp(d.open, 0.04, 0.96) * Math.PI)) * 0.8); if (this.body && this.blocked(d) && (this.shove(d), this.blocked(d))) { d.open = was; continue; } this.placeDoor(d); mv = true; if (d.open === 0) d.swing = d.swing0; }
    for (const s of this.shutters.values()) if (Math.abs(s.k - s.target) > 1e-3) { s.k = damp(s.k, s.target, 3.2, dt); if (Math.abs(s.k - s.target) < 2e-3) s.k = s.target; s.l.rotation.y = s.span * (1 - s.k); s.r.rotation.y = -s.span * (1 - s.k); mv = true; }
    for (const s of this.sliders.values()) if (s.k !== s.target) { s.k = damp(s.k, s.target, 7, dt); if (Math.abs(s.k - s.target) < 2e-3) s.k = s.target; s.g.position.copy(s.home).addScaledVector(s.dir, s.k); const it = this.inter.get('slider:' + s.id); if (it) { it.c.x = s.g.position.x; it.c.z = s.g.position.z; } mv = true; }
    if (mv) this.lamps.invalidate();
    for (const f of this.tickers) f(dt, t);
    for (const z of this.zones) z.g.visible = Math.hypot(z.c.x - cam.x, z.c.z - cam.z) < z.far * k;
  }
}
import { withSurf } from './geo';
const BULB = withSurf(new THREE.SphereGeometry(1, 14, 10), 0.5, 0, 1, 0);

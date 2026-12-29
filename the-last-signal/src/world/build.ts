import * as THREE from 'three';
import type { Batch } from './geo';
import { group } from './geo';
import type { MatName } from './materials';
import type { World } from './world';
import { drawerFront } from './props';

/** Ouverture dans un mur : a = abscisse du centre le long du mur. */
export interface Hole { a: number; w: number; y0: number; y1: number }
export interface PanelOpts { t?: number; y0?: number; y1?: number; holes?: Hole[]; col?: boolean; skirt?: MatName; rail?: MatName; side?: 1 | -1; base?: number; tess?: number; surface?: string; off?: number; cornice?: MatName }
/**
 * Pan de mur percé, de (x0,z0) à (x1,z1). Un mur dirigé vers +X présente sa face A au sud ;
 * dirigé vers +Z, sa face A regarde l'ouest. `off` décale vers la face A.
 */
export function panel(b: Batch, mat: MatName, x0: number, z0: number, x1: number, z1: number, o: PanelOpts = {}) {
  const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), t = o.t ?? 0.08, Y0 = o.y0 ?? 0, Y1 = o.y1 ?? 2.6, holes = o.holes ?? [], sd = o.side ?? 1;
  b.at(x0, 0, z0, ry, () => {
    const cuts = [...new Set([0, L, ...holes.flatMap((h) => [h.a - h.w / 2, h.a + h.w / 2])])].filter((v) => v >= 0 && v <= L).sort((p, q) => p - q);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = cuts[i], c = cuts[i + 1], w = c - a, m = (a + c) / 2; if (w < 1e-3) continue;
      const hs = holes.filter((h) => m > h.a - h.w / 2 && m < h.a + h.w / 2).sort((p, q) => p.y0 - q.y0); let y = Y0; const seg: [number, number][] = [];
      for (const h of hs) { if (h.y0 > y) seg.push([y, Math.min(h.y0, Y1)]); y = Math.max(y, h.y1); } if (y < Y1) seg.push([y, Y1]);
      for (const [p, q] of seg) if (q - p > 1e-3) {
        b.box(mat, m, p, o.off ?? 0, w, q - p, t, { tess: o.tess ?? 0.42, base: o.base });
        if (o.col !== false) b.col(m, p, o.off ?? 0, w, q - p, t, { surface: o.surface ?? 'concrete', tag: 'wall' });
        if (o.skirt && p === Y0) b.box(o.skirt, m, p, (o.off ?? 0) + sd * (t / 2 + 0.008), w, 0.11, 0.018, { bevel: 0.005 });
        if (o.rail && p <= Y0 + 0.9 && q >= Y0 + 1) b.box(o.rail, m, Y0 + 0.92, (o.off ?? 0) + sd * (t / 2 + 0.008), w, 0.05, 0.022, { bevel: 0.008 });
        if (o.cornice && q === Y1) b.box(o.cornice, m, Y1 - 0.06, (o.off ?? 0) + sd * (t / 2 + 0.015), w, 0.06, 0.035, { bevel: 0.012 });
      }
    }
  });
}
export function doorFrame(b: Batch, x: number, y: number, z: number, ry: number, w: number, h: number, t: number, m: MatName) {
  b.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) { b.box(m, s * (w / 2 + 0.012), 0, 0, 0.024, h, t + 0.01, { vgrain: true }); for (const k of [-1, 1]) b.box(m, s * (w / 2 + 0.05), 0, k * (t / 2 + 0.01), 0.085, h + 0.085, 0.022, { bevel: 0.007, vgrain: true }); }
    b.box(m, 0, h, 0, w + 0.05, 0.024, t + 0.01); for (const k of [-1, 1]) b.box(m, 0, h, k * (t / 2 + 0.01), w + 0.18, 0.085, 0.024, { bevel: 0.007 });
    b.box('woodRaw', 0, -0.004, 0, w, 0.012, t + 0.02);
  });
}
export interface WinOpts { y?: number; w?: number; h?: number; t?: number; frame?: MatName; shutter?: string; shutterMat?: MatName; curtain?: boolean; fixedShut?: number; blind?: boolean; cross?: boolean }
/** Fenêtre complète : tableau, croisée, vitres, appui, volets, rideaux. ry : l'extérieur est vers −Z local. */
export function windowUnit(wd: World, b: Batch, parent: THREE.Object3D, x: number, z: number, ry: number, o: WinOpts = {}) {
  const w = o.w ?? 1.1, h = o.h ?? 1.25, t = o.t ?? 0.36, y = o.y ?? 0.95, m = o.frame ?? 'paintWhite';
  b.at(x, y, z, ry, () => {
    for (const s of [-1, 1]) { b.box('plasterWhite', s * (w / 2 + 0.01), 0, 0.06, 0.02, h, t - 0.14, { vgrain: true }); b.box(m, s * (w / 2 - 0.03), 0, -0.06, 0.06, h, 0.07, { vgrain: true }); b.box(m, s * (w / 2 + 0.035), -0.03, t / 2 + 0.008, 0.075, h + 0.1, 0.02, { bevel: 0.006, vgrain: true }); }
    b.box('plasterWhite', 0, h - 0.004, 0.06, w, 0.02, t - 0.14); b.box(m, 0, h - 0.06, -0.06, w, 0.06, 0.07); b.box(m, 0, 0, -0.06, w, 0.06, 0.07); b.box(m, 0, 0, -0.065, 0.075, h, 0.075, { vgrain: true }); b.box(m, 0, h + 0.03, t / 2 + 0.008, w + 0.17, 0.075, 0.022, { bevel: 0.006 });
    if (o.cross !== false) for (const s of [-1, 1]) for (const k of [1, 2]) b.box(m, (s * w) / 4, (h * k) / 3 - 0.012, -0.06, w / 2 - 0.06, 0.024, 0.045);
    b.box('glassDirty', 0, 0.04, -0.06, w - 0.06, h - 0.08, 0.005); b.box('woodMid', 0, -0.035, 0.13, w + 0.18, 0.035, t * 0.7, { bevel: 0.01 }); b.box('granite', 0, -0.09, -t / 2 - 0.02, w + 0.2, 0.09, 0.2, { bevel: 0.02 });
    b.box('brass', 0.02, h * 0.45, -0.018, 0.02, 0.09, 0.02);
    b.col(0, 0, -0.06, w, h, 0.05, { glass: true, surface: 'glass', tag: 'glass' });
    if (o.curtain !== false) {
      b.cyl('brass', 0, h + 0.16, t / 2 + 0.07, 0.01, w + 0.62, { axis: 'x' }); for (const s of [-1, 1]) b.sphere('brass', s * (w / 2 + 0.32), h + 0.16, t / 2 + 0.07, 0.02, { seg: 8 });
      for (const s of [-1, 1]) b.sheet('curtain', 30, 10, (u, v) => { const k = 0.3 + 0.06 * Math.sin(v * 5), gather = 1 - 0.35 * Math.exp(-(((v - 0.42) / 0.16) ** 2)); return [s * (w / 2 + 0.27) - s * u * k * gather, -0.32 + v * (h + 0.46), t / 2 + 0.07 + 0.032 * Math.sin(u * 38 + s) * (1.1 - v * 0.5)]; }, { w: 0.9, h: h + 0.5 });
    }
    if (o.blind) for (let i = 0; i < 22; i++) b.box('plasticCream', 0, h - 0.06 - i * (h / 23), 0.02, w - 0.08, 0.003, 0.045, { rx: 0.5 });
  });
  if (o.shutter || o.fixedShut !== undefined) {
    const sm = o.shutterMat ?? 'paintBlue'; const leaf = (s: number) => group(wd.mats, (q) => {
      const W = w / 2; const X = (s * W) / 2; for (const e of [0.03, W - 0.03]) q.box(sm, s * e, 0, 0, 0.06, h, 0.035, { vgrain: true }); q.box(sm, X, 0, 0, W - 0.1, 0.08, 0.034); q.box(sm, X, h - 0.08, 0, W - 0.1, 0.08, 0.034); q.box(sm, X, h * 0.48, 0, W - 0.1, 0.07, 0.034);
      const n = Math.floor((h - 0.2) / 0.052); for (let i = 0; i < n; i++) q.box(sm, X, 0.09 + i * 0.052, 0, W - 0.1, 0.008, 0.048, { rx: 0.65 }); for (const yy of [0.2, h - 0.24]) q.box('ironDark', X * 0.8, yy, -0.022, W * 0.7, 0.035, 0.006);
    }, { sky: 0.8, name: 'shutter' });
    const g = new THREE.Group(); const p = b.world(x, y, z); g.position.copy(p); g.rotation.y = ry + b.yaw(); parent.add(g); const l = leaf(1), r = leaf(-1); l.position.set(-w / 2, 0, -t / 2 - 0.03); r.position.set(w / 2, 0, -t / 2 - 0.03); g.add(l, r);
    if (o.shutter) wd.addShutter(o.shutter, l, r, p.x, p.y + h / 2, p.z); const k = o.fixedShut ?? 0; l.rotation.y = 2.9 * (1 - k); r.rotation.y = -2.9 * (1 - k);
  }
}
/** Affiche, photo, panneau : plan texturé posé en avant d'une surface. */
export function sheetSign(wd: World, parent: THREE.Object3D, tex: THREE.Texture, x: number, y: number, z: number, ry: number, w: number, h: number, o: { rough?: number; emissive?: number; rx?: number; rz?: number; sky?: number; ao?: number; transparent?: boolean } = {}) {
  const g = new THREE.PlaneGeometry(w, h); const n = 4, a = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = 128; a[i * 4 + 1] = 8; a[i * 4 + 2] = (o.ao ?? 0.9) * 255; a[i * 4 + 3] = (o.sky ?? 0.12) * 255; } g.setAttribute('aSurf', new THREE.BufferAttribute(a, 4, true));
  const m = new THREE.Mesh(g, wd.mats.image(tex, { rough: o.rough, emissive: o.emissive, transparent: o.transparent })); m.position.set(x, y, z); m.rotation.set(o.rx ?? 0, ry, o.rz ?? 0, 'YXZ'); m.receiveShadow = true; parent.add(m); return m;
}
/** Tiroir coulissant réel avec contenu : renvoie le groupe, enregistré dans world.sliders. */
export function slider(wd: World, parent: THREE.Object3D, id: string, x: number, y: number, z: number, ry: number, w: number, h: number, d: number, m: MatName, label = 'Tiroir', box = false) {
  // Caisson fixe, pour un tiroir suspendu sous un plateau
  if (box) { const k = group(wd.mats, (b) => { for (const s of [-1, 1]) b.box(m, s * (w / 2 + 0.014), -0.018, -d / 2 - 0.012, 0.022, h + 0.036, d + 0.02); b.box(m, 0, -0.02, -d / 2 - 0.012, w + 0.05, 0.016, d + 0.02); b.box(m, 0, h + 0.004, -d / 2 - 0.012, w + 0.05, 0.016, d + 0.02); b.box(m, 0, -0.02, -d - 0.02, w + 0.05, h + 0.04, 0.014); }, { sky: 0.08, name: 'caisson:' + id }); k.position.set(x, y, z); k.rotation.y = ry; parent.add(k); }
  const g = group(wd.mats, (b) => { drawerFront(b, w, h, 0, 0, m); b.box('woodPale', 0, 0.01, -d / 2, w - 0.05, 0.01, d); for (const s of [-1, 1]) b.box('woodPale', s * (w / 2 - 0.03), 0.01, -d / 2, 0.012, h * 0.7, d); b.box('woodPale', 0, 0.01, -d + 0.01, w - 0.05, h * 0.7, 0.012); }, { sky: 0.08, name: 'drawer:' + id });
  g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); wd.addSlider(id, g, ry, d * 0.72, label, w, h); return g;
}
/** Interrupteur mural fonctionnel. ry : normale vers +Z local. */
export function wallSwitch(wd: World, parent: THREE.Object3D, id: string, lamps: string[], x: number, y: number, z: number, ry: number, on = false) {
  const g = group(wd.mats, (b) => { b.box('plasticCream', 0, -0.04, 0.005, 0.08, 0.08, 0.012, { bevel: 0.004 }); }, { sky: 0.1 }); const k = group(wd.mats, (b) => { b.box('plasticCream', 0, -0.022, 0, 0.034, 0.044, 0.012, { bevel: 0.003 }); }, { sky: 0.1 });
  k.position.z = 0.012; g.add(k); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); wd.switches.set(id, { id, knob: k, on, lamps, pos: g.position.clone() }); k.rotation.x = on ? 0.18 : -0.18; for (const l of lamps) wd.lamps.set(l, on);
  wd.interact({ id: 'switch:' + id, x, y, z, w: 0.16, hh: 0.16, d: 0.08, ry, label: () => (wd.switches.get(id)!.on ? 'Éteindre' : 'Allumer'), use: () => wd.toggle(id) });
}

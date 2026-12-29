import type { Batch } from './geo';
import type { MatName } from './materials';
import { Rng } from '../core/util';

/** Mobilier et objets modélisés procéduralement. Origine : centre au sol, face avant vers +Z. */
type B = Batch;
const R = new Rng(4242);

export function table(b: B, w: number, d: number, h: number, m: MatName = 'woodDark') {
  b.box(m, 0, h - 0.035, 0, w, 0.035, d, { bevel: 0.008 });
  for (const s of [-1, 1]) { b.box(m, 0, h - 0.125, s * (d / 2 - 0.06), w - 0.16, 0.09, 0.022); b.box(m, s * (w / 2 - 0.06), h - 0.125, 0, 0.022, 0.09, d - 0.16); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.lathe(m, x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06), [[0.016, 0], [0.024, 0.03], [0.02, 0.08], [0.03, h * 0.45], [0.022, h * 0.62], [0.034, h * 0.7], [0.034, h - 0.035]], { seg: 10 });
  b.col(0, 0, 0, w, h, d);
}
export function chair(b: B, m: MatName = 'woodMid', seat: MatName = 'woodMid') {
  for (const x of [-0.18, 0.18]) { b.cyl(m, x, 0, 0.17, 0.016, 0.45, { r2: 0.02 }); b.at(x, 0, -0.18, 0, () => { b.cyl(m, 0, 0, 0, 0.017, 0.92, { r2: 0.014 }); }, -0.1); }
  for (const y of [0.16, 0.24]) { b.cyl(m, 0, y, 0.17, 0.009, 0.34, { axis: 'x' }); b.cyl(m, 0, y + 0.03, -0.18, 0.009, 0.34, { axis: 'x' }); for (const x of [-0.18, 0.18]) b.cyl(m, x, y + 0.05, 0, 0.009, 0.34, { axis: 'z' }); }
  if (seat === m) b.box(m, 0, 0.44, 0, 0.42, 0.028, 0.4, { bevel: 0.012 }); else b.cushion(seat, 0, 0.435, 0, 0.42, 0.06, 0.4);
  for (const y of [0.6, 0.72, 0.84]) b.box(m, 0, y, -0.18 - y * 0.1, 0.35, 0.055, 0.016, { rx: -0.1 });
  b.col(0, 0, 0, 0.42, 0.9, 0.42);
}
export function sofa(b: B, w: number, m: MatName = 'fabricOlive') {
  b.box('woodDark', 0, 0.06, 0, w - 0.06, 0.1, 0.8); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl('woodDark', x * (w / 2 - 0.1), 0, z * 0.33, 0.022, 0.07);
  const n = Math.round((w - 0.36) / 0.62), cw = (w - 0.36) / n;
  for (let i = 0; i < n; i++) { const x = -w / 2 + 0.18 + cw * (i + 0.5); b.cushion(m, x, 0.15, 0.06, cw * 1.03, 0.3, 0.74, { ry: R.range(-0.02, 0.02) }); b.cushion(m, x, 0.42, -0.24, cw * 1.02, 0.44, 0.24, { rx: -0.16 }); }
  b.cushion(m, 0, 0.12, -0.36, w, 0.66, 0.18); for (const s of [-1, 1]) b.cushion(m, s * (w / 2 - 0.1), 0.12, 0.02, 0.22, 0.52, 0.86);
  b.col(0, 0, 0.08, w, 0.44, 0.76); b.col(0, 0, -0.34, w, 0.84, 0.2);
}
export function armchair(b: B, m: MatName = 'leather') { sofa(b, 0.92, m); }
export function bed(b: B, w: number, l: number, m: MatName = 'woodDark', cover: MatName = 'fabricBlue') {
  b.box(m, 0, 0.18, 0, w, 0.12, l); b.box(m, 0, 0, -l / 2 + 0.02, w + 0.06, 1.05, 0.05, { bevel: 0.014 }); b.box(m, 0, 0, l / 2 - 0.02, w + 0.06, 0.56, 0.05, { bevel: 0.014 });
  for (const x of [-0.5, 0, 0.5]) b.box(m, x * w * 0.6, 0.55, -l / 2 + 0.05, w * 0.24, 0.36, 0.012);
  b.cushion('fabricCream', 0, 0.28, 0, w - 0.02, 0.24, l - 0.1);
  b.sheet(cover, 40, 34, (u, v) => { const x = (0.5 - u) * (w + 0.5), z = -l * 0.18 + v * l * 0.66; const ox = Math.max(0, Math.abs(x) - w / 2 + 0.01); const y = 0.535 - Math.min(ox * 1.4, 0.34) + 0.012 * Math.sin(x * 9 + z * 4) + 0.01 * Math.sin(z * 13 - x * 5) + 0.016 * Math.sin(x * 3.1 + 2) * Math.cos(z * 4); return [Math.sign(x) * Math.min(Math.abs(x), w / 2 + 0.035 + ox * 0.12), y, z]; }, { w: w + 0.4, h: l * 0.7, ry: 0 });
  for (const x of w > 1.2 ? [-w / 4, w / 4] : [0]) b.cushion('fabricCream', x, 0.48, -l / 2 + 0.3, 0.6, 0.15, 0.4, { rx: 0.25, ry: R.range(-0.1, 0.1) });
  b.col(0, 0, 0, w + 0.06, 0.55, l); b.col(0, 0, -l / 2 + 0.02, w, 1.05, 0.08);
}
export function drawers(b: B, w: number, h: number, d: number, n: number, m: MatName = 'woodMid', skip = -1) {
  const t = 0.022; b.box(m, -w / 2 + t / 2, 0.06, 0, t, h - 0.06, d); b.box(m, w / 2 - t / 2, 0.06, 0, t, h - 0.06, d); b.box(m, 0, h - 0.028, 0, w + 0.04, 0.028, d + 0.03, { bevel: 0.01 }); b.box(m, 0, 0.06, 0, w - 0.04, 0.02, d); b.box(m, 0, 0.06, -d / 2 + 0.008, w - 0.04, h - 0.09, 0.012);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cyl(m, x * (w / 2 - 0.05), 0, z * (d / 2 - 0.05), 0.02, 0.07);
  const dh = (h - 0.13) / n;
  for (let i = 0; i < n; i++) { if (i === skip) continue; const y = 0.09 + dh * i; drawerFront(b, w - 0.06, dh - 0.014, y, d / 2 - 0.004, m); }
  b.col(0, 0, 0, w, h, d);
}
export function drawerFront(b: B, w: number, h: number, y: number, z: number, m: MatName) {
  b.box(m, 0, y, z, w, h, 0.02, { bevel: 0.005 }); b.box(m, 0, y + 0.02, z + 0.01, w - 0.05, h - 0.04, 0.008, { bevel: 0.004 });
  for (const x of w > 0.6 ? [-w / 4, w / 4] : [0]) { b.sphere('brass', x, y + h / 2, z + 0.03, 0.013, { seg: 10 }); b.cyl('brass', x, y + h / 2, z + 0.016, 0.005, 0.02, { axis: 'z' }); }
}
export function wardrobe(b: B, w: number, h: number, d: number, m: MatName = 'woodDark') {
  b.box(m, 0, 0.08, 0, w, h - 0.14, d); b.box(m, 0, h - 0.07, 0, w + 0.08, 0.07, d + 0.05, { bevel: 0.02 }); b.box(m, 0, 0, 0, w + 0.03, 0.09, d + 0.02);
  for (const s of [-1, 1]) { const x = (s * w) / 4; b.box(m, x, 0.12, d / 2 + 0.008, w / 2 - 0.02, h - 0.24, 0.022); b.box(m, x, 0.2, d / 2 + 0.02, w / 2 - 0.16, h * 0.36, 0.012); b.box(m, x, h * 0.48, d / 2 + 0.02, w / 2 - 0.16, h * 0.38, 0.012); b.cyl('brass', s * 0.05, h * 0.48, d / 2 + 0.03, 0.006, 0.09); }
  b.col(0, 0, 0, w, h, d);
}
const BOOKS: MatName[] = ['bookRed', 'bookBlue', 'bookGreen', 'bookTan', 'paper', 'leather'];
export function books(b: B, x0: number, y: number, z: number, len: number, h = 0.23, d = 0.15) {
  let x = x0; const end = x0 + len;
  while (x < end - 0.02) {
    if (R.chance(0.07)) { x += R.range(0.03, 0.1); continue; }
    const t = R.range(0.014, 0.046), hh = h * R.range(0.68, 1), dd = d * R.range(0.8, 1); if (x + t > end) break;
    b.box(R.pick(BOOKS), x + t / 2, y, z + (d - dd) / 2, t, hh, dd, { bevel: 0.003, rz: R.chance(0.1) ? 0.1 : 0 }); x += t + 0.0015;
  }
}
export function shelf(b: B, w: number, h: number, d: number, n: number, fill: 'books' | 'mixed' | 'files' | 'none' = 'books', m: MatName = 'woodMid') {
  const t = 0.022; b.box(m, -w / 2 + t / 2, 0, 0, t, h, d); b.box(m, w / 2 - t / 2, 0, 0, t, h, d); b.box(m, 0, 0.05, -d / 2 + 0.006, w - 0.03, h - 0.06, 0.01);
  for (let i = 0; i <= n; i++) b.box(m, 0, 0.05 + ((h - 0.08) * i) / n, 0, w - 0.03, t, d - 0.01);
  if (fill !== 'none') for (let i = 0; i < n; i++) {
    const y = 0.05 + ((h - 0.08) * i) / n + t, sp = (h - 0.08) / n - 0.05;
    if (fill === 'books') { books(b, -w / 2 + 0.04, y, 0, (w - 0.1) * R.range(0.55, 1), Math.min(0.26, sp), d * 0.72); if (R.chance(0.5)) vase(b, w / 2 - 0.14, y, 0, 0.7); }
    else if (fill === 'files') { let x = -w / 2 + 0.06; while (x < w / 2 - 0.1) { if (R.chance(0.85)) { const f = R.pick<MatName>(['cardboard', 'bookBlue', 'bookGreen', 'plasticBlack', 'bookTan']); b.box(f, x + 0.034, y, 0, 0.066, Math.min(0.31, sp), d * 0.8); b.box('paper', x + 0.034, y + 0.1, d * 0.4 + 0.001, 0.04, 0.1, 0.002); } x += 0.071; } }
    else clutter(b, -w / 2 + 0.08, w / 2 - 0.08, y, 0, d * 0.6, sp);
  }
  b.col(0, 0, 0, w, h, d);
}
/** Remplit une surface d'objets du quotidien variés. */
export function clutter(b: B, x0: number, x1: number, y: number, z: number, d: number, maxH: number) {
  let x = x0;
  while (x < x1 - 0.04) {
    const k = R.int(0, 8), zz = z + R.range(-d / 3, d / 3), H = Math.min(maxH, 0.3);
    if (k === 0) { b.box('cardboard', x + 0.09, y, zz, 0.18, H * R.range(0.4, 0.8), 0.16, { ry: R.range(-0.2, 0.2) }); x += 0.22; }
    else if (k === 1) { can(b, x + 0.05, y, zz); x += 0.11; } else if (k === 2) { bottle(b, x + 0.05, y, zz, Math.min(1, H / 0.3)); x += 0.11; }
    else if (k === 3) { jar(b, x + 0.05, y, zz); x += 0.12; } else if (k === 4) { b.lathe('metalGrey', x + 0.08, y, zz, [[0.07, 0], [0.075, 0.01], [0.075, H * 0.55], [0.07, H * 0.57], [0.0, H * 0.57]], {}); b.tube('steel', [[x + 0.015, y + H * 0.5, zz], [x + 0.08, y + H * 0.8, zz], [x + 0.145, y + H * 0.5, zz]], 0.003); x += 0.18; }
    else if (k === 5) { books(b, x, y, zz, 0.16, Math.min(0.2, maxH)); x += 0.18; } else if (k === 6) { vase(b, x + 0.06, y, zz, Math.min(0.8, H / 0.3)); x += 0.15; }
    else if (k === 7) { b.box('plasticRed', x + 0.07, y, zz, 0.13, H * 0.35, 0.1, { bevel: 0.015, ry: R.range(-0.4, 0.4) }); x += 0.17; } else x += R.range(0.06, 0.16);
  }
}
export function can(b: B, x: number, y: number, z: number, m?: MatName) { b.lathe('steel', x, y, z, [[0.0, 0.004], [0.034, 0.003], [0.037, 0], [0.036, 0.006], [0.036, 0.104], [0.037, 0.11], [0.034, 0.107], [0, 0.106]], { seg: 14 }); b.cyl(m ?? R.pick<MatName>(['plasticRed', 'plasticBlue', 'plasticGreen', 'paper']), x, y + 0.01, z, 0.0366, 0.088, { seg: 14, open: true }); }
export function bottle(b: B, x: number, y: number, z: number, s = 1, m: MatName = 'plasticGreen') { b.lathe(m, x, y, z, ([[0, 0.005], [0.034, 0], [0.037, 0.012], [0.037, 0.17], [0.03, 0.2], [0.013, 0.235], [0.013, 0.285], [0.016, 0.286], [0.016, 0.3], [0, 0.3]] as [number, number][]).map(([r, h]) => [r, h * s]), { seg: 14 }); b.cyl('paper', x, y + 0.05 * s, z, 0.0375, 0.075 * s, { seg: 14, open: true }); }
export function jar(b: B, x: number, y: number, z: number) { b.lathe('ceramic', x, y, z, [[0, 0], [0.04, 0], [0.048, 0.02], [0.048, 0.09], [0.038, 0.11], [0.038, 0.12]], { seg: 14 }); b.cyl('woodPale', x, y + 0.118, z, 0.04, 0.018); }
export function vase(b: B, x: number, y: number, z: number, s = 1) { b.lathe(R.pick<MatName>(['ceramic', 'ceramicBlue', 'brass']), x, y, z, ([[0, 0], [0.035, 0], [0.055, 0.05], [0.06, 0.1], [0.04, 0.16], [0.022, 0.2], [0.03, 0.225], [0.026, 0.225], [0.018, 0.2], [0, 0.18]] as [number, number][]).map(([r, h]) => [r * s, h * s]), { seg: 16 }); }
export function mug(b: B, x: number, y: number, z: number, m: MatName = 'ceramic') { b.lathe(m, x, y, z, [[0, 0.004], [0.034, 0], [0.039, 0.01], [0.04, 0.092], [0.037, 0.092], [0.035, 0.012], [0, 0.01]], { seg: 16 }); b.tube(m, [[x + 0.038, y + 0.075, z], [x + 0.066, y + 0.07, z], [x + 0.068, y + 0.035, z], [x + 0.038, y + 0.022, z]], 0.005, { seg: 6 }); }
export function plate(b: B, x: number, y: number, z: number, r = 0.12, m: MatName = 'ceramic') { b.lathe(m, x, y, z, [[0, 0.004], [r * 0.6, 0.003], [r * 0.62, 0], [r * 0.7, 0.006], [r, 0.02], [r, 0.023], [r * 0.68, 0.01], [0, 0.007]], { seg: 24 }); }
export function pot(b: B, x: number, y: number, z: number, r = 0.1, h = 0.11, m: MatName = 'steel') { b.lathe(m, x, y, z, [[0, 0.003], [r * 0.95, 0], [r, 0.01], [r, h], [r * 1.03, h + 0.003], [r * 0.97, h], [r * 0.96, 0.01], [0, 0.008]], { seg: 22 }); b.box('plasticBlack', x + r + 0.08, y + h * 0.75, z, 0.17, 0.016, 0.022, { bevel: 0.005 }); }
export function candle(b: B, x: number, y: number, z: number) { b.lathe('brass', x, y, z, [[0, 0], [0.05, 0], [0.052, 0.01], [0.012, 0.018], [0.012, 0.03], [0, 0.03]]); b.cyl('paper', x, y + 0.03, z, 0.011, 0.1); }

/** Bloc cuisine bas : portes, plinthe, plan de travail. */
export function counter(b: B, w: number, d: number, n: number, m: MatName = 'paintGreen', top: MatName = 'woodPale', skip = -1, sink = false) {
  b.box('plasticBlack', 0, 0, -0.03, w, 0.1, d - 0.06); if (sink) {
    // Place pour la cuve : caisson abaissé et plan de travail en quatre morceaux
    b.box(m, 0, 0.1, -0.01, w, 0.6, d - 0.02); b.box(m, 0, 0.7, d / 2 - 0.03, w, 0.14, 0.02); for (const s of [-1, 1]) b.box(m, s * (w / 2 - 0.01), 0.7, -0.01, 0.02, 0.14, d - 0.02);
    const W = w / 2 + 0.01, l = -0.36, r = 0.08, z0 = -d / 2 - 0.005, z1 = d / 2 + 0.025, h0 = -0.13, h1 = 0.23;
    b.box(top, (-W + l) / 2, 0.85, 0.01, l + W, 0.04, d + 0.03); b.box(top, (r + W) / 2, 0.85, 0.01, W - r, 0.04, d + 0.03); b.box(top, (l + r) / 2, 0.85, (z0 + h0) / 2, r - l, 0.04, h0 - z0); b.box(top, (l + r) / 2, 0.85, (h1 + z1) / 2, r - l, 0.04, z1 - h1);
  } else { b.box(m, 0, 0.1, -0.01, w, 0.74, d - 0.02); b.box(top, 0, 0.85, 0.01, w + 0.02, 0.04, d + 0.03, { bevel: 0.008 }); }
  const cw = w / n; for (let i = 0; i < n; i++) { if (i === skip) continue; const x = -w / 2 + cw * (i + 0.5); b.box(m, x, 0.13, d / 2 - 0.012, cw - 0.012, 0.52, 0.02, { bevel: 0.004, vgrain: true }); b.box(m, x, 0.18, d / 2, cw - 0.12, 0.42, 0.01, { bevel: 0.004, vgrain: true }); b.box(m, x, 0.67, d / 2 - 0.012, cw - 0.012, 0.155, 0.02, { bevel: 0.004 }); b.cyl('brass', x, 0.745, d / 2 + 0.018, 0.005, 0.09, { axis: 'x' }); b.cyl('brass', x + cw / 2 - 0.06, 0.5, d / 2 + 0.018, 0.005, 0.09); }
  b.col(0, 0, 0, w, 0.89, d);
}
/** Meuble haut. `open` : numéro du compartiment creux, dont la porte mobile est posée à part. */
export function wallCab(b: B, w: number, h: number, d: number, n: number, m: MatName = 'paintGreen', open = -1) {
  const cw = w / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + cw * (i + 0.5);
    if (i === open) { b.box(m, x, 0, 0, cw, 0.03, d); b.box(m, x, h - 0.03, 0, cw, 0.03, d); b.box(m, x, 0, -d / 2 + 0.01, cw, h, 0.02); b.box(m, x, h * 0.55, 0, cw, 0.02, d - 0.04); continue; }
    b.box(m, x, 0, 0, cw, h, d); cabDoor(b, x, 0, d / 2, cw, h, i % 2 ? -1 : 1, m);
  }
  b.col(0, 0, 0, w, h, d);
}
export function cabDoor(b: B, x: number, y: number, z: number, cw: number, h: number, side: number, m: MatName = 'paintGreen') { b.box(m, x, y + 0.008, z + 0.008, cw - 0.012, h - 0.016, 0.02, { bevel: 0.004, vgrain: true }); b.box(m, x, y + 0.06, z + 0.02, cw - 0.11, h - 0.12, 0.01, { bevel: 0.004, vgrain: true }); b.cyl('brass', x + side * (cw / 2 - 0.05), y + 0.08, z + 0.034, 0.005, 0.09); }
export function sinkUnit(b: B) {
  // Plaque percée, cuve creuse, bonde, égouttoir, robinet
  const cx = -0.14, w = 0.42, z0 = -0.12, z1 = 0.22, y = 0.885, bot = 0.72, zc = (z0 + z1) / 2, d = z1 - z0, l = cx - w / 2, r = cx + w / 2;
  b.box('steel', (-0.4 + l) / 2, y, 0.02, l + 0.4, 0.012, 0.52); b.box('steel', (r + 0.4) / 2, y, 0.02, 0.4 - r, 0.012, 0.52); b.box('steel', cx, y, (-0.24 + z0) / 2, w, 0.012, z0 + 0.24); b.box('steel', cx, y, (z1 + 0.28) / 2, w, 0.012, 0.28 - z1);
  for (const x of [l, r]) b.box('steel', x + (x < cx ? -0.004 : 0.004), bot, zc, 0.008, y - bot + 0.002, d); for (const z of [z0, z1]) b.box('steel', cx, bot, z + (z < zc ? -0.004 : 0.004), w, y - bot + 0.002, 0.008);
  b.box('steel', cx, bot - 0.008, zc, w, 0.008, d); b.cyl('ironDark', cx, bot, zc, 0.03, 0.002); b.lathe('chrome', cx, bot, zc, [[0.03, 0], [0.038, 0], [0.036, 0.004], [0.03, 0.003]], { seg: 20 });
  b.tube('chrome', [[cx, 0.89, -0.18], [cx, 1.12, -0.18], [cx, 1.16, -0.1], [cx, 1.1, -0.02]], 0.011); for (const x of [cx - 0.08, cx + 0.08]) { b.cyl('chrome', x, 0.89, -0.18, 0.014, 0.05); b.box('chrome', x, 0.94, -0.18, 0.05, 0.01, 0.012); }
  for (let i = 0; i < 6; i++) b.box('metalGrey', 0.24, y + 0.011, -0.1 + i * 0.05, 0.24, 0.004, 0.012);
}
export function stove(b: B) { b.box('metalWhite', 0, 0.02, 0, 0.6, 0.86, 0.6, { bevel: 0.01 }); b.box('ironDark', 0, 0.88, 0, 0.59, 0.012, 0.58); b.box('plasticBlack', 0, 0.2, 0.302, 0.48, 0.38, 0.012, { bevel: 0.01 }); b.cyl('chrome', 0, 0.63, 0.345, 0.008, 0.46, { axis: 'x' }); for (const x of [-0.2, 0.2]) b.cyl('chrome', x, 0.63, 0.32, 0.006, 0.05, { axis: 'z' }); for (let i = 0; i < 5; i++) b.cyl('plasticBlack', -0.2 + i * 0.1, 0.76, 0.312, 0.017, 0.03, { axis: 'z' }); for (const x of [-0.14, 0.14]) for (const z of [-0.13, 0.13]) { b.cyl('ironDark', x, 0.89, z, 0.045, 0.014); for (let a = 0; a < 4; a++) b.box('ironDark', x + Math.cos((a * Math.PI) / 2) * 0.07, 0.905, z + Math.sin((a * Math.PI) / 2) * 0.07, a % 2 ? 0.01 : 0.1, 0.01, a % 2 ? 0.1 : 0.01); } b.box('metalWhite', 0, 0.88, -0.29, 0.6, 0.16, 0.02); b.col(0, 0, 0, 0.6, 0.9, 0.6); }
export function fridgeBody(b: B) { b.box('metalWhite', 0, 0.03, -0.02, 0.6, 1.62, 0.02, { bevel: 0.004 }); for (const x of [-0.285, 0.285]) b.box('metalWhite', x, 0.03, 0.02, 0.03, 1.62, 0.54); b.box('metalWhite', 0, 1.62, 0.02, 0.6, 0.035, 0.54); b.box('metalWhite', 0, 0.03, 0.02, 0.6, 0.12, 0.54); b.box('metalWhite', 0, 0.03, -0.24, 0.6, 1.62, 0.03); for (const y of [0.45, 0.75, 1.05, 1.35]) b.box('steel', 0, y, 0.0, 0.54, 0.008, 0.44); b.box('plasticCream', 0, 0.17, 0.02, 0.5, 0.2, 0.4); jar(b, -0.15, 0.458, 0.05); bottle(b, 0.16, 0.458, 0, 0.8); jar(b, 0.02, 0.758, 0.05); can(b, -0.17, 1.058, 0.04); b.col(0, 0, 0, 0.6, 1.65, 0.6); }
export function radiator(b: B, w: number) { const n = Math.round(w / 0.06); for (let i = 0; i < n; i++) b.box('metalWhite', -w / 2 + 0.03 + i * 0.06, 0.12, 0, 0.045, 0.6, 0.11, { bevel: 0.02 }); for (const y of [0.18, 0.64]) b.cyl('metalWhite', 0, y, 0, 0.02, w, { axis: 'x' }); b.tube('metalWhite', [[w / 2, 0.18, 0], [w / 2 + 0.08, 0.18, 0], [w / 2 + 0.1, 0.1, 0], [w / 2 + 0.1, 0, 0]], 0.011); b.cyl('plasticCream', w / 2 + 0.05, 0.18, 0.03, 0.02, 0.05, { axis: 'z' }); b.col(0, 0, 0, w, 0.75, 0.14); }
export function toilet(b: B) { b.lathe('ceramic', 0, 0, 0.1, [[0.1, 0], [0.12, 0.02], [0.09, 0.15], [0.14, 0.3], [0.19, 0.38], [0.2, 0.4], [0.15, 0.4], [0.12, 0.33], [0, 0.25]], { seg: 24 }); b.lathe('plasticCream', 0, 0.4, 0.1, [[0.13, 0], [0.2, 0], [0.205, 0.012], [0.2, 0.022], [0.13, 0.02]], { seg: 24 }); b.box('ceramic', 0, 0.42, -0.17, 0.4, 0.36, 0.17, { bevel: 0.02 }); b.box('ceramic', 0, 0.78, -0.17, 0.42, 0.03, 0.19, { bevel: 0.01 }); b.cyl('chrome', 0, 0.81, -0.17, 0.02, 0.015); b.col(0, 0, 0.02, 0.42, 0.45, 0.62); b.col(0, 0, -0.17, 0.42, 0.82, 0.18); }
export function washbasin(b: B) { b.lathe('ceramic', 0, 0, -0.02, [[0.11, 0], [0.07, 0.1], [0.06, 0.6], [0.09, 0.7]], { seg: 18 }); b.box('ceramic', 0, 0.7, 0, 0.58, 0.05, 0.44, { bevel: 0.02 }); for (const s of [-1, 1]) { b.box('ceramic', s * 0.265, 0.75, 0, 0.05, 0.09, 0.44, { bevel: 0.02 }); } b.box('ceramic', 0, 0.75, 0.195, 0.5, 0.09, 0.05, { bevel: 0.02 }); b.box('ceramic', 0, 0.75, -0.17, 0.5, 0.1, 0.1, { bevel: 0.02 }); b.tube('chrome', [[0, 0.84, -0.17], [0, 0.95, -0.16], [0, 0.95, -0.05], [0, 0.93, -0.04]], 0.012); for (const x of [-0.1, 0.1]) b.cyl('chrome', x, 0.85, -0.17, 0.018, 0.04); b.col(0, 0, 0, 0.58, 0.85, 0.44); }
export function bathtub(b: B) { b.box('ceramic', 0, 0.02, 0, 0.74, 0.1, 1.66, { bevel: 0.03 }); for (const s of [-1, 1]) { b.box('ceramic', s * 0.34, 0.05, 0, 0.07, 0.54, 1.68, { bevel: 0.025 }); b.box('ceramic', 0, 0.05, s * 0.81, 0.74, 0.54, 0.07, { bevel: 0.025 }); } b.tube('chrome', [[0, 0.6, -0.82], [0, 0.78, -0.82], [0, 0.78, -0.7], [0, 0.73, -0.68]], 0.014); b.col(0, 0, 0, 0.78, 0.6, 1.7); }
export function washer(b: B) { b.box('metalWhite', 0, 0.02, 0, 0.6, 0.84, 0.56, { bevel: 0.012 }); b.lathe('chrome', 0, 0.42, 0.28, [[0.12, 0], [0.19, 0], [0.19, 0.03], [0.17, 0.045], [0.14, 0.04], [0.12, 0.01]], { rx: Math.PI / 2, seg: 28 }); b.sphere('glass', 0, 0.42, 0.28, 0.14, { sz: 0.3 }); b.box('plasticCream', 0, 0.74, 0.283, 0.56, 0.09, 0.01); b.cyl('plasticBlack', 0.18, 0.785, 0.3, 0.025, 0.03, { axis: 'z' }); b.col(0, 0, 0, 0.6, 0.86, 0.56); }
export function boiler(b: B) { b.lathe('metalWhite', 0, 0, 0, [[0, 0], [0.2, 0.02], [0.25, 0.08], [0.25, 0.95], [0.2, 1.02], [0, 1.05]], { seg: 28 }); b.tube('brass', [[-0.08, 0.02, 0], [-0.08, -0.3, 0], [-0.08, -1.3, 0]], 0.011); b.tube('brass', [[0.08, 0.02, 0], [0.08, -0.35, 0], [0.08, -1.3, 0]], 0.011); b.col(0, 0, 0, 0.5, 1.05, 0.5); }

export function frame(b: B, w: number, h: number, m: MatName = 'woodDark') { const t = 0.035; for (const s of [-1, 1]) { b.box(m, 0, s > 0 ? h : -t, 0.012, w + 2 * t, t, 0.025, { bevel: 0.008 }); b.box(m, s * (w / 2 + t / 2), 0, 0.012, t, h, 0.025, { bevel: 0.008, vgrain: true }); } b.box('cardboard', 0, 0, 0.003, w, h, 0.004); }
export function floorLamp(b: B) { b.lathe('brass', 0, 0, 0, [[0, 0], [0.14, 0], [0.14, 0.015], [0.03, 0.035], [0.012, 0.06], [0.01, 1.4], [0, 1.4]]); shade(b, 0, 1.33, 0, 0.12, 0.2, 0.26); b.col(0, 0, 0, 0.2, 1.5, 0.2); }
export function shade(b: B, x: number, y: number, z: number, r1: number, r2: number, h: number) { b.lathe('curtain', x, y, z, [[r2, 0], [r2 * 0.75 + r1 * 0.25, h * 0.3], [r1, h]], { seg: 26, shadow: false }); }
export function tableLamp(b: B, x: number, y: number, z: number) { b.lathe('ceramicBlue', x, y, z, [[0, 0], [0.055, 0], [0.06, 0.01], [0.03, 0.03], [0.055, 0.1], [0.05, 0.16], [0.015, 0.21], [0.01, 0.27], [0, 0.27]]); shade(b, x, y + 0.23, z, 0.07, 0.13, 0.17); }
export function ceilingLamp(b: B, x: number, y: number, z: number, drop = 0.45, kind: 'shade' | 'bare' | 'glass' = 'shade') { b.lathe('ceramic', x, y - 0.04, z, [[0.05, 0.04], [0.05, 0.02], [0.02, 0]]); b.cyl('plasticBlack', x, y - drop, z, 0.004, drop - 0.03, { shadow: false }); b.cyl('brass', x, y - drop - 0.02, z, 0.018, 0.06); if (kind === 'shade') shade(b, x, y - drop - 0.17, z, 0.06, 0.22, 0.17); if (kind === 'glass') b.lathe('ceramic', x, y - drop - 0.1, z, [[0.19, 0], [0.17, 0.05], [0.1, 0.1], [0.03, 0.12]], { seg: 26, shadow: false }); }
export function tube(b: B, x: number, y: number, z: number, l: number, ry = 0) { b.at(x, y, z, ry, () => { b.box('metalWhite', 0, -0.05, 0, l, 0.05, 0.1); for (const s of [-1, 1]) b.box('plasticCream', s * (l / 2 - 0.02), -0.08, 0, 0.03, 0.05, 0.05); }); }
export function clock(b: B) { b.lathe('woodDark', 0, 0, 0, [[0.0, 0.0], [0.155, 0], [0.16, 0.02], [0.15, 0.045], [0.135, 0.03]], { rx: Math.PI / 2, seg: 32 }); }
export function coatRack(b: B) { b.box('woodDark', 0, 0, 0.012, 0.9, 0.11, 0.022, { bevel: 0.008 }); for (let i = 0; i < 5; i++) b.tube('brass', [[-0.36 + i * 0.18, 0.06, 0.02], [-0.36 + i * 0.18, 0.04, 0.07], [-0.36 + i * 0.18, 0.075, 0.09]], 0.006, { seg: 6 }); }
export function hangingCoat(b: B, x: number, y: number, z: number, m: MatName, l = 0.95) { b.sheet(m, 26, 14, (u, v) => { const a = (u - 0.5) * Math.PI, t = 1 - v; const w = 0.1 + 0.13 * Math.min(1, t * 4) + 0.06 * t, dp = 0.05 + 0.05 * t; const f = 1 + 0.14 * Math.sin(u * 26) * t; return [x + Math.sin(a) * w * f, y - t * l, z + Math.cos(a) * dp * f + 0.02]; }, { w: 0.6, h: l }); for (const s of [-1, 1]) b.tube(m, [[x + s * 0.12, y - 0.1, z + 0.04], [x + s * 0.2, y - 0.3, z + 0.05], [x + s * 0.2, y - 0.62, z + 0.06]], 0.05); }
export function boots(b: B, x: number, z: number, ry: number, m: MatName = 'boot') { b.at(x, 0, z, ry, () => { for (const s of [-0.07, 0.07]) b.at(s, 0, 0, s, () => { b.box('plasticBlack', 0, 0, 0.05, 0.1, 0.025, 0.28, { bevel: 0.01 }); b.sphere(m, 0, 0.055, 0.12, 0.052, { sz: 1.4, sy: 0.85 }); b.lathe(m, 0, 0.02, -0.01, [[0.05, 0], [0.052, 0.1], [0.058, 0.22], [0.062, 0.34], [0.057, 0.34], [0.05, 0.2], [0, 0.18]], { seg: 14 }); }); }); }

export function crate(b: B, w = 0.6, h = 0.45, d = 0.42, m: MatName = 'woodRaw') { const n = Math.max(2, Math.round(h / 0.13)), ph = h / n; for (let i = 0; i < n; i++) { for (const s of [-1, 1]) { b.box(m, 0, i * ph + 0.004, s * (d / 2 - 0.008), w, ph - 0.012, 0.016); b.box(m, s * (w / 2 - 0.008), i * ph + 0.004, 0, 0.016, ph - 0.012, d - 0.03); } } for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(m, x * (w / 2 - 0.03), 0, z * (d / 2 - 0.03), 0.035, h, 0.035, { vgrain: true }); b.box(m, 0, 0.01, 0, w - 0.03, 0.015, d - 0.03); if (R.chance(0.6)) for (let i = 0; i < 4; i++) b.box(m, -w / 2 + (w / 4) * (i + 0.5), h, 0, w / 4 - 0.01, 0.016, d); b.col(0, 0, 0, w, h, d); }
export function fishBox(b: B, m: MatName = 'plasticBlue') { b.box(m, 0, 0, 0, 0.62, 0.02, 0.4); for (const s of [-1, 1]) { b.box(m, 0, 0.0, s * 0.2, 0.66, 0.2, 0.016, { rx: s * 0.05 }); b.box(m, s * 0.32, 0, 0, 0.016, 0.2, 0.42, { rz: -s * 0.05 }); b.box(m, 0, 0.19, s * 0.212, 0.7, 0.018, 0.03); b.box(m, s * 0.335, 0.19, 0, 0.03, 0.018, 0.44); } b.col(0, 0, 0, 0.68, 0.21, 0.45); }
export function barrel(b: B, m: MatName = 'metalBlue') { b.lathe(m, 0, 0, 0, [[0, 0.01], [0.28, 0.01], [0.29, 0], [0.292, 0.02], [0.285, 0.03], [0.285, 0.28], [0.297, 0.3], [0.285, 0.32], [0.285, 0.57], [0.297, 0.59], [0.285, 0.61], [0.285, 0.86], [0.292, 0.88], [0.285, 0.89], [0.27, 0.87]], { seg: 26 }); b.cyl(m, 0, 0.85, 0, 0.275, 0.018); b.cyl('steel', 0.17, 0.87, 0, 0.03, 0.015); b.col(0, 0, 0, 0.52, 0.88, 0.52, { surface: 'metal' }); }
export function pallet(b: B) { for (let i = 0; i < 7; i++) b.box('woodRaw', 0, 0.11, -0.36 + i * 0.12, 1.2, 0.02, 0.09); for (const x of [-0.55, 0, 0.55]) b.box('woodRaw', x, 0.02, 0, 0.09, 0.09, 0.8, { vgrain: false }); b.col(0, 0, 0, 1.2, 0.13, 0.8); }
export function buoy(b: B, x: number, y: number, z: number, r = 0.17, m: MatName = 'plasticRed') { b.sphere(m, x, y, z, r, { sy: 1.12 }); b.lathe('plasticBlack', x, y + r, z, [[0.04, 0], [0.04, 0.05], [0.025, 0.07], [0.0, 0.07]]); }
export function ropeCoil(b: B, x: number, y: number, z: number, r = 0.24, n = 5) { const pts: [number, number, number][] = []; for (let i = 0; i <= n * 14; i++) { const a = (i / 14) * Math.PI * 2, k = r * (1 - 0.06 * Math.sin(i * 1.7)) - (i % 28 > 14 ? 0.03 : 0); pts.push([x + Math.cos(a) * k, y + 0.015 + (i / (n * 14)) * n * 0.022, z + Math.sin(a) * k]); } b.tube('rope', pts, 0.013, { seg: 6 }); }
export function net(b: B, w: number, h: number, seed = 1) { const r = new Rng(seed); for (let i = 0; i < 9; i++) { const a = r.range(0, 6.3), k = r.range(0, 0.6); b.cushion('fabricOlive', Math.cos(a) * w * 0.25 * k, r.range(0, h * 0.35), Math.sin(a) * w * 0.25 * k, w * r.range(0.4, 0.7), h * r.range(0.4, 0.75), w * r.range(0.35, 0.6), { ry: a }); } for (let i = 0; i < 12; i++) b.sphere('plasticRed', r.range(-w, w) * 0.4, r.range(0.05, h * 0.8), r.range(-w, w) * 0.35, 0.045, { seg: 8 }); for (let i = 0; i < 6; i++) { const y0 = r.range(0.05, h * 0.7); b.tube('rope', [[-w * 0.45, y0, r.range(-0.2, 0.2)], [0, y0 + r.range(0, 0.15), w * 0.32], [w * 0.45, y0 * 0.6, r.range(-0.2, 0.2)]], 0.011, { seg: 5 }); } b.col(0, 0, 0, w * 0.75, h * 0.6, w * 0.6); }
export function workbench(b: B, w: number) { b.box('woodRaw', 0, 0.84, 0, w, 0.07, 0.75, { bevel: 0.01 }); for (const x of [-1, 1]) for (const z of [-0.3, 0.3]) b.box('woodRaw', x * (w / 2 - 0.1), 0, z, 0.09, 0.84, 0.09, { vgrain: true }); b.box('woodRaw', 0, 0.2, 0, w - 0.16, 0.03, 0.62); b.at(w / 2 - 0.35, 0.91, 0.2, 0.2, () => { b.box('metalBlue', 0, 0, 0, 0.12, 0.05, 0.2); b.box('metalBlue', 0, 0.05, 0.03, 0.1, 0.09, 0.1); b.box('steel', 0, 0.12, 0.09, 0.12, 0.05, 0.02); b.box('steel', 0, 0.12, 0.14, 0.12, 0.05, 0.02); b.cyl('steel', 0, 0.09, 0.24, 0.011, 0.18, { axis: 'z' }); b.cyl('steel', 0, 0.09, 0.32, 0.007, 0.18, { axis: 'x' }); }); b.col(0, 0, 0, w, 0.91, 0.75); }
export function toolboard(b: B, w: number, h: number) { b.box('woodRaw', 0, 0, 0, w, h, 0.02); for (let i = 0; i < Math.floor(w / 0.16); i++) { const x = -w / 2 + 0.1 + i * 0.16, k = i % 5, y = h - 0.12; if (k === 0) { b.box('woodMid', x, y - 0.3, 0.03, 0.026, 0.28, 0.02, { vgrain: true }); b.box('steel', x, y - 0.04, 0.035, 0.12, 0.035, 0.03); } else if (k === 1) { b.box('steel', x, y - 0.24, 0.025, 0.02, 0.24, 0.007); b.lathe('steel', x, y, 0.025, [[0.01, 0], [0.024, 0], [0.024, 0.008], [0.01, 0.008]], { rx: Math.PI / 2 }); } else if (k === 2) { b.cyl('plasticRed', x, y - 0.1, 0.03, 0.014, 0.1); b.cyl('steel', x, y - 0.27, 0.03, 0.004, 0.17); } else if (k === 3) { b.box('steel', x, y - 0.32, 0.025, 0.09, 0.3, 0.002, { rz: 0.08 }); b.box('woodMid', x, y - 0.08, 0.03, 0.1, 0.11, 0.022); } else ropeRing(b, x, y - 0.12, 0.04); } }
const ropeRing = (b: B, x: number, y: number, z: number) => { for (let i = 0; i < 3; i++) { const p: [number, number, number][] = []; for (let a = 0; a < 12; a++) p.push([x + Math.cos((a / 12) * 6.283) * (0.075 + i * 0.008), y + Math.sin((a / 12) * 6.283) * (0.11 + i * 0.008), z + i * 0.012]); b.tube('rope', p, 0.008, { closed: true, seg: 5 }); } };
export function generator(b: B) { for (const x of [-0.45, 0.45]) b.box('metalYellow', x, 0, 0, 0.06, 0.08, 0.7); for (const x of [-0.5, 0.5]) for (const z of [-0.32, 0.32]) b.cyl('metalYellow', x, 0.05, z, 0.02, 0.75); for (const z of [-0.32, 0.32]) b.cyl('metalYellow', 0, 0.8, z, 0.02, 1.02, { axis: 'x' }); b.box('ironDark', -0.12, 0.12, 0, 0.42, 0.42, 0.42, { bevel: 0.03 }); for (let i = 0; i < 6; i++) b.box('ironDark', -0.12, 0.18 + i * 0.05, 0, 0.47, 0.012, 0.47); b.cyl('metalGrey', 0.28, 0.32, 0, 0.17, 0.36, { axis: 'x' }); b.box('metalYellow', -0.05, 0.56, 0, 0.7, 0.2, 0.44, { bevel: 0.04 }); b.cyl('plasticBlack', -0.2, 0.76, 0, 0.04, 0.03); b.tube('rust', [[-0.3, 0.4, 0.2], [-0.42, 0.45, 0.3], [-0.42, 0.95, 0.3]], 0.03); b.box('plasticBlack', 0.4, 0.42, 0.24, 0.24, 0.24, 0.05); b.col(0, 0, 0, 1.1, 0.85, 0.72, { surface: 'metal' }); }
export function chain(b: B, x: number, y0: number, y1: number, z: number) { const n = Math.floor((y1 - y0) / 0.075); for (let i = 0; i < n; i++) b.at(x, y0 + i * 0.075, z, i % 2 ? Math.PI / 2 : 0, () => { b.tube('rust', [[-0.018, 0, 0], [-0.018, 0.07, 0], [0, 0.092, 0], [0.018, 0.07, 0], [0.018, 0, 0], [0, -0.02, 0]], 0.006, { closed: true, seg: 5 }); }); }
export function cagedLamp(b: B, x: number, y: number, z: number) { b.lathe('metalGrey', x, y, z, [[0.0, 0.1], [0.05, 0.1], [0.06, 0.06], [0.17, 0], [0.165, -0.004], [0.05, 0.05], [0, 0.05]], { seg: 22 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; b.tube('steel', [[x + Math.cos(a) * 0.075, y, z + Math.sin(a) * 0.075], [x + Math.cos(a) * 0.075, y - 0.1, z + Math.sin(a) * 0.075], [x, y - 0.15, z]], 0.003, { seg: 4 }); } }
export function gondola(b: B, l: number) { b.box('metalWhite', 0, 0, 0, l, 0.14, 0.8); b.box('metalWhite', 0, 0.14, 0, l, 1.3, 0.03); for (const y of [0.5, 0.86, 1.2]) for (const s of [-1, 1]) { b.box('metalWhite', 0, y, s * 0.19, l, 0.016, 0.34); b.box('plasticCream', 0, y - 0.015, s * 0.365, l, 0.035, 0.008); } for (const y of [0.14, 0.516, 0.876]) for (const s of [-1, 1]) { let x = -l / 2 + 0.06; while (x < l / 2 - 0.1) { if (R.chance(0.42)) { x += R.range(0.1, 0.4); continue; } const k = R.int(0, 3); if (k === 0) can(b, x + 0.04, y, s * R.range(0.15, 0.3)); else if (k === 1) bottle(b, x + 0.04, y, s * R.range(0.15, 0.3), 0.9, R.pick<MatName>(['plasticGreen', 'plasticBlue', 'plasticCream'])); else b.box(R.pick<MatName>(['cardboard', 'plasticRed', 'plasticBlue', 'bookTan']), x + 0.06, y, s * R.range(0.18, 0.28), 0.12, R.range(0.12, 0.24), 0.07, { ry: R.range(-0.3, 0.3) }); x += 0.14; } } b.col(0, 0, 0, l, 1.45, 0.8, { surface: 'metal' }); }
export function pump(b: B) { b.box('concrete', 0, 0, 0, 1.1, 0.14, 1.8, { bevel: 0.02 }); b.col(0, 0, 0, 1.1, 0.14, 1.8, { surface: 'concrete' }); b.box('metalRed', 0, 0.14, 0, 0.5, 1.5, 0.85, { bevel: 0.02 }); b.box('metalWhite', 0, 1.64, 0, 0.56, 0.3, 0.92, { bevel: 0.02 }); for (const s of [-1, 1]) { b.box('plasticBlack', s * 0.255, 1.05, 0, 0.012, 0.42, 0.62); b.box('chrome', s * 0.26, 0.4, 0, 0.01, 0.5, 0.7); b.tube('plasticBlack', [[s * 0.27, 1.45, 0.32], [s * 0.42, 1.1, 0.42], [s * 0.36, 0.45, 0.46], [s * 0.3, 0.6, 0.44], [s * 0.28, 0.92, 0.42]], 0.017); b.box('ironDark', s * 0.29, 0.9, 0.42, 0.05, 0.16, 0.05); b.box('chrome', s * 0.33, 0.98, 0.42, 0.13, 0.025, 0.025); } b.col(0, 0, 0, 0.56, 1.95, 0.9, { surface: 'metal' }); }

/** Voiture break : carrosserie par profils, vitrages, roues, phares. */
export function car(b: B, m: MatName, o: { interior?: boolean; noCol?: boolean } = {}) {
  const W = 0.84;
  // Tôle et vitres visibles des deux côtés : chaque feuille est posée à l'endroit et à l'envers
  const both = (mat: MatName, nu: number, nv: number, f: (u: number, v: number) => [number, number, number], q: { w?: number; h?: number } = {}) => { b.sheet(mat, nu, nv, f, q); b.sheet(mat, nu, nv, (u, v) => f(1 - u, v), q); };
  const side = (z: number) => { const y = z < -1.95 ? 0.62 + (z + 2.15) * 0.8 : z < -0.95 ? 0.88 + (z + 1.95) * 0.06 : 0.95; return y; };
  const loft = (mat: MatName, prof: [number, number, number][], flip = false) => { // [z, y, demi-largeur]
    for (let i = 0; i < prof.length - 1; i++) { const [z0, y0, w0] = prof[i], [z1, y1, w1] = prof[i + 1]; both(mat, 6, 2, (u, v) => { const x = (u - 0.5) * 2, w = w0 + (w1 - w0) * v; const cr = 0.035 * (1 - x ** 4) * (mat === 'glass' ? 0.4 : 1); return [(flip ? x : -x) * w, y0 + (y1 - y0) * v + cr, z0 + (z1 - z0) * v]; }, { w: W * 2, h: Math.hypot(z1 - z0, y1 - y0) }); }
  };
  loft(m, [[-2.18, 0.42, 0.74], [-2.2, 0.62, 0.78], [-2.05, 0.8, 0.8], [-1.0, 0.95, 0.82]]);            // capot
  loft(m, [[-0.2, 1.43, 0.6], [1.5, 1.4, 0.6], [1.95, 1.34, 0.58]]);                                   // toit
  loft(m, [[2.12, 0.92, 0.78], [2.2, 0.75, 0.79], [2.16, 0.4, 0.75]]);                                  // hayon bas
  for (const s of [-1, 1]) {
    both(m, 44, 8, (u, v) => { const z = -2.18 + u * 4.36, top = side(z), wh = (c: number) => { const k = 0.37 ** 2 - (z - c) ** 2; return k > 0 ? 0.31 + Math.sqrt(k) : 0; }; const bot = Math.max(0.24, wh(-1.38), wh(1.32)), y = bot + (top - bot) * v; const tp = 1 - 0.1 * Math.max(0, Math.abs(z) - 1.7) * 2; return [s * (W * tp - 0.05 * (1 - v) ** 2 - 0.03 * v ** 3 + 0.012 * Math.sin(v * 9)) * (s > 0 ? 1 : 1), y, s > 0 ? -z : z].map((q, i) => (i === 2 && s > 0 ? z : q)) as [number, number, number]; }, { w: 4.3, h: 0.7 });
  }
  // Vitres teintées : vues du dehors seulement, l'habitacle garde sa visibilité
  for (const s of [-1, 1]) b.sheet('glassCar', 1, 1, (q, v) => { const u = s < 0 ? q : 1 - q; return [s * (0.8 - 0.19 * v), 0.95 + 0.44 * v, -0.95 + 0.75 * v + u * (2.95 - 0.85 * v - 0.1 * v)]; }, {});
  for (const s of [-1, 1]) { const P = (x: number, y: number, z: number): [number, number, number] => [s * x, y, z]; for (const [z0, z1] of [[-0.98, -0.2], [0.42, 0.42], [1.3, 1.35], [2.1, 1.93]] as const) b.tube(m, [P(0.8, 0.94, z0), P(0.7, 1.2, (z0 + z1) / 2), P(0.605, 1.42, z1)], 0.028); b.tube(m, [P(0.81, 0.955, -1), P(0.815, 0.96, 0.4), P(0.79, 0.95, 2.1)], 0.018); }
  for (const [f, g] of [[[-0.98, 0.95, 0.76], [-0.2, 1.42, 0.6]], [[1.95, 1.34, 0.58], [2.12, 0.93, 0.76]]] as const) b.sheet('glassCar', 6, 1, (u, v) => { const x = (0.5 - u) * 2; return [x * (f[2] + (g[2] - f[2]) * v), f[1] + (g[1] - f[1]) * v, f[0] + (g[0] - f[0]) * v]; });
  if (!o.interior) { b.box('plasticBlack', 0, 0.3, 0.2, 1.5, 0.35, 2.8); for (const x of [-0.36, 0.36]) { b.cushion('fabricBlue', x, 0.6, 0.0, 0.5, 0.18, 0.5); b.cushion('fabricBlue', x, 0.7, 0.28, 0.48, 0.62, 0.16, { rx: 0.2 }); } b.cushion('fabricBlue', 0, 0.62, 1.1, 1.3, 0.55, 0.3); }
  for (const z of [-2.2, 2.22]) b.box('plasticBlack', 0, 0.34, z, 1.62, 0.18, 0.14, { bevel: 0.04 });
  b.box('plasticBlack', 0, 0.56, -2.19, 0.9, 0.14, 0.05); for (let i = 0; i < 5; i++) b.box('chrome', 0, 0.575 + i * 0.025, -2.215, 0.86, 0.006, 0.01);
  for (const s of [-1, 1]) { b.box('chrome', s * 0.6, 0.56, -2.13, 0.28, 0.15, 0.1, { bevel: 0.02 }); b.box('plasticRed', s * 0.68, 0.62, 2.19, 0.16, 0.26, 0.05, { bevel: 0.01 }); b.tube('plasticBlack', [[s * 0.8, 0.95, -0.72], [s * 0.92, 0.98, -0.72]], 0.02); b.box('plasticBlack', s * 0.96, 0.93, -0.72, 0.13, 0.12, 0.07, { bevel: 0.02 }); b.box('plasticBlack', s * 0.835, 0.78, 0.1, 0.02, 0.025, 0.14); }
  b.box('metalWhite', 0, 0.42, -2.275, 0.5, 0.1, 0.008); b.box('metalWhite', 0, 0.5, 2.215, 0.5, 0.1, 0.008); b.box('plasticBlack', 0, 0.16, 0, 1.5, 0.14, 4);
  for (const x of [-0.74, 0.74]) for (const z of [-1.38, 1.32]) { b.lathe('plasticBlack', x - 0.09, 0.31, z, [[0.19, 0], [0.29, 0], [0.31, 0.02], [0.31, 0.16], [0.29, 0.18], [0.19, 0.18]], { rz: -Math.PI / 2, seg: 26 }); b.lathe('steel', x - 0.07, 0.31, z, [[0, 0.02], [0.05, 0.02], [0.19, 0.005], [0.2, 0], [0.2, 0.14], [0.19, 0.14], [0.05, 0.12], [0, 0.13]], { rz: -Math.PI / 2, seg: 20 }); }
  if (!o.noCol) { b.col(0, 0, 0, 1.72, 1.0, 4.4, { surface: 'metal' }); b.col(0, 0.9, 0.5, 1.5, 0.55, 2.7, { surface: 'metal' }); }
}
export function stoneWall(b: B, l: number, h: number) { b.box('granite', 0, -0.4, 0, l, h + 0.4, 0.4, { tess: 0.6, grime: 0.4 }); const n = Math.round(l / 0.42); for (let i = 0; i < n; i++) b.box('granite', -l / 2 + (l / n) * (i + 0.5), h - 0.02, 0, l / n - 0.015, 0.11 + 0.05 * R.next(), 0.46, { bevel: 0.03, ry: R.range(-0.03, 0.03), rz: R.range(-0.02, 0.02), grime: 0.3 }); b.col(0, -0.4, 0, l, h + 0.5, 0.42, { surface: 'concrete' }); }
export function gravel(b: B, x: number, y: number, z: number, r: number, n: number) { for (let i = 0; i < n; i++) { const a = R.range(0, 6.3), k = Math.sqrt(R.next()) * r, s = R.range(0.02, 0.07); b.sphere('rock', x + Math.cos(a) * k, y, z + Math.sin(a) * k, s, { seg: 6, sy: 0.6 }); } }
export function phoneSet(b: B, handset = true) { b.box('plasticCream', 0, 0, 0, 0.2, 0.05, 0.22, { bevel: 0.015 }); b.box('plasticCream', 0, 0.04, -0.06, 0.18, 0.045, 0.08, { bevel: 0.015 }); for (let i = 0; i < 12; i++) b.box('plasticBlack', -0.035 + (i % 3) * 0.035, 0.049, -0.005 + Math.floor(i / 3) * 0.028, 0.022, 0.008, 0.018, { bevel: 0.003 }); if (handset) phoneHandset(b, 0, 0.085, -0.06); }
export function phoneHandset(b: B, x: number, y: number, z: number) { b.tube('plasticCream', [[x - 0.09, y, z], [x - 0.05, y + 0.02, z], [x + 0.05, y + 0.02, z], [x + 0.09, y, z]], 0.015); for (const s of [-1, 1]) b.cyl('plasticCream', x + s * 0.09, y - 0.015, z, 0.026, 0.025); }
export function radioSet(b: B, w = 0.42, h = 0.17, d = 0.3) { b.box('metalGrey', 0, 0, 0, w, h, d, { bevel: 0.01 }); b.box('plasticBlack', 0, 0.01, d / 2, w - 0.02, h - 0.02, 0.01); for (let i = 0; i < 3; i++) { b.cyl('steel', w / 2 - 0.05 - i * 0.055, h * 0.3, d / 2 + 0.015, 0.016, 0.026, { axis: 'z' }); } b.cyl('steel', -w / 2 + 0.07, h * 0.42, d / 2 + 0.018, 0.034, 0.03, { axis: 'z', seg: 24 }); for (let i = 0; i < 7; i++) b.box('metalGrey', 0.03, h * 0.2 + i * 0.012, d / 2 + 0.007, 0.1, 0.004, 0.004); for (let i = 0; i < 4; i++) b.box('plasticCream', -0.03 + i * 0.025, h * 0.72, d / 2 + 0.01, 0.014, 0.014, 0.012); }
export function tapePlayer(b: B) { b.box('plasticBlack', 0, 0, 0, 0.28, 0.06, 0.2, { bevel: 0.01 }); b.box('glass', 0, 0.058, -0.02, 0.13, 0.008, 0.09); for (const x of [-0.03, 0.03]) b.lathe('plasticCream', x, 0.052, -0.02, [[0.006, 0], [0.014, 0], [0.014, 0.008], [0.006, 0.008]]); for (let i = 0; i < 5; i++) b.box('steel', -0.09 + i * 0.04, 0.056, 0.07, 0.032, 0.012, 0.02, { bevel: 0.003 }); for (let i = 0; i < 6; i++) b.box('metalGrey', 0.1, 0.06, -0.07 + i * 0.014, 0.05, 0.003, 0.005); }
export function boat(b: B, L: number) {
  // Coque : sections interpolées, étrave relevée ; posée sur ber.
  const hull = (s: number) => (u: number, v: number): [number, number, number] => { const z = (u - 0.5) * L, t = u; const w = 1.35 * Math.pow(Math.sin(Math.min(1, t * 1.25 + 0.28) * Math.PI * 0.5) * (t < 0.55 ? 1 : 1 - ((t - 0.55) / 0.45) ** 2.4), 1) + 0.02; const sheer = 1.75 + 0.75 * Math.max(0, t - 0.35) ** 1.6 * 1.9, keel = 0.35 + 0.5 * Math.max(0, t - 0.78) ** 1.2 * 3; const y = keel + (sheer - keel) * v; const fl = Math.pow(v, 0.55); return [s * w * fl, y, z]; };
  for (const s of [-1, 1]) { b.sheet(s > 0 ? 'paintBlue' : 'paintBlue', 40, 12, (u, v) => hull(s)(s > 0 ? 1 - u : u, v), { w: L, h: 1.8 }); b.tube('paintWhite', Array.from({ length: 14 }, (_, i) => hull(s)(i / 13, 1)), 0.05); }
  b.sheet('paintBlue', 10, 6, (u, v) => { const p = hull(1)(0, v); return [(0.5 - u) * 2 * p[0], p[1], p[2]]; }, { w: 2.6, h: 1.4 });
  b.box('planksGrey', 0, 1.45, -0.2, 2.2, 0.05, L * 0.72);
  b.at(0, 1.5, L * 0.08, 0, () => { b.box('paintWhite', 0, 0, 0.75, 1.6, 1.9, 0.06); for (const s of [-1, 1]) { b.box('paintWhite', s * 0.8, 0, 0, 0.06, 0.95, 1.5); b.box('glassDirty', s * 0.8, 0.95, 0, 0.03, 0.62, 1.4); b.box('paintWhite', s * 0.8, 1.55, 0, 0.06, 0.3, 1.5); } b.box('paintWhite', 0, 1.85, 0, 1.85, 0.08, 1.9, { bevel: 0.03 }); b.box('paintWhite', 0, 0, -0.75, 0.7, 1.86, 0.06); b.cyl('steel', 0, 1.9, 0, 0.03, 2.2); b.cyl('steel', 0, 3.2, 0, 0.012, 1.1, { axis: 'x' }); });
  for (const z of [-L * 0.3, L * 0.18]) { b.box('woodRaw', 0, 0, z, 2.6, 0.22, 0.25); for (const s of [-1, 1]) b.box('woodRaw', s * 1.15, 0.1, z, 0.16, 1.35, 0.18, { rz: s * 0.28, vgrain: true }); b.box('woodRaw', 0, 0.2, z, 0.3, 0.2, 0.25); }
  b.col(0, 0, 0, 2.5, 3.4, L * 0.94, { surface: 'wood' });
}

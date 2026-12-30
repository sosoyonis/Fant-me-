"use client";
import { useEffect, useRef } from "react";

/**
 * Route côtière au crépuscule, dessinée entièrement en code (canvas 2D).
 * Décor original : aucune image du jeu n'est utilisée.
 */
type Props = { className?: string; /** 0 = nuit tombée, 1 = plein coucher de soleil */ glow?: number; speed?: number; sunX?: number; car?: boolean };

const rng = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const css = (c: number[], a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

function noiseTexture(w: number, h: number) {
  const r = rng(77), G = 64, grid = Float32Array.from({ length: G * G }, r);
  const at = (x: number, y: number) => grid[(((y % G) + G) % G) * G + (((x % G) + G) % G)];
  const sm = (t: number) => t * t * (3 - 2 * t);
  const n = (x: number, y: number) => { const xi = Math.floor(x), yi = Math.floor(y), u = sm(x - xi), v = sm(y - yi); return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v; };
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!, img = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    const v = y / h;
    for (let x = 0; x < w; x++) {
      // Périodique en x : la texture défile sans couture.
      const f = (o: number, sy: number) => n((x / w) * o, v * sy + o);
      const d = f(4, 5) * 0.5 + f(8, 13) * 0.27 + f(16, 28) * 0.14 + f(32, 60) * 0.09;
      const under = f(4, 5.35) * 0.5 + f(8, 13.7) * 0.27 + f(16, 29) * 0.14;
      const a = Math.max(0, Math.min(1, (d - 0.47) * 4.2)) * Math.sin(Math.PI * Math.min(1, v * 1.02)) ** 0.7;
      const lit = Math.max(0, Math.min(1, (d - under) * 5 + v * 0.75));
      const i = (y * w + x) * 4;
      img.data[i] = 70 + 185 * lit; img.data[i + 1] = 28 + 88 * lit * lit + 30 * v * lit; img.data[i + 2] = 98 + 48 * lit; img.data[i + 3] = a * 205;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

function palmSprite(seed: number) {
  const S = 420, c = document.createElement("canvas"); c.width = S * 1.7; c.height = S * 1.5;
  const g = c.getContext("2d")!, r = rng(seed);
  g.translate(S * 0.35, 0);
  const base = [S * 0.5, S * 1.5], lean = (r() - 0.5) * 90, top = [S * 0.5 + lean, S * 0.42];
  const q = (t: number) => { const cx = S * 0.5 + lean * 0.15, cy = S; const k = 1 - t; return [k * k * base[0] + 2 * k * t * cx + t * t * top[0], k * k * base[1] + 2 * k * t * cy + t * t * top[1]]; };
  for (const [dx, col, extra] of [[2.5, "#c2417f", 0], [0, "#0d0716", 0.5]] as const) {
    g.fillStyle = col;
    for (let i = 0; i <= 70; i++) { const [x, y] = q(i / 70), w = 11 - 6 * (i / 70) + extra; g.beginPath(); g.ellipse(x + dx, y, w, 7, 0, 0, 7); g.fill(); }
  }
  const N = 13;
  for (let f = 0; f < N; f++) {
    const a = -Math.PI * (0.02 + (0.96 * f) / (N - 1)) + (r() - 0.5) * 0.16, len = 150 + r() * 45, droop = 95 + r() * 60 + Math.abs(Math.cos(a)) * 40;
    const pt = (t: number) => [top[0] + Math.cos(a) * len * t, top[1] + Math.sin(a) * len * t * 0.72 + droop * t * t];
    for (const [ox, oy, col, lw] of [[1.6, 1.8, "#b63a7c", 1.5], [0, 0, "#0f0819", 2.6]] as const) {
      g.strokeStyle = col; g.lineCap = "round";
      for (let i = 1; i <= 26; i++) {
        const t = i / 26, [x, y] = pt(t), [px, py] = pt(t - 0.03), dir = Math.atan2(y - py, x - px), l = 40 * Math.sin(Math.PI * Math.min(0.97, t * 0.88 + 0.1)) + 5;
        g.lineWidth = lw;
        for (const s of [-1, 1]) { const d = dir + s * (0.75 - t * 0.25); g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + Math.cos(d) * l * 0.6 + ox, y + Math.sin(d) * l * 0.5 + oy, x + Math.cos(d) * l + ox, y + Math.sin(d) * l + l * 0.42 + oy); g.stroke(); }
      }
      g.lineWidth = lw + 1; g.beginPath(); g.moveTo(top[0] + ox, top[1] + oy);
      for (let t = 0.05; t <= 1; t += 0.05) { const [x, y] = pt(t); g.lineTo(x + ox, y + oy); }
      g.stroke();
    }
  }
  return c;
}

type Building = { x: number; w: number; h: number; top: number; seed: number; neon: number };
function skylineSprite(w: number, h: number, seed: number, far: boolean) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  const g = c.getContext("2d")!, r = rng(seed), list: Building[] = [];
  for (let x = -20; x < w; ) {
    const center = 1 - Math.min(1, Math.abs(x / w - 0.52) * 1.9), bw = (far ? 14 : 20) + r() * (far ? 26 : 42);
    list.push({ x, w: bw, h: h * (0.1 + center ** 1.5 * (0.28 + r() * 0.56) + r() * 0.1), top: Math.floor(r() * 5), seed: r(), neon: r() });
    x += bw * (0.72 + r() * 0.5);
  }
  for (const b of list) {
    const y = h - b.h, grad = g.createLinearGradient(0, y, 0, h);
    grad.addColorStop(0, far ? "#53266f" : "#1d0e34"); grad.addColorStop(1, far ? "#b8487f" : "#5b2560");
    g.fillStyle = grad;
    g.fillRect(b.x, y, b.w, b.h);
    if (b.top === 1) { g.fillRect(b.x + b.w * 0.18, y - 7, b.w * 0.64, 8); g.fillRect(b.x + b.w * 0.34, y - 14, b.w * 0.32, 8); g.fillRect(b.x + b.w * 0.49, y - 34, 1.5, 22); }
    if (b.top === 2) { g.beginPath(); g.moveTo(b.x, y + 1); g.lineTo(b.x + b.w, y - 13); g.lineTo(b.x + b.w, y + 1); g.fill(); }
    if (b.top === 3) { g.beginPath(); g.ellipse(b.x + b.w / 2, y, b.w / 2, 9, 0, Math.PI, 0); g.fill(); }
    if (b.top === 4) g.fillRect(b.x + b.w * 0.2, y - 5, b.w * 0.25, 6);
    if (far) continue;
    g.fillStyle = "rgba(255,150,190,.5)"; g.fillRect(b.x + b.w - 1.2, y, 1.2, b.h);
    const wr = rng(1 + Math.floor(b.seed * 1e6));
    for (let yy = y + 5; yy < h - 5; yy += 5) for (let xx = b.x + 3; xx < b.x + b.w - 4; xx += 4.5) {
      const v = wr();
      if (v > 0.66) { g.fillStyle = v > 0.96 ? "#8fd0ff" : v > 0.88 ? "#ff9fd0" : "#ffd6a0"; g.globalAlpha = 0.35 + wr() * 0.6; g.fillRect(xx, yy, 1.9, 2.3); }
    }
    g.globalAlpha = 1;
    if (b.neon > 0.72) { g.shadowBlur = 12; g.shadowColor = g.fillStyle = b.neon > 0.86 ? "#ff5aa2" : "#5cc8ff"; g.fillRect(b.x + 2, y + 1, b.w - 4, 1.8); g.fillRect(b.x + 2, y + 1, 1.6, b.h * 0.45); g.shadowBlur = 0; }
  }
  return c;
}

function drawCar(g: CanvasRenderingContext2D, x: number, y: number, s: number, brake: number) {
  g.save(); g.translate(x, y); g.scale(s, s);
  // Ombre, puis reflet des feux sur la route.
  g.fillStyle = "rgba(0,0,0,.65)"; g.beginPath(); g.ellipse(0, 4, 108, 11, 0, 0, 7); g.fill();
  for (const sx of [-1, 1]) { const rg = g.createRadialGradient(sx * 64, 16, 2, sx * 64, 22, 74); rg.addColorStop(0, `rgba(255,40,90,${0.42 + brake * 0.2})`); rg.addColorStop(1, "rgba(255,40,90,0)"); g.save(); g.translate(0, 14); g.scale(1, 0.36); g.fillStyle = rg; g.fillRect(sx * 64 - 90, -70, 180, 190); g.restore(); }
  const path = (p: string, f: string | CanvasGradient) => { g.fillStyle = f; g.fill(new Path2D(p)); };
  path("M-92-22h28v24q0 4-4 4h-18q-6 0-6-6zM64-22h28v22q0 6-6 6H68q-4 0-4-4z", "#050409");
  const glass = g.createLinearGradient(0, -78, 0, -44); glass.addColorStop(0, "#ff9a7e"); glass.addColorStop(0.5, "#a13a83"); glass.addColorStop(1, "#1c1033");
  path("M-56-46q8-28 18-32 38-7 76 0 10 4 18 32z", "#0a0612"); path("M-47-47q7-22 14-26 33-5 66 0 7 4 14 26z", glass);
  const body = g.createLinearGradient(0, -50, 0, 0); body.addColorStop(0, "#ff7eae"); body.addColorStop(0.16, "#8f2467"); body.addColorStop(0.6, "#360d38"); body.addColorStop(1, "#10061a");
  path("M-98-26q0-16 14-20 84-11 168 0 14 4 14 20v14q0 9-9 10H-89q-9-1-9-10z", body);
  path("M-82-31q82-8 164 0l-3 12q-79 5-158 0z", "#0b0513");
  g.shadowBlur = 26; g.shadowColor = "#ff2a5f"; g.fillStyle = "#ff3f6e";
  for (const sx of [-1, 1]) { g.beginPath(); g.roundRect(sx > 0 ? 32 : -78, -29, 46, 6, 3); g.fill(); }
  g.shadowBlur = 0; g.fillStyle = "#ffd0dc"; for (const sx of [-1, 1]) g.fillRect(sx > 0 ? 36 : -74, -27, 38, 1.7);
  path("M-19-17h38v11h-38z", "#e9d8f2"); g.fillStyle = "#3a1450"; g.font = "800 7.4px sans-serif"; g.textAlign = "center"; g.fillText("VYRON", 0, -8.8);
  path("M-66-5h132l-7 7H-59z", "#050308"); for (const sx of [-1, 1]) { g.fillStyle = "#77708a"; g.beginPath(); g.ellipse(sx * 44, -1, 7, 3, 0, 0, 7); g.fill(); }
  g.restore();
}

export default function Scene({ className = "", glow = 1, speed = 1, sunX = 0.5, car = true }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef({ glow, speed }); live.current = { glow, speed };

  useEffect(() => {
    const cv = ref.current!, g = cv.getContext("2d", { alpha: false })!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clouds = noiseTexture(640, 220), palms = [palmSprite(11), palmSprite(29), palmSprite(53)], near = skylineSprite(980, 190, 41, false), far = skylineSprite(980, 150, 97, true);
    const stars = (() => { const r = rng(5); return Array.from({ length: 130 }, () => [r(), r() ** 1.6 * 0.6, r() * 1.2 + 0.3, r() * 6]); })();
    let W = 0, H = 0, raf = 0, visible = true, last = 0, z = 0, t = 0, cg = live.current.glow, cs = live.current.speed, mx = 0, mxT = 0;
    const size = () => { const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 1.6); W = r.width; H = r.height; cv.width = Math.max(1, W * d); cv.height = Math.max(1, H * d); g.setTransform(d, 0, 0, d, 0, 0); };

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; t += dt;
      cg += (live.current.glow - cg) * Math.min(1, dt * 1.6 + (dt ? 0 : 1)); cs += (live.current.speed - cs) * Math.min(1, dt * 1.5); z += dt * 5.2 * cs; mx += (mxT - mx) * 0.05;
      const narrow = W < 720, hy = H * (narrow ? 0.66 : 0.62), vx = W * (narrow ? 0.5 : sunX) + mx * 14, sx = vx + W * (narrow ? 0.1 : 0.055), unit = Math.min(Math.max(W, 560), H * 1.75);

      const sky = g.createLinearGradient(0, 0, 0, hy), c = (night: number[], day: number[]) => css(mix(night, day, cg));
      sky.addColorStop(0, "#07070b"); sky.addColorStop(0.24, c([9, 8, 20], [20, 12, 46])); sky.addColorStop(0.52, c([20, 13, 48], [78, 26, 112])); sky.addColorStop(0.76, c([44, 20, 80], [202, 52, 134])); sky.addColorStop(0.92, c([84, 30, 104], [255, 122, 104])); sky.addColorStop(1, c([120, 44, 116], [255, 190, 128]));
      g.fillStyle = sky; g.fillRect(0, 0, W, hy + 1);
      for (const [x, y, r, ph] of stars) { g.globalAlpha = (0.5 + 0.4 * Math.sin(t * 1.3 + ph)) * (1 - y * 1.6) * (1 - cg * 0.45); g.fillStyle = "#fff"; g.fillRect(x * W, y * hy, r, r); }
      g.globalAlpha = 1;

      const R = unit * 0.082, sy = hy - R * (0.15 + 0.75 * cg);
      const halo = g.createRadialGradient(sx, sy, R * 0.4, sx, sy, unit * 0.52); halo.addColorStop(0, `rgba(255,205,150,${0.75 * cg + 0.12})`); halo.addColorStop(0.22, `rgba(255,120,130,${0.42 * cg + 0.08})`); halo.addColorStop(1, "rgba(180,60,200,0)");
      g.fillStyle = halo; g.fillRect(0, 0, W, hy);
      const disc = g.createLinearGradient(0, sy - R, 0, sy + R); disc.addColorStop(0, "#fff3d6"); disc.addColorStop(0.55, "#ffc48a"); disc.addColorStop(1, "#ff7f7a");
      g.fillStyle = disc; g.globalAlpha = 0.35 + 0.65 * cg; g.beginPath(); g.arc(sx, sy, R, 0, 7); g.fill();
      g.globalAlpha = 0.45 + cg * 0.5;
      const cw = Math.max(W * 1.25, 900), ch = hy * 0.86, off = (t * 5) % cw;
      g.drawImage(clouds, -off, hy * 0.1, cw, ch); g.drawImage(clouds, cw - off, hy * 0.1, cw, ch);
      g.globalAlpha = 1;

      const sw = Math.max(W * 0.92, 720), nh = sw * 0.165, fh = sw * 0.14;
      g.globalAlpha = 0.62; g.drawImage(far, vx - sw * 0.62 - mx * 4, hy - fh + 2, sw * 1.16, fh); g.globalAlpha = 1;
      g.drawImage(near, vx - sw * 0.52 - mx * 9, hy - nh + 2, sw, nh);
      const haze = g.createLinearGradient(0, hy - nh * 0.7, 0, hy); haze.addColorStop(0, "rgba(255,130,120,0)"); haze.addColorStop(1, `rgba(255,140,130,${0.1 + 0.42 * cg})`); g.fillStyle = haze; g.fillRect(0, hy - nh * 0.7, W, nh * 0.7);

      const sea = g.createLinearGradient(0, hy, 0, H); sea.addColorStop(0, c([88, 34, 104], [226, 96, 122])); sea.addColorStop(0.12, c([42, 20, 72], [122, 40, 118])); sea.addColorStop(0.5, c([14, 9, 30], [32, 14, 58])); sea.addColorStop(1, "#07070b");
      g.fillStyle = sea; g.fillRect(0, hy, W, H - hy);
      g.save(); g.globalAlpha = 0.25; g.translate(0, hy * 2 - 2); g.scale(1, -0.75); g.translate(0, -hy * 0.335); g.drawImage(near, vx - sw * 0.52, hy - nh + 2, sw, nh); g.restore();
      for (let i = 0; i < 46; i++) {
        const p = (i / 46) ** 1.7, y = hy + 2 + p * (H - hy) * 0.8, wob = Math.sin(t * 1.5 + i * 1.9) * 0.5 + Math.sin(t * 0.9 + i * 4.1) * 0.5, w = R * (0.7 + p * 3.4) * (0.7 + 0.3 * wob);
        g.fillStyle = `rgba(255,${185 - p * 70},${140 + p * 20},${(1 - p) * 0.62 * cg * (0.65 + 0.35 * wob)})`; g.fillRect(sx - w + wob * 8, y, w * 2, 1 + p * 3);
        const lx = ((i * 197 + t * 5) % W); g.fillStyle = `rgba(255,170,200,${0.13 * (1 - p)})`; g.fillRect(lx, y, 24 + p * 90, 1);
      }

      // Route : projection simple, s = échelle selon la distance.
      const depth = H - hy, half = unit * 0.52, X = (lane: number, s: number) => vx + lane * half * s, Y = (s: number) => hy + 3 + depth * s;
      const quad = (l0: number, l1: number, s0: number, s1: number, f: string | CanvasGradient) => { g.fillStyle = f; g.beginPath(); g.moveTo(X(l0, s0), Y(s0)); g.lineTo(X(l1, s0), Y(s0)); g.lineTo(X(l1, s1), Y(s1)); g.lineTo(X(l0, s1), Y(s1)); g.fill(); };
      const NEAR = 0.012, FARR = 1.4, road = g.createLinearGradient(0, hy, 0, H); road.addColorStop(0, c([58, 26, 72], [150, 58, 104])); road.addColorStop(0.16, c([24, 14, 38], [52, 22, 58])); road.addColorStop(1, "#0a0910");
      quad(-1.13, 1.13, NEAR, FARR, "#150b20"); quad(-1, 1, NEAR, FARR, road);
      const sheen = g.createLinearGradient(0, hy, 0, H); sheen.addColorStop(0, `rgba(255,170,130,${0.2 * cg})`); sheen.addColorStop(0.3, "rgba(255,100,150,0)"); for (const [a, b] of [[-0.3, 0.8], [-0.1, 0.6], [0.05, 0.42]]) quad(a, b, NEAR, FARR, sheen);
      quad(-0.965, -0.94, NEAR, FARR, "rgba(255,226,240,.5)"); quad(0.94, 0.965, NEAR, FARR, "rgba(255,226,240,.5)");
      for (let i = 0; i < 26; i++) { const d = i * 1.5 - (z % 1.5) + 0.62; if (d < 0.6) continue; quad(-0.013, 0.013, 0.62 / (d + 0.7), 0.62 / d, "rgba(255,214,150,.72)"); }

      type It = { d: number; k: number; side: number; n: number };
      const items: It[] = [], base = Math.floor(z / 2.1);
      for (let i = 0; i < 15; i++) for (const side of [-1, 1]) { const n = base + i; items.push({ d: (n + 1) * 2.1 - z + (side > 0 ? 1.05 : 0), k: n % 3 === 0 ? 1 : 0, side, n }); }
      items.sort((a, b) => b.d - a.d);
      for (const o of items) {
        if (o.d < 0.42) continue;
        const s = 0.62 / o.d, y = Y(s), fade = Math.min(1, (31 - o.d) / 9);
        g.globalAlpha = fade;
        if (o.k) {
          const x = X(o.side * 1.08, s), h = unit * 0.62 * s, arm = -o.side * half * 0.2 * s;
          g.strokeStyle = "#12091d"; g.lineWidth = Math.max(0.6, 7 * s); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - h); g.quadraticCurveTo(x, y - h * 1.08, x + arm, y - h * 1.08); g.stroke();
          const lx = x + arm, ly = y - h * 1.075, lr = 74 * s + 3, gl = g.createRadialGradient(lx, ly, 0, lx, ly, lr); gl.addColorStop(0, "rgba(255,240,215,.95)"); gl.addColorStop(0.14, "rgba(255,196,140,.5)"); gl.addColorStop(1, "rgba(255,130,150,0)"); g.fillStyle = gl; g.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
        } else {
          const p = palms[Math.abs(o.n * 7 + (o.side > 0 ? 1 : 0)) % 3], h = unit * (0.78 + ((o.n * 37) % 10) / 38) * s, w = (h * 1.7) / 1.5, x = X(o.side * (1.24 + ((o.n * 13) % 5) / 30), s);
          g.save(); g.translate(x, y); if ((o.n + (o.side > 0 ? 1 : 0)) % 2) g.scale(-1, 1); g.rotate(Math.sin(t * 0.8 + o.n) * 0.012); g.drawImage(p, -w / 2, -h, w, h); g.restore();
        }
        g.globalAlpha = 1;
      }
      if (car) { const cs2 = (unit / 1180) * (narrow ? 1 : 1.12), sway = Math.sin(t * 0.45); drawCar(g, vx + half * (narrow ? 0.2 : 0.3) * 0.62 + sway * 7, hy + depth * (narrow ? 0.46 : 0.66) + Math.sin(t * 11) * 0.5, cs2, 0.5 + 0.5 * Math.sin(t * 0.7)); }

      const end = g.createLinearGradient(0, H * 0.8, 0, H); end.addColorStop(0, "rgba(7,7,11,0)"); end.addColorStop(1, "#07070b"); g.fillStyle = end; g.fillRect(0, H * 0.8, W, H * 0.2 + 1);
      if (visible && !still) raf = requestAnimationFrame(frame);
    }
    const kick = () => { cancelAnimationFrame(raf); last = performance.now(); if (visible) raf = requestAnimationFrame(frame); };
    size(); frame(performance.now());
    const ro = new ResizeObserver(() => { size(); if (still) frame(performance.now()); }); ro.observe(cv);
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; visible = onScreen && !document.hidden; if (!still) kick(); }); io.observe(cv);
    const vis = () => { visible = onScreen && !document.hidden; if (!still) kick(); };
    const move = (e: PointerEvent) => { mxT = (e.clientX / innerWidth - 0.5) * 2; };
    document.addEventListener("visibilitychange", vis); addEventListener("pointermove", move, { passive: true });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis); removeEventListener("pointermove", move); };
  }, [sunX, car]);

  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className}`} />;
}

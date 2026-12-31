import { useEffect, useRef } from 'react';
import type { MapId } from '../types';

export const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
type V = [number, number, number];
type Kind = 'wall' | 'win' | 'door' | 'floor' | 'ramp' | 'cone' | 'man';
/** type, x, y, z, rotation (quarts de tour) */
type Piece = [Kind, number, number, number, number];

const box = (x: number, y: number, z: number, faces: Kind[] = ['wall', 'wall', 'wall', 'wall']): Piece[] => faces.map((k, r) => [k, x, y, z, r]);
const SETS: Record<MapId | 'hero', { p: Piece[]; h: number; zoom: number; hills?: boolean }> = {
  hero: {
    h: 1.7, zoom: 1,
    p: [
      ['floor', 0, 0, 0, 0], ...box(0, 0, 0, ['wall', 'win', 'wall', 'wall']), ['ramp', 1, 0, 0, 1], ['wall', 1, 0, 0, 2], ['wall', 1, 0, 0, 0], ['floor', 0, 1, 0, 0],
      ['ramp', 0, 1, 0, 0], ['wall', 0, 1, 0, 1], ['wall', 0, 1, 0, 3], ['floor', 0, 1, 1, 0], ...box(0, 1, 1, ['door', 'wall', 'wall', 'wall']).slice(1), ['wall', 0, 0, 1, 3], ['wall', 0, 0, 1, 1], ['wall', 0, 0, 1, 2],
      ['floor', 0, 2, 1, 0], ['ramp', 0, 2, 1, 3], ['wall', 0, 2, 1, 2], ['wall', 0, 2, 1, 0], ['floor', -1, 2, 1, 0], ['floor', -1, 3, 1, 0], ['win', -1, 2, 1, 2], ['wall', -1, 2, 1, 3], ['wall', -1, 1, 1, 3], ['wall', -1, 1, 1, 2], ['wall', -1, 0, 1, 3], ['wall', -1, 0, 1, 2],
      ['cone', -1, 3, 1, 0], ['man', 0, 1.9, 0.38, 0], ['ramp', -1, 0, -1, 0], ['wall', -1, 0, -1, 2], ['man', 1, 0, -1, 0],
    ],
  },
  box: { h: 0.45, zoom: 1.75, p: [['floor', 0, 0, 0, 0], ['floor', 1, 0, 0, 0], ...box(0, 0, 0, ['wall', 'win', 'wall', 'wall']), ['wall', 1, 0, 0, 0], ['door', 1, 0, 0, 1], ['wall', 1, 0, 0, 2], ['man', 0, 0, 0, 0], ['man', 1, 0, 0, 0], ['cone', 0, 1, 0, 0]] },
  build: { h: 1.9, zoom: 1, p: [0, 1, 2, 3].flatMap((y): Piece[] => { const c = [[0, 0], [1, 0], [1, 1], [0, 1]][y], r = [1, 2, 3, 0][y]; return [['floor', c[0], y, c[1], 0], ['ramp', c[0], y, c[1], r], ['wall', c[0], y, c[1], (r + 1) % 4], ['wall', c[0], y, c[1], (r + 3) % 4], ['wall', c[0], Math.max(0, y - 1), c[1], r]]; }).concat([['man', 0, 3.9, 0.62, 0]]) },
  piece: { h: 0.6, zoom: 1.45, p: [['man', 0, 0, 0, 0], ['wall', 0, 0, 0, 1], ['floor', 0, 0, 0, 0], ['wall', 0, 0, 0, 2], ['win', 0, 0, 0, 3], ['wall', 0, 0, 0, 0], ['cone', 0, 1, 0, 0], ['ramp', -1, 0, 0, 1], ['wall', -1, 0, 0, 2], ['wall', 1, 0, 0, 0], ['ramp', 0, 0, 1, 2], ['man', -1, 1, 0, 0], ['wall', 1, 0, 0, 2]] },
  real: { h: 0.7, zoom: 1.05, hills: true, p: [['wall', 1, 0, 0, 3], ['ramp', 1, 0, 0, 1], ['wall', 1, 0, 0, 0], ['man', 2, 0, 0, 0], ['wall', -2, 0, 1, 1], ['wall', -2, 0, 1, 2], ['cone', -2, 0, 1, 0], ['man', -3, 0, 1, 0], ['floor', 2, 1, 0, 0]] },
};

const rot = ([x, y, z]: V, r: number): V => { for (let i = 0; i < r; i++) [x, z] = [-z, x]; return [x, y, z]; };
/** Panneaux d'un mur en grille 3×3, moins les cases éditées. */
const tiles = (skip: number[]) => Array.from({ length: 9 }, (_, i) => i).filter((i) => !skip.includes(i)).map((i): V[] => {
  const a = (i % 3) / 3 - 0.5, b = Math.floor(i / 3) / 3, u = 1 / 3;
  return [[a, b, -0.5], [a + u, b, -0.5], [a + u, b + u, -0.5], [a, b + u, -0.5]];
});
const SHAPES: Record<Kind, V[][]> = {
  wall: tiles([]), win: tiles([4]), door: tiles([1, 4]),
  floor: [[[-0.5, 0, -0.5], [0.5, 0, -0.5], [0.5, 0, 0.5], [-0.5, 0, 0.5]]],
  ramp: [0, 1, 2, 3].map((i): V[] => [[-0.5, i / 4, i / 4 - 0.5], [0.5, i / 4, i / 4 - 0.5], [0.5, (i + 1) / 4, (i + 1) / 4 - 0.5], [-0.5, (i + 1) / 4, (i + 1) / 4 - 0.5]]),
  cone: [0, 1, 2, 3].map((r): V[] => ([[-0.5, 0, -0.5], [0.5, 0, -0.5], [0, 0.5, 0]] as V[]).map((v) => rot(v, r))),
  man: [0, 1, 2, 3].flatMap((r): V[][] => [
    ([[-0.1, 0.12, -0.1], [0.1, 0.12, -0.1], [0, 0.68, 0]] as V[]).map((v) => rot(v, r)),
    ([[-0.1, 0.12, -0.1], [0.1, 0.12, -0.1], [0, 0, 0]] as V[]).map((v) => rot(v, r))]),
};

/** Structure de construction en 3D filaire qui s'assemble pièce par pièce. */
export function Scene({ set = 'hero', label }: { set?: MapId | 'hero'; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, g = cv.getContext('2d')!, { p, h, zoom, hills } = SETS[set];
    let W = 0, H = 0, raf = 0, seen = true, aim = 0, off = 0;
    const calm = still(), t0 = performance.now() - (set === 'hero' ? 0 : 1300), per = 0.16, hold = p.length * per + 9;
    const ground = (x: number, z: number) => (hills ? Math.max(0, Math.hypot(x, z) - 2.2) * (0.35 + 0.3 * Math.sin(x * 1.3 + z * 0.8)) : 0);

    const draw = (now: number) => {
      const t = (now - t0) / 1000, tt = calm ? hold - 2 : t % hold, out = Math.max(0, 1 - (hold - tt) / 0.7);
      off += (aim - off) * 0.05;
      const a = 0.62 + (calm ? 0 : t * 0.11) + off, ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(0.42), sp = Math.sin(0.42);
      const S = Math.min(W / 4.4, H / 4.3) * zoom * 5.6;
      const pr = ([x, y, z]: V): V => {
        const X = x * ca - z * sa, Z = x * sa + z * ca, Y = y * 0.78 - h * 0.78;
        const d = Z * cp - Y * sp + 6.4;
        return [W / 2 + (X * S) / d, H / 2 - ((Y * cp + Z * sp) * S) / d, d];
      };
      g.clearRect(0, 0, W, H);
      g.lineWidth = 1; g.lineJoin = 'round';
      const R = 5;
      for (let i = -R; i <= R; i++) for (const flip of [0, 1]) for (let j = -R; j < R; j++) {
        const A = flip ? [i, j] : [j, i], B = flip ? [i, j + 1] : [j + 1, i];
        const m = Math.hypot((A[0] + B[0]) / 2, (A[1] + B[1]) / 2);
        const al = 0.3 * (1 - m / R); if (al <= 0) continue;
        const u = pr([A[0] - 0.5, ground(A[0], A[1]), A[1] - 0.5]), v = pr([B[0] - 0.5, ground(B[0], B[1]), B[1] - 0.5]);
        g.strokeStyle = `rgba(255,255,255,${al})`; g.beginPath(); g.moveTo(u[0], u[1]); g.lineTo(v[0], v[1]); g.stroke();
      }
      const polys: { q: V[]; d: number; shade: number; flash: number; al: number; man: boolean }[] = [];
      p.forEach(([k, x, y, z, r], i) => {
        const age = tt - i * per; if (age < 0) return;
        const pop = Math.min(1, age / 0.22), e = 1 - (1 - pop) ** 3, flash = Math.max(0, 1 - age / 0.7), lift = k === 'man' && !calm ? Math.sin(t * 2 + i) * 0.03 + 0.05 : 0;
        for (const f of SHAPES[k]) {
          const w = f.map((v): V => { const [vx, vy, vz] = rot(v, r); return [x + vx * e, y + vy * e + lift, z + vz * e]; });
          const [A, B, C] = w, ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
          const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], len = Math.hypot(n[0], n[1], n[2]) || 1;
          const q = w.map(pr);
          polys.push({ q, d: q.reduce((s, v) => s + v[2], 0) / q.length, shade: Math.abs(n[0] * 0.75 + n[1] * 0.6 + n[2] * 0.2) / len, flash, al: 1 - out, man: k === 'man' });
        }
      });
      polys.sort((m, n) => n.d - m.d);
      for (const { q, shade, flash, al, man } of polys) {
        g.beginPath(); q.forEach((v, i) => (i ? g.lineTo(v[0], v[1]) : g.moveTo(v[0], v[1]))); g.closePath();
        const c = man ? 215 + shade * 40 : 14 + shade * 62 + flash * 170;
        g.fillStyle = `rgba(${c},${c},${c + 3},${(man ? 1 : 0.86) * al})`; g.fill();
        g.strokeStyle = `rgba(255,255,255,${(0.34 + shade * 0.4 + flash * 0.3) * al})`; g.stroke();
      }
    };
    const loop = (n: number) => { draw(n); raf = seen && !calm ? requestAnimationFrame(loop) : 0; };
    const ro = new ResizeObserver(() => {
      const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); draw(performance.now());
    });
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen && !raf && !calm) raf = requestAnimationFrame(loop); });
    const mv = (e: PointerEvent) => { aim = (e.clientX / innerWidth - 0.5) * 0.7; };
    ro.observe(cv); io.observe(cv); addEventListener('pointermove', mv, { passive: true });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener('pointermove', mv); };
  }, [set]);
  return <canvas ref={ref} className="scene" role="img" aria-label={label} />;
}

export function Particles() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (still()) return;
    const cv = ref.current!, g = cv.getContext('2d')!; let raf = 0;
    const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
    size(); addEventListener('resize', size);
    const ps = Array.from({ length: innerWidth < 700 ? 32 : 70 }, () => ({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7 }));
    const loop = () => {
      g.clearRect(0, 0, cv.width, cv.height);
      for (const p of ps) {
        p.y -= 0.0004 * p.z; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        g.fillStyle = `rgba(255,255,255,${p.z * 0.4})`; g.fillRect(p.x * cv.width, p.y * cv.height, p.z * 2, p.z * 7);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', size); };
  }, []);
  return <canvas ref={ref} className="particles" aria-hidden />;
}

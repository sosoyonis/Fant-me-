// Reprise d'une partie à chaque étape : l'image doit revenir. Usage : npm run dev, puis node tools/resume.mjs [chapitres, ex. 12]
import { createRequire } from 'node:module';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/')('playwright'); }
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERREUR', e.message); });
await p.goto((process.env.BASE ?? 'http://127.0.0.1:5173/') + '?test&q=console'); await p.waitForFunction('window.__ready', null, { timeout: 60000 });
const r = await p.evaluate(async (only) => {
  const g = __TLS, out = [], gl = g.r.getContext(), sim = async (s) => { for (let i = 0; i < s * 20; i++) { g.update(0.05); await Promise.resolve(); await Promise.resolve(); if (i % 60 === 0) await new Promise((q) => setTimeout(q, 0)); } };
  const S = { 1: ['', 'parked', 'outCar', 's_station', 's_forest'], 2: ['', 's_power', 's_settle'], 3: ['', 's_unknown', 's_ship', 's_maman'], 4: ['', 's_lamp', 's_prepare', 's_shed', 's_window', 's_home', 's_day1', 's_night2', 's_day2', 's_night3', 's_day3', 's_night4', 's_escape'], 5: ['', 's_enter', 's_generator', 's_files', 's_hunt'], 6: ['', 's_power', 's_antenna', 's_visit1'] };
  const P = { 1: [38, 0, 14, 0, 0], 2: [-61.2, 0.31, -142, 0.9, -0.1], 3: [-61.2, 0.31, -142, 0.9, -0.1], 4: [-61.2, 0.31, -142, 0.9, -0.1], 5: [-97, -3.1, -186, 1.2, -0.1], 6: [-96.4, -0.2, -193, 0, 0] };
  for (const [n, l] of Object.entries(S)) { if (!only.includes(n)) continue; const f = ['c' + n, 's_intro', 's_title' + n]; for (const k of l) { if (k) f.push(k); g.menu(); g.newGame(); const d = structuredClone(g.st.d); g.tl.cancel(); d.chapter = +n; d.pos = P[n]; for (let c = 1; c <= +n; c++) d.flags['c' + c] = true; for (const x of f) d.flags[x] = true; void g.start(d, false); await sim(4); g.pipe.snap = 4; for (let i = 0; i < 4; i++) g.render(0.03); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.r.setRenderTarget(null); g.render(0.03); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let m = 0; for (let i = 0; i < px.length; i += 4) m = Math.max(m, px[i]); out.push([n + ' ' + (k || 'début'), +g.ui.fadeV.toFixed(2), m]); } }
  return out;
}, process.argv[2] ?? '123456');
for (const [k, f, m] of r) { const ok = f < 0.05 && m > 12; if (!ok) bad++; console.log(ok ? 'ok  ' : 'NON ', k, 'voile', f, 'pixel le plus clair', m); }
console.log(bad ? `${bad} échec(s)` : 'tout passe'); await b.close(); process.exit(bad ? 1 : 0);

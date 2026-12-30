// Reprend la partie à chaque quête du menu : l'image doit revenir, avec un objectif ou une scène. Usage : npm run dev, puis node tools/points.mjs [chapitres, ex. 45]
import { createRequire } from 'node:module';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/')('playwright'); }
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERREUR', e.message); });
await p.goto((process.env.BASE ?? 'http://127.0.0.1:5173/') + '?test&q=console'); await p.waitForFunction('window.__ready', null, { timeout: 60000 });
const r = await p.evaluate(async (only) => {
  localStorage.setItem('tls.meta', JSON.stringify({ unlocked: 6, endings: [], finished: 0 }));
  const g = __TLS, out = [], gl = g.r.getContext(), $ = (q) => document.querySelector(q), pause = () => new Promise((q) => setTimeout(q, 0)); for (let i = 0; i < 200 && !Object.keys(g.saves.stock).length; i++) await new Promise((q) => setTimeout(q, 50));
  const sim = async (s, ok) => { for (let i = 0; i < s * 20; i++) { g.update(0.05); await Promise.resolve(); await Promise.resolve(); if (i % 60 === 0) await pause(); if (i > 40 && ok()) return i / 20; } return s; };
  for (const n of only) { g.menu(); $('[data-go="chapters"]').click(); $(`.ch[data-n="${n}"]`).click(); const ids = [...document.querySelectorAll('.ch[data-p]')].map((e) => e.dataset.p);
    for (const id of ids) { g.menu(); $('[data-go="chapters"]').click(); $(`.ch[data-n="${n}"]`).click(); const own = !!g.saves.at(+n, id); $(`.ch[data-p="${id}"]`).click(); const t = await sim(id === 'intro' ? 32 : 25, () => g.ui.fadeV < 0.02 && !g.cut && !!g.st.d.objective); g.pipe.snap = 4; for (let i = 0; i < 4; i++) g.render(0.03); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, px = new Uint8Array(w * h * 4); g.render(0.03); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let m = 0; for (let i = 0; i < px.length; i += 4) m = Math.max(m, px[i]);
      out.push([`${n} ${id}`, (id === 'intro' ? g.room === 'car' : own && g.ui.fadeV < 0.05) && g.st.d.chapter === +n && (id === 'intro' || !g.st.is('s_' + id)) && m > 12, `${t} s, voile ${g.ui.fadeV.toFixed(2)}, ${g.room || 'dehors'}, « ${g.st.d.objective} »`]); } }
  return out;
}, process.argv[2] ?? '123456');
for (const [k, ok, m] of r) { if (!ok) bad++; console.log(ok ? 'ok  ' : 'NON ', k, m); }
console.log(bad ? `${bad} échec(s)` : 'tout passe'); await b.close(); process.exit(bad ? 1 : 0);

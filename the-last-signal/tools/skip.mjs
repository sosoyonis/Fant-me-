// Avance rapide : la même scène, avec et sans la touche « passer ». Usage : npm run dev, puis node tools/skip.mjs
import { createRequire } from 'node:module';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/')('playwright'); }
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('ERREUR', e.message); }); p.on('console', (m) => { if (m.type() === 'error') { bad++; console.log('CONSOLE', m.text().slice(0, 200)); } });
await p.goto((process.env.BASE ?? 'http://127.0.0.1:5173/') + '?test&q=console'); await p.waitForFunction('window.__ready', null, { timeout: 60000 });
const r = await p.evaluate(async () => {
  localStorage.setItem('tls.meta', JSON.stringify({ unlocked: 6, endings: [], finished: 0 })); const g = __TLS, out = [], $ = (q) => document.querySelector(q); for (let i = 0; i < 200 && !Object.keys(g.saves.stock).length; i++) await new Promise((q) => setTimeout(q, 50));
  // Boucle à 60 images par seconde ; les choix sont faits d'office
  const play = async (hold, stop, max) => { let n = 0; const seen = new Set(); if (hold) g.input.keys.add('Enter'); else g.input.keys.delete('Enter'); while (n < max * 60 && !stop()) { if (g.mode === 'read') { $('.scr button')?.click(); } await g.frame(1 / 60); if (g.skippable) seen.add('passable'); await Promise.resolve(); await Promise.resolve(); if (++n % 240 === 0) await new Promise((q) => setTimeout(q, 0)); } g.input.keys.delete('Enter'); return [n / 60, seen.size > 0, stop()]; };
  const at = (n, id) => { g.menu(); $('[data-go="chapters"]').click(); $(`.ch[data-n="${n}"]`).click(); $(`.ch[data-p="${id}"]`).click(); };
  g.newGame(); let t = await play(true, () => !g.cut && g.st.is('parked'), 120); out.push(['trajet en voiture', t, g.st.d.objective]);
  at(4, 'day1'); t = await play(true, () => !g.cut && !!g.st.d.objective, 20); out.push(['réveil du vendredi', t, g.st.d.objective]);
  at(4, 'night2'); t = await play(true, () => g.st.is('winDone'), 30); out.push(['fenêtre (il faut y aller à pied)', [t[0], t[1], !t[2]], 'pas passée toute seule']);
  at(4, 'chase'); t = await play(true, () => g.player.rush, 20); const f0 = g.skippable; out.push(['début de poursuite', t, f0 ? 'PASSABLE' : 'poursuite non passable']); if (f0) out.push(['poursuite', [0, 0, false], '']);
  return out;
});
for (const [k, [s, sk, ok], m] of r) { if (!ok || !sk) bad++; console.log(ok && sk ? 'ok  ' : 'NON ', k, s.toFixed(1) + ' s réelles', m); }
console.log(bad ? `${bad} échec(s)` : 'tout passe'); await b.close(); process.exit(bad ? 1 : 0);

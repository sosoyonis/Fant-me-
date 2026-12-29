import { LOGS, chaseAt, chaseNear } from './world/terrain';
import { Game } from './core/game';
import { XBOX } from './core/platform';
/** Point d'entrée : vérifie WebGL 2, charge le monde, lance la boucle. `?test` expose les commandes de test. */
const canvas = document.getElementById('view') as HTMLCanvasElement, root = document.getElementById('ui') as HTMLElement; const q = new URLSearchParams(location.search), test = q.has('test');
/** Sans stockage du navigateur, la partie survit au moins à un rechargement grâce au nom de la fenêtre. */
const memory = (): Storage => { let m = new Map<string, string>(); try { if (window.name.startsWith('tls:')) m = new Map(JSON.parse(window.name.slice(4)) as [string, string][]); } catch { /* vide */ } const keep = () => { try { window.name = 'tls:' + JSON.stringify([...m]); } catch { /* trop volumineux */ } }; return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => { m.set(k, String(v)); keep(); }, removeItem: (k) => { m.delete(k); keep(); }, clear: () => { m.clear(); keep(); }, key: () => null, get length() { return m.size; } }; };
let store: Storage; try { store = localStorage; store.setItem('tls.probe', '1'); store.removeItem('tls.probe'); } catch { store = memory(); }
if (q.has('q')) { try { store.setItem('tls.settings', JSON.stringify({ ...JSON.parse(store.getItem('tls.settings') ?? '{}'), quality: q.get('q') })); } catch { /* réglage ignoré */ } }
async function boot() {
  // Dans un cadre, la manette n'arrive que si le jeu a la main
  addEventListener('pointerdown', () => { if (!document.hasFocus()) window.focus(); });
  if (XBOX) document.documentElement.classList.add('xbox');
  const g = new Game(canvas, root, store); g.headless = test; if (test) (window as unknown as { __TLS: Game }).__TLS = g; if (test) (window as unknown as { __chase: object }).__chase = { near: chaseNear, at: chaseAt, logs: LOGS }; await g.load(); if (test) { (window as unknown as { __ready: boolean }).__ready = true; if (!q.has('loop')) return; }
  let last = performance.now(); const loop = (t: number) => { if (g.crashed) return; requestAnimationFrame(loop); if (g.half && g.mode === 'play' && t - last < 25) return; const ms = t - last; last = t; const dt = Math.min(ms / 1000, 0.05); g.poll(dt); void g.frame(dt).then(() => { if (g.mode === 'pause' && Math.floor(t / 200) === Math.floor((t - ms) / 200)) return; g.render(dt); g.adapt(ms); }); }; requestAnimationFrame(loop);
}
const gl = document.createElement('canvas').getContext('webgl2');
if (!gl) { root.innerHTML = '<div class="scr load"><p>Ce jeu a besoin de WebGL 2. Fermez complètement le navigateur, puis rouvrez-le. Sinon, mettez-le à jour ou activez l’accélération matérielle.</p></div>'; } else { gl.getExtension('WEBGL_lose_context')?.loseContext(); boot().catch((e: unknown) => { console.error(e); const d = document.createElement('p'); d.style.cssText = 'position:absolute;left:8vw;bottom:8vh;max-width:40em'; d.textContent = `Le chargement a échoué : ${e instanceof Error ? e.message : String(e)}. Rechargez la page, ou essayez la qualité « Faible » en ajoutant ?q=low à l’adresse.`; root.append(d); }); }

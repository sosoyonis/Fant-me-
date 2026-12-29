/** Plein écran : automatique quand on lance ou reprend la partie, sinon bouton du menu ou touche M. */
type Old = { webkitRequestFullscreen?: () => void; webkitFullscreenElement?: Element | null; webkitExitFullscreen?: () => void };
const none = {} as Document & Old & HTMLElement, has = typeof document !== 'undefined', root: HTMLElement & Old = has ? document.documentElement : none, doc: Document & Old = has ? document : none; // absent dans les tests
export const isFull = () => !!(doc.fullscreenElement ?? doc.webkitFullscreenElement);
/** Rend faux si le navigateur refuse (il n'accepte qu'après un vrai clic ou une touche). */
export async function goFull(): Promise<boolean> {
  if (isFull()) return true; try { if (root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' }); else if (root.webkitRequestFullscreen) root.webkitRequestFullscreen(); else return false; return true; } catch { return false; }
}
const leave = () => { try { if (doc.exitFullscreen) void doc.exitFullscreen().catch(() => {}); else doc.webkitExitFullscreen?.(); } catch { /* déjà sorti */ } };
export function watchFull(auto: () => boolean) {
  const label = () => document.querySelectorAll('[data-full]').forEach((b) => { b.textContent = isFull() ? 'Quitter le plein écran' : 'Plein écran'; });
  const toggle = async () => { if (isFull()) { leave(); return; } if (!(await goFull())) document.querySelectorAll('[data-full]').forEach((b) => { b.textContent = 'Plein écran refusé : essayez la touche F11'; }); };
  addEventListener('click', (e) => { const t = e.target instanceof Element ? e.target : null; if (!t || !e.isTrusted) return; if (t.closest('[data-full]')) void toggle(); else if (auto() && t.closest('[data-go="cont"],[data-go="new"],[data-go="resume"],[data-p]')) void goFull(); }, true);
  addEventListener('keydown', (e) => { if (e.code === 'KeyM' && !e.repeat && !(e.target instanceof HTMLInputElement)) void toggle(); });
  for (const n of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(n, label);
}

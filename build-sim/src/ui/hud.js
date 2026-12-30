// HUD compétitif : DOM léger, mis à jour uniquement quand une valeur change.
import * as THREE from 'three';
import { cfg, onConfig } from '../core/config.js';
const $ = s => document.querySelector(s), PN = { wall: 'Mur', floor: 'Sol', stair: 'Escalier', cone: 'Cône' }, MN = { wood: 'Bois', brick: 'Brique', metal: 'Métal' };
const ICON = { wall: '<path d="M4 5h16v14H4zM4 12h16M12 5v7M8 12v7M16 12v7"/>', floor: '<path d="M2 15l10-5 10 5-10 5z"/>', stair: '<path d="M3 20h18V5h-4v4h-4v4H9v4H3z"/>', cone: '<path d="M12 5L2 18h20zM12 5l3 13"/>' };

export class Hud {
  constructor(input) {
    this.input = input; this.cache = {}; this.dmg = []; this.v = new THREE.Vector3(); this.lat = 0; this.root = $('#hud');
    this.slots = Object.fromEntries(Object.keys(PN).map(p => { const e = document.createElement('div'); e.className = 'slot'; e.innerHTML = `<b></b><svg viewBox="0 0 24 24">${ICON[p]}</svg><span>${PN[p]}</span>`; $('#pieces').append(e); return [p, e]; }));
    this.wslots = ['Pompe', 'AR'].map(n => { const e = document.createElement('div'); e.className = 'slot'; e.innerHTML = `<b></b><em></em><span>${n}</span>`; $('#weapons').append(e); return e; });
    onConfig(() => this.apply()); input.onLayout = () => this.apply();
  }
  set(sel, v) { if (this.cache[sel] !== v) { this.cache[sel] = v; $(sel).textContent = v; } }
  cls(el, c, on, key) { if (this.cache[key] !== on) { this.cache[key] = on; el.classList.toggle(c, on); } }
  key(id) { const b = cfg.binds[id]; return this.input.lastDevice === 'pad' ? (b[2] ? this.input.name(b[2]) : '') : this.input.name(b[0] || b[1]); }
  apply() {
    for (const [k, s] of [['hudFps', '#fps'], ['hudLatency', '#lat'], ['hudCrosshair', '#cross'], ['hudWeapon', '#weapons'], ['hudPiece', '#pieces'], ['hudBuild', '#mBuild'], ['hudEdit', '#mEdit'], ['hudStats', '#stats'], ['hudHints', '#hints']]) $(s).hidden = !cfg[k];
    for (const p in this.slots) this.slots[p].firstChild.textContent = this.key(p);
    this.wslots.forEach((e, i) => e.firstChild.textContent = this.key('weapon' + (i + 1)));
    const h = $('#hints'); h.replaceChildren(); this.device = this.input.lastDevice;
    for (const [id, t] of [['edit', 'éditer'], ['quickReset', 'reset edit'], ['material', 'matériau'], ['resetBuilds', 'tout effacer'], ['nextZone', 'zone suivante']]) if (this.key(id)) { const k = document.createElement('kbd'); k.textContent = this.key(id); h.append(k, t); }
    this.crossKey = '';
  }
  crosshair(gap, shotgun) {
    const key = `${gap.toFixed(1)}${shotgun}`; if (key === this.crossKey) return; this.crossKey = key;
    const s = cfg.chSize, t = cfg.chThick, c = cfg.chColor, o = cfg.chOutline ? `stroke="${c === '#ffffff' ? '#000' : '#fff'}" stroke-width="1" paint-order="stroke"` : '', r = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" ${o}/>`;
    let g = cfg.chDot ? r(-t / 2, -t / 2, t, t) : '';
    if (shotgun) for (const a of [45, 135, 225, 315]) { const q = a * Math.PI / 180, p = d => `${(Math.cos(q - d) * gap).toFixed(1)} ${(Math.sin(q - d) * gap).toFixed(1)}`; const d = `M${p(.45)}A${gap} ${gap} 0 0 1 ${p(-.45)}`; g += (cfg.chOutline ? `<path d="${d}" fill="none" stroke="#fff" stroke-width="${t + 2}" opacity=".8"/>` : '') + `<path d="${d}" fill="none" stroke="${c}" stroke-width="${t}"/>`; }
    else g += r(gap, -t / 2, s, t) + r(-gap - s, -t / 2, s, t) + r(-t / 2, gap, t, s) + r(-t / 2, -gap - s, t, s);
    $('#cross').innerHTML = g;
  }
  damage(n, head, pos) {
    if (!cfg.hudDamage) return; const e = document.createElement('div'); e.className = 'dmg' + (head ? ' head' : ''); e.textContent = n; this.root.append(e);
    this.dmg.push({ e, pos, t: 0 }); const x = $('#hitm'); x.classList.remove('on'); x.getBoundingClientRect(); x.classList.toggle('head', head); x.classList.add('on');
  }
  update(dt, s) { // 5 Hz pour les textes chiffrés
    if (this.device !== this.input.lastDevice) this.apply();
    this.cls($('#mBuild'), 'on', s.build, 'b'); this.cls($('#mEdit'), 'on', s.edit, 'e'); this.set('#mBuild', s.build ? 'BUILD ON' : 'BUILD OFF'); this.set('#mEdit', s.edit ? 'EDIT ON' : 'EDIT OFF');
    for (const p in this.slots) this.cls(this.slots[p], 'on', s.build && s.piece === p, 's' + p);
    this.wslots.forEach((e, i) => { this.cls(e, 'on', !s.build && !s.edit && s.weapon === i, 'w' + i); const a = s.reloading && s.weapon === i ? '···' : `${s.ammo[i]}`; if (this.cache['a' + i] !== a) { this.cache['a' + i] = a; e.children[1].textContent = a; } });
    this.set('#mat', MN[s.mat]); this.crosshair(s.gap, s.shotgun);
    for (const d of this.dmg) { d.t += dt; this.v.copy(d.pos).project(s.camera); d.e.style.transform = `translate(-50%,-50%) translate(${(this.v.x + 1) / 2 * innerWidth}px,${(1 - this.v.y) / 2 * innerHeight - d.t * 60}px)`; d.e.style.opacity = this.v.z < 1 ? 1 - d.t / .8 : 0; if (d.t > .8) d.e.remove(); }
    this.dmg = this.dmg.filter(d => d.t <= .8);
    this.tick = (this.tick || 0) - dt; if (this.tick > 0) return; this.tick = .2;
    this.set('#fps b', s.fps); this.set('#lat b', s.latency.toFixed(1)); this.set('#zone', s.zone);
    const f = x => x === undefined ? '–' : x.toFixed(2) + ' s', t = s.trainer, c = t.climb;
    this.set('#stats', [`Double  ${f(t.last.double)}   record ${f(t.best.double)}`, `Triple  ${f(t.last.triple)}   record ${f(t.best.triple)}`, `Quad    ${f(t.last.quad)}   record ${f(t.best.quad)}`,
      `Étage   ${c.level || 0} en ${(c.time || 0).toFixed(1)} s`, `Builds  ${s.placed}   edits ${t.editCount}`, s.shots ? `Tir     ${Math.round(s.hits / s.shots * 100)} %   élim. ${s.kills}` : 'Tir     –'].join('\n'));
  }
}

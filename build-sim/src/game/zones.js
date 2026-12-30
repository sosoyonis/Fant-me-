// Zones de la carte d'entraînement et suivi des enchaînements (triples, quads, 90s).
import * as THREE from 'three';
import { T, H, FLOOR, WALL_Z, WALL_X, CENTER } from '../build/shapes.js';
import { cfg } from '../core/config.js';

export const ZONES = [
  { id: 'freebuild', name: 'Freebuild', desc: 'Espace vide illimité pour construire librement.', at: [0, 0] },
  { id: 'triple', name: 'Triple edits', desc: 'Couloirs de 3 murs à enchaîner, et une boîte sol + mur + cône. Reset automatique.', at: [40, 0] },
  { id: 'quad', name: 'Quad edits', desc: 'Couloirs de 4 edits, en ligne droite et en zigzag. Reset automatique.', at: [80, 0] },
  { id: 'retake', name: 'Retakes', desc: 'Tours adverses à reprendre : monte plus haut que le mannequin.', at: [120, 0] },
  { id: 'nineties', name: '90s', desc: 'Monte le plus vite possible : étages et chrono en direct.', at: [0, 40] },
  { id: 'shotgun', name: 'Shotgun aim', desc: 'Cibles proches qui réapparaissent ailleurs après chaque élimination.', at: [40, 40] },
  { id: 'tracking', name: 'Tracking AR', desc: 'Cibles mobiles à moyenne distance, avec changements de direction.', at: [80, 40] },
  { id: 'boxfight', name: 'Box fights', desc: 'Ta boîte contre des boîtes adverses fixes : casse, prends le mur, édite, tire.', at: [120, 40] },
];

export class Trainer {
  constructor(scene, { grid, player, targets, weapons, builder }) {
    Object.assign(this, { scene, grid, player, targets, weapons, builder });
    this.zone = ZONES[0]; this.stations = []; this.edits = []; this.best = this.load(); this.last = {}; this.climb = { level: 0, t0: 0, time: 0 }; this.editCount = 0;
    for (const z of ZONES) this.label(z);
  }
  load() { try { return JSON.parse(localStorage.getItem('bms.best')) || {}; } catch { return {}; } }
  record(k, v) { this.last[k] = v; if (!(this.best[k] <= v)) { this.best[k] = v; try { localStorage.setItem('bms.best', JSON.stringify(this.best)); } catch { /* stockage indisponible */ } } }
  label(z) {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const g = c.getContext('2d');
    g.fillStyle = '#aeb6c0'; g.font = '700 150px "Segoe UI", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(z.name.toUpperCase(), 512, 128, 1000);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.5), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set((z.at[0] + .5) * T, .012, (z.at[1] + 1.6) * T); this.scene.add(m);
  }
  put(type, slot, i, j, k, o = {}) {
    const [bi, bk] = this.zone.at;
    return this.grid.place({ type, slot, i: bi + i, j, k: bk + k, state: o.state || { mask: 0 }, mat: o.mat || 'wood', owner: o.owner || 'player', force: true });
  }
  /** Couloir fermé suivant une suite de cases ; les murs traversés forment une station d'edit. */
  corridor(path, mat, entry = true) {
    const has = (i, k) => path.some(p => p[0] === i && p[1] === k), gates = [];
    const [ei, ek] = path[path.length - 1], [pi, pk] = path[path.length - 2] || [ei, ek + 1], ox = ei + (ei - pi), ok = ek + (ek - pk); // sortie ouverte
    path.forEach(([i, k], n) => {
      this.put('floor', FLOOR, i, 0, k, { mat }); this.put('floor', FLOOR, i, 1, k, { mat });
      for (const [di, dk, slot, wi, wk] of [[-1, 0, WALL_X, i, k], [1, 0, WALL_X, i + 1, k], [0, -1, WALL_Z, i, k], [0, 1, WALL_Z, i, k + 1]]) {
        const a = i + di, b = k + dk, m = path.findIndex(p => p[0] === a && p[1] === b);
        if (n === path.length - 1 && a === ox && b === ok) continue;
        const gate = Math.abs(m - n) === 1 && m >= 0 || (entry && n === 0 && di === 0 && dk === 1); if (m >= 0 && !gate) continue;
        const w = this.put('wall', slot, wi, 0, wk, { mat: gate ? 'wood' : mat }); if (w && gate) gates.push(w);
      }
    });
    this.stations.push({ gates, done: 0 }); return has;
  }
  box(i, k, o, { j = 0, cone = true, floor = true } = {}) {
    if (floor) this.put('floor', FLOOR, i, j, k, o);
    this.put('wall', WALL_X, i, j, k, o); this.put('wall', WALL_X, i + 1, j, k, o); this.put('wall', WALL_Z, i, j, k, o); this.put('wall', WALL_Z, i, j, k + 1, o);
    if (cone) this.put('cone', CENTER, i, j + 1, k, o);
  }
  build() {
    const [bi, bk] = this.zone.at, X = i => (bi + i + .5) * T, Z = k => (bk + k + .5) * T, foe = { owner: 'enemy', mat: 'brick' };
    this.stations = [];
    switch (this.zone.id) {
      case 'triple':
        this.corridor([[0, -2], [0, -3], [0, -4]], 'brick'); this.corridor([[3, -2], [3, -3], [4, -3]], 'metal');
        this.box(-3, -2, { mat: 'wood' }, { cone: false }); { // boîte verticale : mur, plafond, puis cône
          this.box(-3, -2, { mat: 'wood' }, { j: 1 });
          const g = this.grid, a = g.get(WALL_Z, bi - 3, 0, bk - 1), b = g.get(FLOOR, bi - 3, 1, bk - 2), c = g.get(CENTER, bi - 3, 2, bk - 2);
          this.put('stair', CENTER, -3, 0, -2, { state: { rot: 3 }, mat: 'wood' }); this.stations.push({ gates: [a, b, c], done: 0 });
        } break;
      case 'quad':
        this.corridor([[0, -2], [0, -3], [0, -4], [0, -5]], 'brick'); this.corridor([[3, -2], [3, -3], [4, -3], [4, -4]], 'metal'); this.corridor([[-3, -2], [-4, -2], [-4, -3], [-3, -3]], 'wood'); break;
      case 'retake':
        for (const [i, k, n] of [[0, -5, 3], [5, -7, 4], [-5, -7, 2]]) {
          for (let j = 0; j < n; j++) this.box(i, k, foe, { j, cone: false });
          this.put('floor', FLOOR, i, n, k, foe); this.put('stair', CENTER, i, n, k, { ...foe, state: { rot: 1 } });
          this.put('wall', WALL_Z, i, n, k + 1, foe); this.targets.add({ x: X(i), y: n * H + 1.92, z: Z(k) });
        } break;
      case 'shotgun':
        for (const [i, k, r] of [[0, -1, 1.8], [-1, -2, 2], [1, -2, 2], [-2, -1, 1.5], [2, -1, 1.5]]) this.targets.add({ x: X(i), z: Z(k), type: 'pop', range: r });
        this.put('wall', WALL_Z, 3, 0, -1, { ...foe, state: { mask: 1 << 4 } }); this.targets.add({ x: X(3), z: Z(-2) });
        this.put('wall', WALL_Z, -3, 0, -1, { ...foe, state: { mask: 0b110110110 } }); this.targets.add({ x: X(-3), z: Z(-2), type: 'strafe', range: 1.8, speed: 2.5 }); break;
      case 'tracking':
        this.targets.add({ x: X(0), z: Z(-3), type: 'strafe', range: 7, speed: 5.5 }); this.targets.add({ x: X(-3), z: Z(-5), type: 'strafe', range: 9, speed: 5.5, jump: true });
        this.targets.add({ x: X(3), z: Z(-7), type: 'strafe', range: 10, speed: 7.7, jump: true }); this.targets.add({ x: X(0), z: Z(-10), type: 'strafe', range: 14, speed: 7.7 }); break;
      case 'boxfight':
        this.box(0, 0, { mat: 'wood' });
        for (const [i, k] of [[0, -2], [2, -1], [-2, -1], [3, -4], [-3, -4]]) { this.box(i, k, foe); this.targets.add({ x: X(i), y: .1, z: Z(k) }); }
        this.put('wall', WALL_Z, 0, 0, -4, { ...foe, state: { mask: 0b111000000 } }); this.put('stair', CENTER, 0, 0, -5, { ...foe, state: { rot: 1 } }); break;
    }
  }
  spawn() { const [i, k] = this.zone.at; this.player.teleport((i + .5) * T, 0, (k + (this.zone.id === 'boxfight' ? .6 : .5)) * T, 0); this.player.pos.y = this.zone.id === 'boxfight' ? .1 : 0; }
  /** Réinitialisation instantanée de toutes les constructions. */
  reset() { this.builder.cancel(); this.grid.clear(); this.targets.clear(); this.weapons.clearMarks(); this.edits = []; this.climb.level = 0; this.climb.t0 = 0; this.build(); }
  go(id) { this.zone = ZONES.find(z => z.id === id) || ZONES[0]; this.reset(); this.spawn(); }
  next() { this.go(ZONES[(ZONES.indexOf(this.zone) + 1) % ZONES.length].id); }

  onEdit(p, t0, edited) {
    if (!edited) return; this.editCount++;
    const now = performance.now(); this.edits.push({ p, t0, t: now }); if (this.edits.length > 8) this.edits.shift();
    for (const [n, k] of [[2, 'double'], [3, 'triple'], [4, 'quad']]) {
      const s = this.edits.slice(-n); if (s.length === n && new Set(s.map(e => e.p)).size === n && s.every((e, i) => !i || e.t0 - s[i - 1].t < 2500)) this.record(k, (now - s[0].t0) / 1000);
    }
  }
  update(now) {
    if (cfg.autoResetEdits) for (const s of this.stations) { // boucle infinie : la station se referme toute seule
      const all = s.gates.length && s.gates.every(p => !p.dead && this.grid.isEdited(p));
      if (!all) { s.done = 0; continue; } if (!s.done) s.done = now;
      if (now - s.done < cfg.autoResetDelay) continue;
      const P = this.player.pos; if (s.gates.some(p => Math.hypot((p.i + (p.slot === WALL_X ? 0 : .5)) * T - P.x, (p.k + (p.slot === WALL_Z ? 0 : .5)) * T - P.z) < 1.1)) continue; // jamais sur le joueur
      for (const p of s.gates) this.grid.setState(p, p.base); s.done = 0;
    }
    const c = this.climb, y = this.player.pos.y, lvl = Math.floor((y + .3) / H);
    if (y < .15 && this.player.grounded) { c.t0 = 0; c.live = 0; } else if (!c.t0) { c.t0 = now; c.level = 0; c.time = 0; }
    if (c.t0) { c.live = lvl; if (lvl > c.level) { c.level = lvl; c.time = now - c.t0; } }
  }
}

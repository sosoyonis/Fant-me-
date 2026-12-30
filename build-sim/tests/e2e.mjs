// Tests de bout en bout dans un vrai Chromium : vraies touches, vraie souris, vraie build.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const require = createRequire(import.meta.url);
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const shots = process.env.SHOTS, browser = await pw.chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
page.on('pageerror', e => errors.push(e.message)); page.on('console', m => m.type() === 'error' && errors.push(m.text()));
const url = pathToFileURL(path.resolve('dist/index.html')).href; await page.goto(url); await page.waitForSelector('body.ready');
// Usage : node tests/e2e.mjs [build|edit|chain|config] ; sans argument, tout est lancé
const only = process.argv[2], part = n => !only || only === n;
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${x}`); };
const ev = (f, a) => page.evaluate(f, a), kb = page.keyboard, M = page.mouse, wait = ms => page.waitForTimeout(ms);
// Playwright n'a pas les boutons latéraux : on envoie les mêmes événements que le navigateur
const K = { down: c => kb.down(c), up: c => kb.up(c), press: c => c.startsWith('Mouse') ? ev(b => { for (const t of ['mousedown', 'mouseup']) dispatchEvent(new MouseEvent(t, { button: b, cancelable: true })); }, +c.slice(5)) : kb.press(c) };
const shot = async n => shots && page.screenshot({ path: `${shots}/${n}.png` });
await shot('menu');
await page.click('#bigplay'); await wait(500);
ok('souris verrouillée et partie lancée', await ev(() => __game.playing && !!document.pointerLockElement));
await ev(() => { __game.test = true; __game.setCfg('resScale', 40); });
const face = (yaw, pitch = 0) => ev(([y, p]) => { __game.player.yaw = y; __game.player.pitch = p; }, [yaw, pitch]);
const count = () => ev(() => __game.grid.pieces.size), go = z => ev(z => __game.trainer.go(z), z), P = Math.PI;
/** Vise un point du monde. */
const aim = (x, y, z) => ev(([x, y, z]) => { const p = __game.player, e = p.eye(), dx = x - e.x, dy = y - e.y, dz = z - e.z; p.yaw = Math.atan2(-dx, -dz); p.pitch = Math.atan2(dy, Math.hypot(dx, dz)); __game.builder.sample(); }, [x, y, z]);

// --- Build
if (part('build')) {
for (const [k, type] of [['Mouse4', 'wall'], ['CapsLock', 'floor'], ['Mouse3', 'stair'], ['KeyQ', 'cone']]) {
  await go('freebuild'); await face(0, 0); await K.press(k); await M.down(); await M.up();
  ok(`poser ${type}`, await ev(t => [...__game.grid.pieces.values()].some(p => p.type === t), type));
}
await go('freebuild'); await K.press('Mouse4'); await M.down(); for (const y of [0, P / 2, P, -P / 2]) { await face(y); await wait(120); } await M.up();
ok('4 murs en tournant (turbo)', await count() === 4, await count());
await K.press('CapsLock'); await face(0, -1.2); await M.down(); await M.up(); await K.press('KeyQ'); await face(0, .9); await M.down(); await M.up();
ok('full box (4 murs + sol + cône au-dessus)', await ev(() => __game.grid.pieces.size === 6 && [...__game.grid.pieces.values()].some(p => p.type === 'cone' && p.j === 1)), await count());
await face(0); await K.down('KeyW'); await wait(700); await K.up('KeyW');
ok('collision avec le mur', await ev(() => __game.player.pos.z > .4), await ev(() => __game.player.pos.z.toFixed(2)));

// --- Ramp rush en courant
await go('freebuild'); await face(0, .1); await K.press('Mouse3'); await K.down('KeyW'); await M.down(); await wait(4500); await M.up(); await K.up('KeyW');
const rush = await ev(() => ({ n: __game.grid.pieces.size, y: __game.player.pos.y, j: Math.max(...[...__game.grid.pieces.values()].map(p => p.j)) }));
ok('ramp rush : construire en se déplaçant', rush.j >= 3 && rush.y > 8, JSON.stringify(rush)); await shot('rush');

// --- 90s, simulés à pas fixe pour ne pas dépendre de la vitesse de la machine de test
const nin = await ev(() => {
  const { player: p, builder: b, grid } = __game; __game.trainer.go('freebuild'); let yaw = 0; const put = (k, y, pitch = 0) => { p.yaw = y; p.pitch = pitch; b.select(k); return !!b.tryPlace(); };
  const log = []; put('stair', yaw); let prev = 0;
  for (let n = 0; n < 5; n++) {
    let k = 0; p.yaw = yaw; p.input.z = 1; const lvl = n + 1;
    while (p.pos.y < lvl * 3.84 - .75 && k++ < 400) p.step(1 / 120);
    p.input.jump = true; p.step(1 / 120); p.input.jump = false; p.input.z = 0;
    const w1 = put('wall', yaw), left = yaw + Math.PI / 2, w2 = put('wall', left);
    p.vel.x = p.vel.z = 0; let f = false, r = false; for (k = 0; k < 90 && !r; k++) { p.step(1 / 120); f = put('floor', left, -.9) || f; r = put('stair', left); }
    log.push([p.pos.y.toFixed(1) + ':', w1, w2, f, r].map(v => typeof v === 'boolean' ? +v : v).join('')); yaw = left; for (k = 0; k < 40; k++) p.step(1 / 120);
  }
  b.active = false; p.input.z = 0; return { log, y: p.pos.y, n: grid.pieces.size };
});
ok('90s : 5 tours enchaînés', nin.y > 3.84 * 4 && nin.log.every(l => l.endsWith('1111')), JSON.stringify(nin)); await wait(200); await shot('nineties');

}
// --- Edits : formes, drag rapide, reset
if (part('edit')) {
await go('freebuild'); await face(0); await K.press('Mouse4'); await M.down(); await M.up(); await wait(60);
await K.press('KeyF'); await K.press('KeyF'); ok('F ouvre puis referme l\'edit', await ev(() => !__game.builder.edit));
await K.press('KeyF'); ok("entrée en edit sans délai", await ev(() => !!__game.builder.edit)); await wait(150); await shot('edit');
await aim(2.56, 1.92, 0); await M.down(); await aim(2.56, .64, 0); await wait(120); await M.up();
ok('porte (2 cases) validée au relâchement', await ev(() => !__game.builder.edit && [...__game.grid.pieces.values()][0].state.mask === 18)); await wait(150); await shot('door');
await K.down('KeyW'); await wait(900); await K.up('KeyW'); ok('on traverse la porte éditée', await ev(() => __game.player.pos.z < -.5));
await ev(() => { __game.player.pos.z = 2.56; }); await face(0); await M.wheel(0, 120); await wait(60);
ok('reset instantané', await ev(() => [...__game.grid.pieces.values()][0].state.mask === 0));
const drag = await ev(() => { const { builder: b, player: p } = __game; b.startEdit(); p.yaw = .45; p.pitch = .3; b.press(); return !!b.edit; });
await ev(() => dispatchEvent(new PointerEvent('pointermove', { movementX: 236, movementY: 0 }))); await ev(() => __game.builder.release());
ok('drag ultra rapide : aucune case sautée', drag && await ev(() => [...__game.grid.pieces.values()][0].state.mask === 56), await ev(() => [...__game.grid.pieces.values()][0].state.mask));
await go('freebuild'); await K.press('Mouse3'); await face(0); await M.down(); await M.up(); await wait(50);
const st = await ev(() => { const { grid, builder: b, player: p } = __game, s = [...grid.pieces.values()][0], out = []; for (const path of [[6, 3, 0, 1, 2], [6, 3, 0, 1, 2, 5, 8], [3, 4], [0, 3, 6], [0, 4]]) { p.pitch = .2; b.startEdit(); if (!b.edit) { out.push('x'); continue; } b.edit.path = path; b.edit.dirty = true; const r = b.confirm(); out.push(r ? s.shape.key : 'refusé'); if (!r) b.cancel(); } return out.join(' '); });
ok('edits escalier : L, U, rotation, demi, invalide', /^sL\S+ sU\S+ s0 s10 refusé$/.test(st), st);
const fl = await ev(() => { const { grid, builder: b, player: p } = __game; const r = []; for (const [k, pitch] of [['floor', -.9], ['cone', -.2]]) { __game.trainer.go('freebuild'); p.yaw = 0; p.pitch = pitch; b.select(k); const q = b.tryPlace(); p.pitch = k === 'floor' ? -.9 : -.2; b.startEdit(); if (!b.edit) { r.push('x'); continue; } b.edit.mask = 3; b.edit.dirty = true; b.confirm(); r.push(q.shape.key); b.quickReset(); r.push(q.shape.key); } return r.join(' '); });
ok('edits sol et cône + reset', fl === 'floor0:3 floor0:0 cone3:3 cone3:0', fl);

}
// --- Triple / quad : vraies touches, en traversant le couloir
if (part('chain')) {
for (const [zone, n, bi] of [['triple', 3, 40], ['quad', 4, 80]]) {
  await go(zone); await ev(() => { __game.player.pos.z = -3.6; }); await wait(60); const X = (bi + .5) * 5.12;
  for (let g = 0; g < n; g++) {
    const z = -(g + 1) * 5.12; await aim(X, 1.92, z); await K.press('KeyF'); await M.down(); await aim(X, .64, z); await wait(50); await M.up();
    if (g < n - 1) { await face(0); await K.down('KeyW'); await page.waitForFunction(z => __game.player.pos.z < z, z - 1.4, { timeout: 8000 }).catch(() => {}); await K.up('KeyW'); }
  }
  ok(`${zone} edit en couloir`, await ev(k => __game.trainer.last[k] > 0, zone), JSON.stringify(await ev(() => __game.trainer.last)));
  await shot(zone); await ev(() => { __game.player.pos.z = 5; }); await wait(1500);
  ok(`${zone} : station refermée toute seule`, await ev(() => __game.trainer.stations[0].gates.every(p => !__game.grid.isEdited(p))));
}

// --- Build -> edit -> pompe
await go('shotgun'); await ev(() => { __game.player.pos.z += 0; }); await K.press('Digit1');
const tgt = () => ev(() => { const t = __game.targets.list[0], p = t.mesh.position; return [p.x, p.y + 1.1, p.z]; });
await K.press('Mouse4'); await face(0); await M.down(); await M.up(); const wz = await ev(() => { const w = [...__game.grid.pieces.values()].at(-1); return [(w.i + .5) * 5.12, w.k * 5.12]; });
await aim(wz[0], 1.92, wz[1]); await K.press('KeyF'); await M.down(); await wait(60); await M.up(); const before = await ev(() => __game.weapons.shots); await aim(...await tgt()); await M.down(); await M.up();
ok('build → edit → tir pompe sans délai', await ev(b => __game.weapons.shots === b + 1 && !__game.builder.active, before)); await shot('shot');
await go('shotgun'); await wait(1000); const hp0 = await ev(() => __game.targets.list[0].hp); await aim(...await tgt()); await M.down(); await M.up(); ok('dégâts pompe', await ev(h => __game.targets.list[0].hp < h || __game.targets.list[0].down, hp0));
await K.press('KeyR'); await wait(1000); ok('rechargement', await ev(() => __game.weapons.ammo[0]) >= 3, await ev(() => __game.weapons.ammo[0]));
await K.press('Digit2'); const a0 = await ev(() => __game.weapons.ammo[1]); await M.down(); await wait(1200); await M.up(); const a1 = await ev(() => __game.weapons.ammo[1]); ok('AR automatique', a0 - a1 >= 5, a0 - a1);
await go('boxfight'); await wait(200); await shot('boxfight');
const taken = await ev(() => { const { grid } = __game, w = [...grid.pieces.values()].find(p => p.owner === 'enemy'); const n = grid.pieces.size; grid.destroy(w); return n - grid.pieces.size; }); ok('destruction', taken >= 1);

}
// --- Sensibilité réellement appliquée
if (part('config')) {
ok('sensibilités par défaut', await ev(() => { const c = __game.cfg; return [c.mouseX, c.mouseY, c.mouseAds, c.mouseBuild, c.mouseEdit].join() === '32,17,70.6,105,130'; }));
const turn = (cfg = {}, mode = '') => ev(([c, m]) => { const g = __game; Object.assign(g.cfg, { mouseX: 10, mouseY: 10, mouseAds: 50, mouseBuild: 100, mouseEdit: 100, mouseBuildMult: 1, mouseEditMult: 1, mouseAdsX: 1 }, c); g.builder.cancel(); g.builder.active = m === 'build'; if (m === 'ads') g.input.active.add('ads'); if (m === 'edit') { g.trainer.go('freebuild'); g.player.yaw = g.player.pitch = 0; g.builder.select('wall'); g.builder.tryPlace(); g.builder.startEdit(); } g.player.yaw = 0; dispatchEvent(new PointerEvent('pointermove', { movementX: -100, movementY: 0 })); const y = g.player.yaw * 180 / Math.PI; g.input.active.delete('ads'); g.builder.cancel(); g.builder.active = false; return +y.toFixed(3); }, [cfg, mode]);
ok('souris 10 % = 5,555° / 100 counts', await turn() === 5.555, await turn()); ok('souris x2', await turn({ mouseX: 20 }) === 11.11);
ok('visée 50 %', await turn({}, 'ads') - 2.7775 < .001); ok('ADS horizontal', await turn({ mouseAdsX: 2 }, 'ads') === 5.555); ok('construction 200 %', await turn({ mouseBuild: 200 }, 'build') === 11.11); ok('multiplicateur edit', await turn({ mouseEditMult: .5 }, 'edit') - 2.7775 < .001, await turn({ mouseEditMult: .5 }, 'edit'));

// --- Manette simulée au niveau de l'API navigateur
await go('freebuild');
await ev(() => { window.__pad = { id: 'DualSense Wireless Controller (054c)', index: 0, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [window.__pad]; });
const btn = async (i, ms = 150) => { await ev(i => { __pad.buttons[i].pressed = true; }, i); await wait(ms); await ev(i => { __pad.buttons[i].pressed = false; }, i); await wait(120); };
await face(0); await btn(1); ok('manette : mode build', await ev(() => __game.builder.active)); await btn(7); ok('manette : mur (Builder Pro)', await count() === 1); await btn(3); ok('manette : edit', await ev(() => !!__game.builder.edit)); await btn(7); ok('manette : edit validé', await ev(() => !__game.builder.edit && [...__game.grid.pieces.values()][0].state.mask > 0));
const spin = c => ev(async c => { const g = __game, { input } = g; Object.assign(g.cfg, { padX: 50, padMaxSpeed: 400, padDeadR: 10, padCurve: 'linear', padExpo: 2, ...c }); __pad.axes[2] = c.v; const o = input.pollPad(.01, {}); __pad.axes[2] = 0; return +o.yaw.toFixed(3); }, c);
ok('stick : deadzone', await spin({ v: .09 }) === 0); ok('stick : linéaire', await spin({ v: .55 }) === -1, await spin({ v: .55 })); ok('stick : exponentielle', await spin({ v: .55, padCurve: 'exponential' }) === -.5);
await page.evaluate(() => { navigator.getGamepads = () => []; });

// --- Keybinds : chaque action rebindée puis déclenchée
await ev(() => __game.pause()); await page.click('nav [data-p=keybinds]'); await page.click('#b-wall-0'); await wait(50); await K.press('KeyO'); ok('rebind du mur via le menu', await ev(() => __game.cfg.binds.wall[0] === 'KeyO')); await shot('keybinds');
const all = await ev(() => { const g = __game, i = g.input, out = []; const old = JSON.stringify(g.cfg.binds), fn = i.onAction, en = i.enabled; let got; i.onAction = (id, on) => on && got.push(id); i.enabled = true; for (const a of Object.keys(g.cfg.binds)) { g.cfg.binds[a][0] = 'F9'; for (const m of ['combat', 'build', 'edit']) { got = []; i.modeOf = () => m; dispatchEvent(new KeyboardEvent('keydown', { code: 'F9' })); dispatchEvent(new KeyboardEvent('keyup', { code: 'F9' })); if (got.includes(a)) { out.push(a); break; } } g.cfg.binds = JSON.parse(old); } i.onAction = fn; i.enabled = en; i.modeOf = () => g.builder.edit ? 'edit' : g.builder.active ? 'build' : 'combat'; return [out.length, Object.keys(g.cfg.binds).length]; });
ok('toutes les actions sont rebindables', all[0] === all[1], all.join('/'));
for (const p of ['sensitivity', 'hud', 'settings', 'map']) { await page.click(`nav [data-p=${p}]`); await shot('p-' + p); }
await page.click('nav [data-p=hud]'); await page.click('#c-hudFps'); ok('HUD masquable', await ev(() => document.querySelector('#fps').hidden)); await page.click('#c-hudFps');
await page.click('nav [data-p=sensitivity]'); await page.fill('#c-mouseX', '12.5'); await ev(() => { __game.playing = false; }); await page.reload(); await page.waitForSelector('body.ready');
ok('sauvegarde après rechargement', await ev(() => __game.cfg.mouseX === 12.5 && __game.cfg.binds.wall[0] === 'KeyO')); await page.click('nav [data-p=keybinds]'); await page.click('#bindreset'); ok('restaurer les touches', await ev(() => __game.cfg.binds.wall[0] === 'Mouse4'));

// --- Coût CPU d'une image avec 600 pièces, et réactivité
const perf = await ev(() => { const g = __game; g.trainer.go('freebuild'); let t = performance.now(); for (let n = 0; n < 600; n++) g.grid.place({ type: 'wall', slot: 1, i: n % 30, j: 0, k: -(n / 30 | 0) - 2, state: { mask: n % 3 ? 0 : 18 } }); const place = (performance.now() - t) / 600; g.player.yaw = 0; g.builder.select('wall'); t = performance.now(); for (let n = 0; n < 2000; n++) { g.player.step(1 / 120); g.builder.updateGhost(); } const sim = (performance.now() - t) / 2000; g.renderer.info.reset(); g.renderer.render(g.scene || g.camera.parent, g.camera); return { place, sim, calls: g.renderer.info.render.calls }; });
ok('perf : pose et simulation < 0,5 ms, draw calls groupés', perf.place < .5 && perf.sim < .5 && perf.calls < 60, JSON.stringify(perf));
}
ok('aucune erreur JavaScript', !errors.length, errors.slice(0, 3).join(' | '));
await browser.close(); console.log(bad ? `${bad} échec(s)` : 'Tous les tests passent'); process.exit(bad ? 1 : 0);

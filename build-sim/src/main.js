// Point d'entrée : rendu, boucle de jeu, routage des actions.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import './style.css';
import { cfg, onConfig, setCfg } from './core/config.js';
import { Input, mouseRates } from './core/input.js';
import { Loop } from './core/loop.js';
import { Materials } from './build/materials.js';
import { Grid } from './build/grid.js';
import { Builder } from './build/builder.js';
import { getShape, T, FLOOR, WALL_X, WALL_Z, CENTER } from './build/shapes.js';
import { Player } from './game/player.js';
import { Weapons } from './game/weapons.js';
import { Targets } from './game/targets.js';
import { Trainer } from './game/zones.js';
import { Audio } from './game/audio.js';
import { Hud } from './ui/hud.js';
import { Menu } from './ui/menu.js';

const canvas = document.querySelector('#view'), RAD = Math.PI / 180;
const renderer = new THREE.WebGLRenderer({
  antialias: true, powerPreference: 'high-performance', stencil: false,
  ...(cfg.lowLatencyCanvas ? { context: canvas.getContext('webgl2', { antialias: true, desynchronized: true, alpha: false, stencil: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }) } : {}), canvas,
});
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color(0xeef1f4); scene.fog = new THREE.Fog(0xeef1f4, 90, 330);
const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
const camera = new THREE.PerspectiveCamera(60, 1, .05, 600); scene.add(camera);
const hemi = new THREE.HemisphereLight(0xffffff, 0xdfe3e8, 1.5), sun = new THREE.DirectionalLight(0xfff3e2, 2.9), SUN = new THREE.Vector3(26, 48, 20);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 140 }); scene.add(hemi, sun, sun.target);

{ // sol blanc avec repères de grille discrets (une case = une tuile de construction)
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 512, 512); g.strokeStyle = '#d3d9e0'; g.lineWidth = 4; g.strokeRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1000, 1000); t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(T * 1000, T * 1000), new THREE.MeshLambertMaterial({ map: t, envMap: null })); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m);
}
const materials = new Materials(renderer), audio = new Audio(), grid = new Grid(scene, materials), player = new Player(grid), builder = new Builder(scene, grid, player, audio), targets = new Targets(scene);
const avatar = new THREE.Mesh(new THREE.CapsuleGeometry(.32, 1.2, 6, 16), new THREE.MeshLambertMaterial({ color: 0xffffff })); avatar.visible = false; scene.add(avatar);

const game = { cfg, grid, player, builder, targets, renderer, camera, playing: false, started: false, setCfg };
const mode = () => builder.edit ? 'edit' : builder.active ? 'build' : 'combat', now = () => performance.now() / 1000;
const isAds = () => mode() === 'combat' && input.active.has('ads'), state = () => ({ ads: isAds(), build: builder.active && !builder.edit, edit: !!builder.edit });

const input = game.input = new Input(canvas, { modeOf: mode, onMouse, onAction });
const hud = new Hud(input), weapons = game.weapons = new Weapons(scene, camera, { grid, player, targets, audio, hud }), trainer = game.trainer = new Trainer(scene, { grid, player, targets, weapons, builder });
builder.onEdit = (...a) => trainer.onEdit(...a);

function rotate(yaw, pitch) { // degrés ; découpé pour que l'edit voie chaque case traversée
  const n = builder.edit && builder.edit.drag !== null ? Math.min(64, Math.ceil(Math.hypot(yaw, pitch) / .8)) || 1 : 1;
  for (let i = 0; i < n; i++) { player.look(yaw / n * RAD, pitch / n * RAD); if (builder.edit) builder.sample(); }
}
function onMouse(dx, dy) { if (!game.playing || (!document.pointerLockElement && !game.test)) return; const r = mouseRates(state()); rotate(-dx * r.x, -dy * r.y); }

const placing = new Set(); // touches de pose maintenues (turbo)
function selectPiece(id, device) {
  builder.cancel(); builder.select(id);
  if (device === 'pad' ? cfg.padInstantPlace : cfg.kbInstantPlace) { builder.tryPlace(); placing.add(id); }
}
function leaveBuild() { builder.cancel(); if (builder.active) { builder.active = false; placing.clear(); } weapons.holster(now()); }
function confirmEdit() { if (builder.confirm()) weapons.holster(now()); }

function onAction(id, on, device) {
  if (!on) {
    placing.delete(id);
    if (id === 'select') { const e = builder.edit; builder.release(); if (e && !builder.edit) weapons.holster(now()); }
    else if (id === 'resetEdit') { const e = builder.edit; builder.resetRelease(); if (e && !builder.edit) weapons.holster(now()); }
    else if (id === 'edit' && cfg.editHold && builder.edit) confirmEdit();
    return;
  }
  switch (id) {
    case 'wall': case 'floor': case 'stair': case 'cone': return selectPiece(id, device);
    case 'place': builder.tryPlace(); placing.add(id); return;
    case 'buildMode': if (builder.active && !builder.edit) leaveBuild(); else { builder.cancel(); builder.active = true; } return;
    case 'rotate': return builder.rotate();
    case 'material': return builder.cycleMaterial();
    case 'edit': if (builder.edit) confirmEdit(); else if (builder.startEdit()) { placing.clear(); if (!cfg.returnToBuild) builder.active = false; } return;
    case 'select': return builder.press();
    case 'confirm': return confirmEdit();
    case 'resetEdit': return builder.resetTiles();
    case 'quickReset': return void builder.quickReset();
    case 'fire': return void weapons.tryFire(now(), isAds());
    case 'reload': return weapons.reload(now());
    case 'weapon1': leaveBuild(); return weapons.equip(0, now());
    case 'weapon2': leaveBuild(); return weapons.equip(1, now());
    case 'nextWeapon': { const was = builder.active || builder.edit; leaveBuild(); if (!was) weapons.equip(1 - weapons.i, now()); return; }
    case 'resetBuilds': return trainer.reset();
    case 'respawn': return trainer.spawn();
    case 'nextZone': return trainer.next();
  }
}

// ---------- Lecture / pause ----------
game.play = async (viaPad = false) => {
  audio.unlock();
  if (!viaPad && !document.pointerLockElement) {
    try { await canvas.requestPointerLock(cfg.rawInput ? { unadjustedMovement: true } : undefined); }
    catch (e) { try { if (e.name !== 'NotSupportedError') throw e; await canvas.requestPointerLock(); } catch { return menu.toast('Le navigateur bloque la souris une seconde après Échap : clique à nouveau.'); } }
  }
  game.playing = game.started = input.enabled = true; document.body.classList.add('playing'); document.activeElement?.blur();
};
game.pause = () => { if (!game.playing) return; input.releaseAll(); placing.clear(); game.playing = input.enabled = false; document.body.classList.remove('playing'); if (document.pointerLockElement) document.exitPointerLock(); menu.show('home'); };
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) game.pause(); });
addEventListener('keydown', e => { if (e.code === 'Escape' && game.playing) game.pause(); });
input.onMenuButton = i => { if (i === 9) game.play(true); };
document.addEventListener('visibilitychange', () => document.hidden && game.pause());
addEventListener('beforeunload', e => { if (game.playing) e.preventDefault(); });
const menu = game.menu = new Menu(game);

function resize() {
  renderer.setPixelRatio(devicePixelRatio * cfg.resScale / 100); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight;
}
addEventListener('resize', resize);
let lastRes = 0, lastReal = null;
onConfig(() => {
  if (lastRes !== cfg.resScale) { lastRes = cfg.resScale; resize(); }
  if (lastReal !== cfg.realistic) { lastReal = cfg.realistic; materials.setRealistic(cfg.realistic); }
  if (sun.castShadow !== cfg.shadows) sun.castShadow = cfg.shadows; shadowVersion = -1;
});
var shadowVersion; const shadowAt = new THREE.Vector3(1e9);

// ---------- Boucle ----------
let fovK = 0, wasMenuBtn = false;
function frame(dt) {
  const t = now(), pad = input.pollPad(dt, state());
  const menuBtn = !!navigator.getGamepads?.()[input.padIndex]?.buttons[9]?.pressed; if (menuBtn && !wasMenuBtn && game.playing) game.pause(); wasMenuBtn = menuBtn;
  if (game.playing) {
    if (pad.yaw || pad.pitch) rotate(pad.yaw, pad.pitch);
    const a = input.active, i = player.input;
    i.x = pad.x + (a.has('right') ? 1 : 0) - (a.has('left') ? 1 : 0); i.z = pad.z + (a.has('forward') ? 1 : 0) - (a.has('back') ? 1 : 0);
    i.jump = a.has('jump'); i.sprint = a.has('sprint'); i.crouch = a.has('crouch'); i.ads = isAds();
    player.update(dt);
    if (cfg.turbo && placing.size && builder.active && !builder.edit) for (let n = 0; n < 4 && builder.tryPlace(); n++);
    if (builder.edit) builder.sample();
    trainer.update(t); targets.update(dt, t);
  }
  builder.update();
  const m = mode(), ads = isAds(); weapons.update(dt, t, { trigger: game.playing && m === 'combat' && input.active.has('fire'), ads, visible: m === 'combat' });

  fovK += ((ads ? 1 : 0) - fovK) * Math.min(1, dt * 30);
  const hf = cfg.fov * (1 - fovK * .22) * RAD, vf = 2 * Math.atan(Math.tan(hf / 2) / (16 / 9)) / RAD; if (Math.abs(camera.fov - vf) > .001 || camera.userData.a !== camera.aspect) { camera.fov = vf; camera.userData.a = camera.aspect; camera.updateProjectionMatrix(); }
  player.cameraPos(camera.position); camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ');
  avatar.visible = cfg.thirdPerson; if (avatar.visible) avatar.position.set(player.pos.x, player.pos.y + player.height / 2, player.pos.z), avatar.scale.y = player.height / 1.85;

  if (cfg.shadows && (shadowVersion !== grid.version || shadowAt.distanceToSquared(player.pos) > 36)) { // ombres recalculées seulement si nécessaire
    shadowVersion = grid.version; shadowAt.copy(player.pos); sun.target.position.copy(player.pos).round(); sun.position.copy(sun.target.position).add(SUN); renderer.shadowMap.needsUpdate = true;
  }
  camera.updateMatrixWorld();
  if (game.playing) {
    const px = d => Math.tan(d * RAD) / Math.tan(vf * RAD / 2) * innerHeight / 2, shotgun = m === 'combat' && weapons.i === 0;
    hud.update(dt, { build: builder.active, edit: !!builder.edit, piece: builder.piece, mat: builder.mat, weapon: weapons.i, ammo: weapons.ammo, reloading: weapons.reloading, camera, fps: loop.fps, latency: loop.latency, zone: trainer.zone.name, trainer,
      placed: builder.placed, shots: weapons.shots, hits: weapons.hits, kills: targets.kills, shotgun, gap: shotgun ? px(cfg.chSpread ? weapons.spread(ads) : 3.1) : cfg.chGap + (cfg.chSpread && m === 'combat' ? px(weapons.spread(ads)) : 0) });
  }
  renderer.render(scene, camera);
}
const loop = game.loop = new Loop(renderer.getContext(), frame, () => game.playing, () => { const t = input.firstInput; input.firstInput = 0; return t; });

// Préchargement : géométries courantes et shaders compilés avant de jouer, pour éviter les saccades
for (let m = 0; m < 511; m++) if (m === 0 || [16, 18, 2, 146, 448, 504, 11, 38, 200, 416, 7, 73, 292].includes(m)) { getShape(WALL_X, 'wall', { mask: m }); getShape(WALL_Z, 'wall', { mask: m }); }
for (let m = 0; m < 16; m++) { getShape(CENTER, 'cone', { mask: m }); if (m < 15) getShape(FLOOR, 'floor', { mask: m }); }
for (let rot = 0; rot < 4; rot++) getShape(CENTER, 'stair', { rot });
trainer.go('freebuild'); addEventListener('error', () => {});
materials.ready.then(() => {
  const tmp = ['wood', 'brick', 'metal'].map((mat, i) => grid.place({ type: 'wall', slot: WALL_Z, i, j: 0, k: -3, state: { mask: 0 }, mat })); renderer.shadowMap.needsUpdate = true; renderer.compile(scene, camera); renderer.render(scene, camera); tmp.forEach(p => p && grid.unlink(p));
  document.body.classList.add('ready'); loop.start();
});
window.__game = game; // accès console et tests automatisés

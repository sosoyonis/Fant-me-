import * as THREE from 'three';
import type { Game } from '../core/game';
import type { Chapter } from './story';
import { forest } from './markers';
import { PARK } from '../interactions/registry';
import { roadX, terrainHeight } from '../world/terrain';
import { getIn, getOut } from './maud';
import { clamp, damp, smooth } from '../core/util';

const laneX = (z: number) => { const k = smooth(58, 17, z); return (roadX(z) + 1.6) * (1 - k) + PARK.x * k; };
/** L'auto-stoppeuse : Camille freine à sa hauteur. Elle peut la faire monter (voir maud.ts), ou refuser et se faire insulter en repartant. */
async function hitch(g: Game, z: number, hold: (z: number | null) => void) {
  const { tl, au, stop: a } = g, at = z - 62, x = laneX(at) + 1.95, zz = at - 6.4; a.spawn(x, terrainHeight(x, zz), zz, 0.2); a.look(g.cam.position); a.wantReach = 0.75; hold(at); const v = { follow: a.body.bones.head, ref: 4.5 };
  await tl.until(() => g.it('car').position.z < at + 17); void g.say('hitch_1', v).catch(() => {}); await tl.until(() => g.it('car').position.z < at + 0.9); await tl.wait(0.8); const k = await g.choose('Elle veut monter…', ['« Montez. »', '« Non, désolée. »', 'Redémarrer sans répondre']);
  if (!k) { a.wantReach = 0; await getIn(g); au.play('car_start', { gain: 0.35, rate: 1.15 }); hold(null); await tl.wait(1.2); await g.say('maud_1', v); return; }
  g.decide('stop', 1); if (k === 1) await g.say('hitch_c', { gain: 0.95 }); a.wantReach = 0; await tl.wait(0.5); au.play('car_start', { gain: 0.35, rate: 1.15 }); hold(null); await tl.wait(0.5); await g.say('hitch_2', { ...v, ref: 9 }); await tl.wait(1); g.think('Charmant. Le karma, maintenant.'); await tl.wait(3); a.despawn();
}
/** Loïc : une branche craque, Camille se retourne, un visage souriant est collé au sien… et il est adorable. */
async function walker(g: Game) {
  const { tl, st, loic: a, player: p } = g; if (st.is('metLoic')) return; await tl.until(() => p.pos.z < -48 && !g.phone.open); const L = (id: string) => g.say(id, { follow: a.body.bones.head, ref: 3 });
  try {
    await g.scare(a, undefined, true); await L('loic_1'); a.body.terror(false); const f = a.pos.clone(), d = f.clone().sub(p.pos).setY(0).normalize(); for (const k of [0, 0.45]) g.au.play('step_gravel', { pos: [f.x, f.y, f.z], gain: 0.6, delay: k });
    g.inter.tween(1, (k) => { const e = k * k * (3 - 2 * k); a.pos.set(f.x + d.x * 0.85 * e, f.y, f.z + d.z * 0.85 * e); a.pos.y = g.phys.height(a.pos.x, a.pos.z); }); await tl.wait(1); p.lookFrozen = false;
    await g.say('loic_c', { gain: 0.95 }); await L('loic_2'); const k = await g.choose('Lui répondre…', ['« Pourquoi ? »', '« Merci, ça ira. »']); if (!k) await L('loic_3'); await L('loic_4'); st.set('metLoic');
  } finally { a.body.terror(false); g.cut = false; p.frozen = p.lookFrozen = false; }
  g.leaveUnseen(a, 0, 0.1, [24, g.phys.height(24, -28), -28], 1.25); g.save(); g.think('Il avait l’air sincère. C’est ça qui m’inquiète.');
}
/** Place la voiture sur la chaussée, avec assiette et cap déduits du relief. */
function place(g: Game, z: number) { const c = g.it('car'), x = laneX(z), a = laneX(z - 1.5), b = laneX(z + 1.5), ya = terrainHeight(a, z - 1.4), yb = terrainHeight(b, z + 1.4); c.position.set(x, (ya + yb) / 2 + 0.06, z); c.rotation.set(Math.atan2(ya - yb, 2.8), Math.atan2(b - a, 3), 0, 'YXZ'); }
async function ride(g: Game) {
  const { tl, au, st } = g, car = g.it('car'), seat = { o: car, p: new THREE.Vector3(-0.36, 1.17, 0.2), yaw: 0, lim: 2.2 }; let z = 1035, v = 12.4, done = false; g.seat = seat; g.player.yaw = 0; g.player.pitch = -0.03; g.bounds = false; place(g, z); g.sync(); g.env.go('afternoon'); g.env.go('sunset', 85); for (const m of car.userData.head as THREE.MeshStandardMaterial[]) m.emissiveIntensity = 6; const eng = au.play('car', { loop: true, gain: 0.4, fade: 1.5 }), tyre = au.play('wind', { loop: true, gain: 0.12, fade: 2 }); g.pipe.snap = 3; g.ui.fade(0, 3.5);
  const wheel = g.it('wheel'); let last = tl.t, stopZ: number | null = null, told = false, air = false;
  const drive = tl.until(() => { const dt = tl.t - last; last = tl.t; const want = stopZ !== null ? clamp((z - stopZ) * 0.42, 0, 12.4) : z > 75 ? 12.4 : z > 24 ? 6.5 : clamp((z - PARK.z) * 0.42 + 0.25, 0, 6.5); v = damp(v, want, 0.9, dt); z = Math.max(PARK.z, z - v * dt); place(g, z); const cv = laneX(z - 9) - 2 * laneX(z) + laneX(z + 9); wheel.rotation.z = damp(wheel.rotation.z, clamp(-cv * 0.25, -1.2, 1.2), 4, dt); eng.gain(0.2 + v * 0.017, 0.3); tyre.gain(v * 0.011); car.position.y += Math.sin(tl.t * 11) * 0.0022 * Math.min(v / 8, 1); return (done = z - PARK.z < 0.05); });
  const rad = new THREE.Object3D(); rad.position.set(0, 0.8, -0.5); car.add(rad); const hs: { h: ReturnType<typeof au.play> | null } = { h: null };
  const radio = async (id: string) => { hs.h ??= au.play('static', { loop: true, gain: 0.05, follow: rad, bus: 'sfx' }); await tl.until(() => !st.is('radioOff')); await g.say(id, { follow: rad, fx: 'radio', gain: 0.95, ref: 1.4 }); st.set('heard_' + id); };
  tl.run(async () => {
    await tl.wait(5); g.think('Trois jours. Une maison vide, des cassettes, et personne pour me demander si j’ai bien dormi.'); await tl.wait(6); await hitch(g, z, (s) => { stopZ = s; }); await tl.wait(2); screen(g); g.msg('elise', 'Bonsoir Camille. Les clés sont à la station-service, dans le tiroir sous la caisse. Entrez, c’est ouvert.'); await tl.wait(4); g.think('« Bonsoir Camille. » On dirait ma banque.'); await tl.wait(3); await tl.until(() => !g.phone.open && g.mode === 'play'); if (st.is('maud') && !st.is('parked')) { await g.say('maud_2', { follow: g.stop.body.bones.head, ref: 3 }); await tl.wait(0.4); } const k = await g.choose('Répondre à Élise', ['« Merci ! Je viens seule, j’arrive vers 18 h. »', '« Merci. Mes amis savent où je suis, au cas où. »']); g.msg('elise', k ? 'Merci. Mes amis savent où je suis, au cas où.' : 'Merci ! Je viens seule, j’arrive vers 18 h.', { me: true }); g.decide('car', k); await tl.wait(4); await radio('radio1'); await tl.wait(st.is('maud') ? 1 : 3); if (st.is('maud') && g.stop.body.act) await g.say('maud_3', { follow: g.stop.body.bones.head, ref: 3 }); told = true; if (st.is('maud')) await tl.wait(1); g.think('Port-Hellac. C’est là que je vais.'); await tl.wait(5);
    screen(g); g.msg('maman', 'Tu es sur la route ? C’est où finalement ton boulot'); await tl.wait(7); if (st.is('maud') && done) return; air = true; try { await radio('radio2'); } finally { air = false; } });
  await drive; void done; eng.stop(0.8); tyre.stop(1.2); hs.h?.stop(0.6); au.play('handle', { gain: 0.7, delay: 0.5 }); for (const m of car.userData.head as THREE.MeshStandardMaterial[]) m.emissiveIntensity = 0; if (g.stop.body.act) { await tl.within(50, () => told); await tl.within(20, () => !air || st.is('radioOff')); await tl.wait(0.6); await getOut(g); } st.set('parked'); g.sync(); g.think('Route barrée. La suite se fait à pied.');
}
const screen = (g: Game) => { const m = (g.it('phoneRideScreen').userData.mat as THREE.MeshStandardMaterial); m.emissiveIntensity = 0.4; g.tl.run(async () => { await g.tl.wait(6); m.emissiveIntensity = 0.02; }); };

/** Les deux affaires de la station. */
const keysAndBag = (g: Game): Parameters<Game['tasks']> => { const { st } = g; return ['Récupérer les clés à la station Lannic', [['Clés de la maison : dans la boutique, sous la caisse', () => st.has('houseKeys'), 'houseKeys'], ['Mon sac : dans le coffre de ma voiture', () => st.has('bag') || st.is('bagPlaced'), () => (st.is('hatchOpen') ? 'bag' : 'hatch')]]]; };
export const ch1: Chapter = {
  minutes: 17 * 60 + 8, floor: 10,
  setup: (g) => { g.lamps.power.house = false; g.lamps.power.station = true; g.env.go('afternoon'); g.player.place(PARK.x - 1.6, 0, PARK.z, 0); g.st.d.photos = []; },
  run: async (g) => {
    const { tl, au, st, ui } = g;
    g.dir.quiet = true; // rien d'inquiétant avant le premier soir
    await g.step('intro', async () => { g.cut = true; ui.fade(1, 0); await tl.wait(1.2); const s = au.play('static', { loop: true, gain: 0.22, fade: 1.5, bus: 'music' }); ui.card('', '14 novembre 1998, 23 h 26'); await tl.wait(2.6); ui.card(''); await g.say('mayday', { fx: 'radio', gain: 0.9 }); s.gain(0.4, 0.6); await tl.wait(3.2); s.stop(0.05); await tl.wait(1.4); ui.card('The Last Signal', 'Vingt et un ans plus tard'); au.play('note_2', { gain: 0.5, bus: 'music', verb: 0.5 }); await tl.wait(4.4); ui.card(''); await tl.wait(1.2); g.cut = false; });
    if (!st.is('parked')) await ride(g);
    if (!st.is('outCar')) { const c = g.it('car'); g.sync(); g.seat = { o: c, p: new THREE.Vector3(-0.36, 1.17, 0.2), yaw: 0, lim: 2.2 }; ui.fade(0, 1); g.objective('Sortir de la voiture', [{ t: 'Viser la portière, puis {E}', done: false, at: 'carOut' }]); await tl.until(g.flag('outCar')); au.play('door_metal', { gain: 0.6, rate: 1.3 }); g.seat = null; g.player.place(PARK.x - 1.55, 0, PARK.z - 0.2, 1.3); au.play('door_close', { gain: 0.6, delay: 0.7, rate: 1.2 }); g.save(); } g.bounds = true; ui.fade(0, 1);
    await g.step('station', async () => {
      tl.run(async () => { await tl.until(() => g.near(46.6, 10, 5)); g.once('break', st.is('maud') ? 'Une voiture grise. « Tous feux éteints », disait Maud.' : 'Une voiture grise. Personne au volant.'); }); tl.run(async () => { await tl.until(() => g.room === 'shop'); g.once('shop', 'Il y a quelqu’un ?'); if (!st.is('shopRadioOff')) { const h = au.play('static', { loop: true, pos: [37.55, 1.25, 5.6], gain: 0.12, ref: 0.8 }); try { await tl.until(() => st.is('shopRadioOff') || g.player.pos.z < -24); } finally { h.stop(0.1); } } });
      const list = keysAndBag(g); void g.tasks(...list).catch(() => {}); await tl.until(() => st.has('houseKeys')); });
    await g.step('landline', async () => {
      if (g.room !== 'shop') return; await tl.wait(0.7); st.set('landline'); g.dir.spike(38); const p: [number, number, number] = [40.55, 1.2, 5.62]; const h = au.play('ring_landline', { loop: true, pos: p, gain: 0.95, ref: 2.5 }); g.caption('Le téléphone fixe sonne'); g.objective('Le téléphone de la station sonne', [{ t: 'Décrocher le téléphone fixe de la boutique : {E}', done: false, at: 'shopPhone' }]); const r = (await tl.within(32, () => st.is('answered') || !g.near(40.5, 5.6, 11))) && st.is('answered'); h.stop(0.05); st.set('landline', false);
      if (r) { await tl.wait(0.9); await g.say('yvon_phone', { fx: 'phone', pos: p, ref: 3 }); const k = await g.choose('Au bout du fil, quelqu’un respire…', ['« Dites-moi qui vous êtes. »', 'Raccrocher']); if (!k) { await g.say('shop_c1', { gain: 0.95 }); await g.say('shop_y1', { fx: 'phone', pos: p, ref: 3 }); } g.decide('phone', k); au.play('hangup', { pos: p, gain: 0.35 }); await tl.wait(0.9); (g.it('shopHandset').userData.back as (() => void) | undefined)?.(); au.play('handle', { pos: p }); g.think('Une voix d’homme. Âgé.'); st.set('warned'); tl.run(async () => { await tl.until(() => g.room === ''); await tl.wait(1.5); g.once('turn', '« Reprenez la route. » Ma voiture est juste là.'); }); } });
    await g.step('bag', async () => { if (!st.has('bag') && !st.is('bagPlaced')) await g.tasks(...keysAndBag(g)); });
    await g.step('forest', async () => {
      g.objective('Suivre le sentier jusqu’à la maison Kermadec', [{ t: 'Il part derrière la station, vers les arbres', done: false, at: () => forest(g) }]); await tl.until(() => g.player.pos.z < -15); g.env.go('overcast', 55); g.once('path', 'Le sentier de la grève. Vingt minutes, disait Élise. Dix si on ne s’arrête pas.');
      await tl.until(() => g.player.pos.z < -30 || g.player.pos.x < 18); g.dir.spike(30); au.play('car_start', { pos: [46.6, 0.8, 10], gain: 1, ref: 14, max: 400 }); g.caption('Un moteur démarre, derrière'); await tl.wait(3.4); const e = au.play('car', { pos: [46.6, 0.8, 10], gain: 0.8, ref: 12, max: 400, loop: true, fade: 0.6 }); g.think('La voiture grise. Il y avait bien quelqu’un.'); tl.run(async () => { try { for (let i = 0; i < 24; i++) { e.pos!.z += 4 + i * 0.8; e.pos!.x = 60; await tl.wait(0.25); } } finally { e.stop(3); } }); g.wd.items.get('cap')!.visible = true; await walker(g); g.objective('Suivre le sentier jusqu’à la maison Kermadec', [{ t: 'Le sentier passe devant un calvaire', done: false, at: () => forest(g) }]);
      await tl.until(() => g.near(-31, -77, 9)); g.once('calv', 'Un calvaire. Quelqu’un vient de poser des fleurs.'); g.objective('Suivre le sentier jusqu’à la maison Kermadec', [{ t: 'Continuer tout droit après le calvaire', done: false, at: () => forest(g) }]); tl.run(async () => { await tl.until(() => st.is('doc_names')); st.set('knowFather'); g.dir.spike(34); await tl.wait(1); g.think('Morvan. Paul Morvan. C’est le nom de mon père.'); await tl.wait(5); g.think('Il y a des tas de Morvan en Bretagne.'); });
      await tl.until(() => g.player.pos.z < -88); g.env.go('dusk', 70); });
    await g.step('door', async () => { g.objective('Entrer dans la maison', [{ t: 'Viser la porte d’entrée, puis {E}', done: false, at: 'door:front' }]); await tl.until(() => g.room === 'hall'); await tl.wait(1.2); });
  },
};

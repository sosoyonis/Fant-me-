import type { Chapter } from './story';
import { HG } from '../world/hangar';
import { inHangar, terrainHeight } from '../world/terrain';
import * as THREE from 'three';
import type { Game } from '../core/game';
import { HeartGame } from '../ui/heart';
const S = HG.slab;
/** Dans l'armoire : il fouille l'atelier, s'arrête devant la porte ; il ne faut pas que le cœur s'emballe. */
async function closet(g: Game) {
  const { tl, au, herve } = g, o = new THREE.Object3D(); o.position.set(-100.2, S, -194.5); o.rotation.y = -Math.PI / 2; o.updateMatrixWorld(true); g.phone.show(false); g.objective(''); g.ui.fade(1, 0.15); au.play('door_metal', { gain: 0.45, rate: 1.3 }); await tl.wait(0.35); g.fl.on = false; g.seat = { o, p: new THREE.Vector3(0, 1.5, 0), yaw: 0, lim: 0.35 }; g.player.yaw = 0; g.player.pitch = 0; g.ui.fade(0, 0.4); g.dir.spike(82);
  let over = false; const go = async (p: [number, number, number], v: number, max: number) => { if (over) return; herve.goto(p, v, 'deplacement'); await tl.within(max, () => over || herve.arrived); };
  tl.run(async () => { await go([-97.3, S, -191.9], 1.35, 9); await go([-96.6, S, -194.0], 0.8, 6); await tl.within(1.5, () => over); await go([-98.7, S, -194.25], 0.6, 6); if (over) return; herve.look(g.cam.position); await tl.within(1, () => over); if (over) return; await g.say('herve_hangar2', { follow: herve.body.root, ref: 3 }); await tl.within(3.5, () => over); if (over) return; herve.look(null); await go([-96.9, S, -192.2], 0.9, 6); });
  const calm = await new HeartGame(g).play(); over = true; if (!calm) { await g.found(); await tl.until(() => false); }
  herve.look(null); herve.goto([-93.6, S, -187.4], 1.4, 'retrait'); await tl.within(7, () => herve.arrived); g.ui.fade(1, 0.2); await tl.wait(0.4); g.seat = null; g.player.place(-99.75, S, -194.45, -Math.PI / 2); au.play('door_metal', { gain: 0.35, rate: 1.4 }); g.ui.fade(0, 0.4); g.think('Il ne m’a pas entendue.');
}
export const ch5: Chapter = {
  minutes: 25 * 60 + 30, floor: 40,
  setup: (g) => { const s = g.st; g.env.go('storm'); s.set('noNet', false); s.set('phoneDead', false); s.set('phoneFixed'); if (s.d.battery < 0.2) s.d.battery = 0.31; s.give('torch'); g.fl.have = true; g.fl.power = 1; g.phoneDead = g.phone.dead = false; g.lamps.power.hangar = false; for (const k of ['hgR', 'hgO']) g.wd.toggle(k, true, true); if (inHangar(g.player.pos.x, g.player.pos.z) > 7) g.player.place(-89.2, terrainHeight(-89.2, -178), -178, 1.3); },
  run: async (g) => {
    const { tl, au, st, herve, elise } = g; if (!st.is('s_title5')) { await g.title(5); st.set('s_title5'); g.fl.on = true; }
    const inside = () => ['hangar', 'coop', 'cold', 'hgRadio'].includes(g.room); if (!st.is('eliseFreed')) { elise.spawn(-105.6, S, -193.9, 0.6, 'observation'); elise.body.pose = 'crouch'; elise.look(g.cam.position); } else { elise.spawn(-100.3, S, -190.2, 0.8, 'observation'); elise.look(g.cam.position); }
    // Les coups d'Élise, espacés, tant qu'elle est enfermée
    tl.run(async () => { while (!st.is('coldOpen')) { await tl.wait(22 + Math.random() * 16); if (!st.is('coldOpen') && !g.busy && !st.is('triedCold')) g.sos([-104.5, S + 1, -193], 0.85); } }); tl.run(async () => { for (;;) { await tl.wait(1); if (g.water.level < S - 0.03) g.water.level += 0.0002; } });
    await g.step('enter', async () => { g.objective('Entrer dans le hangar', [{ t: 'Grande porte enchaînée : longer le mur jusqu’au panneau arraché, passer accroupi ({C})', done: false, at: [-97, S + 0.7, -179.9] }]); tl.run(async () => { await tl.until(() => g.near(-97, -178.8, 3.2)); g.once('hole', 'Un panneau arraché, au ras du sol. En s’accroupissant, ça passe.'); }); await tl.until(inside); g.dir.spike(48); await tl.wait(2); g.sos([-104.5, S + 1, -193], 1); await tl.wait(6); g.think('C’est ici. Ça vient d’ici.'); });
    await g.step('generator', async () => { g.objective('Remettre la lumière', [{ t: 'Groupe électrogène, dans l’atelier du fond : maintenir {E}', done: st.is('genOn'), at: 'genLever' }]); await tl.until(g.flag('genOn')); await tl.wait(3); });
    await g.step('files', async () => {
      tl.run(async () => { await tl.until(() => st.is('triedCold')); await g.say('elise_help', { pos: [-104.2, S + 1.2, -192.4], ref: 4, fx: 'muffled', gain: 1.5 }); st.set('heardElise'); g.dir.spike(64); g.think('Élise. Elle est derrière.'); });
      tl.run(async () => { await tl.until(() => st.is('doc_file')); await tl.wait(2); g.think('Il savait que ce bateau coulerait.'); await tl.wait(5); g.once('callher', 'Et si j’appelais le numéro d’Élise ? Juste pour voir.'); });
      g.onDial.elise = async () => { const p: [number, number, number] = [-99.9, S + 1.3, -181.1]; st.set('eliseRang'); await tl.wait(1.6); g.it('elisePhoneScreen').visible = true; const t = au.play('calltone', { loop: true, gain: 0.25 }), h = au.play('ring_mobile', { loop: true, pos: p, gain: 1, ref: 2.6 }); g.dir.spike(70); g.caption('Un téléphone sonne, dans le hangar'); try { await tl.wait(2.5); g.think('Ça sonne. Ici.'); await tl.within(9, () => false); } finally { t.stop(); h.stop(0.05); g.it('elisePhoneScreen').visible = false; } };
      await g.tasks('Comprendre ce qui s’est passé ici', [['Lire le dossier, dans le petit bureau de la coopérative', () => st.is('doc_file'), 'file'], ['Appeler Élise : {TAB}, puis Téléphone', () => st.is('eliseRang')]]); await tl.wait(2.5); });
    await g.step('hunt', async () => {
      await tl.until(() => !g.cut && !g.sees([-92.5, S + 1.2, -186], 0) && !g.near(-92, -186, 4.5)); g.save(); g.danger = true; st.set('inCloset', false); herve.unlocked.add('hangarMain'); herve.spawn(-90.9, S, -186.1, -1.57, 'deplacement'); herve.catchable = false;
      au.play('drawer', { pos: [-92, S + 1, -186], gain: 1, ref: 4 }); au.play('pipe', { pos: [-92, S + 1, -186], gain: 0.7, ref: 4 }); g.caption('La chaîne de la grande porte'); g.dir.spike(76); g.objective('Il arrive. Cachez-vous !', [{ t: 'Vite, dans l’armoire verte de l’atelier, au fond : {E}', done: false, at: 'armoire' }]);
      const hid = g.flag('inCloset'), out = () => hid() || st.is('coldOpen'); tl.run(async () => { await tl.wait(2.2); herve.goto([-95.2, S, -186.2], 1.1); await tl.until(() => herve.arrived); await g.say('herve_hangar1', { follow: herve.body.root, ref: 5 }); });
      if (!(await tl.within(15, out))) { herve.catchable = true; herve.onCaught = () => { void g.found(); }; herve.search([[-98.6, S, -187.2], [-103.6, S, -187.6], [-94.4, S, -184.6], [-105.6, S, -189.2], [-100.2, S, -183.2]], 1.0);
        // Rester dehors ne sauve pas : au bout d'un moment, il vient droit sur le joueur
        if (!(await tl.within(28, out))) { let n = 0; while (!out()) { if (n++ > 16 || g.near(herve.pos.x, herve.pos.z, 1.3)) { void g.found(); await tl.until(() => false); } herve.goto([g.player.pos.x, g.player.pos.y, g.player.pos.z], 2.3); await tl.wait(0.6); } } }
      herve.catchable = false;
      if (hid()) await closet(g);
      if (st.is('coldOpen')) await tl.wait(1); herve.look(null); herve.goto([-90.6, S, -186.1], 1.4, 'retrait'); await tl.within(16, () => herve.arrived); await tl.within(5, () => !g.sees(herve.pos.clone().setY(S + 1.2), 0.05)); herve.despawn(); g.wd.setDoor('hangarMain', false); g.wd.doors.get('hangarMain')!.locked = 'chaine'; g.danger = false; g.save(); g.think('Il est ressorti. Il va revenir.'); });
    const freed = async () => { if (st.is('eliseFreed')) return; await tl.until(g.flag('coldOpen')); g.dir.quiet = true; await tl.wait(1.6); elise.body.pose = 'stand'; elise.unlocked.add('cold'); await tl.wait(1.2); elise.goto([-104.2, S, -192.4], 0.7); await tl.within(8, () => elise.arrived); elise.look(g.cam.position); await tl.within(12, () => g.near(-104.2, -191.5, 4.5)); st.set('eliseFreed'); g.save(); await g.say('elise_freed', { follow: elise.body.root, ref: 4 }); await tl.wait(0.5); await g.say('camille_freed', { gain: 0.95 }); await tl.wait(0.7); await g.say('elise_radio', { follow: elise.body.root, ref: 4 }); g.clue('boite'); elise.look(null); elise.goto([-100.3, S, -190.2], 0.8); await tl.within(12, () => elise.arrived); elise.look(g.cam.position); g.dir.quiet = false; }; tl.run(freed);
    await g.step('up', async () => { const upd = g.tasks('Atteindre le poste radio, là-haut', [[() => (st.is('coldOpen') ? 'Libérer Élise' : st.is('crankOn') || st.has('crank') ? 'Libérer Élise : manivelle sur la porte blanche, maintenir {E}' : 'Libérer Élise : prendre la manivelle dans l’atelier'), () => st.is('eliseFreed'), () => (st.is('coldOpen') ? 'elise' : st.is('crankOn') || st.has('crank') ? 'coldCrank' : 'crank')], ['Monter à la salle radio, par l’escalier de fer', () => g.room === 'hgRadio' && !g.danger, 'door:hgRadio']]).catch(() => {}); void upd; await tl.until(() => g.room === 'hgRadio' && (st.is('eliseFreed') || !st.is('coldOpen'))); 
      // Monter sans Élise reste possible, mais le joueur est prévenu et peut redescendre : ensuite la porte se referme pour de bon
      while (!st.is('eliseFreed')) { g.think('Élise est toujours enfermée en bas. Si je reste ici, je ne pourrai plus redescendre.'); const left = await tl.within(20, () => g.room !== 'hgRadio' || st.is('coldOpen')); if (!left) break; await tl.until(() => g.room === 'hgRadio' && (st.is('eliseFreed') || !st.is('coldOpen'))); } });
  },
};
export const eliseAt = new THREE.Vector3(-100.3, S, -190.2);

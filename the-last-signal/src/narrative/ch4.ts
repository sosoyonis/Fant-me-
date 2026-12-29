import type { Chapter } from './story';
import type { Game } from '../core/game';
import { inside, shore } from './markers';
import * as THREE from 'three';
import { HX, HY, HZ } from '../world/house';
import { inHangar, terrainHeight } from '../world/terrain';
/** Après le sursaut, Yvon se tient à un pas et demi, face au joueur, sans traverser les murs. */
function face(g: Game, from: THREE.Vector3) {
  const p = g.player.pos, a0 = Math.atan2(from.x - p.x, from.z - p.z);
  for (const d of [1.45, 1.2, 1]) for (const q of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.7, -1.7, 2.3, -2.3, 3.1]) {
    const x = p.x + Math.sin(a0 + q) * d, z = p.z + Math.cos(a0 + q) * d; if (g.phys.raycast(p.x, p.y + 0.9, p.z, Math.sin(a0 + q), 0, Math.cos(a0 + q), d + 0.28)) continue;
    g.yvon.spawn(x, g.phys.ground(x, z, p.y + 1, 0.1).y, z, Math.atan2(p.x - x, p.z - z), 'observation'); g.yvon.look(g.cam.position); g.player.look(x, p.y + 1.58, z); return;
  }
}
/** Camille et Yvon se parlent dans la remise ; la question posée est au choix. */
async function shedTalk(g: Game, door: [number, number, number]) {
  const { tl, au, st, yvon } = g; g.player.frozen = true; st.set('yvonBusy'); if (!yvon.visible) face(g, g.player.pos.clone().add(new THREE.Vector3(0, 0, 1)));
  const Y = (id: string) => g.say(id, { follow: yvon.body.bones.head, ref: 3.2, verb: 0.25 }), C = (id: string) => g.say(id, { gain: 0.95 });
  try {
    await tl.wait(0.7); await Y('shed_y1'); await C('shed_c1'); await Y('shed_y2'); const k = await g.choose('Lui demander…', ['« Où est Élise ? »', '« C’est vous qui me regardez depuis ce soir ? »']); st.set('shedAsk', k + 1);
    await C(k ? 'shed_c2b' : 'shed_c2a'); await Y(k ? 'shed_y3b' : 'shed_y3a'); await C('shed_c3'); await Y('shed_y4'); await C('shed_c4'); await Y('shed_y5'); const c = await g.choose('Lui répondre…', ['« Je vous crois. »', '« Restez loin de moi. »']); await C(c ? 'shed_c5b' : 'shed_c5a'); g.decide('remise', c); await tl.wait(0.5);
    // Il s'en va comme il est venu : la lampe saute, la porte s'ouvre, un pas boiteux dans la boue
    g.ui.fade(1, 0.05); au.play('breaker', { gain: 0.7 }); await tl.wait(0.5); yvon.look(null); yvon.despawn(); yvon.seenTotal = 0; g.wd.setDoor('shed', true, 3, true); au.play('door_open', { pos: door, gain: 0.9 }); for (let i = 0; i < 5; i++) au.play('step_gravel', { pos: [door[0], door[1] - 0.9, door[2] + 0.6 + i * 0.6], gain: i % 2 ? 0.45 : 0.9, delay: 0.5 + i * 0.55 + (i % 2 ? 0.16 : 0) }); await tl.wait(2.6); g.ui.fade(0, 0.5);
  } finally { g.player.frozen = false; st.set('yvonBusy', false); }
}
export const ch4: Chapter = {
  minutes: 23 * 60 + 50, floor: 34,
  setup: (g) => { const s = g.st; g.lamps.power.house = false; g.env.go('drizzle'); g.env.go('storm', 60); s.set('noNet'); s.set('needTorch'); s.set('panelOpen'); s.set('breakerOn'); s.set('porchOn', false); s.set('tapePlaying', false); s.give('radioKey'); g.fl.on = false; if (g.room === '') g.player.place(HX(6.6), HY(0.02), HZ(6), 0); },
  run: async (g) => {
    const { tl, au, st, herve } = g; const pipe = g.it('shedPipe').getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 1, 0)), P: [number, number, number] = [pipe.x, pipe.y, pipe.z]; if (!st.is('s_title4')) { await g.title(4); st.set('s_title4'); }
    await g.step('dark', async () => {
      g.objective('Trouver une vraie lampe', [{ t: 'Dans la buanderie, au fond de la cuisine', done: false, at: 'torch' }]); await tl.wait(2.5); g.think('Plus de courant. Deux pour cent de batterie.'); g.once('ftorch', 'Le téléphone peut éclairer un peu. Pas longtemps.');
      tl.run(async () => { await tl.within(75, () => st.has('torch')); if (st.is('phoneDead')) return; g.togglePhone(false, true); st.set('phoneDead'); g.phoneDead = g.phone.dead = true; if (!g.fl.have) g.fl.on = false; au.play('hangup', { gain: 0.15 }); g.think('Et voilà. Téléphone mort.'); });
      await tl.until(() => st.has('torch') || st.has('torchBody') || st.has('batteries')); if (!st.has('torch')) { g.objective('Trouver des piles LR6', [{ t: 'Dans la télécommande, sur la table basse du salon', done: false, at: 'remote' }]); if (st.has('torchBody')) g.think('Il me faut des piles. N’importe quoi. Une télécommande.'); await tl.until(() => st.has('torch')); } });
    await g.step('prepare', async () => { if (!st.is('phoneDead')) await tl.within(40, () => st.is('phoneDead')); g.dir.spike(48); await tl.wait(2); g.think('Il y a un chargeur près de la box. Si le courant revient, il se rallumera.'); await g.tasks('Aller remettre le courant dans la remise', [['Brancher le téléphone : chargeur du salon, près de la box', () => st.is('phoneCharging'), 'charger'], ['Clé de la remise : ouvrir le buffet du salon', () => st.has('shedKey'), () => (g.wd.sliders.get('sideboard')!.target ? 'shedKey' : 'slider:sideboard')]]); });
    await g.step('shed', async () => {
      g.objective('Rejoindre la remise, derrière la maison', [{ t: 'Sortir par la porte de la cuisine, puis à gauche', done: false, at: () => (inside(g.player.pos.x, g.player.pos.z) ? 'door:back' : 'door:shed') }]); await tl.until(() => g.room === 'shed'); g.dir.spike(46); g.objective('Rétablir le courant', [{ t: 'Viser le coffret électrique de la remise, puis {E}', done: false, at: 'shedBox' }]); if (!st.is('shedSos')) tl.run(async () => { await tl.wait(1.5); st.set('shedSos'); if (!st.is('shedPower')) { g.sos(P, 1); await tl.within(6.5, g.flag('shedPower')); } if (!st.is('shedPower')) g.think('Trois courts, trois longs, trois courts. Ce n’est pas la plomberie.'); g.clue('sos'); });
      tl.run(async () => { await tl.until(g.flag('knockedBack')); await tl.wait(3.4); g.sos(P, 1, 1.05); g.dir.spike(62); await tl.wait(6); g.think('Ça répond. Quelqu’un est vivant, au bout de ce tuyau.'); st.set('answeredSos'); }); tl.run(async () => { await tl.until(g.flag('doc_jacket')); g.dir.spike(60); g.think('« Elle portait une veste claire. »'); });
      await tl.until(g.flag('shedPower')); g.objective('');
      // Sursaut : la porte claque dès que le courant revient et reste coincée jusqu'à la fin, impossible de sortir avant
      if (!st.is('scared')) {
        const sd = g.wd.doors.get('shed')!; g.doorHook.shed = () => { au.play('handle', { pos: [sd.box.cx, sd.y + 1, sd.box.cz], gain: 1 }); g.think('Coincée.'); return true; };
        try { if (sd.target > 0.5) g.wd.setDoor('shed', false, 5); await tl.wait(0.9); await g.scare(g.yvon, (from) => face(g, from)); await shedTalk(g, [sd.box.cx, sd.y + 1, sd.box.cz]); st.set('scared'); } finally { g.doorHook.shed = undefined; g.player.frozen = false; }
        await tl.wait(1); g.think('Lui boite. L’autre, non. Ne pas oublier.'); await tl.wait(2.5);
      } g.think('Quelqu’un avait abaissé ce levier.'); st.set('ransacked'); st.set('noNet', false); g.wd.setDoor('front', true, 3, true); const r = g.wd.doors.get('radio')!; r.locked = ''; g.wd.setDoor('radio', true, 3, true); g.sync(); for (const s of g.wd.switches.values()) if (s.id !== 'st' && !s.id.startsWith('hg')) g.wd.toggle(s.id, s.id === 'landing' || s.id === 'radio', true); });
    await g.step('window', async () => {
      herve.unlocked.add('front'); if (!g.sees([HX(6.4), HY(4.2), HZ(0.7)], 0)) herve.spawn(HX(6.35), HY(2.82), HZ(0.85), Math.PI, 'observation'); herve.seenTotal = 0; g.objective('Retourner chercher le téléphone', [{ t: 'Dans le salon, près de la box', done: false, at: 'phoneProp' }]); await tl.until(() => g.room !== 'shed'); await tl.within(16, () => herve.seenTotal > 1.1 || g.room !== ''); if (herve.seenTotal > 0.6) { g.dir.spike(78); au.play('shiver', { bus: 'music', gain: 0.7 }); g.think('À l’étage. Quelqu’un. Dans la maison.'); await tl.wait(1.6); } herve.goto([HX(7.6), HY(2.82), HZ(1.05)], 1.2); await tl.until(() => herve.arrived); await tl.within(30, () => !g.sees(herve.pos.clone().setY(4.4), 0)); });
    await g.step('escape', async () => {
      g.save(); g.danger = true; if (herve.state === 'absente') herve.spawn(HX(9.6), HY(2.82), HZ(1.6), 0, 'recherche'); herve.catchable = true; herve.onCaught = () => { void g.caught(); }; for (const d of ['front', 'back', 'radio']) herve.unlocked.add(d); const up: [number, number, number][] = [[HX(10.4), HY(2.82), HZ(1.8)], [HX(6.2), HY(2.82), HZ(3.0)], [HX(3.4), HY(2.82), HZ(2.2)], [HX(9.4), HY(2.82), HZ(1.4)]]; if (!st.is('phoneBack')) herve.search(up, 0.95);
      g.objective('Reprendre le téléphone sans se faire entendre', [{ t: 'Dans le salon, près de la box. Marcher accroupi : {C}', done: false, at: 'phoneProp' }]); tl.run(async () => { await tl.until(() => g.room === 'hall' || g.room === 'kitchen'); g.once('wet', 'La porte d’entrée est grande ouverte. Des traces d’eau montent l’escalier.'); }); await tl.until(g.flag('phoneBack')); st.set('phoneDead', false); st.set('phoneFixed'); st.d.battery = 0.34; g.phoneDead = g.phone.dead = false; g.dir.spike(72); await tl.wait(1.4);
      g.msg('inconnu', 'il est dedans. sortez par la cuisine. venez au hangar. elle est encore en vie'); await tl.wait(4); g.msg('elise', 'Restez où vous êtes. J’envoie quelqu’un.'); g.objective('Sortir sans bruit', [{ t: 'Par la porte de la cuisine. Rester accroupi : {C}', done: false, at: 'door:back' }]); const down: [number, number, number][] = [[HX(6.4), HY(0.02), HZ(6.6)], [HX(3.4), HY(0.02), HZ(3.2)], [HX(6.4), HY(0.02), HZ(7.6)], [HX(9.4), HY(0.02), HZ(6.2)], [HX(9.4), HY(0.02), HZ(2.4)]]; await tl.wait(2); if (herve.state !== 'absente') { tl.run(async () => { await g.say('herve_house', { follow: herve.body.root, ref: 3 }); }); herve.search(down, 1.15); }
      await tl.until(() => g.room === '' && g.player.pos.x > HX(12.9) || (g.room === '' && (g.player.pos.z < HZ(-1.5) || g.player.pos.x < -68.5 || g.player.pos.z > HZ(13)))); herve.catchable = false; g.danger = false; g.save(); g.dir.spike(64); });
    await g.step('shore', async () => {
      g.objective('Suivre le sentier de la grève jusqu’au hangar', [{ t: 'Passer derrière la maison, puis descendre vers la mer', done: false, at: () => shore(g) }]); tl.run(async () => { await tl.within(40, () => !g.sees(herve.pos.clone().setY(herve.pos.y + 1.2), 0.1) && herve.pos.distanceTo(g.player.pos) > 12); await tl.until(() => !g.sees(herve.pos.clone().setY(herve.pos.y + 1.2), 0.1)); herve.despawn(); }); tl.run(async () => { await tl.until(() => g.player.pos.x < -70); g.env.strike(0.9); await tl.wait(3); g.think('Le hangar de la coopérative. Il y a quelqu’un là-dedans.'); });
      await tl.until(() => inHangar(g.player.pos.x, g.player.pos.z) < 5); void terrainHeight; });
  },
};

import type { Game } from '../core/game';
import { HX, HY, HZ } from '../world/house';
import { terrainHeight } from '../world/terrain';
import { day, fire } from './days';
import { atWindow } from './stalker';
type P3 = [number, number, number];
const DR: P3 = [HX(6.75), HY(1.3), HZ(8.9)], PX = HX(6.75), WATCH = { x: -59.4, z: -130.5 };
const door = (g: Game, id: string) => g.wd.doors.get(id)!;
/** Rythme des pas dans le gravier : réguliers, ou une jambe qui traîne. C'est le seul moyen de savoir qui vient. */
async function footsteps(g: Game, who: 'yvon' | 'herve', away = false) {
  const { tl, au } = g, n = 11, limp = who === 'yvon'; g.caption(limp ? 'Des pas dans le gravier. Un long, un court. Un pied qui traîne' : 'Des pas dans le gravier. Réguliers, tranquilles');
  for (let i = 0; i < n; i++) { const k = away ? i : n - 1 - i, z = HZ(9.6) + k * 0.8, soft = limp && i % 2; au.play('step_gravel', { pos: [PX, 0.3, z], gain: soft ? 0.7 : 1.35, rate: soft ? 0.8 : 1, jitter: 0.03, ref: 3.4 }); if (soft) au.play('cloth', { pos: [PX, 0.3, z], gain: 0.8, rate: 0.7, ref: 3 }); await tl.wait(limp ? (i % 2 ? 1.05 : 0.42) : 0.62); }
}
/** Quelqu'un frappe à la porte : écouter les pas, puis ouvrir ou se taire. */
async function knock(g: Game, who: 'yvon' | 'herve', id: string) {
  const { tl, au } = g, a = who === 'yvon' ? g.yvon : g.herve, dr = door(g, 'front'); g.objective('Écouter', [{ t: 'Ne pas bouger. Les pas disent qui vient', done: false }]); g.dir.spike(64); await tl.until(() => !g.phone.open); await footsteps(g, who); await tl.wait(0.8);
  a.spawn(PX, terrainHeight(PX, -139.7) + 0.05, -139.75, Math.PI, 'evenement'); a.wantReach = 1; await tl.wait(0.5); au.play('knock', { pos: DR, gain: 1.1, ref: 3.5 }); g.caption('On frappe à la porte d’entrée'); await tl.wait(2.4); a.wantReach = 0; let open = false; g.doorHook.front = () => { open = true; return true; };
  await g.say(who === 'yvon' ? 'night_yvon' : 'night_herve', { pos: DR, ref: 4 }); g.objective('On frappe', [{ t: 'Ouvrir la porte d’entrée, ou ne pas répondre', done: false, at: 'door:front' }]); await tl.within(30, () => open); g.doorHook.front = stay(g); g.objective('');
  if (open) {
    au.play('door_open', { pos: DR, gain: 0.9 }); dr.target = 0.16; dr.speed = 1.2; g.caption('La chaîne retient la porte'); g.objective('Quelqu’un est derrière la porte', [{ t: 'Écouter ce qu’il dit', done: false, at: 'door:front' }]); a.look(g.cam.position); await tl.wait(1);
    if (who === 'yvon') { await g.say('night_yvon_in', { pos: DR, ref: 4 }); g.wd.setDoor('front', false); g.decide(id, 0); await tl.wait(0.8); }
    else { g.cut = true; g.player.frozen = true; await g.faceScare(a, 'house'); g.wd.setDoor('front', false, 6); au.play('door_close', { pos: DR, gain: 1.2 }); await tl.wait(1.2); g.lamps.power.house = true; a.spawn(PX, terrainHeight(PX, -139.7) + 0.05, -139.75, Math.PI, 'evenement'); g.ui.fade(0, 0.6); g.cut = false; g.player.frozen = false; await tl.wait(0.6); await g.say('night_herve_in', { pos: DR, ref: 4 }); g.decide(id, 0); g.think('La chaîne a tenu. De justesse.'); await tl.wait(2); }
  } else { au.play('knock', { pos: DR, gain: 0.8, ref: 3.5 }); await tl.wait(1.8); if (who === 'herve') await g.say('night_herve_no', { pos: DR, ref: 4 }); g.decide(id, 1); }
  a.look(null); a.despawn(); a.seenTotal = 0; g.objective('Écouter', [{ t: 'Les pas s’éloignent', done: false }]); await footsteps(g, who, true); if (!open) g.think(who === 'herve' ? 'Des pas réguliers. Ce n’était pas Yvon.' : 'Il boitait. C’était vraiment lui.'); await tl.wait(1.5);
}
/** La nuit, on ne sort pas. */
const stay = (g: Game) => () => { g.think('Pas la nuit. Pas toute seule.'); return true; };
async function sleep(g: Game) { const { tl, st } = g; st.set('slept', false); st.set('canSleep'); g.objective('Essayer de dormir', [{ t: 'Viser le canapé du salon, puis {E}', done: false, at: 'sofa' }]); await tl.until(g.flag('slept')); st.set('canSleep', false); g.objective(''); g.cut = true; g.player.frozen = true; await g.black(1.8); await tl.wait(0.8); }
const SHUTTERS = ['salonS', 'salonW', 'cuisineS', 'cuisineE', 'chambreS'];
async function wake(g: Game, n: number, title: string, date: string, minutes: number, jour = 0) {
  const { st, tl } = g; g.cut = true; g.player.frozen = true; g.ui.fade(1, 0); st.set('nuit', n); st.set('jour', jour); fire(g, false); for (const k of SHUTTERS) { const s = g.wd.shutters.get(k)!; s.target = jour ? 0 : 1; s.k = jour ? 0.02 : 0.98; } st.d.minutes = minutes; g.lamps.power.house = true; for (const d of ['front', 'back']) { g.wd.setDoor(d, false, 9, true); door(g, d).locked = 'interieur'; }
  g.player.place(HX(4.15), HY(0.02), HZ(4.75), 0.55); g.wd.toggle('hall', !jour, true); g.wd.toggle('salonL', !jour, true); if (jour) g.wd.toggle('kitchen', false, true); g.env.go(jour ? 'day' : n === 3 ? 'storm' : 'drizzle'); g.ui.card(title, date); await tl.wait(4); g.ui.card(''); await tl.wait(1); g.pipe.snap = 3; g.ui.fade(0, 2.4); g.cut = false; g.player.frozen = false;
}
/** Une journée : réveil, tâches, puis le canapé en attendant la nuit. */
async function daytime(g: Game, n: number, title: string, date: string, minutes: number) {
  await wake(g, n + 1, title, date, minutes, n); g.doorHook.front = g.doorHook.back = () => { if (g.st.is('dehors')) return false; g.think('Le sentier est sous l’eau. Je reste à l’intérieur.'); return true; }; try { await day(g, n); await sleep(g); } finally { g.doorHook.front = g.doorHook.back = undefined; g.st.set('dehors', false); fire(g, false); }
}
/** Trois nuits de plus dans la maison, le sentier sous l'eau et le téléphone noyé. */
export async function nights(g: Game) {
  const { tl, au, st, yvon, herve } = g, first = st.d.seed % 2 ? 'yvon' : 'herve'; const hooks = () => { g.doorHook.front = g.doorHook.back = stay(g); }; const free = () => { g.doorHook.front = g.doorHook.back = undefined; };
  await g.step('home', async () => {
    herve.despawn(); await footsteps(g, 'herve', true); g.think('Il est ressorti par-devant.'); let f = false, b = false; const F = door(g, 'front'), B = door(g, 'back'), inside = () => g.room !== '' && g.room !== 'shed';
    tl.run(async () => { await tl.until(inside); await tl.wait(1); g.once('wet', 'La porte d’entrée est grande ouverte. Des traces d’eau montent l’escalier.'); });
    await g.tasks('S’enfermer dans la maison', [['Rentrer par la cuisine', inside, 'door:back'], ['Fermer la porte de la cuisine', () => { if (!b && inside() && B.target < 0.5) { b = true; B.locked = 'interieur'; au.play('keys', { pos: [B.box.cx, B.y + 1, B.box.cz], gain: 0.7 }); } return b; }, 'door:back'], ['Fermer la porte d’entrée', () => { if (!f && inside() && F.target < 0.5) { f = true; F.locked = 'interieur'; au.play('keys', { pos: DR, gain: 0.7 }); } return f; }, 'door:front']]);
    hooks(); try { tl.run(async () => { await tl.wait(1); g.think('Le téléphone a pris l’eau. Il s’allume, il s’éteint. Laisser sécher.'); await tl.wait(5); g.think('Et le sentier est sous la mer. Personne ne passe avant que ça baisse.'); }); await sleep(g); } finally { free(); } });
  if (!st.is('s_night2')) await g.step('day1', () => daytime(g, 1, 'Vendredi', '15 novembre 2019 · 14 h 10', 14 * 60 + 10));
  await g.step('night2', async () => {
    await wake(g, 2, 'Deuxième nuit', 'vendredi 15 novembre 2019 · 23 h 20', 23 * 60 + 20); hooks(); try {
      if (!st.is('winDone')) await atWindow(g);
      const B = door(g, 'back'); B.locked = ''; g.doorHook.back = undefined; g.wd.setDoor('back', true, 9, true); await tl.wait(2); au.play('door_open', { pos: [B.box.cx, B.y + 1, B.box.cz], gain: 1, ref: 4 }); g.caption('Une porte grince, dans la cuisine'); g.dir.spike(58);
      await g.tasks('Une porte a grincé', [['Aller fermer la porte de la cuisine', () => B.target < 0.5 && g.room !== '', 'door:back']]); B.locked = 'interieur'; g.doorHook.back = stay(g); au.play('keys', { pos: [B.box.cx, B.y + 1, B.box.cz], gain: 0.7 }); g.think('Je l’avais fermée. J’en suis sûre.'); await tl.wait(3);
      await knock(g, first, first === 'yvon' ? 'nuity' : 'nuith'); await sleep(g); } finally { free(); } });
  if (!st.is('s_night3')) await g.step('day2', () => daytime(g, 2, 'Samedi', '16 novembre 2019 · 11 h 30', 11 * 60 + 30));
  await g.step('night3', async () => {
    await wake(g, 3, 'Troisième nuit', 'dimanche 17 novembre 2019 · 02 h 50', 26 * 60 + 50); hooks(); try {
      g.wd.toggle('radio', true, true); await tl.wait(2); for (let i = 0; i < 6; i++) au.play('step_wood', { pos: [HX(9.8 - i * 0.5), HY(2.9), HZ(1.8)], gain: 1.2, delay: i * 0.62, ref: 3 }); g.caption('Des pas à l’étage'); g.dir.spike(70); await tl.wait(4.2); g.think('Il y a de la lumière en haut. Dans la pièce radio.');
      tl.run(async () => { await tl.until(() => g.room === 'radio' || g.player.pos.y > HY(2.6)); if (!g.sees([WATCH.x, terrainHeight(WATCH.x, WATCH.z) + 1.3, WATCH.z], 0.05)) { yvon.spawn(WATCH.x, terrainHeight(WATCH.x, WATCH.z), WATCH.z, Math.PI, 'observation'); yvon.look(g.cam.position); } });
      await g.tasks('Quelqu’un marche à l’étage', [['Monter éteindre la lumière de la pièce radio', () => !g.lamps.lamps.get('radio')!.on, 'switch:radio']]); g.env.strike(1); g.brown(1.2); await tl.wait(1.5); g.think('Personne. Mais le fauteuil est encore tiède.'); await tl.wait(3); yvon.despawn(); yvon.seenTotal = 0;
      const o = first === 'yvon' ? 'herve' : 'yvon'; await knock(g, o, o === 'yvon' ? 'nuity' : 'nuith'); await sleep(g); } finally { free(); } });
  if (!st.is('s_night4')) await g.step('day3', () => daytime(g, 3, 'Dimanche', '17 novembre 2019 · 15 h 40', 15 * 60 + 40));
  await g.step('night4', async () => {
    await wake(g, 4, 'Quatrième nuit', 'dimanche 17 novembre 2019 · 23 h 50', 23 * 60 + 50); hooks(); try { await tl.wait(1.5); g.think('La mer descend. Demain, je pars.'); await tl.wait(3.5); au.play('door_open', { pos: DR, gain: 1.1, ref: 4 }); g.caption('Une clé tourne dans la serrure'); g.objective('Écouter', [{ t: 'Ne pas bouger. Quelqu’un est entré', done: false }]); g.dir.spike(82); g.brown(1.5); await tl.wait(1.6);
      for (let i = 0; i < 8; i++) au.play('step_wood', { pos: [HX(6.4), HY(0.2 + i * 0.35), HZ(6.6 - i * 0.5)], gain: 1.3, delay: i * 0.55, ref: 3.4 }); g.caption('Des pas réguliers montent l’escalier'); g.think('Il n’a même pas frappé. Il avait la clé.'); await tl.wait(5); } finally { free(); door(g, 'back').locked = ''; door(g, 'front').locked = ''; } });
}

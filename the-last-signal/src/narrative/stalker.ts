import * as THREE from 'three';
import type { Game } from '../core/game';
import { PARK } from '../interactions/registry';
import { HX, HY, HZ } from '../world/house';
import { rescue, safe, warn } from './maud';
import { strangle, type Grip } from './grip';
import type { Actor } from '../entities/actor';
import { terrainHeight } from '../world/terrain';
/** L'auto-stoppeuse revient (en alliée si Camille l'a fait monter) : la station en plein jour, le chemin du retour, puis la fenêtre du salon, la nuit. */
type P3 = [number, number, number];
const SHOP: P3 = [39.2, 0.15, -0.35], WIN: P3 = [HX(2.9), HY(1.5), HZ(8.82)], inside = (g: Game) => g.room !== '' && g.room !== 'shed' && g.player.pos.z < -141.3 && Math.abs(g.player.pos.x + 59.5) < 7;
/** Premier jour : plus rien à manger. Aller à pied à la station, tomber sur elle, rentrer avec elle dans le dos. */
export async function groceries(g: Game) {
  const { tl, au, st, stop: a } = g, F = g.wd.doors.get('front')!; if (st.is('courses')) return; g.point('courses'); const done = g.flag('j_bouffe');
  await tl.wait(1); g.think('Les placards sont vides. Je n’ai rien mangé depuis hier.'); st.set('dehors'); F.locked = '';
  try {
    if (!done()) {
      tl.run(async () => { await tl.wait(4.5); g.think('La mer est redescendue. Le chemin de la station est praticable, pour une heure ou deux.'); });
      if (!st.is('metBack')) {
        tl.run(async () => { await tl.until(() => g.near(42, 0.5, 16) && g.room !== 'shop'); await tl.until(() => !g.sees([SHOP[0], 1.5, SHOP[2]], 0.05) || g.room === 'shop'); if (!a.visible) a.spawn(...SHOP, -Math.PI / 2, 'evenement'); });
        await g.tasks('Trouver à manger', [['Aller à pied à la station Lannic', () => g.room === 'shop', 'door:shop']]); await meet(g);
      } else { a.spawn(...SHOP, Math.PI / 2, 'observation'); a.look(g.cam.position); }
      await g.tasks('Trouver à manger', [['Se servir dans le rayon du fond', done, 'job:bouffe']]); await tl.wait(1.5);
    }
    let stopIt = false; tl.run(() => follow(g, () => stopIt)); tl.run(async () => { await tl.until(() => g.room === ''); g.once('wires', 'Et ma voiture est morte. Quelqu’un a arraché les fils, sous le capot.'); await tl.until(() => stopIt || g.near(PARK.x, PARK.z, 4)); });
    await g.tasks('Rentrer à la maison', [['Reprendre le sentier jusqu’à la maison', () => inside(g), 'door:front']]); await tl.wait(0.8); stopIt = true;
    g.wd.setDoor('front', false, 5); await tl.within(4, () => F.open < 0.02); F.locked = 'interieur'; au.play('keys', { pos: [F.box.cx, F.y + 1, F.box.cz], gain: 0.8 }); g.think(st.is('maud') ? 'Fermé à clé. Il s’est arrêté au portail. Il regarde la maison.' : 'Fermé à clé. Elle est restée au portail. Elle regarde la maison.'); await tl.wait(5); st.set('courses');
  } finally { st.set('dehors', false); }
}
/** Dans la boutique : elle tourne le dos, elle se retourne d'un coup, le visage collé au joueur. */
async function meet(g: Game) {
  const { tl, au, st, stop: a, player: p } = g, L = (id: string) => g.say(id, { follow: a.body.bones.head, ref: 3 }); if (!a.visible) a.spawn(...SHOP, -Math.PI / 2, 'evenement');
  try {
    p.frozen = true; await tl.wait(0.45); await g.scare(a, undefined, 'face'); a.body.terror(false); a.look(g.cam.position); if (!st.is('maud')) await L('back_1'); const f = a.pos.clone(), d = f.clone().sub(p.pos).setY(0).normalize(); let r = 0; for (const k of [0.3, 0.5, 0.7]) if (g.phys.free(f.x + d.x * k, f.z + d.z * k, f.y, 0.2, 1.7, 0.3)) r = k; else break;
    for (const k of [0, 0.4]) au.play('step_tile', { pos: [f.x, f.y, f.z], gain: 0.6, delay: k }); g.inter.tween(0.9, (k) => { const e = k * k * (3 - 2 * k); a.pos.set(f.x + d.x * r * e, f.y, f.z + d.z * r * e); });
    if (st.is('maud')) { await warn(g); st.set('metBack'); } else { await g.say('back_c', { gain: 0.95 }); await L('back_2'); const k = await g.choose('Lui répondre…', ['« Je suis désolée, pour la route. »', '« Laissez-moi tranquille. »']); st.set('sorry', !k); await L('back_3'); st.set('metBack'); } g.dir.spike(60);
  } finally { a.body.terror(false); g.cut = false; p.frozen = p.lookFrozen = false; }
  g.think(st.is('maud') ? 'Une cagoule. Toutes les portes, une par une.' : 'Elle sait où je dors.');
}
/** Elle suit le joueur à distance et ne bouge que lorsqu'on ne la regarde pas. Si Maud est une amie, c'est l'homme à la cagoule qui suit. */
async function follow(g: Game, stop: () => boolean) {
  const { tl, au, player: p } = g, him = g.st.is('maud'), a: Actor = him ? g.herve : g.stop, trail: THREE.Vector3[] = []; await tl.until(() => g.room === '' || stop());
  if (him) { const m = g.stop, P: P3 = [35.5, terrainHeight(35.5, -11), -11], hid = (q: P3) => !g.sees([q[0], q[1] + 1.3, q[2]], 0.12); await tl.until(() => stop() || (p.pos.z < -27 && hid(P))); if (stop()) return; m.look(null); m.despawn(); m.seenTotal = 0; a.body.hood(true); a.catchable = false; a.spawn(...P, Math.PI, 'evenement'); } else if (!a.visible) a.spawn(41.2, 0.15, 0.4, Math.PI / 2, 'evenement'); a.look(g.cam.position); const h = new THREE.Vector3(); let last = tl.t, step = 0, told = 0, seen = 0, out = false;
  await tl.until(() => {
    const dt = Math.min(tl.t - last, 0.1); last = tl.t; if (stop()) return true; if (!trail.length || trail[trail.length - 1].distanceTo(p.pos) > 0.9) trail.push(p.pos.clone()); h.copy(a.pos).setY(a.pos.y + 1.3); const D = a.pos.distanceTo(p.pos), see = g.sees(h, 0.12);
    if (see && out) { seen += dt; if (seen > 0.35 && told < 1) { told = 1; g.think(him ? 'Quelqu’un me suit. Une cagoule.' : 'Elle me suit.'); g.dir.spike(55); au.play('shiver', { bus: 'music', gain: 0.6 }); } if (told === 1 && seen > 1.2 && p.pos.z < -60) { told = 2; g.think(him ? 'Il ne bouge jamais quand je le regarde.' : 'Elle ne bouge jamais quand je la regarde.'); } }
    if (!see && D > 10 && trail.length > 2 && a.pos.z > -124) {
      out = true; let v = (D > 34 ? 14 : 4.4) * dt; while (v > 0 && trail.length > 2) { const t = trail[0], d = a.pos.distanceTo(t); if (d <= v) { a.pos.copy(t); trail.shift(); v -= d; } else { a.pos.lerp(t, v / d); v = 0; } }
      a.yaw = Math.atan2(p.pos.x - a.pos.x, p.pos.z - a.pos.z); step -= dt; if (step < 0) { step = 0.44; au.play('step_gravel', { pos: [a.pos.x, a.pos.y, a.pos.z], gain: 1.5, ref: 4 }); if (told < 1 && D < 16) g.once('stepsBack', 'Des pas, derrière moi.'); }
    }
    return false;
  });
  await tl.within(25, () => !g.sees(h.copy(a.pos).setY(a.pos.y + 1.3), 0.1)); await tl.wait(0.5); a.look(null); a.despawn(); a.seenTotal = 0; if (him) a.body.hood(false);
}
/** Deuxième nuit : elle frappe à la vitre, elle parle… et Hervé, cagoulé, l'attrape par le cou. */
export async function atWindow(g: Game) {
  const { tl, au, st, stop: a, herve: h, player: p } = g, S = g.wd.shutters.get('salonS')!, L = (id: string) => g.say(id, { follow: a.body.bones.head, ref: 2.6 }), y = Math.max(terrainHeight(WIN[0], HZ(9.5)), HY(-0.3)) + 0.14, zA = HZ(9.42), knock = (gain: number) => { for (const k of [0, 0.22, 0.44]) au.play('knock_soft', { pos: WIN, gain, ref: 4, delay: k }); };
  await tl.wait(1); g.think('La nuit, déjà. Toujours pas de réseau.'); await tl.wait(2.8); knock(1.5); g.caption('On frappe à une vitre'); g.dir.spike(55); await tl.wait(2); au.play('shutter', { pos: WIN, gain: 1.2, ref: 3 }); S.target = 0; g.caption('Le volet du salon s’ouvre, de l’extérieur'); await tl.wait(1.2);
  a.spawn(WIN[0], y, zA, Math.PI, 'evenement'); a.pos.y = y; a.look(g.cam.position); a.wantReach = 0.9; let near = false; tl.run(async () => { while (!near) { await tl.wait(3.4); if (!near) knock(1.3); } });
  await g.tasks('On frappe à la fenêtre du salon', [['Aller voir à la fenêtre', () => g.near(WIN[0], HZ(8), 1.35) && p.pos.y < HY(1), WIN]]); near = true; a.wantReach = 0;
  g.cut = true; p.frozen = p.lookFrozen = true; if (g.phone.open) g.togglePhone(false, true); const x0 = p.pos.x, z0 = p.pos.z, y0 = p.yaw, q0 = p.pitch, X = WIN[0] - 0.33, Z = HZ(8.12), on = g.fl.on, pw = g.lamps.power.house, fov = g.cam.fov, zoom = (v: number) => { g.cam.fov = v; g.cam.updateProjectionMatrix(); }; let shake = 0, grab = false, saved = false, G: Grip | null = null; const maud = st.is('maud');
  const light = (o: THREE.Vector3, k: number) => { g.fl.on = true; g.fl.dim = k; g.fl.under = o.clone().setY(o.y + 1.6); g.fl.from = new THREE.Vector3(o.x + 0.42, o.y + 1.95, HZ(8.98)); };
  try {
    a.pos.x = WIN[0] - 0.33; g.objective(''); light(a.pos, 0.16); p.pos.x = X; p.pos.z = Z; g.cam.position.set(X, p.pos.y + 1.6, Z); p.look(a.pos.x, y + 1.55, zA); const y1 = y0 + Math.atan2(Math.sin(p.yaw - y0), Math.cos(p.yaw - y0)), q1 = p.pitch; p.pos.x = x0; p.pos.z = z0; p.yaw = y0; p.pitch = q0;
    g.inter.tween(1, (t) => { const k = t * t * (3 - 2 * t); p.pos.x = x0 + (X - x0) * k; p.pos.z = z0 + (Z - z0) * k; p.yaw = y0 + (y1 - y0) * k; p.pitch = q0 + (q1 - q0) * k; zoom(fov + (40 - fov) * k); }); await tl.wait(1.3);
    if (maud) await L('maud_7'); else { await L('win_1'); await tl.wait(0.7); await L('win_2'); await tl.wait(0.9); }
    // Il arrive dans son dos pendant qu'elle supplie
    h.body.hood(true); tl.run(async () => { await tl.wait(maud ? 0.1 : 3.2); h.spawn(a.pos.x + 0.1, y, HZ(11.4), Math.PI, 'evenement'); h.pos.y = y; h.look(g.cam.position); const z = h.pos.z; g.inter.tween(3.6, (k) => { if (!grab) h.pos.z = z + (HZ(10.05) - z) * k; }); await tl.wait(2.2); if (!grab) a.body.brace = 0.7; });
    if (maud) { await tl.wait(1.5); saved = !(await g.choose('Maud frappe à la vitre. Il arrive…', ['La faire entrer, vite', 'Ne pas ouvrir'])); g.decide('fenetre', saved ? 0 : 1); p.frozen = p.lookFrozen = true; if (saved) { st.set('maudVit'); g.ui.fade(1, 0.12); await tl.wait(0.2); grab = true; await rescue(g, h, X, y, light); S.target = 1; } }
    if (!saved) {
    await L('win_3'); grab = true; g.ui.clearSubs(); au.still(true); a.body.brace = 0; const gr = (G = strangle(h, a)), hz = h.pos.z, hx = h.pos.x; g.inter.tween(0.12, (k) => { h.pos.z = hz + (zA + 0.33 - hz) * k; h.pos.x = hx + (a.pos.x + 0.13 - hx) * k; h.pos.y = y + 0.13 * k; gr.k = k; });
    au.play('scare_her', { gain: 1.2, bus: 'sfx', jitter: 0 }); const cry = au.play('shriek', { gain: 1.9, bus: 'sfx', jitter: 0 }); au.play('impact', { gain: 1.2 }); g.dir.spike(100); p.shake = 2.4; a.body.terror(true); light(new THREE.Vector3(a.pos.x + 0.04, y - 0.05, zA - 0.12), 0.22); g.caption('Elle hurle'); const ax = a.pos.x; shake = 1; g.inter.tween(0.5, (k) => zoom(40 + 9 * k));
    tl.run(async () => { let n = 0; await tl.until(() => { const t = tl.t; if (shake > 0) { a.pos.x = ax + Math.sin(t * 9.4) * 0.035 * shake; a.pos.y = y + Math.sin(t * 13) * 0.02 * shake; a.pos.z = zA + Math.sin(t * 7.1) * 0.035 * shake; h.pos.x = ax + 0.13 + Math.sin(t * 9.4 - 0.5) * 0.022 * shake; if (t > n) { n = t + 0.24 + Math.random() * 0.3; au.play('knock_soft', { pos: WIN, gain: 1.7 * shake, ref: 4, rate: 0.75 }); } } return shake < 0; }); });
    // Elle se débat, de moins en moins fort…
    const ease = (s: number, life: number) => { const l0 = gr.life; g.inter.tween(s, (k) => { gr.life = l0 + (life - l0) * k; }); }; await tl.wait(1.7); g.inter.tween(0.2, (k) => { gr.glass = k; }); await tl.wait(0.9); p.shake = 1; cry.stop(0.5); au.play('choke', { pos: WIN, gain: 1.7, ref: 4, jitter: 0 }); g.caption('Elle étouffe'); g.inter.tween(0.25, (k) => { gr.glass = 1 - k; }); ease(1.6, 0.6); await tl.wait(1.7); p.shake = 0.5; shake = 0.6; ease(1.4, 0.25); await tl.wait(1.5); shake = 0.25; ease(1.1, 0); await tl.wait(1.2);
    // … puis elle tombe dans les pommes, et il la laisse glisser
    shake = -1; a.body.terror(false); a.look(null); a.body.faint = 1; light(new THREE.Vector3(ax + 0.05, y + 0.06, zA + 0.05), 0.3); await tl.wait(1.5); g.inter.tween(0.45, (k) => { gr.k = 1 - k; }); await tl.wait(0.15); const y2 = a.pos.y; g.inter.tween(1.1, (k) => { a.pos.y = y2 - 1.25 * k * k; a.pos.z = zA + 0.12 * k; }); await tl.wait(1.05); au.play('step_grass', { pos: [ax, y, zA], gain: 1.6, rate: 0.55, ref: 3 }); au.play('cloth', { pos: [ax, y, zA], gain: 1.4, rate: 0.7, ref: 3 }); g.caption('Un corps tombe dans l’herbe'); gr.stop(); a.despawn(); au.still(false); a.seenTotal = 0; await tl.wait(1.3);
    // Il relève les yeux, s'approche de la vitre, et il sourit
    const hx2 = h.pos.x, hz2 = h.pos.z, hy2 = h.pos.y; h.look(g.cam.position); g.inter.tween(1.6, (t) => { const k = t * t * (3 - 2 * t); h.pos.set(hx2 + (X - hx2) * k, hy2 + (y - hy2) * k, hz2 + (HZ(9.34) - hz2) * k); zoom(49 - 17 * k); light(h.pos, 0.2); }); await tl.wait(1.7); au.play('behind', { gain: 1.3 }); h.body.smile = 1; g.inter.tween(3.4, (k) => zoom(32 - 11 * k)); g.caption('Il sourit'); await tl.wait(3); au.play('shiver', { bus: 'music', gain: 0.9 }); await tl.wait(0.8);
    // La lumière saute : il n'est plus là
    g.lamps.power.house = false; g.fl.under = g.fl.from = null; g.fl.on = false; au.play('breaker', { gain: 0.7 }); await tl.wait(0.7); h.look(null); h.despawn(); g.lamps.power.house = pw; zoom(fov); p.shake = 0.5; await tl.wait(2.2); S.target = 1; au.play('shutter', { pos: WIN, gain: 1.4, ref: 3 }); await tl.wait(1); }
  } finally { G?.stop(); au.still(false); zoom(fov); grab = true; shake = -1; h.look(null); h.despawn(); h.seenTotal = 0; h.body.hood(false); a.body.terror(false); a.look(null); a.despawn(); g.fl.under = g.fl.from = null; g.fl.dim = 1; g.fl.on = on; g.lamps.power.house = pw; g.cut = false; p.frozen = p.lookFrozen = false; }
  await after(g, saved);
}
async function after(g: Game, saved: boolean) {
  const { tl, st } = g; if (saved) { await safe(g); st.set('winDone'); g.objective('Se calmer', [{ t: 'Respirer. Maud est en sécurité', done: false }]); g.think('Elle s’est enfermée dans la chambre, à l’étage.'); await tl.wait(4.5); g.think('Une cagoule. Je n’ai vu que ses yeux. Et je n’ai plus de téléphone.'); await tl.wait(4.5); return; }
  st.set('winDone'); g.objective('Se calmer', [{ t: 'Respirer. Ne plus regarder dehors', done: false }]); g.think(st.is('maud') ? 'Maud… Elle me suppliait d’ouvrir. Et je n’ai pas bougé.' : 'Il l’a… Il l’a tuée. Sous mes yeux.'); await tl.wait(4.5); g.think('Une cagoule. Je n’ai vu que ses yeux. Et je n’ai plus de téléphone.'); await tl.wait(4.5);
}

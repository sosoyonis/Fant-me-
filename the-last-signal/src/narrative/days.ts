import * as THREE from 'three';
import type { Game } from '../core/game';
import { group } from '../world/geo';
import { HX, HY, HZ } from '../world/house';
import { terrainHeight } from '../world/terrain';
import { groceries } from './stalker';
/** Les journées passées dans la maison, entre deux nuits : une chose à faire dans chaque pièce, et une chose qui cloche à chaque fois. */
type P3 = [number, number, number];
const U = 2.8, FRONT: P3 = [HX(6.75), HY(0.5), HZ(8.8)], PHONE: P3 = [HX(7.72), HY(0.95), HZ(8.05)], GATE: [number, number] = [-59.2, -131.5];
interface Job { id: string; day: number; x: number; y: number; z: number; w: number; h: number; d: number; label: string; hold?: number; reach?: number; need?: string; done: (g: Game, at: P3) => void }
const seq = (g: Game, id: string, at: P3, n: number, gap: number, o: { gain?: number; rate?: number } = {}) => { for (let i = 0; i < n; i++) g.au.play(id, { pos: at, delay: i * gap, gain: 0.8, ...o }); };
/** Elle se lave le visage, relève la tête : dans la glace, quelqu'un se tient derrière elle. Seulement dans la glace. */
async function washed(g: Game) {
  const { tl, au } = g, p = g.player, h = g.herve, x0 = p.pos.x, z0 = p.pos.z, GX = HX(10.3), fov = g.cam.fov, zoom = (v: number) => { g.cam.fov = v; g.cam.updateProjectionMatrix(); }, face = () => p.look(GX, HY(U + 1.6), HZ(5.09)); g.cut = true; p.frozen = p.lookFrozen = true;
  try {
    await tl.until(() => g.mode === 'play'); g.ui.fade(1, 0.35); await tl.wait(0.9); p.pos.x = GX; p.pos.z = HZ(5.95); g.wd.toggle('bath', true, true); await tl.wait(0.3); face(); zoom(44); g.ui.fade(0, 1.1); await tl.wait(1.8); g.think('J’ai une tête à faire peur.'); await tl.wait(3.2);
    au.play('drip', { pos: [GX, HY(U + 0.9), HZ(5.3)], gain: 1, rate: 0.7 }); g.caption('Elle ferme les yeux, de l’eau plein le visage'); g.ui.fade(1, 0.25); await tl.wait(1.1); au.still(true); zoom(33); if (h.state === 'absente') { h.body.hood(true); h.body.smile = 1; g.ghost = { body: h.body, x: HX(10.74), z: HZ(6.62) }; } await tl.wait(0.25);
    g.ui.fade(0, 0.05); await tl.wait(0.75); au.play('impact', { gain: 1 }); au.play('shiver', { bus: 'music', gain: 1 }); p.shake = 1.6; g.dir.spike(90); if (g.ghost) { g.ghost.x = HX(10.68); g.ghost.z = HZ(6.3); } await tl.wait(1.1); g.ui.fade(1, 0.02); await tl.wait(0.22);
  } finally { zoom(fov); p.pos.x = x0; p.pos.z = z0; g.ghost = null; if (h.state === 'absente') { h.body.hood(false); h.body.smile = 0; } au.still(false); g.ui.fade(0, 0.1); g.cut = false; p.frozen = p.lookFrozen = false; }
  await tl.wait(1.4); g.think('Il n’y a personne. Il était là. Juste derrière moi.');
}
const JOBS: Job[] = [
  { id: 'cafe', day: 1, x: 8.45, y: 1.02, z: 8.38, w: 0.4, h: 0.36, d: 0.4, label: 'Faire un café', hold: 1.4, done: (g, at) => { g.au.play('boil', { pos: at, gain: 0.8 }); g.think('Du café. Enfin quelque chose de normal.'); } },
  { id: 'visage', day: 1, x: 10.3, y: U + 0.95, z: 5.25, w: 0.6, h: 0.5, d: 0.5, label: 'Me laver le visage', hold: 1.4, done: (g, at) => { seq(g, 'drip', at, 7, 0.16, { gain: 1, rate: 0.8 }); g.tl.run(() => washed(g)); } },
  { id: 'machine', day: 1, x: 8.5, y: 0.5, z: 1.0, w: 0.65, h: 0.9, d: 0.65, label: 'Laver mes affaires mouillées', hold: 1.2, done: (g, at) => { g.au.play('cloth', { pos: at, gain: 1 }); g.au.play('handle', { pos: at, gain: 0.8, delay: 0.5 }); g.think('Une machine, et j’aurai au moins des vêtements secs.'); } },
  { id: 'feu', day: 1, x: 2.55, y: 0.35, z: 0.62, w: 1.1, h: 0.7, d: 0.5, label: 'Allumer un feu dans la cheminée', hold: 1.8, reach: 2.2, done: (g, at) => { g.au.play('torch', { pos: at, gain: 0.7, rate: 1.4 }); seq(g, 'branch', at, 3, 0.7, { gain: 0.35, rate: 1.5 }); fire(g, true); g.think('Voilà. On dirait presque des vacances.'); } },
  { id: 'mot', day: 1, x: 6.72, y: 0.05, z: 8.4, w: 0.4, h: 0.14, d: 0.4, label: 'Ramasser le papier', reach: 2.4, need: 'motLa', done: (g) => { g.it('dayNote').visible = false; g.read('dayNote'); } },
  { id: 'mere', day: 1, x: 7.72, y: 0.95, z: 8.05, w: 0.4, h: 0.4, d: 0.8, label: 'Décrocher', need: 'mereSonne', done: () => {} },
  { id: 'bouffe', day: 1, x: 104, y: 0.7, z: 148.48, w: 2.6, h: 1.3, d: 0.3, label: 'Prendre à manger', hold: 1.6, reach: 2.3, need: 'metBack', done: (g, at) => { seq(g, 'cloth', at, 3, 0.4, { gain: 1 }); g.au.play('handle', { pos: at, gain: 0.5, rate: 1.5, delay: 0.6 }); g.think('Des raviolis, du pain, du chocolat. Je laisse vingt euros sur le comptoir.'); } },
  { id: 'linge', day: 2, x: 8.5, y: 0.5, z: 1.0, w: 0.65, h: 0.9, d: 0.65, label: 'Vider la machine', hold: 1.2, done: (g, at) => { g.au.play('cloth', { pos: at, gain: 1 }); g.au.play('shiver', { bus: 'music', gain: 0.5, delay: 1 }); g.dir.spike(48); g.think('Une casquette « Station Lannic ». Au milieu de MON linge.'); } },
  { id: 'chasse', day: 2, x: 11.6, y: 0.7, z: 0.6, w: 0.5, h: 0.8, d: 0.6, label: 'Tirer la chasse', done: (g, at) => { g.au.play('step_water', { pos: at, gain: 1, rate: 0.6 }); seq(g, 'drip', at, 9, 0.2, { gain: 0.8, rate: 0.7 }); g.think('La lunette était relevée. Je suis seule, ici.'); } },
  { id: 'armoire', day: 2, x: 4.1, y: U + 1.0, z: 5.15, w: 1.2, h: 1.6, d: 0.2, label: 'Ranger mes vêtements dans l’armoire', hold: 1.2, done: (g, at) => { g.au.play('creak', { pos: at, gain: 1 }); g.think('Des traits gravés à l’intérieur. Quarante-sept.'); } },
  { id: 'dossiers', day: 2, x: 5.1, y: U + 1.1, z: 1.35, w: 0.35, h: 1.4, d: 1.2, label: 'Fouiller les dossiers d’Élise', hold: 1.6, done: (g, at) => { seq(g, 'paper', at, 3, 0.4); g.think('Un reçu : un gros cadenas, payé par H. Lannic. Daté de lundi.'); } },
  { id: 'fenetre', day: 2, x: 6.75, y: U + 1.45, z: 8.72, w: 1.0, h: 1.2, d: 0.3, label: 'Regarder par la fenêtre', reach: 2.4, need: 'bruitDehors', done: () => {} },
  { id: 'meteo', day: 3, x: 10.05, y: U + 1.0, z: 0.72, w: 1.3, h: 0.5, d: 0.5, label: 'Écouter la météo marine', hold: 1.2, done: (g, at) => { const h = g.au.play('static', { pos: at, gain: 0.5, loop: true, ref: 2 }); g.tl.run(async () => { try { await g.tl.wait(1.2); g.ui.say('Météo marine', '« … la mer redescend cette nuit. Sentiers côtiers praticables au matin. »', 6); await g.tl.wait(6.5); g.think('Encore une nuit. Une seule.'); } finally { h.stop(0.3); } }); } },
  { id: 'sac', day: 3, x: 1.7, y: U + 0.5, z: 6.75, w: 1.9, h: 0.7, d: 1.4, reach: 2.4, label: 'Préparer mon sac', hold: 1.4, done: (g, at) => { seq(g, 'cloth', at, 3, 0.45, { gain: 1 }); g.think('Prête. Demain matin, je file.'); } },
  { id: 'repas', day: 3, x: 10.25, y: 0.9, z: 6.25, w: 1.2, h: 0.4, d: 0.8, label: 'Manger ce qui reste', hold: 1.6, done: (g, at) => { g.au.play('handle', { pos: at, gain: 0.6, rate: 1.5 }); g.think('Une pomme et du pain sec. Il manque une assiette, dans le placard.'); } },
  { id: 'double', day: 3, x: 7.72, y: 0.95, z: 8.05, w: 0.4, h: 0.4, d: 0.8, label: 'Chercher le double des clés', hold: 1.2, done: (g, at) => { g.au.play('drawer', { pos: at, gain: 0.8 }); g.dir.spike(55); g.think('L’étiquette est là. Pas le double. Quelqu’un a la clé d’ici.'); } },
  { id: 'fixe', day: 3, x: 7.72, y: 0.95, z: 8.05, w: 0.4, h: 0.4, d: 0.8, label: 'Décrocher', need: 'fixeSonne', done: () => {} },
];
const key = (id: string) => 'j_' + id;
/** Feu de la cheminée : flammes et lumière. */
export function fire(g: Game, on: boolean) { g.it('flames').visible = on; g.lamps.set('fire', on); }
/** Déclaré une fois au chargement : objets et interactions des journées. */
export function registerDays(g: Game) {
  const { wd } = g, root = g.it('ship').parent!, add = (id: string, o: THREE.Object3D, p: P3, ry = 0) => { o.position.set(...p); o.rotation.y = ry; o.visible = false; root.add(o); wd.items.set(id, o); };
  add('dayNote', group(wd.mats, (q) => { q.box('paper', 0, 0, 0, 0.15, 0.002, 0.21, { bevel: 0 }); }, { sky: 0.3 }), [HX(6.72), HY(0.018), HZ(8.4)], 0.4);
  const fl = group(wd.mats, (q) => { for (const [x, h, r] of [[-0.16, 0.24, 0.05], [-0.06, 0.36, 0.06], [0.05, 0.3, 0.06], [0.16, 0.2, 0.05]]) q.lathe('ceramic', x, 0.12, 0.2, [[0, 0], [r, 0.04], [r * 0.8, h * 0.4], [r * 0.3, h * 0.8], [0, h]], { seg: 9 }); }, { sky: 0 }), hot = wd.mats.clone('ceramic'); hot.color.set(0x401000); hot.emissive.set(0xff6a14); hot.emissiveIntensity = 3.2; fl.traverse((o) => { if (o instanceof THREE.Mesh) { o.material = hot; o.castShadow = false; } }); add('flames', fl, [HX(2.55), HY(0), HZ(0.36)]);
  for (const j of JOBS) { const at: P3 = [HX(j.x), HY(j.y), HZ(j.z)]; wd.interact({ id: 'job:' + j.id, x: at[0], y: at[1], z: at[2], w: j.w, hh: j.h, d: j.d, reach: j.reach, hold: j.hold, label: j.label, enabled: () => g.st.get('jour') === j.day && !g.st.is(key(j.id)) && (!j.need || g.st.is(j.need)), use: () => { g.st.set(key(j.id)); j.done(g, at); } }); }
}
/** Rallume ce qui doit l'être après une reprise de partie. */
export const syncDays = (g: Game) => { const s = g.st; fire(g, s.get('jour') === 1 && s.is(key('feu'))); g.it('dayNote').visible = s.get('jour') === 1 && s.is('motLa') && !s.is(key('mot')); };
type Task = [string, () => boolean, string]; const task = (g: Game, id: string, t: string): Task => [t, g.flag(key(id)), 'job:' + id];
/** Le contenu d'une journée ; l'appelant s'occupe du réveil et du coucher. */
export async function day(g: Game, n: number) {
  const { tl, au, st } = g;
  if (n === 1) {
    g.think('Il fait jour. J’ai dormi quatorze heures.');
    await g.tasks('Tenir la journée', [task(g, 'cafe', 'Cuisine : faire un café'), task(g, 'machine', 'Buanderie : laver mes affaires'), task(g, 'visage', 'Salle de bain, à l’étage : me laver le visage'), task(g, 'feu', 'Salon : allumer un feu')]); await tl.until(() => !g.cut); await groceries(g); g.objective('Quelqu’un est devant la porte', [{ t: 'Aller voir dans l’entrée', done: false, at: FRONT }]);
    for (let i = 0; i < 5; i++) au.play('step_gravel', { pos: [FRONT[0], 0.3, HZ(12 - i * 0.6)], gain: i % 2 ? 0.7 : 1.3, delay: i * 0.6, ref: 3.4 }); g.caption('Un pied qui traîne, dehors'); await tl.wait(3); au.play('paper', { pos: FRONT, gain: 1.2, ref: 3 }); st.set('motLa'); syncDays(g); g.caption('Un papier glisse sous la porte d’entrée');
    await g.tasks('Un papier sous la porte', [task(g, 'mot', 'Le ramasser dans l’entrée')]); await tl.until(() => g.mode === 'play'); await tl.wait(0.5); g.think('Quelqu’un me surveille. Ou me protège.'); await tl.wait(4);
    // L'appel anonyme, sur le fixe de l'entrée : un homme qui respire fort, et qui sait où elle est
    st.set('mereSonne'); const r = au.play('ring_landline', { loop: true, pos: PHONE, gain: 1, ref: 3 }); g.caption('Le téléphone de l’entrée sonne'); try { await g.tasks('Le téléphone fixe sonne', [task(g, 'mere', 'Entrée : décrocher')]); } finally { r.stop(0.05); }
    au.play('handle', { pos: PHONE, gain: 0.8 }); g.objective('Quelqu’un respire, au bout du fil', [{ t: 'Écouter', done: false, at: PHONE }]); g.think('Allô ? … Allô ?'); await tl.wait(2.6); g.caption('Une respiration lourde'); const s = au.play('static', { loop: true, gain: 0.05, fx: 'phone' }); try { g.dir.spike(70); await g.say('souffle', { fx: 'phone', gain: 1.2 }); } finally { s.stop(0.05); } au.play('hangup', { gain: 0.5 }); g.clue('morvan'); g.dir.spike(85); au.play('shiver', { bus: 'music', gain: 0.8 }); await tl.wait(1.5); g.think('Il me voit. Il sait que je suis là.'); await tl.wait(4.5); g.think('Et il connaît mon père. C’est pour ça qu’on m’a fait venir ici.'); await tl.wait(3);
  } else if (n === 2) {
    if (st.is('maudVit')) g.think('Maud est partie avant l’aube. Elle a laissé un mot : « Je reviens avec eux. »'); else g.think('Des traces de mains, sur la vitre du salon. Côté dehors. Je ne regarde plus.');
    await g.tasks('Occuper la journée', [task(g, 'linge', 'Buanderie : vider la machine'), task(g, 'chasse', 'Toilettes : tirer la chasse'), task(g, 'armoire', 'Chambre d’amis : ranger mes vêtements'), task(g, 'dossiers', 'Bureau d’Élise : fouiller ses dossiers')]); st.set('bruitDehors'); au.play('knock_soft', { pos: [HX(6.75), HY(U + 1.4), HZ(9)], gain: 1.2, ref: 4 }); g.caption('Un caillou contre une vitre, à l’étage');
    const h = g.herve, y = terrainHeight(...GATE); h.spawn(GATE[0], y, GATE[1], Math.PI, 'observation'); h.look(g.cam.position); await g.tasks('Quelqu’un est dehors', [task(g, 'fenetre', 'Palier, à l’étage : regarder par la fenêtre')]);
    const p = g.player, f = g.cam.fov; g.cut = true; p.frozen = p.lookFrozen = true; try { const x0 = p.pos.x, z0 = p.pos.z, zoom = (v: number) => { g.cam.fov = v; g.cam.updateProjectionMatrix(); }, y0 = p.yaw, q0 = p.pitch; p.pos.x = HX(6.93); p.pos.z = HZ(8.3); g.cam.position.set(p.pos.x, p.pos.y + 1.6, p.pos.z); p.look(GATE[0], y + 1.5, GATE[1]); const y1 = y0 + Math.atan2(Math.sin(p.yaw - y0), Math.cos(p.yaw - y0)), q1 = p.pitch; p.yaw = y0; p.pitch = q0; g.inter.tween(1.1, (t) => { const k = t * t * (3 - 2 * t); p.pos.x = x0 + (HX(6.93) - x0) * k; p.pos.z = z0 + (HZ(8.3) - z0) * k; zoom(f + (26 - f) * k); p.yaw = y0 + (y1 - y0) * k; p.pitch = q0 + (q1 - q0) * k; }); await tl.wait(1.2); au.play('shiver', { bus: 'music', gain: 0.8 }); g.dir.spike(72); h.wantReach = 1; g.think('En plein jour. Il me fait coucou.'); await tl.wait(3.6); g.inter.tween(0.6, (k) => zoom(26 + (f - 26) * k)); await tl.wait(0.7); h.wantReach = 0; } finally { g.cam.fov = f; g.cam.updateProjectionMatrix(); g.cut = false; p.frozen = p.lookFrozen = false; }
    h.look(null); h.goto([-57, terrainHeight(-57, -116), -116], 1.1, 'retrait'); await tl.within(9, () => h.arrived); await tl.within(6, () => !g.sees(h.pos.clone().setY(h.pos.y + 1.2), 0.1)); h.despawn(); h.seenTotal = 0;
  } else {
    g.think(st.is('maudVit') ? 'Toujours pas de nouvelles de Maud. Je veux être prête à partir.' : 'Dernière journée. Je veux être prête.');
    await g.tasks('Préparer le départ', [task(g, 'meteo', 'Pièce radio : écouter la météo marine'), task(g, 'sac', 'Chambre d’amis : préparer mon sac'), task(g, 'repas', 'Cuisine : manger ce qui reste'), task(g, 'double', 'Entrée : trouver le double des clés')]); st.set('fixeSonne'); const r = au.play('ring_landline', { loop: true, pos: PHONE, gain: 1, ref: 3 }); g.caption('Le téléphone de l’entrée sonne'); g.dir.spike(50);
    try { await g.tasks('Le téléphone sonne', [task(g, 'fixe', 'Entrée : décrocher')]); } finally { r.stop(0.05); } au.play('handle', { pos: PHONE, gain: 0.8 }); await tl.wait(1); au.play('behind', { pos: PHONE, gain: 1.4, ref: 2 }); g.caption('La même respiration, au bout du fil'); await tl.wait(3.2); au.play('hangup', { pos: PHONE, gain: 0.5 }); g.think('Ça a raccroché. Et cette ligne… elle est coupée depuis vendredi.'); await tl.wait(1);
  }
}

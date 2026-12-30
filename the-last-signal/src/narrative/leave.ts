import * as THREE from 'three';
import type { Game } from '../core/game';
import { PARK } from '../interactions/registry';
import { roadX, terrainHeight } from '../world/terrain';
import { damp, smooth } from '../core/util';
import { endings } from './endings';
/** Fin secrète : écouter la voix au téléphone, remonter en voiture et repartir. */
const lane = (z: number) => { const k = smooth(58, 17, z); return (roadX(z) - 1.6) * (1 - k) + PARK.x * k; };
export async function askLeave(g: Game) {
  g.player.frozen = true; const k = await g.choose('« Reprenez la route. »', ['Partir d’ici, maintenant', 'Rester']); g.player.frozen = false; if (k) { g.think('Non. Élise m’attend.'); return; }
  g.tl.cancel(); g.tl.run(() => leave(g));
}
async function leave(g: Game) {
  const { tl, au, st } = g, car = g.it('car'); g.cut = true; g.player.frozen = true; g.objective(''); g.dir.quiet = true; if (g.phone.open) g.togglePhone(false, true); au.play('door_metal', { gain: 0.6, rate: 1.3 }); await g.black(0.9); au.play('door_close', { gain: 0.7, rate: 1.2 }); await tl.wait(1); au.play('car_start', { gain: 0.8 }); await tl.wait(1.6);
  let z = 30, v = 3, last = tl.t; const put = () => { const x = lane(z), a = lane(z - 1.5), b = lane(z + 1.5), ya = terrainHeight(a, z - 1.4), yb = terrainHeight(b, z + 1.4); car.position.set(x, (ya + yb) / 2 + 0.06 + Math.sin(tl.t * 11) * 0.0022, z); car.rotation.set(Math.atan2(yb - ya, 2.8), Math.PI + Math.atan2(b - a, 3), 0, 'YXZ'); };
  g.it('hatch').rotation.x = 0; g.it('phoneRide').visible = true; put(); g.bounds = false; g.seat = { o: car, p: new THREE.Vector3(-0.36, 1.17, 0.2), yaw: 0, lim: 2.2 }; g.player.yaw = 0; g.player.pitch = -0.03; for (const m of car.userData.head as THREE.MeshStandardMaterial[]) m.emissiveIntensity = 6;
  const eng = au.play('car', { loop: true, gain: 0.35, fade: 1 }), tyre = au.play('wind', { loop: true, gain: 0.1, fade: 2 }), wheel = g.it('wheel'), a = g.stop; let end = false; g.env.go('dusk', 26); g.pipe.snap = 3; g.ui.fade(0, 1.6); g.cut = false; g.player.frozen = false;
  tl.run(async () => { await tl.until(() => { const dt = tl.t - last; last = tl.t; v = damp(v, 12.4, 0.5, dt); z += v * dt; put(); wheel.rotation.z = damp(wheel.rotation.z, 0, 3, dt); return end; }); });
  try {
    await tl.wait(3); g.think('Pas ce soir. Pas toute seule. Je rappellerai Élise demain.'); await tl.wait(4.5); g.msg('elise', 'Vous avez trouvé les clés ?'); await tl.wait(4.5);
    { const at = z + 95, x = roadX(at) - 4.4; a.spawn(x, terrainHeight(x, at), at, Math.PI); a.look(g.cam.position); tl.run(async () => { await tl.until(() => z > at - 26); g.think(st.is('maud') ? 'Maud. Elle me fait signe. Elle, elle reste.' : 'L’auto-stoppeuse. Elle ne lève même plus le pouce.'); if (st.is('maud')) a.wantReach = 1; await tl.until(() => z > at + 30); a.despawn(); }); }
    await g.say('radio2', { fx: 'radio', gain: 0.85 }); await tl.wait(1.5); g.msg('elise', 'Camille ?'); await tl.wait(4); g.dir.spike(55); g.msg('elise', 'Vous roulez dans le mauvais sens.'); au.play('shiver', { bus: 'music', gain: 0.8, delay: 0.6 }); await tl.wait(3.5); g.think('… Comment elle peut savoir ça ?'); await tl.wait(5);
  } finally { eng.stop(3); tyre.stop(3); a.despawn(); }
  await g.black(2.6); end = true; st.set('left'); await endings(g, 'demitour');
}

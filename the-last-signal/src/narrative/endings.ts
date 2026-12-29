import type { Game } from '../core/game';
import { tally, type EndingId } from '../save/state';
import { ENDINGS } from './content';
import { CREDITS } from '../ui/ui';
/** Cinq épilogues, selon la porte ouverte, Élise et la bande. */
export async function endings(g: Game, id: EndingId) {
  const { tl, au, ui, st } = g; st.set('ended'); g.cut = true; g.player.frozen = true; g.objective(''); g.dir.quiet = true; g.dir.floor = 0; g.dir.tension = 30; const card = async (h: string, p: string, s: number) => { ui.card(h, p); await tl.wait(s); ui.card(''); await tl.wait(1.5); };
  if (id === 'toutvabien') { if (st.is('piege')) { await g.black(0.3); await card('', 'Il avait la clé.\nVous lui aviez dit tout le reste.', 5); } au.play('impact', { gain: 1 }); await g.black(0.5); g.fl.on = false; await tl.wait(3); g.music.mood = 'none'; g.amb.quiet = 0.9; await card('', 'vendredi 15 novembre, 08:12\n\nDe : Camille\nÀ : Maman', 5); au.play('notif', { gain: 0.7 }); await card('', '« Bonsoir Maman. Tout va bien. »', 4.5); au.play('notif', { gain: 0.7 }); await card('', '« Je reste quelques jours de plus. La maison est très agréable. »', 5.5); au.play('notif', { gain: 0.7 }); await card('', '« Ne m’attendez pas. »', 5); }
  else {
    const h = au.play('heli', { loop: true, gain: 0.02, bus: 'sfx' }); h.gain(0.55, 5); g.env.go('dawn', 16); await tl.wait(5); await g.black(3.5); h.gain(0.15, 2); g.music.mood = 'end'; g.amb.quiet = 0.5; await tl.wait(2); h.stop(4);
    if (id === 'mareehaute') { await card('', 'Pleine mer, 4 h 12.', 4); await g.say('news_dead', { fx: 'radio' }); await tl.wait(1); g.sos([g.player.pos.x + 2, g.player.pos.y, g.player.pos.z], 0.25); await tl.wait(8); await card('', 'Vous saviez qu’on frappait.', 5); }
    else if (id === 'quarantesept') { await g.say('news_truth', { fx: 'radio' }); await tl.wait(1.5); await g.say('news_dead', { fx: 'radio' }); await tl.wait(1); await card('', 'Yvon Kermadec a témoigné pendant quarante-sept minutes.\nPuis il a demandé où était sa fille.', 8); }
    else if (id === 'preuves') { await g.say('news_alive', { fx: 'radio' }); await tl.wait(1.5); if (st.is('tapeOnAir')) await card('', 'La bande a été entendue cette nuit-là.\nPersonne n’a voulu témoigner.', 6); await card('', 'Trois semaines plus tard, une voiture grise est garée en bas de chez vous.\nLe capot est encore chaud.', 8); au.play('buzz', { gain: 0.7 }); await card('', '« Bonsoir Camille. »', 5); }
    else { await g.say('news_truth', { fx: 'radio' }); await tl.wait(1.5); await card('', 'Élise et son père ont écouté la bande une dernière fois.\nPuis ils l’ont donnée.', 7.5); await card('', 'Archives sonores, cote 98-114.\nRestauration : Camille Morvan.\nDurée : quarante-sept minutes.', 8); }
  }
  const e = ENDINGS[id]; au.play('note_2', { bus: 'music', gain: 0.5, verb: 0.5 }); await card(e.title, e.line, 6); const { said } = tally(st.d.flags); for (let i = 0; i < said.length; i += 5) await card(i ? '' : 'Vos choix', said.slice(i, i + 5).join('\n'), 7); g.saves.ending(id); g.saves.clearAuto(); await credits(g); (window as unknown as { __ended?: string }).__ended = id; g.quitToMenu();
}
async function credits(g: Game) { const t = CREDITS.replace(/<h3>/g, '\n\n').replace(/<\/p>/g, '\n').replace(/<[^>]+>/g, '\n').split(/\n{2,}/).map((s) => s.trim()).filter(Boolean); for (let i = 0; i < t.length; i += 2) { g.ui.card('', t.slice(i, i + 2).join('\n')); await g.tl.wait(5.5); g.ui.card(''); await g.tl.wait(1.2); } }

// Menus : tous les contrôles écrivent directement dans la config, appliquée immédiatement.
import { cfg, setCfg, setBind, resetBinds, resetKeys, ACTIONS, DEFAULTS, onConfig, exportCfg, importCfg, profiles, saveProfile, loadProfile, deleteProfile } from '../core/config.js';
import { ZONES } from '../game/zones.js';
import { mouseRates, padRates } from '../core/input.js';

const r = (key, label, min, max, step, unit = '', help) => ({ key, label, min, max, step, unit, help }), b = (key, label, help) => ({ key, label, bool: true, help }), s = (key, label, options, help) => ({ key, label, options, help });
const PAGES = {
  sensitivity: { title: 'Sensibilité', sections: [
    ['Souris : générale', [r('mouseX', 'Sensibilité horizontale (axe X)', .1, 100, .1, ' %'), r('mouseY', 'Sensibilité verticale (axe Y)', .1, 100, .1, ' %'), r('mouseAds', 'Sensibilité de visée', 1, 200, .1, ' %'), r('mouseBuild', 'Sensibilité de construction', 1, 300, 1, ' %'), r('mouseEdit', "Sensibilité d'édition", 1, 300, 1, ' %'), { cm: true }]],
    ['Souris : avancée', [r('mouseAdsX', 'ADS horizontal (multiplicateur)', .1, 3, .01, 'x'), r('mouseAdsY', 'ADS vertical (multiplicateur)', .1, 3, .01, 'x'), r('mouseBuildMult', 'Multiplicateur en construction', .1, 3, .01, 'x'), r('mouseEditMult', 'Multiplicateur en édition', .1, 3, .01, 'x'),
      b('rawInput', "Désactiver l'accélération souris", "Lit le capteur brut, sans l'accélération de Windows ni de macOS. Repris au prochain retour en jeu."), b('invertY', "Inverser l'axe vertical"), r('mouseCalib', 'Calibrage', .25, 4, .01, 'x', 'À toucher seulement si ton 360° en jeu ne fait pas la même distance que sur Fortnite.')]],
    ['Manette : regard', [r('padX', 'Vitesse horizontale', 1, 100, 1, ' %'), r('padY', 'Vitesse verticale', 1, 100, 1, ' %'), r('padAdsX', 'Vitesse ADS horizontale', 1, 100, 1, ' %'), r('padAdsY', 'Vitesse ADS verticale', 1, 100, 1, ' %'), r('padBuildMult', 'Multiplicateur de construction', .1, 3, .1, 'x'), r('padEditMult', "Multiplicateur d'édition", .1, 3, .1, 'x')]],
    ['Manette : courbe et zones mortes', [s('padCurve', 'Courbe de réponse', [['linear', 'Linéaire'], ['exponential', 'Exponentielle']]), r('padExpo', "Force de l'exponentielle", 1, 4, .05, '', 'Sans effet en linéaire.'), r('padDeadL', 'Deadzone stick gauche', 0, 60, 1, ' %'), r('padDeadR', 'Deadzone stick droit', 0, 60, 1, ' %'), b('padInvertY', "Inverser l'axe vertical")]],
    ['Manette : accélération', [b('padBoostOn', 'Accélération (boost) activée'), r('padBoostX', 'Boost horizontal', 0, 100, 1, ' %'), r('padBoostY', 'Boost vertical', 0, 100, 1, ' %'), r('padBoostRamp', 'Durée de montée du boost', 0, 2, .05, ' s'), b('padBoostInstantBuild', 'Boost immédiat en construction'), r('padMaxSpeed', 'Vitesse réelle à 100 %', 100, 1200, 10, ' °/s', "Epic ne publie pas cette valeur : 400 °/s est une estimation. Chronomètre un tour complet dans Fortnite et ajuste ici.")]],
  ], note: "Souris : 1 % correspond à 0,005555° par count, la valeur mesurée par la communauté. Manette : la forme exacte de la courbe exponentielle, la vitesse à 100 % et le lissage de Fortnite ne sont pas publics. Les noms et la logique sont les mêmes, l'équivalence manette reste à calibrer." },
  hud: { title: 'HUD', sections: [
    ['Éléments affichés', [b('hudFps', 'Compteur FPS'), b('hudLatency', 'Latence locale', "Temps mesuré entre ton input et la fin du calcul de l'image. Ce n'est pas le ping des serveurs Fortnite."), b('hudCrosshair', 'Crosshair'), b('hudWeapon', 'Armes'), b('hudPiece', 'Pièces de construction'), b('hudBuild', 'État du mode build'), b('hudEdit', 'État du mode edit'), b('hudStats', "Chronos d'entraînement"), b('hudHints', 'Rappel des touches'), b('hudDamage', 'Dégâts et impacts')]],
    ['Crosshair', [{ key: 'chColor', label: 'Couleur', color: true }, r('chSize', 'Longueur', 0, 30, 1, ' px'), r('chGap', 'Écart', 0, 30, 1, ' px'), r('chThick', 'Épaisseur', 1, 8, 1, ' px'), b('chDot', 'Point central'), b('chOutline', 'Contour'), b('chSpread', 'Montrer la dispersion réelle')]]] },
  settings: { title: 'Paramètres', sections: [
    ['Édition et construction', [b('confirmOnRelease', "Confirmer l'edit au relâchement"), b('editHold', 'Maintenir pour éditer', "L'edit se valide quand tu relâches la touche d'edit."), b('returnToBuild', "Rester en build après un edit"), b('turbo', 'Construction turbo', 'Maintiens la touche pour poser en continu, à chaque image.'), b('kbInstantPlace', 'Clavier : poser dès la touche de pièce'), b('padInstantPlace', 'Manette : poser dès le bouton (Builder Pro)'), b('autoResetEdits', "Refermer automatiquement les stations d'edit"), r('autoResetDelay', 'Délai avant fermeture', 0, 5, .1, ' s'), b('destructible', 'Constructions destructibles')]],
    ['Image et fluidité', [b('vsync', 'VSync', 'Désactivé : les images sont calculées sans attendre l’écran. Pour supprimer aussi la VSync du navigateur, lance le jeu avec Jouer-sans-vsync.bat.'), s('fpsCap', 'Limite FPS', [[60, '60'], [120, '120'], [144, '144'], [165, '165'], [240, '240'], [0, 'Illimité']]), r('resScale', 'Échelle de résolution', 40, 200, 5, ' %'), b('realistic', 'Constructions ultra réalistes', 'Relief, rugosité et reflets. Désactive si tu manques de FPS.'), b('shadows', 'Ombres'), b('lowLatencyCanvas', 'Affichage basse latence (expérimental)', "Contourne la composition du navigateur quand il le permet. Prend effet au rechargement de la page."), r('fov', 'Champ de vision horizontal', 70, 120, 1, '°', "Fortnite utilise 80° en 3e personne."), b('thirdPerson', 'Vue 3e personne', 'Caméra derrière le personnage, comme dans Fortnite.')]],
    ['Combat et son', [r('equipDelay', "Délai pour ressortir l'arme", 0, 500, 10, ' ms', "0 = tir possible dès la fin du build ou de l'edit."), b('infiniteAmmo', 'Chargeur infini'), b('autoRun', 'Courir par défaut'), r('volume', 'Volume', 0, 100, 1, ' %')]]] },
};
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

export class Menu {
  constructor(game) {
    this.g = game; this.root = document.querySelector('#menu'); this.body = document.querySelector('#page'); this.syncs = [];
    this.root.querySelectorAll('nav button').forEach(n => n.onclick = () => n.dataset.p === 'play' ? game.play() : this.show(n.dataset.p));
    game.input.onPad = l => { document.querySelector('#pad').textContent = l ? l + ' connectée' : 'Clavier + souris (branche une manette et appuie sur un bouton)'; if (this.page === 'keybinds') this.show('keybinds'); };
    onConfig(() => this.syncs.forEach(f => f())); this.show('home');
  }
  show(p) {
    this.page = p; this.syncs = []; this.g.input.capture = null;
    this.root.querySelectorAll('nav button').forEach(n => n.classList.toggle('on', n.dataset.p === p));
    this.body.replaceChildren(...(p === 'home' ? this.home() : p === 'map' ? this.map() : p === 'keybinds' ? this.binds() : this.options(PAGES[p]))); this.body.scrollTop = 0; this.syncs.forEach(f => f());
    if (p === 'settings') this.body.append(this.saves());
  }
  toast(t) { const e = document.querySelector('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(this.tt); this.tt = setTimeout(() => e.classList.remove('on'), 2600); }
  home() {
    const k = id => this.g.input.name(cfg.binds[id][0]);
    const rows = [['Mur / sol / escalier / cône', ['wall', 'floor', 'stair', 'cone'].map(k).join('  ')], ['Poser', k('place')], ['Éditer, puis glisser sur les cases', `${k('edit')}, ${k('select')}`], ['Reset instantané du mur visé', k('quickReset')], ['Pompe / AR', `${k('weapon1')}  ${k('weapon2')}`], ['Tout effacer', k('resetBuilds')], ['Menu', 'Échap']];
    return [el('h1', { textContent: this.g.started ? 'Pause' : 'Prêt à construire' }), el('p', { className: 'lead', textContent: `Zone actuelle : ${this.g.trainer.zone.name}. Clique sur Play pour verrouiller la souris et jouer.` }),
      el('button', { className: 'big', id: 'bigplay', textContent: this.g.started ? 'Reprendre' : 'Play', onclick: () => this.g.play() }), el('dl', { className: 'keys' }, ...rows.flatMap(([a, c]) => [el('dt', { textContent: a }), el('dd', { textContent: c })]))];
  }
  map() { return [el('h1', { textContent: "Carte d'entraînement" }), el('div', { className: 'zones' }, ...ZONES.map(z => el('button', { className: this.g.trainer.zone === z ? 'on' : '', id: 'z-' + z.id, onclick: () => { this.g.trainer.go(z.id); this.g.play(); } }, el('b', { textContent: z.name }), el('span', { textContent: z.desc })))), el('button', { className: 'ghost', textContent: 'Réinitialiser les constructions', onclick: () => { this.g.trainer.reset(); this.toast('Constructions réinitialisées'); } })]; }
  control(o) {
    if (o.cm) { const e = el('p', { className: 'calc' }); this.syncs.push(() => { const d = 800, x = mouseRates({}).x, a = mouseRates({ ads: true }).x, cm = v => (360 / v / d * 2.54).toFixed(1); e.textContent = `À 800 DPI : ${cm(x)} cm pour un tour complet, ${cm(a)} cm en visée.`; }); return e; }
    const row = el('div', { className: 'row' }), lab = el('label', { textContent: o.label, htmlFor: 'c-' + o.key }); if (o.help) lab.append(el('small', { textContent: o.help })); row.append(lab);
    if (o.bool) { const i = el('input', { type: 'checkbox', id: 'c-' + o.key, className: 'sw' }); i.onchange = () => setCfg(o.key, i.checked); this.syncs.push(() => i.checked = cfg[o.key]); row.append(i); }
    else if (o.options) { const w = el('div', { className: 'seg', id: 'c-' + o.key }); o.options.forEach(([v, t]) => { const n = el('button', { textContent: t, onclick: () => setCfg(o.key, v) }); this.syncs.push(() => n.classList.toggle('on', cfg[o.key] === v)); w.append(n); }); row.append(w); }
    else if (o.color) { const i = el('input', { type: 'color', id: 'c-' + o.key }); i.oninput = () => setCfg(o.key, i.value); this.syncs.push(() => i.value = cfg[o.key]); row.append(i); }
    else {
      const i = el('input', { type: 'range', id: 'c-' + o.key, min: o.min, max: o.max, step: o.step }), n = el('input', { type: 'number', min: o.min, max: o.max, step: o.step, ariaLabel: o.label });
      const set = v => { v = Math.min(o.max, Math.max(o.min, +v)); if (Number.isFinite(v)) setCfg(o.key, v); }; i.oninput = () => set(i.value); n.onchange = () => { if (n.value !== '') set(n.value); else n.value = cfg[o.key]; };
      this.syncs.push(() => { i.value = cfg[o.key]; if (document.activeElement !== n || +n.value !== cfg[o.key]) n.value = cfg[o.key]; }); row.append(i, el('span', { className: 'num' }, n, el('i', { textContent: o.unit })));
    }
    return row;
  }
  options(P) {
    const keys = P.sections.flatMap(([, l]) => l.map(o => o.key)).filter(Boolean);
    return [el('h1', { textContent: P.title }), ...(P.note ? [el('p', { className: 'lead', textContent: P.note })] : []), ...P.sections.map(([t, l]) => el('section', {}, el('h2', { textContent: t }), ...l.map(o => this.control(o)))),
      el('button', { className: 'ghost', textContent: 'Restaurer les valeurs par défaut', onclick: () => { resetKeys(keys); this.toast('Valeurs par défaut restaurées'); } })];
  }
  binds() {
    const inp = this.g.input, out = [el('h1', { textContent: 'Touches' }), el('p', { className: 'lead', textContent: 'Clique sur une case puis appuie sur la touche, le bouton de souris, la molette ou le bouton de manette voulu. Échap annule, clic droit efface.' })];
    const groups = [...new Set(ACTIONS.map(a => a.group))];
    for (const g of groups) {
      const sec = el('section', {}, el('h2', { textContent: g })); sec.append(el('div', { className: 'bind head' }, el('span'), el('span', { textContent: 'Clavier / souris' }), el('span', { textContent: 'Secondaire' }), el('span', { textContent: inp.padLabel() || 'Manette' })));
      for (const a of ACTIONS.filter(x => x.group === g)) {
        const row = el('div', { className: 'bind' }, el('span', { textContent: a.label }));
        for (let slot = 0; slot < 3; slot++) {
          const n = el('button', { id: `b-${a.id}-${slot}` }); row.append(n);
          this.syncs.push(() => { n.textContent = inp.name(cfg.binds[a.id][slot]); n.classList.remove('wait'); const c = this.conflict(a, slot); n.classList.toggle('conflict', !!c); n.title = c ? `Aussi utilisé par : ${c}` : ''; });
          n.onclick = () => { if (inp.capture || inp.justCaptured) return; n.textContent = slot === 2 ? 'Appuie sur la manette' : 'Appuie sur une touche'; n.classList.add('wait'); setTimeout(() => inp.startCapture(slot === 2 ? 'pad' : 'kb', code => { if (code) { setBind(a.id, slot, code); const c = this.conflict(a, slot); if (c) this.toast(`Touche partagée avec : ${c}`); if (code.startsWith('Control')) this.toast('Attention : Ctrl + W ferme l’onglet du navigateur'); } else this.syncs.forEach(f => f()); }), 0); };
          n.oncontextmenu = e => { e.preventDefault(); if (!inp.justCaptured) setBind(a.id, slot, ''); };
        }
        sec.append(row);
      }
      out.push(sec);
    }
    out.push(el('p', { className: 'lead', textContent: 'Déplacement et regard à la manette : stick gauche et stick droit. Le bouton Options / Menu met en pause.' }), el('button', { className: 'ghost', id: 'bindreset', textContent: 'Restaurer les touches par défaut', onclick: () => { resetBinds(); this.toast('Touches par défaut restaurées'); } }));
    return out;
  }
  conflict(a, slot) {
    const code = cfg.binds[a.id][slot]; if (!code) return ''; const pad = slot === 2, ctx = x => pad ? x.padCtx : x.kbCtx, l = [];
    for (const o of ACTIONS) if (o !== a && (ctx(o) === ctx(a) || ctx(o) === 'all' || ctx(a) === 'all') && (pad ? cfg.binds[o.id][2] === code : cfg.binds[o.id].slice(0, 2).includes(code))) l.push(o.label);
    return l.join(', ');
  }
  saves() {
    const name = el('input', { type: 'text', placeholder: 'Nom du profil', maxLength: 24, id: 'pname' }), list = el('div', { className: 'profiles' }), text = el('textarea', { rows: 3, id: 'cfgtext', placeholder: 'Colle ici une configuration exportée' });
    const draw = () => list.replaceChildren(...Object.keys(profiles()).map(n => el('div', { className: 'row' }, el('span', { textContent: n }), el('span', {}, el('button', { className: 'ghost', textContent: 'Charger', onclick: () => { loadProfile(n); this.toast(`Profil « ${n} » chargé`); } }), el('button', { className: 'ghost', textContent: 'Supprimer', onclick: () => { deleteProfile(n); draw(); } }))))); draw();
    return el('section', {}, el('h2', { textContent: 'Sauvegarde' }), el('p', { className: 'lead', textContent: 'Tout est sauvegardé automatiquement dans ce navigateur. Les profils gardent plusieurs réglages complets, touches comprises.' }),
      el('div', { className: 'line' }, name, el('button', { className: 'ghost', textContent: 'Enregistrer le profil', onclick: () => { const n = name.value.trim(); if (!n) return this.toast('Donne un nom au profil'); this.toast(saveProfile(n) ? `Profil « ${n} » enregistré` : 'Stockage indisponible dans ce navigateur'); name.value = ''; draw(); } })), list, text,
      el('div', { className: 'line' }, el('button', { className: 'ghost', textContent: 'Exporter', onclick: () => { text.value = exportCfg(); text.select(); navigator.clipboard?.writeText(text.value).then(() => this.toast('Configuration copiée'), () => this.toast('Copie le texte affiché')); } }), el('button', { className: 'ghost', textContent: 'Importer', onclick: () => { try { importCfg(text.value); this.toast('Configuration importée'); } catch { this.toast('Texte illisible : colle un export complet'); } } })));
  }
}
export { PAGES, DEFAULTS, padRates };

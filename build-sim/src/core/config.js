// Configuration : valeurs par défaut, sauvegarde locale, profils, import/export.
const KEY = 'bms.config.v2', OLD = 'bms.config.v1', PROFILES = 'bms.profiles.v1';

export const DEFAULTS = {
  // --- Souris
  mouseX: 32, mouseY: 17, mouseAds: 70.6, mouseBuild: 105, mouseEdit: 130,
  mouseAdsX: 1, mouseAdsY: 1, mouseBuildMult: 1, mouseEditMult: 1,
  rawInput: true, invertY: false, mouseCalib: 1,
  // --- Manette
  padX: 45, padY: 45, padAdsX: 12, padAdsY: 12, padBuildMult: 1.9, padEditMult: 1.9,
  padBoostOn: true, padBoostX: 0, padBoostY: 0, padBoostRamp: 0.2, padBoostInstantBuild: false,
  padCurve: 'exponential', padExpo: 2, padDeadL: 10, padDeadR: 10, padMaxSpeed: 400, padInvertY: false,
  // --- Gameplay
  confirmOnRelease: true, editHold: false, returnToBuild: false, turbo: true,
  kbInstantPlace: false, padInstantPlace: true, autoRun: true,
  equipDelay: 0, infiniteAmmo: false, destructible: true, autoResetEdits: true, autoResetDelay: 0.6,
  // --- Vidéo
  fov: 95, thirdPerson: false, vsync: false, fpsCap: 0, resScale: 100, shadows: true, realistic: true,
  lowLatencyCanvas: false, volume: 50,
  // --- HUD
  hudFps: true, hudLatency: true, hudCrosshair: true, hudWeapon: true, hudPiece: true,
  hudBuild: true, hudEdit: true, hudStats: true, hudHints: true, hudDamage: true,
  chColor: '#111111', chSize: 7, chGap: 4, chThick: 2, chDot: true, chOutline: true, chSpread: true,
  binds: null,
};

// Contexte : dans quel mode l'action réagit. [clavier, manette]
// all = partout, combat = arme en main, build = mode build, edit = mode edit
export const ACTIONS = [
  ['forward', 'Avancer', 'Déplacement', 'all', 'all', 'KeyW', '', ''],
  ['back', 'Reculer', 'Déplacement', 'all', 'all', 'KeyS', '', ''],
  ['left', 'Gauche', 'Déplacement', 'all', 'all', 'KeyA', '', ''],
  ['right', 'Droite', 'Déplacement', 'all', 'all', 'KeyD', '', ''],
  ['jump', 'Sauter', 'Déplacement', 'all', 'all', 'Space', '', 'B0'],
  ['sprint', 'Sprint', 'Déplacement', 'all', 'all', 'ShiftLeft', '', 'B10'],
  ['crouch', "S'accroupir", 'Déplacement', 'all', 'combat', 'KeyE', '', 'B11'],

  ['wall', 'Mur', 'Construction', 'all', 'build', 'Mouse4', '', 'B7'],
  ['floor', 'Sol', 'Construction', 'all', 'build', 'CapsLock', '', 'B5'],
  ['stair', 'Escalier', 'Construction', 'all', 'build', 'Mouse3', '', 'B6'],
  ['cone', 'Toit / cône', 'Construction', 'all', 'build', 'KeyQ', '', 'B4'],
  ['place', 'Placer la pièce', 'Construction', 'build', 'build', 'Mouse0', '', ''],
  ['buildMode', 'Mode build (basculer)', 'Construction', 'all', 'all', '', '', 'B1'],
  ['rotate', "Tourner l'escalier", 'Construction', 'build', 'build', 'KeyR', '', 'B11'],
  ['material', 'Changer de matériau', 'Construction', 'all', 'all', 'KeyT', '', 'B14'],

  ['edit', 'Éditer (entrer / valider)', 'Édition', 'all', 'all', 'KeyF', '', 'B3'],
  ['select', 'Sélectionner les cases', 'Édition', 'edit', 'edit', 'Mouse0', '', 'B7'],
  ['confirm', "Confirmer l'edit", 'Édition', 'edit', 'edit', 'Enter', '', ''],
  ['resetEdit', "Reset (dans l'edit)", 'Édition', 'edit', 'edit', 'Mouse2', '', 'B6'],
  ['quickReset', 'Reset instantané (visée)', 'Édition', 'all', 'all', 'WheelDown', '', 'B12'],

  ['fire', 'Tirer', 'Combat', 'combat', 'combat', 'Mouse0', '', 'B7'],
  ['ads', 'Viser', 'Combat', 'combat', 'combat', 'Mouse2', '', 'B6'],
  ['reload', 'Recharger', 'Combat', 'combat', 'combat', 'KeyR', '', 'B2'],
  ['weapon1', 'Fusil à pompe', 'Combat', 'all', 'all', 'Digit1', '', ''],
  ['weapon2', "Fusil d'assaut", 'Combat', 'all', 'all', 'Digit2', '', ''],
  ['nextWeapon', 'Arme suivante', 'Combat', 'all', 'combat', 'WheelUp', '', 'B5'],

  ['resetBuilds', 'Réinitialiser les constructions', 'Entraînement', 'all', 'all', 'KeyB', '', 'B13'],
  ['respawn', 'Revenir au départ de la zone', 'Entraînement', 'all', 'all', 'KeyN', '', 'B15'],
  ['nextZone', 'Zone suivante', 'Entraînement', 'all', 'all', 'KeyM', '', 'B8'],
].map(([id, label, group, kbCtx, padCtx, k1, k2, pad]) => ({ id, label, group, kbCtx, padCtx, def: [k1, k2, pad] }));

const defaultBinds = () => Object.fromEntries(ACTIONS.map(a => [a.id, [...a.def]]));

function sanitize(raw) {
  const out = { ...DEFAULTS, binds: defaultBinds() };
  if (!raw || typeof raw !== 'object') return out;
  for (const k in DEFAULTS) {
    if (k === 'binds' || typeof raw[k] !== typeof DEFAULTS[k]) continue;
    if (typeof raw[k] === 'number' && !Number.isFinite(raw[k])) continue;
    if (k === 'chColor' && !/^#[0-9a-f]{6}$/i.test(raw[k])) continue;
    out[k] = raw[k];
  }
  for (const a of ACTIONS) {
    const b = raw.binds?.[a.id];
    if (Array.isArray(b) && b.length === 3 && b.every(s => typeof s === 'string' && /^\w{0,24}$/.test(s))) out.binds[a.id] = [...b];
  }
  return out;
}

const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const cfg = sanitize(read(KEY) ?? { ...read(OLD), binds: null, mouseX: null, mouseY: null, mouseAds: null, mouseBuild: null, mouseEdit: null }); // v2 : nouvelles touches et sensibilités, autres réglages conservés;
const listeners = new Set();
export const onConfig = fn => { listeners.add(fn); fn(null); };
const emit = key => { write(KEY, cfg); listeners.forEach(f => f(key)); };

export function setCfg(key, value) { cfg[key] = value; emit(key); }
export function setBind(action, slot, code) { cfg.binds[action][slot] = code; emit('binds'); }
export function resetBinds() { cfg.binds = defaultBinds(); emit('binds'); }
export function resetKeys(keys) { for (const k of keys) if (k in DEFAULTS && k !== 'binds') cfg[k] = DEFAULTS[k]; emit(null); }
export const exportCfg = () => JSON.stringify(cfg);
export function importCfg(text) { Object.assign(cfg, sanitize(JSON.parse(text))); emit(null); }

export const profiles = () => read(PROFILES) || {};
export function saveProfile(name) { const p = profiles(); p[name] = JSON.parse(exportCfg()); return write(PROFILES, p); }
export function loadProfile(name) { const p = profiles()[name]; if (p) importCfg(JSON.stringify(p)); }
export function deleteProfile(name) { const p = profiles(); delete p[name]; write(PROFILES, p); }

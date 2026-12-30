import { whyKey, whyVoices } from '../src/narrative/why';
import { FUSE, cursor } from '../src/ui/fuse';
import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { Timeline, Cancelled } from '../src/core/timeline';
import { DEFAULTS, QUALITY, qualityFor, pickQuality, qualityOf, safeLevel, loadSettings, saveSettings, type Store } from '../src/core/settings';
import { SaveManager, parseSave } from '../src/save/save';
import { freshData, resolveEnding, tally } from '../src/save/state';
import { BEAT, judge, makeBars } from '../src/ui/heart';
import { SYNTH } from '../src/audio/synth';
import { Rng } from '../src/core/util';
import { nextIn, stick } from '../src/core/pad';
import { along } from '../src/narrative/markers';
import { Physics } from '../src/core/physics';
import { Nav } from '../src/entities/nav';
import { pickEvent } from '../src/entities/director';
import { CHAPTERS, CLUES, DOCS, ENDINGS, VO, clock, wifiOk } from '../src/narrative/content';

const mem = (): Store & { m: Map<string, string> } => { const m = new Map<string, string>(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) }; };
const flush = async () => { for (let i = 0; i < 6; i++) await Promise.resolve(); };

describe('sauvegardes', () => {
  it('relit une partie à l’identique', () => { const s = new SaveManager(mem()), d = freshData(7); d.chapter = 3; d.flags.wifi = true; d.items.push('torch'); d.pos = [1, 2, 3, 0.5, 0]; s.auto(d); expect(s.load()).toEqual(d); });
  it('rejette les données abîmées', () => { for (const r of [null, '', '{', '{}', '{"v":1}', JSON.stringify({ ...freshData(), chapter: 9 }), JSON.stringify({ ...freshData(), pos: [1, 2] }), JSON.stringify({ ...freshData(), clues: 'x' })]) expect(parseSave(r)).toBeNull(); });
  it('complète un champ manquant', () => { const d = freshData() as unknown as Record<string, unknown>; delete d.photos; expect(parseSave(JSON.stringify(d))?.photos).toEqual([]); });
  it('débloque les chapitres, retient les fins, efface tout', () => { const m = mem(), s = new SaveManager(m); expect(s.meta().unlocked).toBe(1); s.snapshot(4, freshData()); s.snapshot(2, freshData()); s.ending('signal'); s.ending('signal'); expect(s.meta()).toEqual({ unlocked: 4, endings: ['signal'], finished: 2 }); s.reset(); expect(s.meta().unlocked).toBe(1); expect(m.m.size).toBe(0); });
  it('game over : revient trois quêtes en arrière', () => {
    const s = new SaveManager(mem()); for (let i = 1; i <= 6; i++) { const d = freshData(1); d.chapter = 4; d.flags['s_q' + i] = true; d.battery = i / 10; s.mark(d); }
    const r = s.rewind()!; expect(r.n).toBe(3); expect(r.d.battery).toBe(0.3); expect(s.load()!.battery).toBe(0.3); expect(s.rewind()!.n).toBe(0);
  });
  it('survit à un stockage plein', () => { const s = new SaveManager({ getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} }); expect(s.auto(freshData())).toBe(false); });
});
describe('fins', () => {
  it('chaque fin est atteignable', () => { const r = new Set<string>(); for (const a of [false, true]) for (const b of [false, true]) for (const c of [false, true]) for (const temoin of [false, true]) r.add(resolveEnding({ openedHerve: a, eliseFreed: b, tapeBroadcast: c, lien: 4, piege: 0, temoin })); expect([...r].sort()).toEqual(Object.keys(ENDINGS).filter((e) => e !== 'demitour').sort()); });
  it('ouvrir à Hervé l’emporte sur tout', () => { expect(resolveEnding({ openedHerve: true, eliseFreed: true, tapeBroadcast: true, lien: 9, piege: 0 })).toBe('toutvabien'); });
  it('les premiers choix changent la fin', () => { const f = { openedHerve: false, eliseFreed: true, tapeBroadcast: true }; expect(resolveEnding({ ...f, lien: 4, piege: 0 })).toBe('signal'); expect(resolveEnding({ ...f, lien: 3, piege: 0 })).toBe('preuves'); expect(resolveEnding({ ...f, lien: 4, piege: 4 })).toBe('toutvabien'); expect(tally({ ch_car: 0, ch_ferme: 1, ch_visite: 0, ch_remise: 1 }).piege).toBe(4); expect(tally({ ch_phone: 0, ch_maman: 0, ch_lampe: 1, x: 3 })).toMatchObject({ lien: 2, piege: 0 }); });
});
describe('jeu du cœur', () => {
  it('juge le côté et le moment', () => { const b = () => [{ side: -1 as const, at: 3 }]; expect(judge(b(), 3.1, -1)).toBe('ok'); expect(judge(b(), 3.1, 1)).toBe('raté'); expect(judge(b(), 2.6, -1)).toBe('raté'); expect(judge(b(), 1, -1)).toBeNull(); expect(judge(b(), 3.5, -1)).toBeNull(); });
  it('propose une suite jouable', () => { const b = makeBars(30); expect(b.length).toBeGreaterThan(18); for (let i = 1; i < b.length; i++) expect(b[i].at - b[i - 1].at).toBeGreaterThan(BEAT.win * 2); expect(new Set(b.map((x) => x.side)).size).toBe(2); });
});
describe('réglages', () => {
  it('ignore les valeurs invalides et borne les nombres', () => { const m = mem(); m.setItem('tls.settings', JSON.stringify({ quality: 'mega', fov: 500, master: 'fort', grain: false, inconnu: 1 })); const s = loadSettings(m); expect(s.quality).toBe(DEFAULTS.quality); expect(s.fov).toBe(85); expect(s.master).toBe(DEFAULTS.master); expect(s.grain).toBe(false); expect('inconnu' in s).toBe(false); });
  it('fait l’aller-retour', () => { const m = mem(), s = { ...DEFAULTS, quality: 'low' as const, music: 0.3 }; saveSettings(m, s); expect(loadSettings(m)).toEqual(s); });
  it('les quatre modes montent en charge', () => { const q = [QUALITY.low, QUALITY.medium, QUALITY.high, QUALITY.ultra]; for (let i = 1; i < 4; i++) for (const k of ['hi', 'sun', 'rain', 'nature', 'refl', 'view'] as const) expect(q[i][k]).toBeGreaterThanOrEqual(q[i - 1][k]); });
});
describe('chronologie narrative', () => {
  it('attend, expire et annule', async () => { const t = new Timeline(); let a = 0, b: boolean | null = null, c = ''; t.run(async () => { await t.wait(1); a = 1; b = await t.within(2, () => false); }); t.until(() => false).catch((e) => { c = e instanceof Cancelled ? 'annulé' : 'autre'; }); t.update(0.5); await flush(); expect(a).toBe(0); t.update(0.6); await flush(); expect(a).toBe(1); t.update(2.1); await flush(); expect(b).toBe(false); t.cancel(); await flush(); expect(c).toBe('annulé'); expect(t.pending).toBe(0); });
});
describe('directeur d’horreur', () => {
  const l = [{ id: 'a', weight: 1, tension: 5 }, { id: 'b', weight: 3, tension: 5, min: 50 }, { id: 'c', weight: 1, tension: 5, max: 20 }];
  it('respecte les bornes de tension et ne répète pas le dernier événement', () => { for (let i = 0; i < 50; i++) { const e = pickEvent(l, 30, 'z', () => i / 50); expect(e?.id).toBe('a'); } expect(pickEvent(l, 30, 'a', () => 0.5)).toBeFalsy(); });
  it('l’ordre dépend du tirage', () => { const s = new Set<string>(); for (let i = 0; i < 20; i++) s.add(pickEvent(l, 60, 'z', () => i / 20)!.id); expect(s).toEqual(new Set(['a', 'b'])); });
});
describe('physique et navigation', () => {
  const world = () => { const p = new Physics(); p.addBox(0, 1, 0, 6, 2, 0.2); for (let i = 0; i < 6; i++) p.addBox(6 + i * 0.27, 0.1 + i * 0.2 - 0.1, 3, 0.27, 0.2 + 0.0, 1.2); return p; };
  it('un mur arrête et fait glisser', () => { const p = world(), o = { x: 0, y: 0, z: 1 }; for (let i = 0; i < 80; i++) p.slide(o, 0.01, -0.05, 0.24, 1.7); expect(o.z).toBeGreaterThan(0.33); expect(o.x).toBeGreaterThan(0.5); });
  it('une grande vitesse ne traverse pas', () => { const p = world(), o = { x: 0, y: 0, z: 1 }; p.slide(o, 0, -3, 0.24, 1.7); expect(o.z).toBeGreaterThan(0.33); });
  it('monte les marches, pas les murs', () => { const p = world(); expect(p.ground(6.1, 3, 0).y).toBeGreaterThan(0); expect(p.ground(0, 0, 0).y).toBe(0); });
  it('le rayon voit le mur, pas au-dessus', () => { const p = world(); expect(p.clear(0, 1, 2, 0, 1, -2)).toBe(false); expect(p.clear(0, 3, 2, 0, 3, -2)).toBe(true); });
  it('le chemin contourne le mur sans le traverser', () => { const p = world(), n = new Nav(p).build([[0, 0, 2]], [-6, 6, -4, 4]); const w = n.path([0, 0, 2], [0, 0, -2])!; expect(w).toBeTruthy(); for (let i = 1; i < w.length; i++) for (let t = 0; t <= 1; t += 0.05) expect(p.free(w[i - 1][0] + (w[i][0] - w[i - 1][0]) * t, w[i - 1][2] + (w[i][2] - w[i - 1][2]) * t, 0, 0.2, 1.7)).toBe(true); });
});
describe('contenu', () => {
  it('mot de passe Wi-Fi tolérant', () => { for (const s of ['lastree1998', 'L’Astrée 1998', "l'astrée-1998", 'ASTREE1998']) expect(wifiOk(s)).toBe(true); for (const s of ['', 'astree', '1998', 'lastree1997']) expect(wifiOk(s)).toBe(false); });
  it('horloge', () => { expect(clock(17 * 60 + 8)).toBe('17:08'); expect(clock(25 * 60 + 30)).toBe('01:30'); });
  it('chaque réplique a son fichier audio', () => { for (const id of Object.keys(VO)) expect(existsSync(`public/audio/vo/${id}.mp3`), id).toBe(true); });
  it('chaque document mène à un indice existant', () => { for (const d of Object.values(DOCS)) if (d.clue) expect(CLUES[d.clue as keyof typeof CLUES], d.clue).toBeTruthy(); expect(Object.keys(CHAPTERS)).toHaveLength(6); });
});
describe('manette', () => {
  it('ignore la dérive du stick et atteint la pleine vitesse', () => { expect(stick(0.1, 0.05)).toEqual([0, 0]); expect(Math.hypot(...stick(1, 0))).toBeCloseTo(1); expect(Math.hypot(...stick(0.75, 0.75))).toBeCloseTo(1); expect(stick(0.5, 0)[0]).toBeGreaterThan(0.2); expect(stick(NaN, 0)).toEqual([0, 0]); });
  it('se déplace dans une liste et dans une grille', () => { const g = [0, 1, 2, 3].map((i) => ({ x: (i % 2) * 100, y: Math.floor(i / 2) * 50, w: 80, h: 40 })); expect(nextIn(g, 0, 1, 0)).toBe(1); expect(nextIn(g, 0, 0, 1)).toBe(2); expect(nextIn(g, 3, -1, 0)).toBe(2); expect(nextIn(g, 3, 0, 1)).toBe(3); expect(nextIn(g, -1, 0, 1)).toBe(0); });
  it('ne saute pas un petit interrupteur placé sur le côté', () => { const l = [{ x: 600, y: 0, w: 300, h: 20 }, { x: 850, y: 45, w: 46, h: 24 }, { x: 600, y: 90, w: 300, h: 20 }]; expect(nextIn(l, 0, 0, 1)).toBe(1); expect(nextIn(l, 1, 0, 1)).toBe(2); expect(nextIn(l, 2, 0, -1)).toBe(1); });
});
describe('qualité de départ', () => {
  it('reste prudente sur puce intégrée et console', () => { const a = (s: string) => `ANGLE (X, ${s} Direct3D11 vs_5_0 ps_5_0, D3D11)`; expect(qualityFor(a('Intel(R) UHD Graphics 620'))).toBe('low'); expect(qualityFor(a('AMD Radeon(TM) Graphics'))).toBe('low'); expect(qualityFor(a('Intel(R) Iris(R) Xe Graphics'))).toBe('medium'); expect(qualityFor(a('NVIDIA GeForce RTX 3060'))).toBe('high'); expect(qualityFor(a('AMD Radeon RX 6600'))).toBe('high'); expect(qualityFor('AMD', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox Series X) Edg/120')).toBe('console'); });
});
describe('secours après un plantage graphique', () => {
  const mem = (o: Record<string, string> = {}) => { const m = new Map(Object.entries(o)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
  it('passe une seule fois la console en mode Console, puis respecte le choix', () => { const s = mem(), x = 'Windows NT 10.0; Xbox; Xbox One'; expect(pickQuality(s, 'medium', x)).toBe('console'); expect(pickQuality(s, 'medium', x)).toBe('medium'); });
  it('allège à chaque plantage', () => { expect(pickQuality(mem(), 'high', 'Windows')).toBe('high'); const s = mem({ 'tls.safe': '1' }); expect(pickQuality(s, 'high', 'Windows')).toBe('console'); expect(safeLevel(mem({ 'tls.safe': 'x' }))).toBe(0); expect(qualityOf('console', 2).hi).toBeLessThan(qualityOf('console', 1).hi); });
});

describe('losanges d’objectif', () => {
  const path: [number, number][] = [[0, 0], [10, 0], [10, 20]];
  it('montre le sentier devant le joueur, dans le bon sens', () => { expect(along(path, 2, 1, 5)).toEqual([7, 0]); expect(along(path, 8, 0, 5)).toEqual([10, 3]); });
  it('ramène au sentier quand on en est loin, et s’arrête au bout', () => { expect(along(path, 5, -30)).toEqual([5, 0]); expect(along(path, 10, 19)).toEqual([10, 20]); });
});

it('son du sursaut : attaque immédiate, sans valeur aberrante', () => { const a = SYNTH.scare(24000, new Rng(1)); expect(a.every(Number.isFinite)).toBe(true); expect(Math.max(...a.subarray(0, 2400).map(Math.abs))).toBeGreaterThan(0.6); expect(Math.abs(a[a.length - 1])).toBeLessThan(0.05); });
describe('mini-jeu du tableau électrique', () => {
  it('le curseur va et vient entre 0 et 1, et chaque zone laisse le temps de réagir', () => {
    expect(cursor(0, 1)).toBe(0); expect(cursor(0.5, 1)).toBeCloseTo(0.5); expect(cursor(1.5, 1)).toBeCloseTo(0.5); expect(cursor(2, 1)).toBe(0);
    FUSE.zone.forEach((z, i) => expect(z * 2 * FUSE.sweep[i]).toBeGreaterThan(0.11));
  });
});
describe('raisons des quêtes', () => {
  it('chaque phrase dite existe, et les états d’une même tâche ne la répètent pas', () => { for (const v of whyVoices()) expect(VO[v], v).toBeTruthy(); expect(whyKey('Soupe : trouver une casserole')).toBe(whyKey('Soupe : servir')); expect(whyKey('')).toBe(''); });
});

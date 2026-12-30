import { bytes, release } from '../core/files';
import * as THREE from 'three';
import { NOTES, SYNTH, impulse } from './synth';
import { Rng, clamp } from '../core/util';
import type { World } from '../world/world';

export type Bus = 'sfx' | 'amb' | 'music' | 'voice';
export interface PlayOpts { pos?: THREE.Vector3 | [number, number, number]; gain?: number; rate?: number; jitter?: number; bus?: Bus; loop?: boolean; ref?: number; max?: number; delay?: number; verb?: number; fx?: 'phone' | 'radio' | 'tape' | 'muffled' | ''; follow?: THREE.Object3D; fade?: number; offset?: number }
export interface Handle { id: string; dur: number; stop: (fade?: number) => void; gain: (g: number, t?: number) => void; pos: THREE.Vector3 | null; done: boolean }
interface Live extends Handle { pan: PannerNode; lpf: BiquadFilterNode; occ: GainNode; follow?: THREE.Object3D; next: number }
const VARIANTS: Record<string, number> = { door_open: 4, door_close: 4, door_metal: 3, step_wood: 4, step_gravel: 6, step_concrete: 6, step_water: 6, step_grass: 5, step_metal: 6, step_tile: 6, groan: 3, thunder: 3, pipe: 3, knock: 2, creak: 3, shutter: 2, drawer: 2, keys: 2, crank: 2, paper: 2, branch: 2, cloth: 4, drip: 5, switch: 2, handle: 3, tick: 2, note: NOTES.length };
const FILES = ['door_open', 'door_close', 'door_metal', 'step_wood', 'step_gravel', 'step_concrete', 'step_water', 'step_grass', 'step_metal', 'groan', 'thunder', 'pipe', 'knock', 'creak', 'shutter', 'drawer', 'keys', 'crank', 'paper', 'branch'];
const LOOPS = ['sea', 'wind', 'rain', 'rain_metal', 'car', 'generator', 'heli', 'chase', 'pant']; const ONE = ['car_start', 'behind', 'gameover', 'shriek', 'scare_her', 'scare_him', 'choke'];

/** Moteur sonore Web Audio : bus, spatialisation HRTF, obstacles, réverbérations par lieu, variations. */
export class AudioEngine {
  ctx: AudioContext | null = null; private buf = new Map<string, AudioBuffer>(); private bus = {} as Record<Bus | 'master', GainNode>; private verbs = new Map<string, { in: GainNode; out: GainNode }>(); private live = new Set<Live>(); private rng = new Rng(3); private lastVar = new Map<string, number>(); ready = false; missing: string[] = []; room = 'none'; durations = new Map<string, number>(); private duckV = 1; private vol = { master: 0.9, sfx: 1, music: 0.8, voice: 1 }; muffle: BiquadFilterNode | null = null;
  /** À appeler depuis un geste utilisateur. */
  start() { if (!this.ctx) this.build(new AudioContext({ latencyHint: 'interactive' })); if (this.ctx!.state === 'suspended') void this.ctx!.resume(); }
  /** Mode économe : son décodé à 24 kHz et spatialisation simple (deux fois moins de mémoire). */
  lite = false;
  suspend() { void this.ctx?.suspend(); } resume() { void this.ctx?.resume(); }
  private build(c: AudioContext) {
    this.ctx = c; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.2; comp.attack.value = 0.004; comp.release.value = 0.24; const muf = c.createBiquadFilter(); muf.type = 'lowpass'; muf.frequency.value = 20000; this.muffle = muf; const m = c.createGain(); m.connect(muf); muf.connect(comp); comp.connect(c.destination); this.bus.master = m;
    for (const b of ['sfx', 'amb', 'music', 'voice'] as Bus[]) { const g = c.createGain(); g.connect(m); this.bus[b] = g; } for (const k of ['small', 'room', 'tiled', 'hall', 'hangar', 'car', 'out']) { const i = c.createGain(), v = c.createConvolver(), o = c.createGain(); const ir = impulse(c.sampleRate, k), b = c.createBuffer(2, ir[0].length, c.sampleRate); b.copyToChannel(ir[0] as Float32Array<ArrayBuffer>, 0); b.copyToChannel(ir[1] as Float32Array<ArrayBuffer>, 1); v.normalize = false; v.buffer = b; o.gain.value = 0; i.connect(v); v.connect(o); o.connect(m); this.verbs.set(k, { in: i, out: o }); }
    this.setVolumes(this.vol); this.synth();
  }
  private synth() { const c = this.ctx!, sr = 24000; let k = 0; for (const [id, g] of Object.entries(SYNTH)) { const a = g(sr, new Rng(100 + k++)); const b = c.createBuffer(1, a.length, sr); b.copyToChannel(a as Float32Array<ArrayBuffer>, 0); this.buf.set(id, b); this.durations.set(id, b.duration); } }
  setVolumes(v: { master: number; sfx: number; music: number; voice: number }) { this.vol = { ...v }; if (!this.ctx) return; const t = this.ctx.currentTime, s = (g: GainNode, x: number) => g.gain.setTargetAtTime(x, t, 0.05); s(this.bus.master, v.master * (this.hush ? 0.12 : 1)); s(this.bus.sfx, v.sfx); s(this.bus.amb, v.sfx * 0.9 * this.duckV * this.dead); s(this.bus.music, v.music * this.dead); s(this.bus.voice, v.voice * 1.25); }
  /** Silence de mort : ambiance et musique coupées net, puis rendues doucement. */ private dead = 1; still(on: boolean) { this.dead = on ? 0 : 1; if (!this.ctx) return; const t = this.ctx.currentTime, w = this.vol; for (const [b, v] of [[this.bus.amb, w.sfx * 0.9 * this.duckV], [this.bus.music, w.music]] as [GainNode, number][]) { b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(v * this.dead, t, on ? 0.012 : 0.9); } }
  /** Musique du chargement et du menu : fichier à part, prêt avant tout le reste. Elle attend le premier geste si le navigateur l'exige. */
  private tb: AudioBuffer | null = null; private tn: { s: AudioBufferSourceNode; g: GainNode } | null = null; themeOn = false; private tl = false;
  get waiting() { return !!this.ctx && this.ctx.state !== 'running'; }
  get themePlaying() { return !!this.tn && !this.waiting; }
  async theme(on: boolean) {
    this.themeOn = on; const c = this.ctx;
    if (!on) { const n = this.tn; this.tn = null; if (n && c) { const t = c.currentTime; n.g.gain.cancelScheduledValues(t); n.g.gain.setTargetAtTime(0, t, 0.5); n.s.stop(t + 3); n.s.onended = () => n.g.disconnect(); } return; }
    if (!this.tb && !this.tl) { this.tl = true; try { this.tb = this.loopable(await new OfflineAudioContext(1, 1, this.lite ? 24000 : 44100).decodeAudioData(await bytes('music/theme.mp3'))); } catch { /* le menu reste sans musique */ } this.tl = false; }
    const k = this.ctx; if (!k || !this.tb || this.tn || !this.themeOn) return; const s = k.createBufferSource(), g = k.createGain(); s.buffer = this.tb; s.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(0.85, k.currentTime, 0.7); s.connect(g); g.connect(this.bus.music); s.start(); this.tn = { s, g };
  }
  /** Charge les fichiers ; tout échec est remplacé par une synthèse, jamais par un silence bloquant. */
  async load(voices: string[], progress: (k: number) => void) {
    const list: [string, string][] = []; for (const f of FILES) for (let i = 0; i < VARIANTS[f]; i++) list.push([`${f}_${i}`, `audio/sfx/${f}_${i}.mp3`]); for (const f of [...LOOPS, ...ONE]) list.push([f, `audio/sfx/${f}.mp3`]); for (const v of voices) list.push(['vo:' + v, `audio/vo/${v}.mp3`]);
    const dec = this.lite ? new OfflineAudioContext(1, 1, 24000) : this.ctx ?? new OfflineAudioContext(1, 1, 44100); let n = 0; const one = async ([id, url]: [string, string]) => { try { let b = await dec.decodeAudioData(await bytes(url)); if (LOOPS.includes(id)) b = this.loopable(b); this.buf.set(id, b); this.durations.set(id, b.duration); } catch { this.missing.push(id); } progress(++n / list.length); };
    const q = [...list]; await Promise.all(Array.from({ length: this.lite ? 4 : 8 }, async () => { for (let x = q.shift(); x; x = q.shift()) await one(x); })); release('sounds'); this.ready = true;
  }
  /** Fondu enchaîné fin→début pour des boucles sans couture. */
  private loopable(b: AudioBuffer) { const sr = b.sampleRate, x = Math.floor(Math.min(2.5, b.duration * 0.2) * sr), L = b.length - x; const o = new AudioBuffer({ length: L, numberOfChannels: b.numberOfChannels, sampleRate: sr }); for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = o.getChannelData(c); d.set(s.subarray(0, L)); for (let i = 0; i < x; i++) { const t = i / x; d[i] = s[i] * Math.sin(t * 1.5708) + s[L + i] * Math.cos(t * 1.5708); } } return o; }
  has(id: string) { return this.buf.has(id) || (VARIANTS[id] !== undefined && this.buf.has(id + '_0')); }
  private pick(id: string) { const n = VARIANTS[id]; if (!n) return id; let k = this.rng.int(0, n - 1); if (n > 1 && k === this.lastVar.get(id)) k = (k + 1 + this.rng.int(0, n - 2)) % n; this.lastVar.set(id, k); return `${id}_${k}`; }
  listener = new THREE.Vector3(); world: World | null = null;
  /** Prévenu à chaque son joué, avec sa force perçue (vibrations de la manette). */
  onPlay: (id: string, k: number) => void = () => {};
  play(id: string, o: PlayOpts = {}): Handle {
    const real = this.pick(id), b = this.buf.get(real), dur = (b?.duration ?? this.durations.get(real) ?? 0.5) / (o.rate ?? 1); const pos = o.follow ? o.follow.getWorldPosition(new THREE.Vector3()) : o.pos ? (Array.isArray(o.pos) ? new THREE.Vector3(...o.pos) : o.pos.clone()) : null; const none: Handle = { id, dur, stop: () => {}, gain: () => {}, pos, done: true }; const c = this.ctx; if (!c || !b) return none; if (pos && !o.loop && pos.distanceTo(this.listener) > (o.max ?? 60)) return none; if (!o.loop) this.onPlay(id, (o.gain ?? 1) * (pos ? 1 / (1 + pos.distanceTo(this.listener) * 0.35) : 1));
    const t = c.currentTime + (o.delay ?? 0), s = c.createBufferSource(); s.buffer = b; s.loop = !!o.loop; s.playbackRate.value = (o.rate ?? 1) * (1 + (this.rng.next() - 0.5) * (o.jitter ?? (o.loop || real.startsWith('vo:') ? 0 : 0.09))); const g = c.createGain(), G0 = (o.gain ?? 1) * (o.loop || real.startsWith('vo:') ? 1 : 0.9 + this.rng.next() * 0.2); if (o.fade) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(G0, t + o.fade); } else g.gain.value = G0;
    let n: AudioNode = s; const fx = o.fx ?? ''; if (fx) { const h = c.createBiquadFilter(), l = c.createBiquadFilter(); h.type = 'highpass'; l.type = 'lowpass'; h.frequency.value = { phone: 420, radio: 320, tape: 180, muffled: 40 }[fx]; l.frequency.value = { phone: 3100, radio: 3600, tape: 4600, muffled: 650 }[fx]; n.connect(h); h.connect(l); n = l; if (fx !== 'muffled') { const w = c.createWaveShaper(), cv = new Float32Array(257), k = { phone: 2.2, radio: 2.6, tape: 1.4 }[fx]; for (let i = 0; i < 257; i++) { const x = i / 128 - 1; cv[i] = Math.tanh(x * k) / Math.tanh(k); } w.curve = cv; n.connect(w); n = w; } } n.connect(g);
    const bus = this.bus[o.bus ?? 'sfx']; let h: Handle; const stop = (f = 0.08) => { if (h.done) return; const q = c.currentTime; g.gain.cancelScheduledValues(q); g.gain.setTargetAtTime(0, q, f / 3); try { s.stop(q + f + 0.05); } catch { /* déjà arrêté */ } h.done = true; }; const gain = (v: number, k = 0.2) => g.gain.setTargetAtTime(v, c.currentTime, k);
    if (pos) { const occ = c.createGain(), l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 18000; const p = c.createPanner(); p.panningModel = !this.lite && this.live.size < 26 ? 'HRTF' : 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = o.ref ?? 1.6; p.rolloffFactor = 1.15; p.maxDistance = 400; p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; g.connect(l); l.connect(occ); occ.connect(p); p.connect(bus); const lv: Live = { id, dur, stop, gain, pos, done: false, pan: p, lpf: l, occ, follow: o.follow, next: 0 }; h = lv; this.occlude(lv, true); this.live.add(lv); this.send(p, o.verb ?? 0.5); s.onended = () => { lv.done = true; this.live.delete(lv); p.disconnect(); }; }
    else { h = { id, dur, stop, gain, pos: null, done: false }; g.connect(bus); if ((o.verb ?? 0) > 0) this.send(g, o.verb!); s.onended = () => { h.done = true; g.disconnect(); }; } s.start(t, o.offset ?? 0); return h;
  }
  private send(n: AudioNode, k: number) { const v = this.verbs.get(this.room === 'none' ? 'out' : this.room); if (!v || !this.ctx) return; const g = this.ctx.createGain(); g.gain.value = k; n.connect(g); g.connect(v.in); }
  /** Murs, portes fermées et changement de pièce étouffent la source. */
  private occlude(l: Live, now = false) { const w = this.world, c = this.ctx!; if (!w || !l.pos) return; const a = this.listener, b = l.pos; let f = 18000, g = 1; if (a.distanceToSquared(b) > 0.3) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz), hit = w.phys.raycast(a.x, a.y, a.z, dx / d, dy / d, dz / d, d - 0.25, { tagOnly: 'wall' }); if (hit) { const door = hit.box?.tag === 'door', back = w.phys.raycast(b.x, b.y, b.z, -dx / d, -dy / d, -dz / d, d - 0.25, { tagOnly: 'wall' }), two = back && Math.hypot(back.x - hit.x, back.z - hit.z) > 0.7; f = door ? 1400 : two ? 420 : 760; g = door ? 0.62 : two ? 0.4 : 0.52; } if (Math.abs(dy) > 2.2 && d < 14) { f = Math.min(f, 520); g = Math.min(g, 0.6); } } const t = c.currentTime; if (now) { l.lpf.frequency.value = f; l.occ.gain.value = g; } else { l.lpf.frequency.setTargetAtTime(f, t, 0.12); l.occ.gain.setTargetAtTime(g, t, 0.12); } }
  /** Presque muet pendant une avance rapide. */ private hush = false; quieter(on: boolean) { if (this.hush !== on) { this.hush = on; this.setVolumes(this.vol); } }
  duck(v: number) { if (this.duckV !== v) { this.duckV = v; this.setVolumes(this.vol); } }
  update(cam: THREE.Camera, room: string, world: World) {
    this.world = world; this.listener.setFromMatrixPosition(cam.matrixWorld); const c = this.ctx; if (!c) return; const t = c.currentTime, L = c.listener, e = cam.matrixWorld.elements, set = (p: AudioParam | undefined, v: number) => p?.setTargetAtTime(v, t, 0.02);
    if (L.positionX) { set(L.positionX, e[12]); set(L.positionY, e[13]); set(L.positionZ, e[14]); set(L.forwardX, -e[8]); set(L.forwardY, -e[9]); set(L.forwardZ, -e[10]); set(L.upX, e[4]); set(L.upY, e[5]); set(L.upZ, e[6]); }
    if (room !== this.room) { this.room = room; const w = { small: 0.32, room: 0.34, tiled: 0.5, hall: 0.45, hangar: 0.85, car: 0.25, none: 0.14, out: 0.14 } as Record<string, number>; for (const [k, v] of this.verbs) v.out.gain.setTargetAtTime(k === (room === 'none' ? 'out' : room) ? (w[room] ?? 0.3) : 0, t, 0.25); }
    for (const l of this.live) { if (l.follow) { l.follow.getWorldPosition(l.pos!); set(l.pan.positionX, l.pos!.x); set(l.pan.positionY, l.pos!.y); set(l.pan.positionZ, l.pos!.z); } if (t > l.next) { l.next = t + 0.14 + Math.random() * 0.06; this.occlude(l); } }
  }
  setMuffle(k: number) { if (this.muffle && this.ctx) this.muffle.frequency.setTargetAtTime(20000 * Math.pow(0.022, clamp(k)), this.ctx.currentTime, 0.12); }
  get voices() { return this.live.size; }
}

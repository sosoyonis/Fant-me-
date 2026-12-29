import type { PipeQuality } from '../effects/pipeline';
import { XBOX } from './platform';
export type QualityName = 'console' | 'low' | 'medium' | 'high' | 'ultra';
export interface Quality extends PipeQuality { hi: number; lo: number; aniso: number; sun: number; spot: number; hero: number; lamps: number; nature: number; rain: number; dust: number; refl: number; view: number; scale: number; /** Mode économe : textures réduites, son allégé, ciel et mer simplifiés. */ lite?: boolean }
/** Modes graphiques. Tous gardent la même direction artistique ; seuls densité et précision changent. */
export const QUALITY: Record<QualityName, Quality> = {
  console: { hi: 512, lo: 256, aniso: 1, sun: 1024, spot: 512, hero: 0, lamps: 3, nature: 0.3, rain: 1200, dust: 50, refl: 0.15, view: 0.5, scale: 0.6, msaa: 0, ao: 0, vol: 1, volScale: 0.16, volSteps: 9, bloomLevels: 4, lite: true },
  low: { hi: 512, lo: 256, aniso: 2, sun: 1024, spot: 512, hero: 256, lamps: 4, nature: 0.4, rain: 2200, dust: 90, refl: 0.22, view: 0.62, scale: 0.72, msaa: 0, ao: 0, vol: 1, volScale: 0.2, bloomLevels: 5 },
  medium: { hi: 512, lo: 256, aniso: 4, sun: 1536, spot: 768, hero: 384, lamps: 5, nature: 0.65, rain: 4500, dust: 170, refl: 0.35, view: 0.8, scale: 0.85, msaa: 0, ao: 1, vol: 1, volScale: 0.3, bloomLevels: 6 },
  high: { hi: 1024, lo: 512, aniso: 8, sun: 2048, spot: 1024, hero: 512, lamps: 6, nature: 1, rain: 9000, dust: 260, refl: 0.5, view: 1, scale: 1, msaa: 2, ao: 2, vol: 2, volScale: 0.4, bloomLevels: 6 },
  ultra: { hi: 2048, lo: 1024, aniso: 16, sun: 3072, spot: 2048, hero: 1024, lamps: 8, nature: 1.25, rain: 14000, dust: 380, refl: 0.8, view: 1.3, scale: 1, msaa: 4, ao: 2, vol: 2, volScale: 0.5, bloomLevels: 7 },
};
export interface Settings {
  quality: QualityName; resolution: number; dynamicRes: boolean; brightness: number; master: number; sfx: number; music: number; voice: number; sensitivity: number; invertY: boolean; fov: number;
  voices: boolean; subtitles: boolean; subtitleSize: number; motionBlur: boolean; grain: boolean; chroma: boolean; headBob: boolean; reduceFlash: boolean; holdToToggle: boolean; crosshair: boolean; captions: boolean; crouchToggle: boolean; rumble: boolean; objective: boolean; markers: boolean; fullscreen: boolean;
}
export const DEFAULTS: Settings = {
  quality: 'high', resolution: 1, dynamicRes: true, brightness: 1, master: 0.9, sfx: 1, music: 0.8, voice: 1, sensitivity: 1, invertY: false, fov: 62,
  voices: true, subtitles: true, subtitleSize: XBOX ? 1.15 : 1, motionBlur: true, grain: true, chroma: true, headBob: true, reduceFlash: false, holdToToggle: false, crosshair: true, captions: false, crouchToggle: false, rumble: true, objective: true, markers: true, fullscreen: true,
};
const KEY = 'tls.settings';
export interface Store { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void }
const RANGE: Partial<Record<keyof Settings, [number, number]>> = { resolution: [0.5, 1.5], brightness: [0.6, 1.6], master: [0, 1], sfx: [0, 1], music: [0, 1], voice: [0, 1], sensitivity: [0.2, 3], fov: [50, 85], subtitleSize: [0.8, 2] };
/** Lit les réglages en ignorant toute valeur invalide. */
export function loadSettings(s: Store): Settings {
  const o: Settings = { ...DEFAULTS };
  try { const j = JSON.parse(s.getItem(KEY) ?? '{}') as Record<string, unknown>; for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) { const v = j[k]; if (typeof v !== typeof DEFAULTS[k]) continue; if (k === 'quality') { if ((v as string) in QUALITY) o.quality = v as QualityName; } else if (typeof v === 'number') { const r = RANGE[k]!; if (Number.isFinite(v)) (o as unknown as Record<string, number>)[k] = Math.min(r[1], Math.max(r[0], v)); } else (o as unknown as Record<string, unknown>)[k] = v; } } catch { /* réglages illisibles : valeurs par défaut */ }
  return o;
}
export function saveSettings(s: Store, v: Settings) { try { s.setItem(KEY, JSON.stringify(v)); } catch { /* stockage indisponible */ } }
/** Vrai si une qualité a déjà été enregistrée (sinon on la devine). */
export function hasQuality(s: Store) { try { return typeof (JSON.parse(s.getItem(KEY) ?? '{}') as { quality?: unknown }).quality === 'string'; } catch { return false; } }
/** Qualité de départ selon la puce graphique : prudente sur les puces intégrées et la console. */
export function qualityFor(gpu: string, agent = ''): QualityName {
  if (/xbox|playstation|android|iphone|ipad/i.test(agent)) return 'console';
  if (/swiftshader|basic render|llvmpipe|adreno|mali|powervr/i.test(gpu)) return 'low';
  if (/nvidia|geforce|rtx|gtx|quadro|radeon (rx|pro)|\barc\b.*[ab]\d{3}|apple m/i.test(gpu)) return 'high';
  if (/iris.*xe|\barc\b|radeon.*(6[68]0m|7[68]0m|8[0-9]0m)/i.test(gpu)) return 'medium';
  return /intel|radeon|vega|amd/i.test(gpu) ? 'low' : 'medium';
}
export function guessQuality(gl: WebGLRenderingContext | WebGL2RenderingContext): QualityName { const e = gl.getExtension('WEBGL_debug_renderer_info'); return qualityFor(String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), navigator.userAgent); }
/** Niveau de secours : 0 normal, 1 mode Console, 2 minimum. Monte d'un cran à chaque plantage de la puce graphique. */
export function safeLevel(s: Store) { const n = Number(s.getItem('tls.safe') ?? 0); return n >= 2 ? 2 : n === 1 ? 1 : 0; }
/** Qualité réellement utilisée : une console repart une fois en mode Console, un plantage impose un mode plus léger. */
export function pickQuality(s: Store, saved: QualityName, agent: string): QualityName {
  if (XBOX) return 'console';
  if (/xbox|playstation/i.test(agent) && !s.getItem('tls.console')) { try { s.setItem('tls.console', '1'); } catch { /* stockage indisponible */ } return 'console'; }
  return safeLevel(s) > 0 ? 'console' : saved;
}
/** Réglages d'un mode, réduits encore au dernier niveau de secours. */
export function qualityOf(name: QualityName, safe: number): Quality { const q = QUALITY[name]; return safe < 2 ? q : { ...q, hi: 256, lo: 128, sun: 0, spot: 0, lamps: 2, nature: 0.18, rain: 600, refl: 0, view: 0.4, scale: 0.5, volSteps: 5, bloomLevels: 3 }; }

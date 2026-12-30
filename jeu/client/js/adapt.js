// Réglage automatique : devine le niveau de départ selon l'appareil, puis suit le temps réel de chaque image
export const LAD = [[2, 1], [2, .8], [1, 1], [1, .82], [1, .68], [0, .9], [0, .74], [0, .6], [0, .48], [0, .38]]; // [qualité, résolution]
export const UA = navigator.userAgent, TV = /\bTV\b|SMART-TV|SmartTV|Tizen|Web0S|WebOS|BRAVIA|AFT[A-Z]|CrKey|GoogleTV|HbbTV/i.test(UA) && !/Mobile/.test(UA), CONSOLE = /Xbox|PlayStation|Nintendo/i.test(UA), XBOX = /Xbox/i.test(UA);
export const mobile = matchMedia('(pointer:coarse)').matches && !TV;
export function guess(gpu = '') { const c = navigator.hardwareConcurrency || 4, r = navigator.deviceMemory || 4;
  if (/swiftshader|llvmpipe|software|basic render/i.test(gpu)) return 7; if (TV) return 6; if (/Nintendo/i.test(UA)) return 6; if (/PlayStation 4/i.test(UA)) return 4; if (/Series X/i.test(UA)) return 0; if (CONSOLE) return 2; // une Series X peut s'annoncer « Xbox One » : on part du milieu et on monte vite
  if (/Mali-(4|T|G3|G51|G52|G57)|Adreno.{0,6} ([2-5]\d\d|61\d)\b|PowerVR|Tegra|VideoCore|Vivante/i.test(gpu) || c <= 2 || r <= 2) return 6;
  if (/Adreno.{0,6} 6[2-9]\d|Mali-G(6|7[0-7])|Xclipse/i.test(gpu)) return 3; if (mobile) return r <= 3 ? 5 : 2;
  if (/HD Graphics|UHD Graphics|Intel.*(GMA|HD)|Radeon\(TM\) (R[2-7] )?Graphics|Vega [3-8]\b/i.test(gpu)) return 4; return c <= 4 ? 2 : 0; }
// Reçoit la durée de chaque image (ms) et la part passée dans le calcul ; appelle set(niveau) quand il faut changer.
export class Tuner {
  constructor(i, set) { this.i = i; this.set = set; this.d = []; this.c = 0; this.try = []; this.good = 0; this.ups = 0; this.cap = 0; this.skip = 30; }
  move(i) { i = Math.max(0, Math.min(LAD.length - 1, i)); if (i === this.i) return; this.i = i; this.skip = 20; this.d = []; this.c = 0; this.set(i); }
  push(dt, cpu, calm) { if (dt > 250) { this.d = []; this.c = 0; this.skip = 10; return; } if (this.skip > 0) { this.skip--; return; } this.d.push(dt); this.c += cpu; if (this.d.length < 40 && this.d.reduce((a, b) => a + b, 0) < 1500) return;
    const s = [...this.d].sort((a, b) => a - b), n = s.length, med = s[n >> 1], hi = s[Math.floor(n * .85)], cp = this.c / n; this.d = []; this.c = 0;
    const goal = this.cap ? this.cap * 1.12 : 18.6;
    if (med > goal || (hi > goal * 1.35 && med > goal * .93)) { this.good = 0; if (this.ups) { this.bad = this.i; this.ups = 9; } // la montée était de trop : on ne réessaie pas
      // écran bridé à 30 i/s (économie d'énergie) : baisser la qualité ne change rien, on revient au niveau de départ
      this.try.push([this.i, med]); const T = this.try; if (T.length >= 4) { const a = T[T.length - 4][1]; if (a > 31 && a < 35.5 && T.slice(-3).every((x) => Math.abs(x[1] - a) < 1.2)) { this.cap = 33.4; const back = T[T.length - 4][0]; this.try = []; return this.move(back); } }
      // calcul trop lourd : on enlève des effets ; sinon c'est la carte graphique, on baisse la définition
      const q = LAD[this.i][0]; if (cp > 11 && q) return this.move(LAD.findIndex((l) => l[0] === q - 1)); return this.move(this.i + (med > 42 ? 3 : med > 27 ? 2 : 1)); }
    this.try = []; if (med > goal * .95) { this.good = 0; return; } if (++this.good > (CONSOLE ? 9 : 45) && (calm || CONSOLE) && this.ups < (CONSOLE ? 4 : 2) && this.i > 0 && this.i - 1 !== this.bad) { this.good = 0; this.ups++; this.move(this.i - 1); } }
}

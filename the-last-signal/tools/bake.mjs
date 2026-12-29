// Cuit les matériaux calculés en planches WebP et complète public/textures/manifest.json.
// Usage : npm run dev, puis node tools/bake.mjs (demande Playwright). Lancer tools/textures.py avant.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
let pw; try { pw = await import('playwright'); } catch { pw = createRequire('/')('playwright'); }
const dir = new URL('../public/textures/', import.meta.url), man = JSON.parse(readFileSync(new URL('manifest.json', dir), 'utf8'));
for (const [k, v] of Object.entries(man)) if (v.baked) delete man[k];
const b = await pw.chromium.launch({ args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage();
await p.route('**/textures/manifest.json', (r) => r.fulfill({ body: '{}', contentType: 'application/json' }));
await p.goto((process.env.BASE ?? 'http://127.0.0.1:5173/') + '?test&q=high'); await p.waitForFunction('window.__ready', null, { timeout: 120000 });
const names = (await p.evaluate(() => __TLS.mats.names)).filter((n) => !man[n]); let size = 0;
for (const n of names) {
  const url = await p.evaluate((n) => { const g = __TLS; g.mats.get(n); const t = g.mats.targets.get(n), w = t.width, c = document.createElement('canvas'); c.width = w; c.height = w * 3; const x = c.getContext('2d');
    for (let k = 0; k < 3; k++) { const px = new Uint8Array(w * w * 4), im = x.createImageData(w, w); g.r.readRenderTargetPixels(t, 0, 0, w, w, px, undefined, k); for (let y = 0; y < w; y++) im.data.set(px.subarray((w - 1 - y) * w * 4, (w - y) * w * 4), y * w * 4); for (let i = 3; i < im.data.length; i += 4) im.data[i] = 255; x.putImageData(im, 0, k * w); }
    return c.toDataURL('image/webp', 0.84); }, n);
  const d = Buffer.from(url.split(',')[1], 'base64'); size += d.length; writeFileSync(new URL(n + '.webp', dir), d); man[n] = { sheet: n + '.webp', baked: true };
}
writeFileSync(new URL('manifest.json', dir), JSON.stringify(man, null, 1) + '\n'); console.log(names.length, 'matériaux cuits,', (size / 1e6).toFixed(1), 'Mo'); await b.close();

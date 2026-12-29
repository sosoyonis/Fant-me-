// Remplace des voix avec ElevenLabs. La clé reste sur cette machine : elle n'est jamais envoyée au navigateur.
// ELEVENLABS_API_KEY=... node tools/voix.mjs <combattant> <voice_id> [ult|trans|intro|win]
import fs from 'node:fs'; import path from 'node:path'; import { LINES } from '../client/js/lines.js';
const [id, voice, only] = process.argv.slice(2), key = process.env.ELEVENLABS_API_KEY;
if (!key) { console.error('ELEVENLABS_API_KEY absente : rien n’est modifié, le jeu garde ses sons actuels.'); process.exit(1); }
if (!LINES[id] || !voice) { console.error('Usage : node tools/voix.mjs <' + Object.keys(LINES).join('|') + '> <voice_id> [ult|trans|intro|win]'); process.exit(1); }
for (const k of only ? [only] : ['intro', 'trans', 'ult', 'win']) {
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}?output_format=mp3_44100_64`, { method: 'POST', headers: { 'xi-api-key': key, 'content-type': 'application/json' }, body: JSON.stringify({ text: LINES[id][k].ja, model_id: 'eleven_multilingual_v2', voice_settings: { stability: .3, similarity_boost: .8, style: .6 } }) });
  if (!r.ok) { console.error(k, 'refusé par ElevenLabs :', r.status, (await r.text()).slice(0, 200)); process.exit(1); }
  fs.writeFileSync(path.resolve(import.meta.dirname, `../client/assets/voice/${id}_${k}.mp3`), Buffer.from(await r.arrayBuffer())); console.log(id, k, 'remplacée');
}

/* Jana rakaman MP3 ElevenLabs untuk ayat yang belum ada audio, kemudian kemas kini audio/manifest.json.
   Guna (Windows PowerShell):
     $env:ELEVENLABS_API_KEY="sk_..."; $env:ELEVENLABS_VOICE_ID="ID_SUARA_ASAL"; node tools/jana-audio.js
   Guna (macOS/Linux):
     ELEVENLABS_API_KEY=sk_... ELEVENLABS_VOICE_ID=... node tools/jana-audio.js
   PENTING: guna VOICE_ID yang sama seperti rakaman asal supaya suara konsisten.
   Jangan simpan API key dalam GitHub. */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const KEY = process.env.ELEVENLABS_API_KEY;
const VOICE = process.env.ELEVENLABS_VOICE_ID;
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_multilingual_v2';
if (!KEY || !VOICE) { console.error('Tetapkan ELEVENLABS_API_KEY dan ELEVENLABS_VOICE_ID dahulu.'); process.exit(1); }

require('./senarai-ayat.js');                     // kemas kini senarai ayat tiada audio
const missing = JSON.parse(fs.readFileSync(path.join(__dirname, 'ayat-tiada-audio.json'), 'utf8'));

(async () => {
  for (const [key, text] of Object.entries(missing)) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
      method: 'POST',
      headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text, model_id: MODEL, language_code: 'ms', voice_settings: { stability: 0.5, similarity_boost: 0.8 } }),
    });
    if (!r.ok) { console.error(`GAGAL ${key}: ${r.status} ${await r.text()}`); continue; }
    fs.writeFileSync(path.join(ROOT, 'audio', key + '.mp3'), Buffer.from(await r.arrayBuffer()));
    console.log(`OK  ${key}  ${text}`);
  }
  const keys = fs.readdirSync(path.join(ROOT, 'audio')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)).sort();
  fs.writeFileSync(path.join(ROOT, 'audio', 'manifest.json'), JSON.stringify({ versi: Date.now(), kunci: keys }));
  console.log(`manifest.json dikemas kini: ${keys.length} rakaman. Naikkan juga CACHE_VERSION dalam sw.js.`);
})();

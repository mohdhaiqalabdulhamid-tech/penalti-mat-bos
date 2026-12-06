/* Bina versi terbitan Penalti MAT BOS ke folder dist/ (dijalankan automatik oleh Vercel).
   - Salin fail aplikasi ke dist/
   - Muat turun pustaka luar (Three.js, Tone.js, Tailwind, fon Google) ke dist/vendor/
     supaya aplikasi TIDAK bergantung pada CDN dan berfungsi sepenuhnya luar talian
   - Tukar CACHE_VERSION service worker mengikut commit, supaya peranti murid
     menerima versi baharu secara automatik setiap kali anda push ke GitHub.
   Guna tempatan (perlu internet):  node tools/build.mjs  &&  npx serve dist */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const SKIP = new Set(['dist', 'node_modules', '.git', '.vercel', 'tools', 'apps-script', 'UPLOAD-GITHUB']);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const VENDOR = [
  { url: 'https://cdn.tailwindcss.com/3.4.16', file: 'vendor/tailwind.js', match: 'https://cdn.tailwindcss.com' },
  { url: 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js', file: 'vendor/three.min.js' },
  { url: 'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js', file: 'vendor/Tone.js' },
];
const FONTS_URL = 'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Outfit:wght@500;700;800;900&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap';

async function get(url, asText) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return asText ? await r.text() : Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (i === 2) throw new Error(`${url}: ${e.message}`);
      await new Promise(res => setTimeout(res, 1500));
    }
  }
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP.has(e.name) || e.name.endsWith('.md') || e.name === 'vercel.json' || e.name === '.gitignore') continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    e.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

fs.rmSync(DIST, { recursive: true, force: true });
copyDir(ROOT, DIST);

let html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
const local = [];

for (const v of VENDOR) {
  const buf = await get(v.url);
  fs.mkdirSync(path.dirname(path.join(DIST, v.file)), { recursive: true });
  fs.writeFileSync(path.join(DIST, v.file), buf);
  html = html.split(`src="${v.match || v.url}"`).join(`src="${v.file}"`);
  local.push('./' + v.file);
  console.log(`✓ ${v.file} (${(buf.length / 1024).toFixed(0)} KB)`);
}

// Fon Google: muat turun CSS + fail woff2, tukar pautan ke lokal
let css = await get(FONTS_URL, true);
const fontUrls = [...new Set([...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m => m[1]))];
fs.mkdirSync(path.join(DIST, 'vendor/fonts'), { recursive: true });
for (const u of fontUrls) {
  const name = crypto.createHash('md5').update(u).digest('hex').slice(0, 12) + '.woff2';
  fs.writeFileSync(path.join(DIST, 'vendor/fonts', name), await get(u));
  css = css.split(u).join(`fonts/${name}`);
  local.push('./vendor/fonts/' + name);
}
fs.writeFileSync(path.join(DIST, 'vendor/fonts.css'), css);
local.push('./vendor/fonts.css');
html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com\/css2[^"]*" rel="stylesheet">/, '<link href="vendor/fonts.css" rel="stylesheet">')
           .replace(/\s*<link rel="preconnect" href="https:\/\/fonts\.(googleapis|gstatic)\.com"[^>]*>/g, '');
console.log(`✓ vendor/fonts.css + ${fontUrls.length} fail fon`);

if (/https:\/\/(cdn\.|cdnjs\.|fonts\.g)/.test(html)) throw new Error('Masih ada pautan CDN dalam index.html');
html = html.replace('__BUILD__', (process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 7));
fs.writeFileSync(path.join(DIST, 'index.html'), html);

// Service worker: simpan pustaka lokal, tiada CDN, versi cache ikut commit
const ver = (process.env.VERCEL_GIT_COMMIT_SHA || Date.now().toString(36)).slice(0, 8);
let sw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8');
sw = sw.replace(/const CACHE_VERSION = '[^']*';/, `const CACHE_VERSION = 'matbos-${ver}';`)
       .replace(/const CDN = \[[\s\S]*?\];/, 'const CDN = [];')
       .replace("  './audio/manifest.json',\n];", "  './audio/manifest.json',\n" + local.map(f => `  '${f}',`).join('\n') + '\n];');
if (!sw.includes('./vendor/three.min.js')) throw new Error('Gagal kemas kini sw.js');
fs.writeFileSync(path.join(DIST, 'sw.js'), sw);
console.log(`✓ sw.js CACHE_VERSION=matbos-${ver}, ${local.length} pustaka lokal`);
// ===== Kod QR pautan aplikasi (pakej npm 'qrcode', dipasang oleh Vercel) =====
const siteUrl = 'https://' + (process.env.VERCEL_PROJECT_PRODUCTION_URL || 'penalti-mat-bos-rho.vercel.app');
try {
  const QR = (await import('qrcode')).default;
  fs.writeFileSync(path.join(DIST, 'icons/qr.svg'), await QR.toString(siteUrl, { type: 'svg', margin: 1, color: { dark: '#064e3b', light: '#ffffff' } }));
  console.log('✓ icons/qr.svg -> ' + siteUrl);
} catch (e) { console.warn('! Kod QR dilangkau: ' + e.message); }

// ===== Fail luar talian tunggal (.html) — semua pustaka, fon & suara dalam satu fail =====
{
  const read = f => fs.readFileSync(path.join(DIST, f));
  const js = f => '<script>\n' + read(f).toString('utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>';
  let fontsCss = read('vendor/fonts.css').toString('utf8')
    .replace(/url\((fonts\/[^)]+)\)/g, (m, f) => `url(data:font/woff2;base64,${read('vendor/' + f).toString('base64')})`);
  const audio = {};
  for (const k of JSON.parse(read('audio/manifest.json')).kunci) audio[k] = read(`audio/${k}.mp3`).toString('base64');
  const icon = 'data:image/png;base64,' + read('icons/icon-192.png').toString('base64');

  let one = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  const sub = (re, val) => { const before = one; one = one.replace(re, () => val); if (one === before) throw new Error('Fail luar talian: tidak jumpa ' + re); };
  sub('<script src="config.js"></script>', js('config.js'));
  sub('<script src="js/voice-text.js"></script>', '<script>window.INLINE_AUDIO=' + JSON.stringify(audio) + ';</script>\n' + js('js/voice-text.js'));
  sub('<script src="vendor/tailwind.js"></script>', js('vendor/tailwind.js'));
  sub('<script src="vendor/three.min.js"></script>', js('vendor/three.min.js'));
  sub('<script src="vendor/Tone.js"></script>', js('vendor/Tone.js'));
  sub('<link rel="stylesheet" href="vendor/fontawesome.css">', '<style>\n' + read('vendor/fontawesome.css') + '\n</style>');
  sub('<link href="vendor/fonts.css" rel="stylesheet">', '<style>\n' + fontsCss + '\n</style>');
  one = one.replace(/<link rel="manifest"[^>]*>\s*/, '')
           .replace(/<link rel="(icon|apple-touch-icon)"[^>]*>/g, '')
           .replace('<meta name="theme-color"', `<link rel="icon" href="${icon}">\n    <meta name="theme-color"`)
           .replace(/src="icons\/([\w-]+\.png)"/g, (m, f) => `src="data:image/png;base64,${read('icons/' + f).toString('base64')}"`);
  if (/(src|href)="(vendor|js|audio|config)\//.test(one)) throw new Error('Fail luar talian masih merujuk fail luar');
  fs.mkdirSync(path.join(DIST, 'muat-turun'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'muat-turun/penalti-mat-bos-offline.html'), one);
  console.log(`✓ muat-turun/penalti-mat-bos-offline.html (${(Buffer.byteLength(one) / 1048576).toFixed(1)} MB)`);
}
console.log('Siap: dist/');

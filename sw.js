/* Service Worker Penalti MAT BOS — mod luar talian
   Naikkan CACHE_VERSION setiap kali anda kemas kini fail aplikasi atau audio. */
const CACHE_VERSION = 'matbos-v1';
const SHELL = [
  './',
  './index.html',
  './config.js',
  './js/voice-text.js',
  './vendor/fontawesome.css',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-48.png',
  './icons/logo-256.png',
  './audio/manifest.json',
];
// Pustaka luar (CDN) — disimpan semasa pemasangan supaya grafik 3D, bunyi & gaya berfungsi tanpa internet
const CDN = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/tone/14.8.49/Tone.js',
  'https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&family=Outfit:wght@500;700;800;900&family=Plus+Jakarta+Sans:wght@500;700;800&display=swap',
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_VERSION);
    await cache.addAll(SHELL);
    await Promise.all(CDN.map(url =>
      fetch(new Request(url, { mode: 'no-cors' })).then(r => cache.put(url, r)).catch(() => {})));
    // Semua rakaman suara ElevenLabs
    try {
      const m = await (await fetch('./audio/manifest.json', { cache: 'no-cache' })).json();
      const urls = (m.kunci || []).map(k => `./audio/${k}.mp3`);
      for (let i = 0; i < urls.length; i += 20) {
        await Promise.all(urls.slice(i, i + 20).map(u => cache.add(u).catch(() => {})));
      }
    } catch (e) {}
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;                                   // POST ke Apps Script tidak dicache
  const url = new URL(req.url);
  if (url.hostname.endsWith('script.google.com') || url.hostname.endsWith('googleusercontent.com')) return;
  if (url.pathname.includes('/muat-turun/')) return;                     // fail muat turun besar: terus dari rangkaian

  // Halaman, config & senarai audio: rangkaian dahulu (dapat versi terbaru), cache jika luar talian
  const fresh = req.mode === 'navigate' || /\/(index\.html|config\.js|manifest\.json)$/.test(url.pathname) || url.pathname.endsWith('/');
  if (url.origin === location.origin && fresh) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_VERSION);
      try {
        const res = await fetch(req);
        if (res.ok) cache.put(req.mode === 'navigate' ? './index.html' : req, res.clone());
        return res;
      } catch (e) {
        return (await cache.match(req, { ignoreSearch: true })) ||
               (await cache.match('./index.html')) || Response.error();
      }
    })());
    return;
  }

  // Lain-lain (audio, ikon, pustaka CDN, fon): cache dahulu, kemudian rangkaian & simpan
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_VERSION);
    const hit = await cache.match(req, { ignoreVary: true });
    if (hit) return hit;
    try {
      const res = await fetch(req);
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    } catch (e) {
      return Response.error();
    }
  })());
});

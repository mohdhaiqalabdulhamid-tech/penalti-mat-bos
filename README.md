# ⚽ Penalti MAT BOS — Kata Sendi Nama Tahun 3

Aplikasi pembelajaran Bahasa Melayu Tahun 3: **DARI** (Masa, Arah, Tempat — *MAT*) dan
**DARIPADA** (Banding, Orang, Sumber — *BOS*). Nota bersuara, kuiz 10 soalan dengan sijil, dan permainan penalti 3D.

## Ciri
- 🎙️ **Suara natural ElevenLabs** (146 ayat dirakam) — sandaran automatik ke suara BM pelayar.
- 📊 **Google Sheets** melalui Apps Script (`apps-script/code.gs`) — rekod kuiz & permainan semua murid.
- 📴 **Mod luar talian (PWA)** — semua pustaka disimpan sendiri (tiada CDN), penanda *Sedia Luar Talian ✓* — boleh dipasang di Android, iPhone/iPad, Windows, macOS, Chromebook.
- 📱 Responsif: telefon (menegak/melintang), tablet, komputer riba, skrin besar.

## Struktur
```
index.html              Aplikasi
config.js               URL Apps Script (isi selepas deploy)
sw.js                   Service worker (luar talian)
manifest.webmanifest    Tetapan pemasangan aplikasi
js/voice-text.js        Teks → kunci audio (dikongsi dengan tools/)
audio/*.mp3             Rakaman ElevenLabs (nama fail = hash ayat)
audio/manifest.json     Senarai rakaman
vendor/fontawesome.css  Ikon (lokal)
icons/                  Ikon aplikasi
apps-script/            code.gs + appsscript.json (Google Apps Script)
tools/                  Semak & jana audio ElevenLabs baharu
```

## Pelaksanaan
Lihat **[PANDUAN-DELIMA.md](PANDUAN-DELIMA.md)** (Apps Script DELIMa → GitHub → Vercel).

## Tambah/ubah ayat bersuara
```bash
node tools/senarai-ayat.js                       # senarai ayat yang belum ada rakaman
ELEVENLABS_API_KEY=sk_... ELEVENLABS_VOICE_ID=... node tools/jana-audio.js
```
Kemudian push ke GitHub. Vercel menjalankan `tools/build.mjs`, yang menyalin pustaka (Three.js, Tone.js, Tailwind, fon) ke `vendor/` dan menukar `CACHE_VERSION` secara automatik.

## Uji di komputer
Service worker tidak berfungsi melalui `file://`. Jalankan pelayan kecil:
```bash
npx serve .        # atau: python -m http.server 8000
```

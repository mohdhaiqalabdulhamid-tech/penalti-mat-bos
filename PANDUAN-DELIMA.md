# Panduan Pelaksanaan — Penalti MAT BOS

Susunan: **(A) Apps Script (DELIMa)** → **(B) GitHub** → **(C) Vercel** → **(D) Uji di semua peranti**.

---

## A. Pangkalan data Google Sheets dengan akaun DELIMa

1. Log masuk ke **Google Drive** dengan akaun DELIMa (`@moe-dl.edu.my`).
2. **Baharu → Google Sheets**. Namakan: `Pangkalan Data Penalti MAT BOS`.
3. Menu **Sambungan → Apps Script**.
4. Padam kod contoh, tampal semua isi `apps-script/code.gs`. Tekan **Simpan** (ikon cakera).
5. (Pilihan) **Tetapan projek** (ikon gear) → tandakan *Tunjukkan fail manifest "appsscript.json"* → tampal isi `apps-script/appsscript.json`.
6. Di bar atas, pilih fungsi **`setup`** → **Jalankan** → **Semak kebenaran** → pilih akaun DELIMa → **Benarkan**.
   - Dua helaian akan dicipta: **Rekod Kuiz** dan **Rekod Permainan**.
7. **Tetapan projek → Sifat skrip (Script properties)** → ubah `ADMIN_PASSWORD` kepada kata laluan guru anda sendiri.
8. **Terapkan (Deploy) → Penerapan baharu**
   - Jenis: **Aplikasi web**
   - Laksanakan sebagai: **Saya**
   - Siapa yang mempunyai akses: **Sesiapa sahaja (Anyone)**
   - Tekan **Terapkan** → salin **URL aplikasi web** (berakhir dengan `/exec`).
9. Buka `config.js` dan tampal URL itu:
   ```js
   window.APP_CONFIG = { APPS_SCRIPT_URL: 'https://script.google.com/macros/s/XXXX/exec' };
   ```
10. Uji: buka URL `/exec` dalam pelayar. Sepatutnya keluar `{"ok":true,"app":"Penalti MAT BOS",...}`.

> ⚠️ **Penting untuk akaun DELIMa:** Sesetengah domain sekolah/KPM tidak membenarkan pilihan
> *Sesiapa sahaja (Anyone)* — yang ada cuma *Sesiapa dalam moe-dl.edu.my*. Jika begitu, murid yang
> tidak log masuk DELIMa dalam pelayar tidak dapat menghantar rekod (rekod tetap tersimpan di peranti
> dan akan menunggu). Pilihan penyelesaian:
> - Minta pentadbir DELIMa sekolah membenarkan perkongsian aplikasi web luar domain, **atau**
> - Gunakan akaun Gmail peribadi/sekolah untuk langkah A sahaja (Sheets masih boleh dikongsi ke akaun DELIMa anda).

**Setiap kali ubah `code.gs`:** Terapkan → Urus penerapan → ✏️ → Versi: *Versi baharu* → Terapkan
(URL kekal sama).

---

## B. GitHub

1. Daftar/log masuk di <https://github.com>.
2. **New repository** → nama: `penalti-mat-bos` → *Public* (atau Private) → **Create**.
3. Muat naik fail:
   - **Cara mudah (pelayar):** *uploading an existing file* → seret SEMUA isi folder projek
     (termasuk folder `audio`, `icons`, `js`, `vendor`, `apps-script`, `tools`) → **Commit changes**.
   - **Cara Git (komputer):** dalam folder projek:
     ```bash
     git init
     git add .
     git commit -m "Penalti MAT BOS: suara ElevenLabs, Apps Script, PWA"
     git branch -M main
     git remote add origin https://github.com/NAMA_ANDA/penalti-mat-bos.git
     git push -u origin main
     ```

## C. Vercel (hosting percuma)

1. Log masuk <https://vercel.com> menggunakan **Continue with GitHub**.
2. **Add New → Project** → pilih repo `penalti-mat-bos` → **Import**.
3. Framework Preset: **Other**. Build Command: *(kosong)*. Output Directory: *(kosong / `.`)*.
4. **Deploy**. Anda akan dapat pautan seperti `https://penalti-mat-bos.vercel.app`.
5. Setiap kali anda `git push` (atau muat naik fail baharu di GitHub), Vercel akan terbit semula secara automatik.

> Selepas kemas kini fail aplikasi atau audio, naikkan `CACHE_VERSION` dalam `sw.js`
> (contoh `matbos-v1` → `matbos-v2`) supaya peranti murid mendapat versi terbaru.

## D. Pasang & guna luar talian

Buka pautan Vercel **sekali dengan internet** (fail, suara dan grafik 3D akan disimpan). Selepas itu:

| Peranti | Cara pasang sebagai aplikasi |
|---|---|
| Android (Chrome) | Butang **Pasang** dalam aplikasi, atau menu ⋮ → *Tambah ke skrin utama* |
| iPhone / iPad (Safari) | Butang Kongsi ⬆️ → *Tambah ke Skrin Utama* |
| Windows / Chromebook (Chrome/Edge) | Ikon pasang di bar alamat, atau butang **Pasang** |
| MacBook (Safari 17+) | Fail → *Tambah ke Dock*; (Chrome) ikon pasang di bar alamat |

Bila luar talian: nota, kuiz, permainan dan suara tetap berfungsi. Rekod kuiz/permainan disimpan
di peranti dan **dihantar automatik ke Google Sheets** bila internet kembali.

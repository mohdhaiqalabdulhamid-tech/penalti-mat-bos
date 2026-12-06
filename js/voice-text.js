/* voice-text.js */
/* Teks suara Penalti MAT BOS — dikongsi oleh aplikasi (pelayar) dan skrip jana audio (Node).
   Ubah fail ini dengan berhati-hati: kunci audio MP3 bergantung pada hasil prepareMalayText(). */
(function (root) {
    const SATUAN = ['kosong', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'lapan', 'sembilan'];

    function numToMalay(n) {
        n = Number(n);
        if (!Number.isInteger(n) || n < 0 || n > 999) return String(n);
        if (n < 10) return SATUAN[n];
        if (n === 10) return 'sepuluh';
        if (n === 11) return 'sebelas';
        if (n < 20) return SATUAN[n - 10] + ' belas';
        if (n < 100) {
            const p = Math.floor(n / 10), s = n % 10;
            return SATUAN[p] + ' puluh' + (s ? ' ' + SATUAN[s] : '');
        }
        const r = Math.floor(n / 100), b = n % 100;
        return (r === 1 ? 'seratus' : SATUAN[r] + ' ratus') + (b ? ' ' + numToMalay(b) : '');
    }

    /* Sediakan teks supaya dibaca dengan sebutan Bahasa Melayu yang natural */
    function prepareMalayText(text) {
        // Sebutan akronim huruf demi huruf: MAT = Em, Ei, Ti | BOS = Bi, O, Es
        const HURUF = { M: 'Em', A: 'Ei', T: 'Ti', B: 'Bi', O: 'O', S: 'Es' };
        return String(text)
            .replace(/\bMAT\s+BOS\b/g, 'Em, Ei, Ti, Bi, O, Es')
            .replace(/\bMAT\b/g, 'Em, Ei, Ti')
            .replace(/\bBOS\b/g, 'Bi, O, Es')
            .replace(/\bM,\s*A,\s*T\b/g, 'Em, Ei, Ti')
            .replace(/\bB,\s*O,\s*S\b/g, 'Bi, O, Es')
            .replace(/(^|[.!?]\s+)([MATBOS]) untuk\b/g, (m, p, h) => p + HURUF[h] + ' untuk')
            .replace(/_{3,}/g, ' tempat kosong ')
            .replace(/_+/g, ' ')                                                // garis bawah lebihan
            .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '')   // buang emoji
            .replace(/\s*\/\s*/g, ' atau ')                                     // TEMPAT / LOKASI -> tempat atau lokasi
            .replace(/(\d{1,2})\.00/g, '$1')                                    // 7.00 pagi -> 7 pagi
            .replace(/\b(\d{1,2})\.(\d{2})\b/g, '$1 $2')                        // 7.30 -> 7 30
            .replace(/\d+/g, d => numToMalay(d))                                // 7 -> tujuh
            .replace(/\bG+o{3,}l\b/gi, 'Gooool')
            .replace(/\b([A-Z]{2,})\b/g, w => w.charAt(0) + w.slice(1).toLowerCase()) // HURUF BESAR -> sebutan biasa
            .replace(/\s*\(\s*([^)]*?)\s*\)/g, ', $1')
            .replace(/\s+([,.!?])/g, '$1')
            .replace(/([.!?])\.+/g, '$1')
            .replace(/\s{2,}/g, ' ')
            .trim();
    }

    /* Pecahkan teks kepada ayat — setiap ayat = satu fail audio */
    function splitSentences(text) {
        const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
        return parts.map(p => p.trim()).filter(p => /[a-z0-9]/i.test(p))
            .map(p => /[.!?]$/.test(p) ? p : p + '.');
    }

    /* Nama fail audio bagi satu ayat (FNV-1a 32-bit) */
    function audioKey(sentence) {
        const s = sentence.toLowerCase();
        let h = 0x811c9dc5;
        for (let i = 0; i < s.length; i++) {
            h ^= s.charCodeAt(i);
            h = Math.imul(h, 0x01000193) >>> 0;
        }
        return h.toString(16).padStart(8, '0');
    }

    const api = { numToMalay, prepareMalayText, splitSentences, audioKey };
    Object.assign(root, api);
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

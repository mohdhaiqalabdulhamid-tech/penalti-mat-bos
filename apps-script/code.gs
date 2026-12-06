/**
 * ================= PENALTI MAT BOS — PANGKALAN DATA (Google Apps Script) =================
 * Menyimpan rekod kuiz & permainan murid ke Google Sheets.
 *
 * Langkah ringkas (lihat PANDUAN-DELIMA.md untuk penuh):
 *  1. Buka Google Sheets baharu (akaun DELIMa) > Sambungan > Apps Script.
 *  2. Tampal fail ini sebagai code.gs. Simpan.
 *  3. Pilih fungsi `setup` > Jalankan > benarkan akses.
 *  4. Tukar kata laluan: Tetapan projek > Sifat skrip > ADMIN_PASSWORD.
 *  5. Terapkan > Penerapan baharu > Aplikasi web
 *       Laksanakan sebagai: Saya | Siapa boleh akses: Sesiapa sahaja (Anyone)
 *  6. Salin URL /exec ke config.js aplikasi.
 */

// ID Google Sheets (bahagian antara /d/ dan /edit dalam pautan Sheets).
// Biarkan '' jika skrip dibuka melalui Sambungan > Apps Script dalam Sheets itu sendiri.
const SPREADSHEET_ID = '1aQ6ZDxCtbFIzf1K-2o5MhxptL2q3DxlKhl0MoSnmcF4';

const SHEET_QUIZ = 'Rekod Kuiz';
const SHEET_GAME = 'Rekod Permainan';
const HEAD_QUIZ = ['ID', 'Diterima Pelayan', 'Nama Murid', 'Tarikh', 'Masa', 'Markah', 'Jumlah Soalan', 'Bintang (1-5)', 'Perincian Jawapan'];
const HEAD_GAME = ['ID', 'Diterima Pelayan', 'Nama Murid', 'Tarikh', 'Masa', 'Gol', 'Percubaan', 'Ketepatan (%)'];
const MAX_BATCH = 100;

/** Jalankan SEKALI secara manual dari editor untuk sediakan helaian & kata laluan. */
function setup() {
  const ss = getSpreadsheet_();
  ensureSheet_(ss, SHEET_QUIZ, HEAD_QUIZ);
  ensureSheet_(ss, SHEET_GAME, HEAD_GAME);
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_PASSWORD')) props.setProperty('ADMIN_PASSWORD', 'TukarKataLaluanIni');
  if (!props.getProperty('SPREADSHEET_ID')) props.setProperty('SPREADSHEET_ID', ss.getId());
  Logger.log('Siap. Spreadsheet: ' + ss.getUrl());
  Logger.log('Tukar ADMIN_PASSWORD dalam Tetapan projek > Sifat skrip.');
}

/** Semakan kesihatan: buka URL /exec dalam pelayar. */
function doGet() {
  return json_({ ok: true, app: 'Penalti MAT BOS', masa: new Date().toISOString() });
}

/** Semua permintaan aplikasi datang melalui POST (badan JSON, Content-Type text/plain). */
function doPost(e) {
  let req;
  try {
    req = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json_({ ok: false, error: 'BAD_JSON' });
  }

  try {
    switch (req.action) {
      case 'batch': return json_(handleBatch_(req.items));
      case 'list':  return json_(handleList_(req.password));
      case 'ping':  return json_({ ok: true });
      default:      return json_({ ok: false, error: 'UNKNOWN_ACTION' });
    }
  } catch (err) {
    console.error(err);
    return json_({ ok: false, error: 'SERVER', message: String(err) });
  }
}

/* ---------------- Simpan rekod (dari barisan luar talian aplikasi) ---------------- */
function handleBatch_(items) {
  if (!Array.isArray(items)) return { ok: false, error: 'NO_ITEMS' };
  items = items.slice(0, MAX_BATCH);

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = getSpreadsheet_();
    const quiz = ensureSheet_(ss, SHEET_QUIZ, HEAD_QUIZ);
    const game = ensureSheet_(ss, SHEET_GAME, HEAD_GAME);
    const now = new Date();
    let saved = 0;

    items.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      const r = it.record || {};
      if (it.action === 'saveQuiz') {
        if (findRow_(quiz, r.id)) return;                      // elak rekod berganda
        quiz.appendRow([String(r.id), now, clean_(r.nama, 80), clean_(r.tarikh, 20), clean_(r.masa, 20),
          num_(r.markah), num_(r.jumlahSoalan), num_(r.bintang), clean_(r.perincian, 1000)]);
        saved++;
      } else if (it.action === 'saveGame') {
        if (findRow_(game, r.id)) return;
        game.appendRow([String(r.id), now, clean_(r.nama, 80), clean_(r.tarikh, 20), clean_(r.masa, 20),
          num_(r.gol), num_(r.percubaan), num_(r.ketepatan)]);
        saved++;
      } else if (it.action === 'updateName') {
        const row = findRow_(quiz, it.id);
        if (row) { quiz.getRange(row, 3).setValue(clean_(it.nama, 80)); saved++; }
      }
    });
    return { ok: true, saved: saved };
  } finally {
    lock.releaseLock();
  }
}

/* ---------------- Senarai rekod untuk guru (perlu kata laluan) ---------------- */
function handleList_(password) {
  const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
  if (!expected || String(password || '') !== expected) {
    Utilities.sleep(800);                                       // perlahankan tekaan kata laluan
    return { ok: false, error: 'AUTH' };
  }
  const ss = getSpreadsheet_();
  const sh = ensureSheet_(ss, SHEET_QUIZ, HEAD_QUIZ);
  const last = sh.getLastRow();
  const rows = last > 1 ? sh.getRange(2, 1, last - 1, HEAD_QUIZ.length).getDisplayValues() : [];
  const records = rows.slice(-1000).map(function (r) {
    return { id: r[0], nama: r[2], tarikh: r[3], masa: r[4], markah: Number(r[5]) || 0,
             jumlahSoalan: Number(r[6]) || 10, bintang: Number(r[7]) || 0, perincian: r[8] };
  });
  return { ok: true, records: records, sheetUrl: ss.getUrl() };
}

/* ---------------- Pembantu ---------------- */
function getSpreadsheet_() {
  const id = SPREADSHEET_ID || PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  const active = SpreadsheetApp.getActiveSpreadsheet();           // skrip terikat pada Sheets
  if (active) return active;
  const ss = SpreadsheetApp.create('Pangkalan Data Penalti MAT BOS');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  return ss;
}

function ensureSheet_(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setBackground('#065f46').setFontColor('#fde047');
    sh.setFrozenRows(1);
    sh.getRange('A:A').setNumberFormat('@');
  }
  return sh;
}

function findRow_(sh, id) {
  if (id === undefined || id === null || id === '') return 0;
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const hit = sh.getRange(2, 1, last - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : 0;
}

/** Bersihkan teks & halang suntikan formula (=, +, -, @) dalam Sheets. */
function clean_(v, max) {
  let s = String(v === undefined || v === null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max || 200);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}

function num_(v) {
  const n = Number(v);
  return isFinite(n) ? n : 0;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}


/* ================= ANALISIS UJIAN PRA & PASCA =================
 * Jalankan isiAnalisisPraPasca() untuk menulis/mengemas kini jadual.
 * Ubah DATA_PRA_PASCA di bawah jika ada murid atau markah baharu, kemudian jalankan semula.
 * Peratus, peningkatan dan min dikira dengan formula Sheets. */
const SHEET_PRAPASCA = 'Analisis Pra & Pasca';
const DATA_PRA_PASCA = [
  // [Murid, Pra betul, Pasca betul, Jumlah soalan]
  ['A', 3, 10, 10],
  ['B', 4, 10, 10],
  ['C', 6, 10, 10],
  ['D', 6, 10, 10],
  ['E', 6, 10, 10],
  ['F', 6, 9, 10],
];

function isiAnalisisPraPasca() {
  const ss = getSpreadsheet_();
  const sh = ss.getSheetByName(SHEET_PRAPASCA) || ss.insertSheet(SHEET_PRAPASCA, 0);
  sh.clear();
  sh.getRange(1, 1, sh.getMaxRows(), 7).breakApart();

  const n = DATA_PRA_PASCA.length, first = 3, last = first + n - 1;
  sh.getRange('A1:G2').setValues([
    ['MURID', 'UJIAN PRA', '', 'UJIAN PASCA', '', 'PERATUS PENINGKATAN (%)', 'MIN PERATUS PENINGKATAN (%)'],
    ['', 'KEKERAPAN', 'PERATUS (%)', 'KEKERAPAN', 'PERATUS (%)', '', ''],
  ]);
  sh.getRange('A1:A2').merge(); sh.getRange('B1:C1').merge(); sh.getRange('D1:E1').merge();
  sh.getRange('F1:F2').merge(); sh.getRange('G1:G2').merge();

  const rows = DATA_PRA_PASCA.map(function (d, i) {
    const r = first + i;
    return [d[0], "'" + d[1] + '/' + d[3], '=ROUND(' + d[1] + '/' + d[3] + '*100,0)',
            "'" + d[2] + '/' + d[3], '=ROUND(' + d[2] + '/' + d[3] + '*100,0)', '=E' + r + '-C' + r];
  });
  sh.getRange(first, 1, n, 6).setValues(rows);
  sh.getRange(first, 7).setFormula('=ROUND(AVERAGE(F' + first + ':F' + last + '),0)');
  sh.getRange(first, 7, n, 1).merge();

  // Format seperti jadual asal
  const all = sh.getRange(1, 1, last, 7);
  all.setHorizontalAlignment('center').setVerticalAlignment('middle').setFontFamily('Arial')
     .setBorder(true, true, true, true, true, true, '#000000', SpreadsheetApp.BorderStyle.SOLID);
  sh.getRange('A1:G2').setFontWeight('bold').setWrap(true);
  sh.getRange('B1:C' + last).setBackground('#ffc000');
  sh.getRange('D1:E' + last).setBackground('#ffff00');
  sh.getRange('B1:E2').setFontColor('#c00000');
  sh.getRange(first, 7).setVerticalAlignment('top');
  sh.setColumnWidth(1, 80);
  sh.setColumnWidths(2, 4, 120);
  sh.setColumnWidths(6, 2, 160);
  sh.setRowHeight(1, 32); sh.setRowHeight(2, 32);
  sh.setFrozenRows(2);
  Logger.log('Siap: ' + n + ' murid. Min peningkatan = ' + sh.getRange(first, 7).getDisplayValue() + '%');
}

/* Senaraikan semua ayat yang dituturkan aplikasi dan semak rakaman MP3 yang belum ada.
   Guna:  node tools/senarai-ayat.js
   Hasil: tools/ayat-tiada-audio.json  (input untuk tools/jana-audio.js)
   Jika anda tambah ayat speakText('...') atau soalan baharu dalam index.html, jalankan semula. */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const vt = require(path.join(ROOT, 'js', 'voice-text.js'));
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const texts = [];
for (const m of html.matchAll(/speakText\('([^']*)'\)|speakText\("([^"]*)"\)/g)) texts.push(m[1] || m[2]);

const qStart = html.indexOf('const QUIZ_QUESTIONS = ');
const Q = eval(html.slice(qStart + 23, html.indexOf('];', qStart) + 1));
const blank = q => q.question.replace(/__________/g, 'tempat kosong');
const stars = s => s >= 9 ? 5 : s >= 7 ? 4 : s >= 5 ? 3 : s >= 3 ? 2 : s >= 1 ? 1 : 0;
const quizMsg = st => st === 5 ? 'Terbaik! Anda pakar Kata Sendi Nama MAT BOS!' : st === 4 ? 'Syabas! Penguasaan MAT BOS yang cemerlang!'
  : st === 3 ? 'Bagus! Sila kaji semula Nota MAT BOS untuk tingkatkan markah.' : 'Teruskan berlatih! Sila kaji semula Nota MAT BOS untuk tingkatkan markah.';
const gameMsg = g => g >= 10 ? 'Luar biasa! Anda Penjaring Unggul Penalti MAT BOS!' : g >= 5 ? 'Hebat! Prestasi menjaringkan gol yang sangat baik!' : 'Cuba lagi! Latih kefahaman MAT BOS untuk skor lebih banyak gol.';

Q.forEach(q => texts.push(blank(q), `Tepat! ${q.explanation}`, `Salah. Jawapan betul ialah ${q.answer}. ${q.explanation}`,
  `Soalan penalti: ${blank(q)}. Pilih DARI atau DARIPADA.`, `Diselamatkan penjaga gol. Jawapan betul ialah ${q.answer}`));
for (let s = 0; s <= Q.length; s++) texts.push(`Kuiz selesai. Markah anda ialah ${s} daripada 10. ${quizMsg(stars(s))}`);
for (let g = 0; g <= 25; g++) texts.push(`Masa tamat. Anda menjaringkan ${g} gol. Jumlah percubaan, ${g}. ${gameMsg(g)}`);
['Biru', 'Merah', 'Kuning', 'Hijau', 'Ungu', 'Merah Jambu'].forEach(l => texts.push(`Warna jersi ditukar kepada ${l}.`));
texts.push('Selamat datang! Anda telah berjaya log masuk. Mari belajar formula MAT BOS dan main permainan penalti!');

const all = new Map();
texts.forEach(t => vt.splitSentences(vt.prepareMalayText(t)).forEach(s => all.set(vt.audioKey(s), s)));
const have = new Set(fs.readdirSync(path.join(ROOT, 'audio')).filter(f => f.endsWith('.mp3')).map(f => f.slice(0, -4)));
const missing = Object.fromEntries([...all].filter(([k]) => !have.has(k)));
fs.writeFileSync(path.join(__dirname, 'ayat-tiada-audio.json'), JSON.stringify(missing, null, 2));
console.log(`Ayat unik: ${all.size} | ada rakaman: ${all.size - Object.keys(missing).length} | tiada: ${Object.keys(missing).length}`);
Object.entries(missing).forEach(([k, s]) => console.log(`  ${k}  ${s}`));

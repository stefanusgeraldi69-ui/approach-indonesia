// Tes Potensi Terbang: empat tes singkat yang dirancang sendiri.
// Skornya hanya menggambarkan hasil di sini, bukan penilaian psikologi atau penentu lolos seleksi.
import { acak, el, ikon, svg, tautan, tombol } from './alat.js';
import { lambang } from './gambar.js';
import * as simpan from './simpan.js';

const antara = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const CATATAN = 'Skor ini gambaran latihan di situs ini saja. Ini bukan penilaian psikologi, dan tidak menentukan kelulusan seleksi sekolah penerbang mana pun.';

export const TES = {
  koordinasi: {
    lambang: 'TK', nama: 'Koordinasi', ukur: 'Mengendalikan dua arah sekaligus', lama: '45 detik', mulai: tesKoordinasi,
    cara: ['Titiknya terus terdorong menjauh. Gerakkan mouse untuk membawanya kembali ke lingkaran tengah.', 'Makin jauh mouse dari tengah, makin cepat titiknya bergerak. Tombol panah juga bisa dipakai.', 'Skormu adalah persentase waktu titik itu berada di dalam lingkaran.'],
  },
  orientasi: {
    lambang: 'TO', nama: 'Orientasi ruang', ukur: 'Membaca sikap pesawat dari instrumen', lama: '10 gambar, paling lama 90 detik', mulai: tesOrientasi,
    cara: ['Lihat attitude indicator, lalu pilih gambar pesawat yang sikapnya sama.', 'Pesawatnya dilihat dari belakang. Di atas garis cakrawala berarti hidungnya naik, di bawah garis berarti turun.', 'Pilih dengan klik atau tombol 1 sampai 4.'],
  },
  memori: {
    lambang: 'TM', nama: 'Memori instruksi', ukur: 'Mengingat angka seperti instruksi ATC', lama: '5 putaran', mulai: tesMemori,
    cara: ['Beberapa angka muncul beberapa detik: heading, altitude, speed, dan squawk.', 'Setelah hilang, ketik ulang semuanya. Tekan Enter untuk lanjut.', 'Jumlah angkanya bertambah tiap putaran.'],
  },
  multitasking: {
    lambang: 'TG', nama: 'Multitasking', ukur: 'Mengendalikan sambil berhitung', lama: '60 detik', mulai: tesMultitasking,
    cara: ['Jaga titiknya di tengah seperti di tes koordinasi.', 'Bersamaan dengan itu, muncul hitungan. Tekan B kalau hasilnya benar, S kalau salah.', 'Kedua tugas nilainya sama besar, jadi jangan korbankan salah satunya.'],
  },
};
const URUTAN = Object.keys(TES);

// ---------- Halaman utama tes ----------

const hasilTerakhir = (id) => simpan.bakat(id);

export function halamanTes(isi, [id]) {
  if (TES[id]) return pengantarTes(isi, id);
  const selesai = URUTAN.filter((k) => hasilTerakhir(k));
  const berikut = URUTAN.find((k) => !hasilTerakhir(k));
  isi.replaceChildren(el('div', { class: 'lebar halaman' },
    el('h1', {}, 'Tes Potensi Terbang'),
    el('p', { class: 'pengantar' }, 'Empat tes singkat untuk mengenal kemampuan yang dipakai pilot. Siapa saja bisa mencoba, tanpa pengetahuan penerbangan. Seluruhnya sekitar lima menit.'),
    el('div', { class: 'aksi' }, tautan(!selesai.length ? 'Mulai tes pertama' : berikut ? 'Lanjut ke tes berikutnya' : 'Ulangi dari awal', `#/tes/${berikut ?? URUTAN[0]}`, 'tombol utama')),
    el('ul', { class: 'grup daftar-bank' }, URUTAN.map((k) => {
      const h = hasilTerakhir(k);
      return el('li', {}, el('a', { class: 'baris', href: `#/tes/${k}` }, lambang(TES[k].lambang),
        el('span', { class: 'nama' }, el('strong', {}, TES[k].nama), el('small', {}, `${TES[k].ukur}, ${TES[k].lama}`)),
        el('span', { class: 'capaian' }, h ? `Terakhir ${h.terakhir}, terbaik ${h.terbaik}` : 'Belum dicoba'), ikon('kanan')));
    })),
    el('p', { class: 'kecil', style: 'margin-top:1.25rem;max-width:44rem' }, CATATAN),
    el('section', {}, el('h2', {}, 'Tertarik jadi pilot?'),
      el('p', { class: 'pengantar' }, 'Siapkan bekalnya sebelum mendaftar. Programnya dimulai dari hal paling dasar.'),
      tautan('Lihat persiapan sekolah pilot', '#/persiapan'))));
}

function kerangka(isi, id, ...anak) {
  document.body.classList.add('fokus');
  const sisa = el('p', { class: 'waktu', role: 'timer' });
  isi.replaceChildren(
    el('div', { class: 'bar-kuis' }, el('div', { class: 'lebar' },
      el('a', { class: 'alat', href: '#/tes' }, ikon('salah'), 'Tutup'),
      el('div', { class: 'judul-kuis' }, el('h1', {}, TES[id].nama), el('p', {}, 'Tes Potensi Terbang')),
      el('div', { class: 'alat-kanan' }, sisa))),
    el('div', { class: 'lebar arena' }, ...anak));
  window.scrollTo(0, 0);
  return { sisa, arena: isi.querySelector('.arena') };
}

function pengantarTes(isi, id) {
  const t = TES[id];
  const { arena } = kerangka(isi, id,
    el('div', { class: 'aba-aba' }, lambang(t.lambang), el('h2', {}, t.ukur),
      el('ol', {}, t.cara.map((c) => el('li', {}, c))),
      tombol('Mulai', () => t.mulai(isi, id), 'utama')));
  arena.querySelector('.utama').focus({ preventScroll: true });
}

function selesai(isi, id, skor, rincian) {
  const lama = simpan.bakat(id);
  simpan.catatBakat(id, skor);
  const berikut = URUTAN[URUTAN.indexOf(id) + 1];
  kerangka(isi, id, el('div', { class: 'aba-aba hasil-tes', role: 'status' },
    el('h2', {}, `Skormu ${skor} dari 100`),
    el('div', { class: 'batang', 'aria-hidden': 'true' }, el('span', { style: `width:${skor}%` })),
    el('p', {}, rincian),
    el('p', { class: 'redup' }, !lama ? 'Ini percobaan pertamamu. Kebanyakan orang membaik setelah beberapa kali mencoba.'
      : skor > lama.terbaik ? `Rekor barumu. Sebelumnya ${lama.terbaik}.` : `Skor terbaikmu masih ${lama.terbaik}.`),
    el('div', { class: 'aksi' },
      berikut ? tautan(`Lanjut: ${TES[berikut].nama}`, `#/tes/${berikut}`, 'tombol utama') : tautan('Lihat semua hasil', '#/tes', 'tombol utama'),
      tombol('Ulangi', () => pengantarTes(isi, id))),
    el('p', { class: 'kecil' }, CATATAN)));
}

// ---------- Mengendalikan titik: dipakai tes koordinasi dan multitasking ----------

const RADIUS = 0.2; // jari-jari lingkaran sasaran, dalam pecahan setengah lebar

function kendali(wadah, { lama, saatDetik, saatSelesai }) {
  const kanvas = el('canvas', { class: 'kendali', 'aria-label': 'Area kendali. Jaga titik di dalam lingkaran tengah dengan mouse atau tombol panah.', role: 'img' });
  wadah.append(kanvas);
  const c = kanvas.getContext('2d');
  const skala = Math.min(devicePixelRatio || 1, 2);
  const S = kanvas.clientWidth;
  kanvas.width = kanvas.height = S * skala;
  c.scale(skala, skala);
  const fase = Array.from({ length: 6 }, () => Math.random() * 6.3);
  let [x, y, kx, ky] = [0, 0, 0, 0];
  let [di, semua] = [0, 0];
  const tekan = new Set();
  const PANAH = { ArrowLeft: [-0.7, 0], ArrowRight: [0.7, 0], ArrowUp: [0, -0.7], ArrowDown: [0, 0.7] };

  const gerakTetikus = (e) => {
    const b = kanvas.getBoundingClientRect();
    kx = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1));
    ky = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1));
  };
  const tombolPanah = (e) => {
    if (!PANAH[e.key]) return;
    e.preventDefault();
    tekan[e.type === 'keydown' ? 'add' : 'delete'](e.key);
    [kx, ky] = [...tekan].reduce(([a, b], k) => [a + PANAH[k][0], b + PANAH[k][1]], [0, 0]);
  };
  addEventListener('pointermove', gerakTetikus);
  addEventListener('keydown', tombolPanah);
  addEventListener('keyup', tombolPanah);
  const berhenti = () => { removeEventListener('pointermove', gerakTetikus); removeEventListener('keydown', tombolPanah); removeEventListener('keyup', tombolPanah); };

  const warna = getComputedStyle(document.documentElement);
  const W = (n) => warna.getPropertyValue(n).trim();
  const [teks, redup, garis] = [W('--teks'), W('--redup'), W('--ruas')];
  function gambar(didalam) {
    const p = S / 2;
    c.clearRect(0, 0, S, S);
    c.lineWidth = 1.5; c.strokeStyle = garis;
    c.beginPath(); c.moveTo(p, 14); c.lineTo(p, S - 14); c.moveTo(14, p); c.lineTo(S - 14, p);
    for (let i = -4; i <= 4; i++) if (i) { const q = p + (i * p) / 5; c.moveTo(q, p - 5); c.lineTo(q, p + 5); c.moveTo(p - 5, q); c.lineTo(p + 5, q); }
    c.stroke();
    c.lineWidth = 3; c.strokeStyle = didalam ? '#ffcc00' : redup;
    c.beginPath(); c.arc(p, p, RADIUS * p, 0, 7); c.stroke();
    c.fillStyle = teks;
    c.beginPath(); c.arc(p + x * p, p + y * p, 9, 0, 7); c.fill();
  }

  gambar(true);
  const awal = performance.now();
  let lalu = awal; let detik = -1;
  const langkah = (kini) => {
    if (!kanvas.isConnected) { berhenti(); return; }
    const dt = Math.min(0.05, (kini - lalu) / 1000);
    lalu = kini;
    const t = (kini - awal) / 1000;
    // Dorongan acak yang halus, makin kuat menjelang akhir.
    const kuat = 0.42 + 0.3 * (t / lama);
    x += ((Math.sin(t * 0.71 + fase[0]) + 0.7 * Math.sin(t * 1.37 + fase[1]) + 0.4 * Math.sin(t * 2.3 + fase[2])) * kuat * 0.75 + kx * 1.5) * dt;
    y += ((Math.sin(t * 0.63 + fase[3]) + 0.7 * Math.sin(t * 1.51 + fase[4]) + 0.4 * Math.sin(t * 2.1 + fase[5])) * kuat * 0.75 + ky * 1.5) * dt;
    x = Math.max(-0.95, Math.min(0.95, x)); y = Math.max(-0.95, Math.min(0.95, y));
    const didalam = Math.hypot(x, y) <= RADIUS;
    semua += dt; if (didalam) di += dt;
    gambar(didalam);
    if (Math.floor(t) !== detik) { detik = Math.floor(t); saatDetik(Math.max(0, lama - detik), detik); }
    if (t >= lama) { berhenti(); saatSelesai(Math.round((di / semua) * 100)); return; }
    requestAnimationFrame(langkah);
  };
  requestAnimationFrame(langkah);
}

const tulisSisa = (e, n) => { e.textContent = `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`; };

function tesKoordinasi(isi, id) {
  const { sisa, arena } = kerangka(isi, id);
  kendali(arena, {
    lama: 45,
    saatDetik: (n) => tulisSisa(sisa, n),
    saatSelesai: (persen) => selesai(isi, id, persen, `Titiknya berada di dalam lingkaran selama ${persen}% dari waktu tes.`),
  });
}

function tesMultitasking(isi, id) {
  const { sisa, arena } = kerangka(isi, id);
  const JEDA = 4;
  const hitungan = el('p', { class: 'hitungan', 'aria-live': 'polite' });
  let soal = null; let [benar, jumlah] = [0, 0];
  const jawab = (pilihan) => {
    if (!soal || soal.dijawab) return;
    soal.dijawab = true;
    if (pilihan === soal.betul) benar++;
    hitungan.classList.add('terjawab');
  };
  const baru = () => {
    const [a, b] = [antara(3, 19), antara(3, 19)];
    const betul = Math.random() < 0.5;
    soal = { betul, dijawab: false };
    jumlah++;
    hitungan.classList.remove('terjawab');
    hitungan.textContent = `${a} + ${b} = ${a + b + (betul ? 0 : acak([-2, -1, 1, 2, 10, -10])[0])}`;
  };
  const tombolJawab = (e) => {
    if (!hitungan.isConnected) { removeEventListener('keydown', tombolJawab); return; }
    const k = e.key.toLowerCase();
    if (k === 'b' || k === 's') jawab(k === 'b');
  };
  addEventListener('keydown', tombolJawab);
  arena.classList.add('arena-ganda');
  arena.append(el('div', { class: 'kolom-hitung' }, hitungan,
    el('div', { class: 'aksi' }, tombol('B, benar', () => jawab(true)), tombol('S, salah', () => jawab(false)))));
  const wadah = el('div', {});
  arena.prepend(wadah);
  kendali(wadah, {
    lama: 60,
    saatDetik: (n, t) => { tulisSisa(sisa, n); if (t % JEDA === 0 && t < 60) baru(); },
    saatSelesai: (persen) => {
      removeEventListener('keydown', tombolJawab);
      const hitung = Math.round((benar / jumlah) * 100);
      selesai(isi, id, Math.round((persen + hitung) / 2), `Kendali ${persen}%, dan hitungan ${benar} dari ${jumlah} benar.`);
    },
  });
}

// ---------- Orientasi ruang ----------

let nomorKlip = 0;
// Cakrawala di instrumen miring berlawanan dengan bank pesawat, dan turun saat hidung naik.
export function attitude(bank, pitch) {
  const klip = `klip-${++nomorKlip}`;
  const skala = [-20, -10, 10, 20].map((s) => `M${-s % 20 === 0 ? -16 : -9} ${s * 1.7}H${-s % 20 === 0 ? 16 : 9}`).join(' ');
  return svg('svg', { viewBox: '-100 -100 200 200', class: 'attitude', role: 'img', 'aria-label': 'Attitude indicator' },
    svg('clipPath', { id: klip }, svg('circle', { r: 84 })),
    svg('g', { 'clip-path': `url(#${klip})` }, svg('g', { transform: `rotate(${-bank}) translate(0 ${pitch * 26})` },
      svg('rect', { x: -200, y: -260, width: 400, height: 260, fill: '#3d7fc4' }), svg('rect', { x: -200, y: 0, width: 400, height: 260, fill: '#7a5232' }),
      svg('path', { d: 'M-200 0H200', stroke: '#fff', 'stroke-width': 2.5 }), svg('path', { d: skala, stroke: '#fff', 'stroke-width': 1.8, fill: 'none' }))),
    svg('circle', { r: 88, fill: 'none', stroke: '#2b2c31', 'stroke-width': 12 }),
    svg('path', { d: 'M-52 0H-20V9 M52 0H20V9', stroke: '#ffcc00', 'stroke-width': 5, fill: 'none' }), svg('circle', { r: 3.5, fill: '#ffcc00' }));
}

// Pesawat dilihat dari belakang.
const dariBelakang = (bank, pitch) => svg('svg', { viewBox: '-80 -56 160 112', class: 'dari-belakang', 'aria-hidden': 'true' },
  svg('path', { d: 'M-80 0H80', class: 'cakrawala' }),
  svg('g', { transform: `translate(0 ${-pitch * 26}) rotate(${bank})` },
    svg('path', { d: 'M-46 -1.500 L-7 -4 A7.500 7.500 0 0 1 7 -4 L46 -1.500 V1 L7 3.500 A7.500 7.500 0 0 1 -7 3.500 L-46 1z M-1.400 -9 L-.8 -23 H.8 L1.400 -9z M-15 -12.500 H15 V-10.500 H-15z' })));

export function soalOrientasi() {
  const [bank, pitch] = [acak([-40, -25, 25, 40])[0], acak([-1, 1])[0]];
  const pilihan = acak([[bank, pitch], [-bank, pitch], [bank, -pitch], [-bank, -pitch]]);
  return { bank, pitch, pilihan, kunci: pilihan.findIndex(([b, p]) => b === bank && p === pitch) };
}

export const sikap = ([bank, pitch]) => `Bank ke ${bank > 0 ? 'kanan' : 'kiri'}, hidung ${pitch > 0 ? 'naik' : 'turun'}`;

// Satu soal. Dipakai di tes dan sebagai contoh di halaman depan.
export function kartuOrientasi(soal, saatPilih) {
  return el('div', { class: 'orientasi' }, attitude(soal.bank, soal.pitch),
    el('div', { class: 'pilihan-sikap' }, soal.pilihan.map((p, i) => el('button', { type: 'button', 'aria-label': `Pilihan ${i + 1}`, onclick: () => saatPilih(i) },
      el('span', { class: 'huruf' }, String(i + 1)), dariBelakang(...p)))));
}

function tesOrientasi(isi, id) {
  const { sisa, arena } = kerangka(isi, id);
  const JUMLAH = 10; const LAMA = 90;
  const awal = Date.now();
  let [ke, benar] = [0, 0]; let soal; let usai = false;
  const tutup = () => {
    if (usai) return;
    usai = true; clearInterval(detak); removeEventListener('keydown', angka);
    if (!arena.isConnected) return;
    const waktu = Math.min(LAMA, Math.round((Date.now() - awal) / 1000));
    selesai(isi, id, Math.round((benar / JUMLAH) * 100), `${benar} dari ${JUMLAH} gambar benar dalam ${waktu} detik.`);
  };
  const pilih = (i) => { if (usai) return; if (i === soal.kunci) benar++; ke++; if (ke === JUMLAH) tutup(); else gambar(); };
  const gambar = () => { soal = soalOrientasi(); arena.replaceChildren(el('p', { class: 'redup hitung-soal' }, `Gambar ${ke + 1} dari ${JUMLAH}`), kartuOrientasi(soal, pilih)); };
  const angka = (e) => { if (!arena.isConnected) { tutup(); return; } if (/^[1-4]$/.test(e.key) && !e.repeat) pilih(Number(e.key) - 1); };
  const detik = () => { if (!arena.isConnected) { tutup(); return; } const n = Math.max(0, LAMA - Math.floor((Date.now() - awal) / 1000)); tulisSisa(sisa, n); if (!n) tutup(); };
  const detak = setInterval(detik, 250);
  addEventListener('keydown', angka);
  gambar(); detik();
}

// ---------- Memori instruksi ----------

const HAL = {
  Heading: () => String(antara(1, 36) * 10).padStart(3, '0'),
  Altitude: () => String(antara(4, 19) * 500),
  Speed: () => String(antara(14, 32) * 5),
  Squawk: () => Array.from({ length: 4 }, () => antara(0, 7)).join(''),
};

function tesMemori(isi, id) {
  const { sisa, arena } = kerangka(isi, id);
  const PUTARAN = [2, 2, 3, 3, 4];
  const total = PUTARAN.reduce((a, b) => a + b);
  let [ke, benar] = [0, 0];

  const tampil = () => {
    const nama = Object.keys(HAL).filter((n, _, s) => acakPutaran.includes(n)).slice(0, 4);
    const isiAngka = nama.map((n) => [n, HAL[n]()]);
    let n = PUTARAN[ke] + 2;
    sisa.textContent = String(n);
    arena.replaceChildren(el('p', { class: 'redup hitung-soal' }, `Putaran ${ke + 1} dari ${PUTARAN.length}. Hafalkan.`),
      el('dl', { class: 'instruksi' }, isiAngka.map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)))));
    const detak = setInterval(() => {
      if (!arena.isConnected) { clearInterval(detak); return; }
      n--; sisa.textContent = n ? String(n) : '';
      if (!n) { clearInterval(detak); tanyakan(isiAngka); }
    }, 1000);
  };
  const tanyakan = (isiAngka) => {
    const form = el('form', { class: 'instruksi', autocomplete: 'off', onsubmit: (e) => {
      e.preventDefault();
      const kotak = [...form.querySelectorAll('input')];
      const kosong = kotak.find((k) => !k.value && !k.dataset.lewat);
      if (kosong && kosong !== document.activeElement) { kosong.focus(); return; }
      if (kosong) { kosong.dataset.lewat = '1'; const lain = kotak.find((k) => !k.value && !k.dataset.lewat); if (lain) { lain.focus(); return; } }
      benar += isiAngka.filter(([, b], i) => Number(kotak[i].value || NaN) === Number(b) && kotak[i].value.length >= b.length - 2).length;
      ke++;
      if (ke < PUTARAN.length) { siapkan(); tampil(); } else selesai(isi, id, Math.round((benar / total) * 100), `${benar} dari ${total} angka kamu ingat dengan benar.`);
    } }, isiAngka.map(([a], i) => el('div', {}, el('label', { for: `m${i}` }, a), el('input', { id: `m${i}`, inputmode: 'numeric', pattern: '[0-9]*', maxlength: 5 }))),
    el('button', { type: 'submit', class: 'tombol utama' }, 'Lanjut'));
    arena.replaceChildren(el('p', { class: 'redup hitung-soal' }, `Putaran ${ke + 1} dari ${PUTARAN.length}. Ketik ulang.`), form);
    form.querySelector('input').focus();
  };
  let acakPutaran;
  const siapkan = () => { acakPutaran = acak(Object.keys(HAL)).slice(0, PUTARAN[ke]); };
  siapkan(); tampil();
}

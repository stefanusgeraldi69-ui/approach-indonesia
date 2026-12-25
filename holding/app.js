// Alur simulator: setelan, terbang, lalu ulasan. Hitungannya ada di hitung.js dan ulasan.js.
import {
  CDI_HSI, CDI_PENUH, arahBelok, bankUntuk, bearingKe, bedaSudut, dariHidung, diCourse, entry, holdingUntukAngin, intercept, jarak, kecepatanDarat,
  koreksiAngin, lajuBelok, langkah, norm, polaAngin, polaNominal, posisiDari, radialDari, relativeBearing, saatnyaBelok,
} from './hitung.js';
import { buatInstrumen, menit, sudutPada } from './instrumen.js';
import { buatPfd, buatSoftkey } from './g1000.js';
import { buatPeta } from './peta.js';
import { buatPenilaiIntercept, ulasHolding } from './ulasan.js';

const ASAL = { x: 0, y: 0 };
const NAMA_ENTRY = { direct: 'Direct', teardrop: 'Teardrop', parallel: 'Parallel' };
const TOLERANSI = { VOR: 2, NDB: 5 }; // derajat. Lihat help.html: masih menunggu keputusan instruktur.
const isi = document.getElementById('isi');
const barisTik = document.getElementById('tombol-tik');

const setelan = {
  mode: 'holding', kokpit: 'analog', stasiun: 'VOR', course: 360, belok: 'R', kaki: 60, arah: 'inbound', sudut: null,
  mulai: 'random', radialMulai: 220, jarakMulai: 7, tas: 100, bank: 30, angin: { dari: 270, laju: 10 },
};
const tampil = { peta: true, saran: true, sektor: true };
let bersihkan = () => {};

// ---------- Alat kecil ----------

function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else if (v !== false && v != null) e.setAttribute(k, v);
  }
  e.append(...anak.flat().filter((a) => a != null && a !== false));
  return e;
}
const tiga = (a) => String(norm(Math.round(a)) || 360).padStart(3, '0');
const der = (a) => `${tiga(a)}°`;
const acak = (a, b) => a + Math.random() * (b - a);
const pilihAcak = (daftar) => daftar[Math.floor(Math.random() * daftar.length)];
const lama = (d) => { const s = Math.round(d); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`; };
const sisi = (belok) => (belok === 'R' ? 'right' : 'left');
const lawan = (belok) => (belok === 'R' ? 'left' : 'right');

/** Setelah diklik mouse, lepaskan fokus supaya Space dan panah kembali mengendalikan pesawat. */
const tombol = (teks, aksi, atribut = {}) => el('button', {
  type: 'button', class: 'tombol', ...atribut,
  onclick: (ev) => { if (ev.detail) ev.currentTarget.blur(); aksi(ev); },
}, teks);

let urutSegmen = 0;
function segmen(label, pilihan, nilai, ubah) {
  const nama = `s${urutSegmen++}`;
  const kotak = el('fieldset', { class: 'segmen', 'data-nama': label, style: `--n:${pilihan.length};--i:${pilihan.findIndex(([v]) => v === nilai)}` },
    el('legend', { class: 'tersembunyi' }, label),
    pilihan.map(([v, t, lengkap], i) => el('label', {},
      el('input', { type: 'radio', name: nama, checked: v === nilai, 'aria-label': lengkap, onchange: () => { kotak.style.setProperty('--i', i); ubah(v); } }),
      el('span', {}, t))));
  return kotak;
}

function isian(label, nilai, { min, max, putar = false, langkahnya = 1, satuan }, ubah) {
  const tulis = (n) => (putar ? tiga(n) : String(n));
  let kini = nilai;
  const terapkan = (n) => {
    if (Number.isFinite(n)) {
      kini = putar ? norm(Math.round(n)) || 360 : Math.min(max, Math.max(min, Math.round(n / langkahnya) * langkahnya));
      ubah(kini);
    }
    input.value = tulis(kini);
  };
  const input = el('input', {
    type: 'text', inputmode: 'decimal', class: 'angka-isian', 'aria-label': label, value: tulis(nilai), size: 4, maxlength: 4,
    onchange: () => terapkan(Number.parseFloat(input.value.replace(',', '.'))),
    onfocus: () => input.select(),
    onkeydown: (ev) => {
      const arah = { ArrowUp: 1, ArrowDown: -1 }[ev.key];
      if (arah) { ev.preventDefault(); terapkan(kini + arah * langkahnya); }
      if (ev.key === 'Enter') input.blur();
    },
  });
  return el('span', { class: 'isian' }, input, el('span', { class: 'satuan' }, satuan));
}
const baris = (label, ...kendali) => el('div', { class: 'baris' }, el('span', { class: 'nama' }, label), el('div', { class: 'kendali' }, ...kendali));

// ---------- Turunan dari setelan ----------

const garisTujuan = (st) => (st.arah === 'inbound' ? st.course + 180 : st.course);
const namaCourse = (st) => (st.stasiun === 'VOR'
  ? `the ${der(garisTujuan(st))} radial ${st.arah}, course ${der(st.course)}`
  : `${st.arah === 'inbound' ? 'QDM' : 'QDR'} ${tiga(st.course)} ${st.arah}`);
const teksAngin = ({ dari, laju }) => (laju ? `Wind ${tiga(dari)}/${String(laju).padStart(2, '0')}.` : 'No wind.');
const teksKaki = (kaki) => (kaki === 60 ? '1 minute' : '1½ minutes');

function arahan(st) {
  if (st.mode === 'intercept') return `Intercept ${namaCourse(st)}. ${teksAngin(st.angin)}`;
  const tempat = st.stasiun === 'VOR' ? `at the VOR on the ${der(st.course + 180)} radial` : 'at the NDB';
  return `Hold ${tempat}, inbound course ${der(st.course)}, ${sisi(st.belok)} turns, inbound leg ${teksKaki(st.kaki)}. ${teksAngin(st.angin)}`;
}

function posisiAwal(st) {
  let p;
  if (st.mulai === 'choose') p = posisiDari(ASAL, st.radialMulai, st.jarakMulai);
  else if (st.mode === 'holding') {
    // Ketiga entry diberi peluang sama, supaya semuanya terlatih.
    const [a, b] = pilihAcak([[-70, 110], [110, 180], [180, 290]]);
    p = posisiDari(ASAL, st.course + arahBelok(st.belok) * acak(a, b) + 180, acak(5, 8));
  } else {
    // Cari posisi yang interceptnya sempat selesai, dengan angin yang dipilih: inbound paling lambat 3 NM sebelum stasiun.
    for (let i = 0; i < 200; i++) {
      const geser = pilihAcak([-1, 1]) * acak(10, 45);
      p = posisiDari(ASAL, garisTujuan(st) + geser, st.arah === 'inbound' ? acak(9, 13) : acak(4, 7));
      const r = intercept({ ...st, posisi: p });
      if (r.mungkin && (st.arah === 'inbound' ? r.memotong < -3 : r.memotong < 15)) break;
    }
  }
  return { ...p, hdg: Math.round(st.mode === 'holding' ? bearingKe(p, ASAL) : norm(st.course)) };
}

function untukPeta(st, tas = st.tas) {
  const dasar = { ...st, tas };
  const holding = st.mode === 'holding';
  return {
    mode: st.mode, stasiun: st.stasiun, course: st.course, arah: st.arah, belok: st.belok, angin: st.angin,
    pola: holding ? polaNominal(dasar) : null,
    polaAngin: holding && st.angin.laju ? polaAngin(dasar) : null,
  };
}

// ---------- 1. Setelan ----------

function halamanSetelan() {
  bersihkan();
  barisTik.textContent = '';
  const canvas = el('canvas', { class: 'peta', 'aria-label': 'Preview map, north up' });
  const peta = buatPeta(canvas);
  const form = el('div', { class: 'grup' });
  const catatan = el('p', { class: 'catatan' });
  const ringkas = el('p', { class: 'tugas-ringkas' });
  const st = setelan;

  const gambar = (langsung = true) => {
    const dipilih = st.mulai === 'choose';
    const p = dipilih ? posisiAwal(st) : null;
    const rencana = p && st.mode === 'intercept' ? intercept({ ...st, posisi: p }) : null;
    canvas.classList.toggle('bisa-geser', dipilih);
    peta.gambar({ ...untukPeta(st), polaAngin: null, sektor: st.mode === 'holding', posisi: p }, langsung);
    ringkas.textContent = arahan(st);
    catatan.textContent = [
      st.mode === 'holding' ? (st.belok === 'R' ? 'Right turns are standard.' : 'Left turns are nonstandard.')
        : st.sudut === null && '2× doubles the angle between you and the course.',
      !dipilih ? 'You are placed somewhere at random when you start.'
        : rencana && !rencana.mungkin ? 'From here that intercept does not reach the course on the right side of the station. Move the aircraft or change the angle.'
          : 'Drag the aircraft on the map, or type a position.',
    ].filter(Boolean).join(' ');
  };
  const ubah = (kunci, bentuk = false) => (v) => { st[kunci] = v; bentuk ? susun() : gambar(); };

  function susun() {
    const fokus = document.activeElement?.closest('.grup .segmen')?.dataset.nama;
    const holding = st.mode === 'holding';
    const vor = st.stasiun === 'VOR';
    form.replaceChildren(...[
      baris('Cockpit', segmen('Cockpit', [['analog', 'Analog'], ['g1000', 'G1000', 'Glass cockpit, G1000 style']], st.kokpit, ubah('kokpit'))),
      baris('Station', segmen('Station', [['VOR', 'VOR'], ['NDB', 'NDB']], st.stasiun, ubah('stasiun', true))),
      holding
        ? baris('Inbound course', isian('Inbound course', st.course, { putar: true, satuan: '°' }, ubah('course')))
        : baris('Direction', segmen('Direction', [['inbound', 'Inbound'], ['outbound', 'Outbound']], st.arah, (v) => { st.arah = v; susun(); })),
      holding
        ? baris('Turns', segmen('Turns', [['L', 'Left'], ['R', 'Right']], st.belok, ubah('belok')))
        : baris(vor ? 'Radial' : st.arah === 'inbound' ? 'QDM' : 'QDR',
          isian(vor ? 'Radial' : 'Bearing', vor ? norm(garisTujuan(st)) : st.course, { putar: true, satuan: '°' },
            (v) => { st.course = norm(vor && st.arah === 'inbound' ? v + 180 : v) || 360; gambar(); })),
      holding
        ? baris('Inbound leg', segmen('Inbound leg', [[60, '1 min'], [90, '1½ min']], st.kaki, ubah('kaki')))
        : baris('Intercept angle', segmen('Intercept angle', [[null, '2×', 'Double the difference'], [30, '30°'], [45, '45°'], [60, '60°'], [90, '90°']], st.sudut, ubah('sudut'))),
      baris('Start position', segmen('Start position', [['random', 'Random'], ['choose', 'Choose']], st.mulai, ubah('mulai', true))),
      st.mulai === 'choose' && baris(vor ? 'On radial' : 'On QDR',
        isian('Start radial', st.radialMulai, { putar: true, satuan: '°' }, ubah('radialMulai')),
        isian('Start distance', st.jarakMulai, { min: 2, max: 20, langkahnya: 0.5, satuan: 'NM' }, ubah('jarakMulai'))),
      baris('True airspeed', isian('True airspeed', st.tas, { min: 70, max: 230, langkahnya: 5, satuan: 'kt' }, ubah('tas'))),
      baris('Bank limit', segmen('Bank limit', [[25, '25°'], [30, '30°']], st.bank, ubah('bank'))),
      baris('Wind from', isian('Wind direction', st.angin.dari || 360, { putar: true, satuan: '°' }, (v) => { st.angin = { ...st.angin, dari: v }; gambar(); }),
        isian('Wind speed', st.angin.laju, { min: 0, max: 40, satuan: 'kt' }, (v) => { st.angin = { ...st.angin, laju: v }; gambar(); })),
    ].filter(Boolean));
    if (fokus) form.querySelector(`[data-nama="${fokus}"] :checked`)?.focus(); // baris yang sama, supaya panah tetap jalan
    gambar();
  }

  const kocok = () => {
    st.course = Math.floor(acak(1, 37)) * 10;
    st.belok = pilihAcak(['L', 'R']);
    st.arah = pilihAcak(['inbound', 'outbound']);
    st.angin = { dari: Math.floor(acak(1, 37)) * 10, laju: Math.round(acak(1, 5)) * 5 };
    st.mulai = 'random';
    susun();
  };

  const geser = (ev) => {
    const p = peta.keDunia(ev);
    st.radialMulai = norm(Math.round(radialDari(p, ASAL))) || 360;
    st.jarakMulai = Math.min(20, Math.max(2, Math.round(jarak(p, ASAL) * 2) / 2));
    gambar(false);
  };
  canvas.addEventListener('pointerdown', (ev) => {
    if (st.mulai !== 'choose') return;
    canvas.setPointerCapture(ev.pointerId); peta.kunci(true); geser(ev);
  });
  canvas.addEventListener('pointermove', (ev) => { if (canvas.hasPointerCapture(ev.pointerId)) geser(ev); });
  canvas.addEventListener('pointerup', () => { if (st.mulai === 'choose') { peta.kunci(false); susun(); } });

  isi.className = 'setelan';
  isi.replaceChildren(
    el('section', { class: 'kiri', 'aria-label': 'Exercise setup' },
      segmen('Exercise', [['holding', 'Holding'], ['intercept', 'Intercept']], st.mode, (v) => { st.mode = v; peta.ulang(); susun(); }),
      form, catatan, ringkas,
      el('div', { class: 'aksi' }, tombol('Start', () => halamanTerbang(st, posisiAwal(st)), { class: 'tombol utama' }), tombol('Shuffle course and wind', kocok))),
    canvas);
  susun();
  const amati = new ResizeObserver(() => gambar());
  amati.observe(canvas);
  bersihkan = () => amati.disconnect();
}

// ---------- 2. Terbang ----------

function halamanTerbang(asli, awal) {
  bersihkan();
  const st = { ...asli, angin: { ...asli.angin } };
  const holding = st.mode === 'holding';
  const vor = st.stasiun === 'VOR';
  const kaca = st.kokpit === 'g1000';
  const [OBS, JARUM, MENTOK, TITIK] = kaca ? ['CRS', 'deviation bar', CDI_HSI, CDI_HSI / 2] : ['OBS', 'needle', CDI_PENUH, 2];
  // Yang tampil di PFD. BRG1 langsung menyala dengan sumber yang benar, supaya latihannya bisa segera dimulai.
  const layar = { brg1: vor ? 'NAV1' : 'ADF', brg2: null, dme: false, angin: 3, timer: false };
  let s; let jejak; let nilai; let intercep; let rencana; let entrySaatTiba; let ulasan; let obs; let jamHitung; let jalan; let selesai = false;
  let percepat = 1;

  const canvas = el('canvas', { class: 'peta', 'aria-label': 'Map, north up' });
  const peta = buatPeta(canvas);
  const alat = kaca ? { pfd: buatPfd({ vor, layar }) }
    : { hi: buatInstrumen.hi(), nav: vor ? buatInstrumen.vor() : buatInstrumen.rbi(), rmi: buatInstrumen.rmi(), jam: buatInstrumen.jam() };
  const status = el('p', { class: 'status', role: 'status' });
  const saran = el('section', { class: 'saran', 'aria-label': 'Hints' });
  const keterangan = el('span', { class: 'ket' });

  // ----- Kendali -----
  const belokkan = (n) => {
    const kini = s.hdg + s.sisa;
    const tuju = Math.round(kini) + n;
    if (Math.abs(tuju - s.hdg) < 359) s.sisa = tuju - s.hdg;
    segarkan();
  };
  const ubahTas = (n) => { s.tas = Math.min(230, Math.max(70, s.tas + n)); polaBaru(); segarkan(); };
  const ubahObs = (n) => { obs = norm(obs + n); segarkan(); };
  const jam = () => {
    if (jamHitung.jalan) jamHitung.jalan = false;
    else if (jamHitung.detik > 0) jamHitung.detik = 0;
    else jamHitung.jalan = true;
    if (kaca && !layar.timer) { layar.timer = true; softkey.susun(); }
    segarkan();
  };

  /** Tombol yang terus melangkah selama ditekan. */
  function tahan(teks, label, aksi) {
    let mulai; let ulang;
    const henti = () => { clearTimeout(mulai); clearInterval(ulang); };
    return el('button', {
      type: 'button', class: 'langkah', 'aria-label': label,
      onpointerdown: (ev) => { if (ev.button) return; ev.preventDefault(); aksi(); henti(); mulai = setTimeout(() => { ulang = setInterval(aksi, 110); }, 380); },
      onpointerup: henti, onpointerleave: henti, onpointercancel: henti,
      onclick: (ev) => { if (!ev.detail) aksi(); }, // Enter dari keyboard
    }, teks);
  }
  /** tekan = [petunjuk, aksi], untuk kenop yang juga bisa ditekan seperti HDG dan CRS di G1000. */
  function stepper(nama, aksi, besar, tekan) {
    const angka = el('output', { class: 'nilai' });
    const t = (n) => tahan(`${n > 0 ? '+' : '−'}${Math.abs(n)}`, `${nama} ${n > 0 ? 'plus' : 'minus'} ${Math.abs(n)}`, () => aksi(n));
    const kecil = besar === 5 ? [1] : [];
    return { angka, elemen: el('div', { class: 'stepper' }, t(-besar), kecil.map((n) => t(-n)),
      tekan ? el('button', { type: 'button', class: 'tengah tekan', title: tekan[0], onclick: tekan[1] }, el('span', { class: 'nama' }, `${nama}, push: ${tekan[2]}`), angka)
        : el('span', { class: 'tengah' }, el('span', { class: 'nama' }, nama), angka),
      kecil.map(t), t(besar)) };
  }
  const kHeading = stepper(kaca ? 'HDG' : 'Heading bug', belokkan, 5,
    kaca && ['Set the bug to the present heading', () => { s.sisa = Math.round(s.hdg) - s.hdg; segarkan(); }, 'sync']);
  const kObs = stepper(OBS, ubahObs, 5,
    kaca && vor && ['Center the deviation bar with the course to the station', () => { obs = norm(Math.round(bearingKe(s, ASAL))); segarkan(); }, 'center']);
  const softkey = kaca && buatSoftkey(layar, () => segarkan());
  const mfd = kaca && { gs: el('b'), track: el('b') };
  const kTas = stepper('Airspeed', ubahTas, 10);

  // Heading bug bisa diseret atau diklik di instrumennya, OBS juga. Di HSI: tepi kartunya untuk heading, tengahnya untuk course.
  function seret(svg, ambil, pasang) {
    let akhir = null;
    svg.classList.add('bisa-putar');
    svg.addEventListener('pointerdown', (ev) => { svg.setPointerCapture(ev.pointerId); akhir = sudutPada(svg, ev); ambil(akhir); segarkan(); });
    svg.addEventListener('pointermove', (ev) => {
      if (akhir === null) return;
      const kini = sudutPada(svg, ev);
      pasang(bedaSudut(kini, akhir)); akhir = kini; segarkan();
    });
    for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { akhir = null; belokkanBulat(); });
  }
  const belokkanBulat = () => { s.sisa = Math.round(s.hdg + s.sisa) - s.hdg; obs = norm(Math.round(obs)); segarkan(); };
  seret(kaca ? alat.pfd.luar : alat.hi.svg, (a) => { s.sisa = bedaSudut(a, 0); }, (d) => { if (Math.abs(s.sisa + d) < 359) s.sisa += d; });
  if (kaca) seret(alat.pfd.dalam, () => {}, (d) => { obs = norm(obs + d); });
  else if (vor) seret(alat.nav.svg, () => {}, (d) => { obs = norm(obs - d); });
  const gambarJam = kaca ? alat.pfd.jam : alat.jam.svg;
  gambarJam.classList.add('bisa-klik');
  gambarJam.addEventListener('click', jam);

  const tJalan = tombol('Play', () => putarJeda(), { class: 'tombol utama lebar' });
  const LAJU = [1, 2, 4, 8];
  const tPeta = tombol('Map', () => ganti('peta'));
  const tSaran = tombol('Hints', () => ganti('saran'));
  const tSektor = tombol('Sectors', () => ganti('sektor'));
  const tJam = tombol('Start stopwatch', jam);
  const putarJeda = (ya = !jalan) => {
    jalan = ya; terakhir = null;
    tJalan.textContent = jalan ? 'Pause' : s.t ? 'Resume' : 'Play';
    tJalan.classList.toggle('utama', !jalan);
    segarkan();
  };
  // Dipilih dengan mouse atau angka 1, 2, 4, 8. Panah tetap milik heading.
  const segCepat = segmen('Time', LAJU.map((n) => [n, `${n}×`, `Time ${n} times`]), 1, (n) => { percepat = n; });
  const setCepat = (n) => { percepat = n; const i = LAJU.indexOf(n); segCepat.style.setProperty('--i', i); segCepat.querySelectorAll('input')[i].checked = true; };
  const ganti = (kunci) => {
    tampil[kunci] = !tampil[kunci];
    terapkanTampil(); segarkan();
  };
  const terapkanTampil = () => {
    isi.classList.toggle('tanpa-peta', !tampil.peta);
    isi.classList.toggle('tanpa-saran', !tampil.saran);
    tPeta.setAttribute('aria-pressed', tampil.peta);
    tSaran.setAttribute('aria-pressed', tampil.saran);
    tSektor.setAttribute('aria-pressed', tampil.sektor);
  };

  // ----- Keadaan -----
  let dasarPeta; let hitungAngin;
  const polaBaru = () => {
    dasarPeta = untukPeta(st, s.tas);
    hitungAngin = holding ? holdingUntukAngin({ ...st, tas: s.tas }) : null;
  };
  const toleransi = TOLERANSI[st.stasiun];
  const rencanakan = () => {
    rencana = { ...intercept({ ...st, posisi: s, tas: s.tas }), radialAwal: radialDari(s, ASAL), diCourse: diCourse(s, st.course, st.arah, toleransi) };
  };
  function ulang() {
    s = { ...awal, sisa: 0, tas: st.tas, bank: st.bank, t: 0 };
    jejak = [{ t: 0, x: s.x, y: s.y, hdg: s.hdg, belok: 0 }];
    nilai = buatPenilaiIntercept({ course: st.course, arah: st.arah, toleransi });
    intercep = null; entrySaatTiba = null; obs = 0; jamHitung = { jalan: false, detik: 0 };
    ulasan = { tibaDiFix: null, putaran: [] };
    polaBaru(); rencanakan(); peta.ulang(); putarJeda(false);
  }

  function maju(dt) {
    s = langkah(s, st.angin, dt);
    if (jamHitung.jalan) jamHitung.detik += dt;
    if (s.t - jejak.at(-1).t < 0.5) return;
    jejak.push({ t: s.t, x: s.x, y: s.y, hdg: s.hdg, belok: Math.sign(s.sisa) });
    if (!holding) {
      const sebelum = intercep && { ...intercep };
      intercep = nilai({ t: s.t, x: s.x, y: s.y, track: kecepatanDarat(s.hdg, s.tas, st.angin).track });
      // Sarannya dihitung ulang saat garis course terlewati, saat course tertangkap, dan saat hanyut lagi.
      if (sebelum && (Math.sign(sebelum.lintang) !== Math.sign(intercep.lintang) || sebelum.diCourse !== intercep.diCourse)) rencanakan();
      return;
    }
    if (ulasan.tibaDiFix === null && jarak(s, ASAL) > 1) entrySaatTiba = entry(st.course, st.belok, bearingKe(s, ASAL));
    if (jejak.length % 4 === 0) ulasan = ulasHolding(jejak, st);
  }

  // ----- Saran -----
  const koreksi = (wca) => (Math.abs(wca) < 0.5 ? 'no correction' : `${Math.abs(Math.round(wca))}° ${wca < 0 ? 'left' : 'right'}`);

  /** Heading untuk menahan sebuah track, disebut bersama track-nya kalau anginnya terasa. */
  const headingUntuk = (track) => {
    const h = koreksiAngin(track, s.tas, st.angin)?.heading ?? track;
    return der(h) === der(track) ? der(track) : `${der(h)} to track ${der(track)}`;
  };

  function saranHolding() {
    const h = hitungAngin;
    const outbound = h ? der(h.headingOutbound) : der(st.course + 180);
    const putaran = ulasan.putaran.at(-1);
    let kiri;
    if (putaran?.arahSalah) kiri = [`Turn ${sisi(st.belok)}`, `This hold uses ${sisi(st.belok)} turns, and your last lap turned the other way.`, `At the fix, turn ${sisi(st.belok)} to ${outbound}.`];
    else if (putaran) kiri = ['Next outbound leg', nasihatWaktu(putaran, st.kaki), `At the fix, turn ${sisi(st.belok)} to ${outbound}.`];
    else {
      const e = entrySaatTiba ?? entry(st.course, st.belok, bearingKe(s, ASAL));
      const arahDatang = norm(st.course + arahBelok(st.belok) * e.beda);
      const beda = bedaSudut(arahDatang, st.course);
      const letak = Math.abs(beda) < 1 ? 'the same as the inbound course' : `${Math.round(Math.abs(beda))}° ${beda > 0 ? 'right' : 'left'} of the inbound course`;
      const langkahnya = {
        direct: `Cross the fix, then turn ${sisi(st.belok)} to ${outbound} for the outbound leg.`,
        teardrop: `Cross the fix and turn to ${headingUntuk(e.heading)}. After ${teksKaki(st.kaki)}, turn ${sisi(st.belok)} to intercept ${der(st.course)} inbound.`,
        parallel: `Cross the fix and turn to ${headingUntuk(e.heading)}. After ${teksKaki(st.kaki)}, turn ${lawan(st.belok)} through more than 180° to intercept ${der(st.course)} inbound.`,
      }[e.jenis];
      kiri = [`Suggested entry: ${NAMA_ENTRY[e.jenis].toLowerCase()}`,
        `You approach the fix on ${der(arahDatang)}, ${letak}. That is inside the ${e.jenis} sector.`
          + (e.tetangga ? ` You are within 5° of the ${e.tetangga} sector, so that entry is close too.` : ''),
        langkahnya];
    }
    if (!h) return [kiri, ['Wind too strong', 'This wind does not allow a normal pattern at this speed. Fly faster, or finish and choose less wind.']];
    const abeam = vor ? 'TO/FROM reverses' : kaca ? `the ADF pointer is about ${dariHidung(h.rbAbeam)}` : `the RBI reads about ${tiga(h.rbAbeam)}`;
    return [kiri, ['Headings for this wind',
      `Inbound ${der(h.headingInbound)}, ${koreksi(h.wcaInbound)}. Outbound ${outbound}, ${koreksi(bedaSudut(h.headingOutbound, st.course + 180))}.`,
      `Fly outbound for about ${lama(h.detikDariAbeam)} from abeam the fix, where ${abeam}${h.abeamSaatBelok ? ' before you finish the turn' : ''}.${vor ? ` Set the ${OBS} to ${der(st.course)}.` : ''}`]];
  }

  function saranIntercept() {
    const r = rencana;
    const masuk = st.arah === 'inbound';
    const k = koreksiAngin(st.course, s.tas, st.angin);
    const bacaan = (rb, kira = '') => (kaca ? `ADF pointer is ${kira}${dariHidung(rb)}` : `RBI reads ${kira}${tiga(rb)}`);
    const kanan = [r.diCourse ? 'Tracking' : 'Once on course', k ? `Heading ${der(k.heading)} holds the track in this wind, ${koreksi(k.wca)}.` : 'The wind is too strong to hold this track.',
      vor ? `With the ${OBS} set, follow the ${JARUM}: if it moves left, correct left.` : `On track, the ${bacaan(relativeBearing(k?.heading ?? st.course, masuk ? st.course : st.course + 180))}.`];
    if (r.diCourse) return [['You are on the course', `Turn to ${k ? der(k.heading) : der(st.course)} and track it ${st.arah}.`, vor ? `Set the ${OBS} to ${der(st.course)}, the course you are flying.` : ''], kanan];
    if (!r.mungkin) {
      const sebab = masuk
        ? (r.maju >= 0 ? 'You are already past the station for this course. Fly outbound first.' : r.sudut < 90 ? 'This angle does not reach the course before the station. Use a larger angle, or fly outbound first.' : 'You are too close to the station. Fly outbound first.')
        : (r.maju < 0 ? 'You are on the other side of the station. Cross it first.' : 'This angle does not reach the course in this wind.');
      return [['No intercept from here', sebab, 'Then recalculate from your new position.'], kanan];
    }
    const kini = vor ? `the ${der(r.radialAwal)} radial` : `${masuk ? 'QDM' : 'QDR'} ${tiga(r.radialAwal + (masuk ? 180 : 0))}`;
    const cara = st.sudut ? `You chose a ${st.sudut}° intercept.`
      : `Double that, kept between 20° and 90°, gives ${/^8/.test(r.sudut) ? 'an' : 'a'} ${r.sudut}° intercept.`;
    const lead = Math.round(r.lead);
    const kapan = !vor ? `Hold it until the ${bacaan(r.rbMulai, 'about ')}, then turn onto the course.`
      : lead >= MENTOK ? `Turn onto the course as soon as the ${JARUM} leaves its stop.`
        : lead < 1 ? `Turn onto the course as the ${JARUM} reaches the centre.`
          : `Turn onto the course when the ${JARUM} is about ${lead}° from the centre. Each dot is ${TITIK}°.`;
    return [[`Suggested heading: ${der(r.heading)}`, `From ${kini} you are ${Math.round(r.selisih)}° from the one you want. ${cara}`,
      vor ? `Set the ${OBS} to ${der(st.course)}. ${kapan}` : kapan], kanan];
  }

  let kunciSaran = '';
  function perbaruiSaran() {
    if (!tampil.saran) return;
    const kolom = holding ? saranHolding() : saranIntercept();
    const kunci = JSON.stringify(kolom);
    if (kunci === kunciSaran) return;
    kunciSaran = kunci;
    saran.replaceChildren(...kolom.map(([judul, ...p], i) => el('div', {}, el('h2', {}, judul), p.filter(Boolean).map((t) => el('p', {}, t)),
      !holding && i === 1 && tombol('Recalculate from here', () => { rencanakan(); segarkan(); }, { class: 'tombol kecil' }))));
  }

  /** [teks, gaya] */
  function keadaan() {
    if (!jalan) return [s.t ? 'Paused' : 'Ready. Press Play or Space.'];
    if (holding) {
      const n = ulasan.putaran.length;
      return [n ? `${n} inbound ${n > 1 ? 'legs' : 'leg'} flown` : ulasan.tibaDiFix === null ? 'Flying to the fix' : 'Fix crossed, entering the hold'];
    }
    if (!intercep) return ['Intercepting'];
    if (intercep.tertangkap) {
      if (st.arah === 'inbound' && Math.abs(intercep.simpangan) > 90) return ['Station crossed. Finish to see your review.'];
      if (Math.abs(intercep.simpangan) <= toleransi) return ['✓ On course. Keep tracking it.', 'baik'];
      return ['You have drifted off course', 'penting'];
    }
    const masihMemotong = Math.abs(bedaSudut(s.hdg + s.sisa, st.course)) > 15;
    if (tampil.saran && masihMemotong && saatnyaBelok({ ...s, sisa: 0 }, st.course, st.angin)) {
      return [`Turn to ${der(koreksiAngin(st.course, s.tas, st.angin)?.heading ?? st.course)} now`, 'penting'];
    }
    return [intercep.diCourse && !masihMemotong ? 'Settling on the course' : intercep.lewat > 0.1 ? 'You have crossed the course' : 'Intercepting'];
  }

  // ----- Menggambar -----
  function segarkan() {
    const bank = Math.abs(s.sisa) > 0.01 ? bankUntuk(s.tas, lajuBelok(s.tas, s.bank)) : 0;
    const k = { ...s, obs, stasiun: st.stasiun, stopwatch: jamHitung.detik, stopwatchJalan: jamHitung.jalan, angin: st.angin, miring: Math.sign(s.sisa) * bank };
    for (const a of Object.values(alat)) a.perbarui(k);
    if (kaca) {
      const v = kecepatanDarat(s.hdg, s.tas, st.angin);
      mfd.gs.textContent = `${Math.round(v.gs)}KT`; mfd.track.textContent = der(v.track);
    }
    kHeading.angka.textContent = der(s.hdg + s.sisa);
    kObs.angka.textContent = der(obs);
    kTas.angka.textContent = `${s.tas} kt`;
    const jamTeks = jamHitung.jalan ? 'Stop stopwatch' : jamHitung.detik ? 'Reset stopwatch' : 'Start stopwatch';
    if (tJam.textContent !== jamTeks) tJam.textContent = jamTeks;
    keterangan.textContent = bank ? `Turning ${s.sisa > 0 ? 'right' : 'left'}, ${Math.round(bank)}° bank` : 'Wings level';
    const [teks, gaya = ''] = keadaan();
    if (status.textContent !== teks) { status.textContent = teks; status.className = `status ${gaya}`; }
    perbaruiSaran();
    if (tampil.peta) {
      peta.gambar({
        ...dasarPeta, polaAngin: tampil.saran ? dasarPeta.polaAngin : null, sektor: holding && tampil.sektor,
        entryJenis: tampil.saran && !ulasan.putaran.length ? (entrySaatTiba ?? entry(st.course, st.belok, bearingKe(s, ASAL))).jenis : null,
        posisi: s, jejak, headingSaran: tampil.saran && rencana.mungkin && !rencana.diCourse ? rencana.heading : null,
      });
    }
  }
  let terakhir = null; let bingkai;
  const putaranGambar = (kini) => {
    if (selesai) return;
    if (jalan) {
      const dt = Math.min(0.1, (kini - (terakhir ?? kini)) / 1000) * percepat;
      if (dt > 0) maju(dt);
    }
    terakhir = kini;
    segarkan();
    bingkai = requestAnimationFrame(putaranGambar);
  };

  // ----- Keyboard -----
  let tikTerakhir = 0;
  const tik = (ev) => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.matches?.('input[type=text]')) return;
    if (ev.target.closest?.('button, a') && [' ', 'Enter'].includes(ev.key)) return;
    const kecil = ev.shiftKey ? 1 : 5;
    const terus = {
      ArrowLeft: () => belokkan(-kecil), ArrowRight: () => belokkan(kecil),
      ArrowUp: () => ubahTas(5), ArrowDown: () => ubahTas(-5),
      ',': () => ubahObs(-5), '.': () => ubahObs(5), '<': () => ubahObs(-1), '>': () => ubahObs(1),
    }[ev.key];
    if (terus) {
      ev.preventDefault();
      if (ev.repeat && ev.timeStamp - tikTerakhir < 110) return;
      tikTerakhir = ev.timeStamp;
      terus();
      return;
    }
    if (ev.repeat) return;
    const sekali = {
      ' ': () => putarJeda(), t: jam, m: () => ganti('peta'), h: () => ganti('saran'), s: () => holding && ganti('sektor'),
      1: () => setCepat(1), 2: () => setCepat(2), 4: () => setCepat(4), 8: () => setCepat(8),
    }[ev.key.toLowerCase()];
    if (sekali) { ev.preventDefault(); sekali(); }
  };
  // Setelah tautan atau pilihan diklik dengan mouse, keyboard kembali ke pesawat.
  const lepas = (ev) => { if (ev.detail) document.activeElement?.blur(); };
  document.addEventListener('keydown', tik);
  document.addEventListener('click', lepas);
  bersihkan = () => { selesai = true; cancelAnimationFrame(bingkai); document.removeEventListener('keydown', tik); document.removeEventListener('click', lepas); };

  const sel = (nama, a, ...bawah) => el('figure', { class: 'sel' }, el('figcaption', {}, ...[nama].flat()), a.svg, ...bawah);
  const panel = kaca
    ? el('div', { class: 'panel' }, el('figure', { class: 'sel sel-pfd' },
      el('figcaption', {}, 'Primary flight display, G1000 style', keterangan), alat.pfd.svg,
      softkey.elemen, el('div', { class: 'kenop' }, kHeading.elemen, kObs.elemen)))
    : el('div', { class: 'panel' },
      sel(['Heading indicator', keterangan], alat.hi, kHeading.elemen),
      vor ? sel('VOR', alat.nav, kObs.elemen) : sel('RBI', alat.nav, el('p', { class: 'baca' }, 'Fixed card. The needle shows relative bearing.')),
      sel(vor ? 'RMI, tuned to the VOR' : 'RMI, tuned to the NDB', alat.rmi, el('p', { class: 'baca' }, 'Head: bearing to the station. Tail: bearing from it.')),
      sel('Clock and DME', alat.jam, tJam));
  isi.className = kaca ? 'terbang kaca' : 'terbang';
  isi.replaceChildren(
    el('div', { class: 'tugas' }, el('p', {}, arahan(st)), status),
    el('div', { class: 'wadah-peta' }, kaca && el('p', { class: 'mfd', title: 'On a G1000, ground speed and track are on the MFD' }, 'GS ', mfd.gs, ' TRK ', mfd.track), canvas, el('div', { class: 'zoom' },
      tombol('+', () => { peta.perbesar(1.3); }, { class: 'langkah', 'aria-label': 'Zoom in' }),
      tombol('−', () => { peta.perbesar(1 / 1.3); }, { class: 'langkah', 'aria-label': 'Zoom out' }),
      tombol('Fit', () => peta.perbesar(0), { class: 'langkah' }))),
    saran,
    panel,
    el('div', { class: 'waktu' }, tJalan, segCepat, kTas.elemen,
      el('div', { class: 'jajar', role: 'group', 'aria-label': 'Show' }, tPeta, tSaran, holding && tSektor),
      el('div', { class: 'jajar ujung' }, tombol('Restart', ulang), tombol('Finish and review', () => halamanUlasan(st, awal, jejak, { tas: s.tas, intercep, entrySaatTiba, t: s.t })))));
  const tik2 = (keterangan, ...tombolnya) => el('span', { class: 'tik' }, tombolnya.map((k) => el('kbd', {}, k)), ` ${keterangan}`);
  barisTik.replaceChildren(tik2('heading', '←', '→'), ...(vor || kaca ? [tik2(OBS, ',', '.')] : []), tik2('speed', '↑', '↓'), tik2('pause', 'Space'), tik2('stopwatch', 'T'));
  ulang(); terapkanTampil(); setCepat(1); segarkan();
  bingkai = requestAnimationFrame(putaranGambar);
}

// ---------- 3. Ulasan ----------

/** Saran waktu hanya masuk akal kalau kaki inbound-nya memang di course. */
function nasihatWaktu(p, kaki) {
  const waktu = `Last inbound leg: ${lama(p.inbound)}`;
  const jauh = Math.max(Math.abs(p.rollout), Math.abs(p.diFix));
  if (p.entry === 'parallel') return `${waktu}. A parallel entry rejoins the course late, so judge the time from the next lap.`;
  if (jauh > 0.5) return `${waktu}, but you were up to ${jauh.toFixed(1)} NM off the course. Get on the course first, then judge the time.`;
  const beda = Math.round(p.inbound - kaki);
  if (Math.abs(beda) <= 3) return `${waktu}. That matches ${lama(kaki)}, so keep the same outbound time.`;
  return `${waktu}, ${Math.abs(beda)} s ${beda > 0 ? 'longer' : 'shorter'} than ${lama(kaki)}. ${beda > 0 ? 'Shorten' : 'Lengthen'} the outbound leg.`;
}

function catatanHolding(st, jejak, akhir) {
  const u = ulasHolding(jejak, st);
  if (u.tibaDiFix === null) return [el('p', {}, 'You did not cross the fix, so there is nothing to measure yet. Fly to the fix, enter the hold, and complete at least one inbound leg.')];
  const saran = akhir.entrySaatTiba;
  const nm = (n) => `${Math.abs(n).toFixed(1)} NM`;
  const letak = (n) => (Math.abs(n) < 0.05 ? 'On course' : `${nm(n)} ${n > 0 ? 'holding side' : 'other side'}`);
  const terakhir = u.putaran.at(-1);
  const salah = u.putaran.filter((p) => p.arahSalah).length;
  const h = holdingUntukAngin({ ...st, tas: akhir.tas });
  // Jalur yang bisa dibaca sebagai entry yang disarankan dianggap entry itu.
  const cocok = saran && [saran.jenis, saran.tetangga].find((j) => u.entryMungkin.includes(j));
  const terbang = cocok || u.entryDiterbangkan;
  return [
    el('dl', { class: 'grup fakta' },
      fakta('Fix crossed', menit(u.tibaDiFix)),
      saran && fakta('Suggested entry', NAMA_ENTRY[saran.jenis] + (saran.tetangga ? `, close to ${saran.tetangga}` : '')),
      fakta('Entry you flew', terbang ? NAMA_ENTRY[terbang] : 'None of the three')),
    u.putaran.length ? el('div', { class: 'grup gulir' }, el('table', {},
      el('thead', {}, el('tr', {}, ['Lap', 'Outbound', 'Inbound', 'At roll-out', 'At the fix'].map((t) => el('th', { scope: 'col' }, t)))),
      el('tbody', {}, u.putaran.map((p, i) => el('tr', {}, el('th', { scope: 'row' }, i ? String(i + 1) : '1, entry'),
        el('td', {}, lama(p.outbound)), el('td', {}, lama(p.inbound)), el('td', {}, letak(p.rollout)), el('td', {}, letak(p.diFix))))))) : null,
    el('ul', { class: 'catatan-daftar' }, [
      salah > 0 && `This hold uses ${sisi(st.belok)} turns. ${salah === 1 ? 'One lap' : `${salah} laps`} turned the other way, onto the wrong side of the course.`,
      saran && !cocok && (terbang ? `The ${saran.jenis} entry was suggested, and your track after the fix looks like a ${terbang} entry.`
        : `The ${saran.jenis} entry was suggested. Your track after the fix does not look like any of the three entries.`),
      !u.putaran.length && 'You did not complete an inbound leg back to the fix, so there are no leg times.',
      terakhir && !terakhir.arahSalah && nasihatWaktu(terakhir, st.kaki),
      terakhir && !terakhir.arahSalah && terakhir.entry !== 'parallel' && Math.abs(terakhir.rollout) >= 0.2 && (terakhir.rollout < 0
        ? `On the last lap you rolled out ${nm(terakhir.rollout)} past the course, away from the holding side. The turn inbound overshot.`
        : `On the last lap you rolled out ${nm(terakhir.rollout)} short of the course, on the holding side. The turn inbound undershot.`),
      st.angin.laju > 0 && h && `In this wind, heading ${der(h.headingInbound)} holds the inbound course. Heading ${der(h.headingOutbound)} for about ${lama(h.detikDariAbeam)}, timed from over or abeam the fix, closes the pattern.`,
    ].filter(Boolean).map((t) => el('li', {}, t))),
  ];
}

function catatanIntercept(st, akhir) {
  const i = akhir.intercep;
  if (!i) return [el('p', {}, 'You ended before flying anywhere, so there is nothing to measure yet.')];
  const k = koreksiAngin(st.course, akhir.tas, st.angin);
  return [
    el('dl', { class: 'grup fakta' },
      fakta('Course', `${der(st.course)} ${st.arah}`),
      fakta('On course', i.tertangkap ? `After ${menit(i.tertangkap.t)}, ${i.tertangkap.jarak.toFixed(1)} NM from the station` : 'Not yet'),
      fakta('Overshoot', i.lewat > 0.05 ? `${i.lewat.toFixed(1)} NM` : 'None'),
      i.tertangkap && fakta('Largest deviation while tracking', `${i.simpanganSetelah.toFixed(0)}°`)),
    el('ul', { class: 'catatan-daftar' }, [
      !i.tertangkap && `You are on course once you stay within ${TOLERANSI[st.stasiun]}° and 0.3 NM of it, on a parallel track, for 5 seconds. At the end you were ${Math.abs(i.simpangan).toFixed(0)}° and ${Math.abs(i.lintang).toFixed(1)} NM off.`,
      i.lewat > 0.1 && 'You crossed the course before turning onto it. Start the turn earlier, or use a smaller intercept angle.',
      st.angin.laju > 0 && k && `In this wind, heading ${der(k.heading)} holds the course, ${Math.abs(Math.round(k.wca))}° of correction.`,
    ].filter(Boolean).map((t) => el('li', {}, t))),
  ];
}
const fakta = (nama, nilai) => el('div', { class: 'baris' }, el('dt', {}, nama), el('dd', {}, nilai));

function halamanUlasan(st, awal, jejak, akhir) {
  bersihkan();
  barisTik.textContent = '';
  const canvas = el('canvas', { class: 'peta', 'aria-label': 'Your flown track, north up, with a dot every minute' });
  const peta = buatPeta(canvas);
  const p = jejak.at(-1);
  isi.className = 'setelan ulasan';
  isi.replaceChildren(
    el('section', { class: 'kiri', 'aria-label': 'Review' }, el('h2', {}, 'Review'),
      el('p', { class: 'catatan' }, `${arahan(st)} You flew for ${menit(akhir.t)}.`),
      ...(st.mode === 'holding' ? catatanHolding(st, jejak, akhir) : catatanIntercept(st, akhir)).filter(Boolean),
      el('p', { class: 'catatan' }, 'The map shows a dot for every minute. ', st.mode === 'holding' && st.angin.laju ? 'The dashed line is the pattern corrected for wind. ' : '',
        el('a', { href: 'help.html#review', target: '_blank', rel: 'noopener' }, 'How this is measured')),
      el('div', { class: 'aksi' }, tombol('Fly it again', () => halamanTerbang(st, awal), { class: 'tombol utama' }), tombol('New exercise', halamanSetelan))),
    canvas);
  const gambar = () => peta.gambar({ ...untukPeta(st, akhir.tas), sektor: false, posisi: p, jejak, semuaJejak: true }, true);
  const amati = new ResizeObserver(gambar);
  amati.observe(canvas);
  bersihkan = () => amati.disconnect();
}

halamanSetelan();

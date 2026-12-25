import { el, ikon, pesanGalat } from './alat.js';
import { halamanDasbor, halamanMasuk, halamanMateri, halamanPilih, halamanSimulasi } from './dasbor.js';
import { halamanDasar, halamanPersiapan } from './dasar.js';
import { PROGRAM, config, muat, programAda } from './data.js';
import { halamanDepan } from './depan.js';
import * as h from './halaman.js';
import { halamanHarga, halamanProgram } from './program.js';
import { halamanJalur } from './jalur.js';
import * as simpan from './simpan.js';
import { halamanKuis, tinggalkanKuis } from './kuis.js';
import { halamanTes } from './tes.js';

const isi = document.getElementById('isi');
const menu = document.getElementById('menu');
const menuApp = document.getElementById('menu-app');
const tombolMenu = document.getElementById('tombol-menu');

// Judul, halaman, dan ruangnya: "umum" untuk pengunjung, "belajar" untuk dasbor, null kalau mengikuti asalnya.
const RUTE = {
  '': ['Your aviation journey starts here', halamanDepan, 'umum'],
  masuk: ['Masuk', halamanMasuk, 'umum'],
  program: ['Program', halamanProgram, 'umum'],
  harga: ['Harga', halamanHarga, 'umum'],
  tes: ['Tes Potensi Terbang', halamanTes, 'umum'],
  persiapan: ['Persiapan sekolah pilot', halamanPersiapan, 'umum'],
  jalur: ['Jalur jadi pilot', halamanJalur, null],
  dasbor: ['Dasbor', halamanDasbor, 'belajar'],
  pilih: ['Pilih program', halamanPilih, 'belajar'],
  dasar: ['Persiapan sekolah pilot', halamanDasar, 'belajar'],
  materi: ['Materi', halamanMateri, 'belajar'],
  holding: ['Holding pattern', h.halamanHolding, 'belajar'],
  bank: ['Latihan soal', h.halamanBank, 'belajar'],
  simulasi: ['Simulasi ujian', halamanSimulasi, 'belajar'],
  kuis: ['Latihan', halamanKuis, 'belajar'],
  statistik: ['Statistik', h.halamanStatistik, 'belajar'],
  review: ['Review soal', h.halamanReview, 'belajar'],
};
const MENU_APP = {
  calon: [['dasbor', 'rumah', 'Dasbor'], ['dasar', 'buku', 'Materi dasar'], ['jalur', 'sayap', 'Jalur jadi pilot']],
  siswa: [['dasbor', 'rumah', 'Dasbor'], ['materi', 'buku', 'Materi'], ['bank', 'daftar', 'Latihan soal'], ['simulasi', 'jam', 'Simulasi ujian'], ['statistik', 'grafik', 'Statistik'], ['holding/index.html', 'bidik', 'Simulator holding'], ['logbook/', 'sayap', 'Logbook']],
};
// Halaman yang tidak punya menu sendiri menandai menu induknya.
const INDUK = { holding: 'materi', tes: 'persiapan', jalur: 'persiapan' };
const MATERI = ['dasar', 'holding', 'jalur'];
let ruang = 'umum';

const tutupMenu = () => { menu.classList.remove('terbuka'); tombolMenu.setAttribute('aria-expanded', 'false'); };

function buka(pertama = false) {
  const [nama, ...bagian] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [judul, halaman, ruangRute] = RUTE[nama ?? ''] ?? ['Halaman tidak ada', h.tidakAda, ruang];
  // #/mulai/PPL: catat programnya, lalu buka dasbornya.
  if (nama === 'mulai') {
    if (PROGRAM.some((p) => p.kode === bagian[0]) && programAda(bagian[0])) simpan.pilihProgram(bagian[0]);
    location.replace('#/dasbor');
    return;
  }
  tinggalkanKuis();
  pasangMenu();
  document.body.classList.remove('di-atas-malam');
  ruang = ruangRute ?? ruang;
  document.body.dataset.ruang = ruang;
  pasangTema();
  tutupMenu();
  document.title = `${judul} | Penerbang.id`;
  for (const a of document.querySelectorAll('#menu a, #menu-app a')) {
    if (nama && [nama, INDUK[nama]].includes(a.getAttribute('href').slice(2))) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  halaman(isi, bagian);
  // Datang dari soal yang salah: beri jalan kembali ke soal itu.
  if (nama === 'kuis') sessionStorage.removeItem('dari-kuis');
  else if (MATERI.includes(nama) && sessionStorage.getItem('dari-kuis') && simpan.ambilSesi()) {
    isi.append(el('div', { class: 'bilah kembali-kuis' }, el('div', { class: 'lebar' }, el('p', {}, 'Kamu sedang membaca materi dari soal yang salah.'), el('a', { class: 'tombol utama', href: '#/kuis' }, 'Kembali ke soal'))));
  }
  window.scrollTo(0, 0);
  if (!pertama) isi.focus({ preventScroll: true });
}

const bawah = menuApp.querySelector('.bawah');
const utama = el('div', { class: 'atas-menu' });
bawah.before(utama);
bawah.prepend(el('a', { href: '#/pilih' }, ikon('daftar'), 'Ganti program'));
// Isi menu mengikuti program yang dipilih. Sebelum memilih, menunya kosong.
function pasangMenu() {
  const kode = simpan.program();
  const daftar = kode ? MENU_APP[kode === 'calon' ? 'calon' : 'siswa'] : [];
  // Alamat yang memuat garis miring adalah halaman tersendiri, bukan rute di sini.
  utama.replaceChildren(...daftar.filter(([rute]) => rute !== 'holding/index.html' || config.holding)
    .map(([rute, gambar, nama]) => el('a', { href: rute.includes('/') ? rute : `#/${rute}` }, ikon(gambar), nama)));
}
bawah.append(el('a', { href: '#/' }, ikon('keluar'), 'Halaman depan'));

// Tema bisa dipilih di ruang belajar saja. Halaman umum selalu gelap.
const tombolTema = document.querySelector('.tombol-tema');
let temaPilihan = 'gelap';
try { temaPilihan = localStorage.getItem('penerbang-tema') ?? temaPilihan; } catch { /* penyimpanan diblokir */ }
function pasangTema() {
  const tema = ruang === 'belajar' ? temaPilihan : 'gelap';
  document.documentElement.dataset.tema = tema;
  tombolTema.querySelector('span').textContent = tema === 'gelap' ? 'Tema terang' : 'Tema gelap';
  document.querySelector('meta[name="theme-color"]').content = tema === 'gelap' ? '#000000' : '#eeeff1';
}
tombolTema.addEventListener('click', () => {
  temaPilihan = temaPilihan === 'gelap' ? 'terang' : 'gelap';
  pasangTema();
  try { localStorage.setItem('penerbang-tema', temaPilihan); } catch { /* temanya tetap berganti, hanya tidak diingat */ }
});

tombolMenu.addEventListener('click', () => {
  tombolMenu.setAttribute('aria-expanded', String(menu.classList.toggle('terbuka')));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('terbuka')) { tutupMenu(); tombolMenu.focus(); }
});

try {
  await muat();
  if (config.review) bawah.prepend(el('a', { href: '#/review' }, ikon('pena'), 'Review soal'));
  window.addEventListener('hashchange', () => buka());
  buka(true);
} catch (e) {
  isi.replaceChildren(el('div', { class: 'lebar halaman' },
    el('h1', {}, 'Soal belum bisa dimuat'), el('p', { class: 'galat', role: 'alert' }, pesanGalat(e))));
}

import { el, ikon, pesanGalat } from './alat.js';
import { halamanDasbor, halamanMasuk, halamanMateri, halamanSimulasi } from './dasbor.js';
import { config, muat } from './data.js';
import { halamanDepan } from './depan.js';
import * as h from './halaman.js';
import { halamanKuis, tinggalkanKuis } from './kuis.js';
import { halamanTes } from './tes.js';

const isi = document.getElementById('isi');
const menu = document.getElementById('menu');
const menuApp = document.getElementById('menu-app');
const tombolMenu = document.getElementById('tombol-menu');

// Judul, halaman, dan ruangnya: "umum" untuk pengunjung, "belajar" untuk dasbor.
const RUTE = {
  '': ['Your aviation journey starts here', halamanDepan, 'umum'],
  masuk: ['Masuk', halamanMasuk, 'umum'],
  harga: ['Harga', h.halamanHarga, 'umum'],
  tes: ['Tes Potensi Terbang', halamanTes, 'umum'],
  dasbor: ['Dasbor', halamanDasbor, 'belajar'],
  materi: ['Materi', halamanMateri, 'belajar'],
  holding: ['Holding pattern', h.halamanHolding, 'belajar'],
  bank: ['Latihan soal', h.halamanBank, 'belajar'],
  simulasi: ['Simulasi ujian', halamanSimulasi, 'belajar'],
  kuis: ['Latihan', halamanKuis, 'belajar'],
  statistik: ['Statistik', h.halamanStatistik, 'belajar'],
  review: ['Review soal', h.halamanReview, 'belajar'],
};
const MENU_APP = [['dasbor', 'rumah', 'Dasbor'], ['materi', 'buku', 'Materi'], ['bank', 'daftar', 'Latihan soal'], ['simulasi', 'jam', 'Simulasi ujian'], ['statistik', 'grafik', 'Statistik'], ['tes', 'bidik', 'Tes potensi']];
const INDUK = { holding: 'materi' };
// Tes terbuka untuk umum, tapi tetap di ruang belajar kalau dibuka dari sana.
let ruang = 'umum';

const tutupMenu = () => { menu.classList.remove('terbuka'); tombolMenu.setAttribute('aria-expanded', 'false'); };

function buka(pertama = false) {
  const [nama, ...bagian] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [judul, halaman, ruangRute] = RUTE[nama ?? ''] ?? ['Halaman tidak ada', h.tidakAda, ruang];
  tinggalkanKuis();
  document.body.classList.remove('di-atas-malam');
  if (nama !== 'tes') ruang = ruangRute;
  document.body.dataset.ruang = ruang;
  pasangTema();
  tutupMenu();
  document.title = `${judul} | Penerbang.id`;
  for (const a of document.querySelectorAll('#menu a, #menu-app a')) {
    if (nama && a.getAttribute('href') === `#/${INDUK[nama] ?? nama}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  halaman(isi, bagian);
  window.scrollTo(0, 0);
  if (!pertama) isi.focus({ preventScroll: true });
}

const bawah = menuApp.querySelector('.bawah');
bawah.before(...MENU_APP.map(([rute, gambar, nama]) => el('a', { href: `#/${rute}` }, ikon(gambar), nama)));
bawah.append(el('a', { href: '#/' }, ikon('keluar'), 'Halaman depan'));

// Menu yang menuju bagian tertentu di halaman depan.
menu.addEventListener('click', (e) => {
  const ke = e.target.closest('[data-ke]')?.dataset.ke;
  if (ke) setTimeout(() => document.getElementById(ke)?.scrollIntoView({ behavior: 'smooth' }), location.hash === '#/' || !location.hash ? 0 : 120);
});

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

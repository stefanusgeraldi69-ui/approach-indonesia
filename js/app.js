import { el, pesanGalat } from './alat.js';
import { config, muat } from './data.js';
import * as h from './halaman.js';
import { halamanKuis, tinggalkanKuis } from './kuis.js';

const isi = document.getElementById('isi');
const menu = document.getElementById('menu');
const tombolMenu = document.getElementById('tombol-menu');

const RUTE = {
  '': ['Latihan ujian teori pilot', h.beranda],
  bank: ['Bank soal', h.halamanBank],
  kuis: ['Latihan', halamanKuis],
  statistik: ['Statistik', h.halamanStatistik],
  holding: ['Holding dan intercept', h.halamanHolding],
  harga: ['Harga', h.halamanHarga],
  review: ['Review soal', h.halamanReview],
};

const tutupMenu = () => { menu.classList.remove('terbuka'); tombolMenu.setAttribute('aria-expanded', 'false'); };

function buka(pertama = false) {
  const [nama, ...bagian] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const [judul, halaman] = RUTE[nama ?? ''] ?? ['Halaman tidak ada', h.tidakAda];
  tinggalkanKuis();
  tutupMenu();
  document.title = `${judul} | Penerbang.id`;
  for (const a of menu.querySelectorAll('a')) {
    if (a.getAttribute('href') === `#/${nama ?? ''}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  halaman(isi, bagian);
  window.scrollTo(0, 0);
  if (!pertama) isi.focus({ preventScroll: true });
}

const tombolTema = document.getElementById('tombol-tema');
function pasangTema(tema) {
  document.documentElement.dataset.tema = tema;
  const label = tema === 'gelap' ? 'Pakai tema terang' : 'Pakai tema gelap';
  tombolTema.setAttribute('aria-label', label);
  tombolTema.title = label;
  document.querySelector('meta[name="theme-color"]').content = tema === 'gelap' ? '#000000' : '#eeeff1';
}
pasangTema(document.documentElement.dataset.tema);
tombolTema.addEventListener('click', () => {
  const tema = document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap';
  pasangTema(tema);
  try { localStorage.setItem('penerbang-tema', tema); } catch { /* temanya tetap berganti, hanya tidak diingat */ }
});

tombolMenu.addEventListener('click', () => {
  tombolMenu.setAttribute('aria-expanded', String(menu.classList.toggle('terbuka')));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menu.classList.contains('terbuka')) { tutupMenu(); tombolMenu.focus(); }
});

try {
  await muat();
  if (config.review) menu.append(el('a', { href: '#/review' }, 'Review'));
  window.addEventListener('hashchange', () => buka());
  buka(true);
} catch (e) {
  isi.replaceChildren(el('div', { class: 'lebar halaman' },
    el('h1', {}, 'Soal belum bisa dimuat'), el('p', { class: 'galat', role: 'alert' }, pesanGalat(e))));
}

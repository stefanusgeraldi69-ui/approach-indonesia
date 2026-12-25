// Rute, menu, beranda, dan daftar penerbangan logbook.
import { el, ikon, pesanGalat, tautan } from '../js/alat.js';
import { program } from '../js/simpan.js';
import { halamanAtur, halamanMulai } from './atur.js';
import { halamanCatat } from './catat.js';
import { buka, data } from './gudang.js';
import { NAMA_KOLOM, PERAN, jam, jumlahkan, kolomDari, total, urutkan } from './hitung.js';
import { profilKu } from './profil.js';
import { halamanRekap, namaBulan } from './rekap.js';

const isi = document.getElementById('isi');
const menu = document.querySelector('.atas-menu');
let kabar = '';

const tanggalPendek = (t) => new Date(`${t}T00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
const tl = (c) => [(c.toDay ?? 0) + (c.toNight ?? 0), (c.ldgDay ?? 0) + (c.ldgNight ?? 0)];
const barisKabar = () => { const k = kabar; kabar = ''; return k && el('p', { class: 'kabar tersimpan', role: 'status' }, ikon('benar'), k); };

// Tabel penerbangan, terbaru di atas. `perBulan` menambah baris judul dan jumlah jam tiap bulan.
function tabelPenerbangan(daftar, perBulan) {
  const kru = profilKu(data.atur).kru;
  const kepala = ['Tanggal', 'Pesawat', 'Rute', 'UTC', 'Peran', 'TO/LDG', 'Night', 'Instrument', 'Durasi'];
  const badan = [];
  let bulan = '';
  for (const c of daftar) {
    const ym = c.date.slice(0, 7);
    if (perBulan && ym !== bulan) {
      bulan = ym;
      const k = jumlahkan(daftar.filter((x) => x.date.startsWith(ym)).map(kolomDari));
      badan.push(el('tr', { class: 'judul-bulan' }, el('th', { colspan: 8, scope: 'rowgroup' }, namaBulan(ym)), el('td', { class: 'angka-kanan' }, jam(k.totalDuration))));
    }
    const sim = c.kind === 'sim';
    const [to, ldg] = tl(c);
    const instrumen = (c.actualMin ?? 0) + (c.hoodMin ?? 0);
    badan.push(el('tr', { onclick: (e) => { if (!e.target.closest('a') && !getSelection().toString()) location.hash = `#/ubah/${c.id}`; } },
      el('th', { scope: 'row' }, el('a', { href: `#/ubah/${c.id}` }, tanggalPendek(c.date))),
      el('td', {}, c.aircraftType, el('small', {}, sim ? c.device : c.reg)),
      el('td', {}, sim ? 'Simulator' : `${c.from}–${c.to}`, el('small', {}, (kru && c.flightNo) || c.person || c.remarks)),
      el('td', { class: 'redup' }, c.depTime ? `${c.depTime}–${c.arrTime}` : ''),
      el('td', {}, PERAN[c.role], c.pilotFlying != null && el('small', {}, c.pilotFlying ? 'PF' : 'PM')),
      el('td', {}, to || ldg ? `${to}/${ldg}` : ''),
      el('td', {}, c.nightMin ? jam(c.nightMin) : ''),
      el('td', {}, instrumen ? jam(instrumen) : ''),
      el('td', { class: 'angka-kanan' }, el('strong', {}, jam(c.durationMin)))));
  }
  return el('table', { class: 'tabel-terbang' }, el('thead', {}, el('tr', {}, kepala.map((k) => el('th', { scope: 'col', class: k === 'Durasi' && 'angka-kanan' }, k)))), el('tbody', {}, badan));
}

const kosong = () => el('div', { class: 'belum-ada' }, el('p', {}, 'Belum ada penerbangan. Catat yang terakhir dulu, sisanya bisa menyusul.'), tautan('Catat penerbangan', '#/catat', 'tombol utama'));

function beranda() {
  const { catatan, atur } = data;
  const semua = total(catatan, atur.awal);
  const ym = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 7);
  const bulanIni = jumlahkan(catatan.filter((c) => c.date.startsWith(ym)).map(kolomDari));
  const kolom = (profilKu(atur).kru ? ['pic', 'copilot', 'night', 'xc', 'synthetic'] : atur.profil === 'instruktur' ? ['instructor', 'pic', 'night', 'xc', 'synthetic'] : ['dual', 'pic', 'xc', 'night', 'synthetic']);
  isi.replaceChildren(el('div', { class: 'lebar halaman beranda' },
    el('header', { class: 'kepala-halaman' }, el('h1', {}, 'Logbook'), catatan.length > 0 && tautan('Catat penerbangan', '#/catat', 'tombol utama')),
    barisKabar(),
    atur.contoh && el('p', { class: 'pita' }, 'Ini data contoh, semua penerbangannya karangan. ', el('a', { href: '#/pengaturan' }, 'Kosongkan di Pengaturan'), ' kalau mau mulai mencatat sendiri.'),
    el('div', { class: 'ringkasan-jam' },
      el('div', {}, el('p', { class: 'total-jam' }, jam(semua.totalDuration)),
        el('p', { class: 'redup' }, 'jam terbang', atur.awal.totalDuration ? `, termasuk ${jam(atur.awal.totalDuration)} dari logbook sebelumnya` : ''),
        el('p', { class: 'bulan-ini' }, el('strong', {}, `+${jam(bulanIni.totalDuration)}`), ` di ${namaBulan(ym)}`)),
      el('dl', { class: 'rincian-jam' }, kolom.map((k) => el('div', {}, el('dt', {}, NAMA_KOLOM[k]), el('dd', {}, jam(semua[k])))))),
    catatan.length ? el('section', {}, el('div', { class: 'judul-bagian' }, el('h2', {}, 'Penerbangan terakhir'), el('a', { href: '#/penerbangan' }, `Lihat semua (${catatan.length})`)), tabelPenerbangan(urutkan(catatan).reverse().slice(0, 6))) : kosong()));
}

const saringan = { tahun: null, cari: '' };
function penerbangan() {
  const urut = urutkan(data.catatan).reverse();
  const tahun = [...new Set(urut.map((c) => c.date.slice(0, 4)))];
  if (!tahun.includes(saringan.tahun)) saringan.tahun = tahun[0];
  const wadah = el('div', { class: 'hasil-cari' });
  const gambar = () => {
    const kata = saringan.cari.trim().toLowerCase();
    // Pencarian memeriksa semua tahun. Tanpa kata kunci, yang tampil satu tahun saja.
    const cocok = kata ? urut.filter((c) => [c.aircraftType, c.reg, c.device, c.from, c.to, `${c.from}-${c.to}`, c.flightNo, c.person, c.remarks, PERAN[c.role]].some((x) => String(x ?? '').toLowerCase().includes(kata))) : urut.filter((c) => c.date.startsWith(saringan.tahun));
    pilihTahun.disabled = Boolean(kata);
    const tampil = cocok.slice(0, 1000);
    wadah.replaceChildren(
      cocok.length ? tabelPenerbangan(tampil, true) : el('p', { class: 'kosong' }, `Tidak ada catatan yang cocok dengan "${saringan.cari}".`),
      cocok.length > tampil.length ? el('p', { class: 'redup' }, `Menampilkan ${tampil.length} dari ${cocok.length}. Persempit kata pencariannya.`) : '');
  };
  const pilihTahun = el('select', { 'aria-label': 'Tahun', onchange: (e) => { saringan.tahun = e.target.value; gambar(); } }, tahun.map((t) => el('option', { value: t, selected: t === saringan.tahun }, t)));
  isi.replaceChildren(el('div', { class: 'lebar halaman' },
    el('header', { class: 'kepala-halaman' }, el('h1', {}, 'Penerbangan'), urut.length > 0 && tautan('Catat penerbangan', '#/catat', 'tombol utama')),
    barisKabar(),
    urut.length ? el('div', { class: 'saring-terbang' }, pilihTahun, el('input', { type: 'search', value: saringan.cari, placeholder: 'Cari registrasi, bandara, nama, atau remarks', 'aria-label': 'Cari penerbangan', oninput: (e) => { saringan.cari = e.target.value; gambar(); } })) : kosong(),
    wadah));
  if (urut.length) gambar();
}

const selesai = (tujuan, pesan) => { kabar = pesan; if (location.hash === tujuan || (tujuan === '#/' && !location.hash)) gambarHalaman(); else location.hash = tujuan; };
const ambilKabar = () => { const k = kabar; kabar = ''; return k; };
const RUTE = {
  '': ['Beranda', beranda], penerbangan: ['Penerbangan', penerbangan],
  catat: ['Catat penerbangan', (x) => halamanCatat(isi, { lanjut: x === 'lanjut', kabar: ambilKabar(), selesai })],
  ubah: ['Ubah catatan', (x) => halamanCatat(isi, { id: x, selesai })],
  rekap: ['Rekap dan PDF', () => halamanRekap(isi)],
  pengaturan: ['Pengaturan', () => halamanAtur(isi, { selesai })],
};
const MENU = [['', 'rumah', 'Beranda'], ['penerbangan', 'daftar', 'Penerbangan'], ['rekap', 'buku', 'Rekap dan PDF'], ['pengaturan', 'kisi', 'Pengaturan']];

function gambarHalaman(pertama = false) {
  const [nama = '', sisa] = location.hash.replace(/^#\/?/, '').split('/');
  const mulai = !data.atur.profil;
  menu.replaceChildren(...(mulai ? [] : MENU.map(([rute, gambar, teks]) => el('a', { href: `#/${rute}`, 'aria-current': (['catat', 'ubah'].includes(nama) ? 'penerbangan' : nama) === rute && 'page' }, ikon(gambar), teks))));
  const [judul, halaman] = mulai ? ['Siapkan logbook', () => halamanMulai(isi, { selesai })] : RUTE[nama] ?? RUTE[''];
  document.title = `${judul} | Logbook Penerbang.id`;
  window.scrollTo(0, 0);
  if (pertama !== true) isi.focus({ preventScroll: true });
  halaman(sisa);
}

const tombolTema = document.querySelector('.tombol-tema');
function pasangTema(tema) {
  document.documentElement.dataset.tema = tema;
  tombolTema.querySelector('span').textContent = tema === 'gelap' ? 'Tema terang' : 'Tema gelap';
  document.querySelector('meta[name="theme-color"]').content = tema === 'gelap' ? '#000000' : '#eeeff1';
}
tombolTema.addEventListener('click', () => {
  const tema = document.documentElement.dataset.tema === 'gelap' ? 'terang' : 'gelap';
  pasangTema(tema);
  try { localStorage.setItem('penerbang-tema', tema); } catch { /* temanya tetap berganti, hanya tidak diingat */ }
});
pasangTema(document.documentElement.dataset.tema);
// Hanya untuk yang juga memakai ruang belajar. Pengguna logbook saja tidak melihatnya.
document.querySelector('.bawah').append(program() ? el('a', { href: '../#/dasbor' }, ikon('buku'), 'Ruang belajar') : '', el('a', { href: '../#/' }, ikon('keluar'), 'Halaman depan'));

try {
  await buka();
  window.addEventListener('hashchange', gambarHalaman);
  gambarHalaman(true);
} catch (e) {
  isi.replaceChildren(el('div', { class: 'lebar halaman' }, el('h1', {}, 'Logbook belum bisa dibuka'), el('p', { class: 'galat', role: 'alert' }, `Browser ini tidak mengizinkan penyimpanan data. ${pesanGalat(e)}`)));
}

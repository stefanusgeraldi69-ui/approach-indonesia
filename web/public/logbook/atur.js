// Pengaturan: jenis pilot, daftar pesawat, jam sebelumnya, dan cadangan data. Halaman pertama kali memakai bagian yang sama.
import { el, segmen, tanya, tombol } from '../js/alat.js';
import { contohAirline, contohSiswa } from './contoh.js';
import { bacaCadangan, data, gantiSemua, keCadangan, simpanAtur } from './gudang.js';
import { NAMA_KOLOM, bacaDurasi, isWaktu, jam } from './hitung.js';
import { PROFIL, jenisPesawat } from './profil.js';

export function unduh(isi, nama, tipe) {
  const url = URL.createObjectURL(isi instanceof Blob ? isi : new Blob([isi], { type: tipe }));
  el('a', { href: url, download: nama }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

// Tipe baru: nama, mesin, jumlah pilot, dan kategorinya. `simpanSisa` menyimpan tipe yang sudah diketik tapi belum ditekan Tambah.
export function formPesawat(ontambah) {
  const baru = { type: '', engine: 'SE', pilots: 1, category: 'airplane' };
  const galat = el('small', { class: 'galat-isian', role: 'alert' });
  const nama = el('input', { type: 'text', class: 'besar', maxlength: 12, placeholder: 'C172', autocomplete: 'off', oninput: (e) => { baru.type = e.target.value; },
    onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); tambah(); } } });
  const pilih = (label, opsi, onpilih) => el('label', { class: 'isian' }, el('span', {}, label), el('select', { onchange: (e) => onpilih(e.target.value) }, opsi.map(([v, t]) => el('option', { value: v }, t))));
  const tambah = async () => {
    baru.type = baru.type.trim().toUpperCase();
    galat.textContent = baru.type ? '' : 'Isi tipe pesawatnya.';
    if (!baru.type) { nama.focus(); return; }
    await ontambah({ ...baru });
    nama.value = '';
    baru.type = '';
  };
  const formulir = el('div', { class: 'form-pesawat' },
    el('label', { class: 'isian' }, el('span', {}, 'Tipe baru'), nama, galat),
    pilih('Mesin', [['SE', 'Single engine'], ['ME', 'Multi engine']], (v) => { baru.engine = v; }),
    pilih('Pilot', [[1, 'Satu pilot'], [2, 'Dua pilot']], (v) => { baru.pilots = Number(v); }),
    pilih('Kategori', [['airplane', 'Pesawat'], ['helicopter', 'Helikopter']], (v) => { baru.category = v; }),
    tombol('Tambah', tambah));
  formulir.simpanSisa = async () => { if (baru.type.trim()) await tambah(); };
  return formulir;
}

const KELOMPOK = [
  ['Jam terbang', ['totalDuration', 'se', 'me', 'synthetic']],
  ['Menurut peran', ['pic', 'copilot', 'dual', 'instructor']],
  ['Menurut kondisi', ['xc', 'night', 'actual', 'hood']],
  ['Takeoff dan landing', ['toDay', 'toNight', 'ldgDay', 'ldgNight', 'instrAppr']],
];
// Jam dari logbook sebelumnya, disalin dari baris Total to Date.
export function formAwal(selesai) {
  const teks = {};
  const input = {};
  for (const [, kolom] of KELOMPOK) for (const k of kolom) { const v = data.atur.awal[k]; teks[k] = v ? (isWaktu(k) ? jam(v).replaceAll('.', '') : String(v)) : ''; }
  const status = el('p', { class: 'kabar', role: 'status' });
  const simpan = async (e) => {
    e.preventDefault();
    const awal = {};
    let salah = null;
    for (const k of Object.keys(teks)) {
      const t = teks[k].trim();
      const v = !t ? 0 : isWaktu(k) ? bacaDurasi(t) : /^\d+$/.test(t) ? Number(t) : null;
      input[k].toggleAttribute('aria-invalid', v === null);
      if (v === null) salah ??= k;
      else if (v) awal[k] = v;
    }
    status.className = salah ? 'kabar galat' : 'kabar';
    if (salah) { status.textContent = `${NAMA_KOLOM[salah]} belum terbaca. Tulis seperti 1250:30 atau 1250.5.`; input[salah].focus(); return; }
    await simpanAtur({ awal });
    status.textContent = 'Jam sebelumnya tersimpan.';
    selesai?.();
  };
  return el('form', { class: 'form-awal', novalidate: true, onsubmit: simpan },
    KELOMPOK.map(([judul, kolom]) => el('fieldset', {}, el('legend', {}, judul), kolom.map((k) => {
      input[k] = el('input', { type: 'text', id: `awal-${k}`, value: teks[k], placeholder: isWaktu(k) ? '0:00' : '0', autocomplete: 'off', oninput: (e) => { teks[k] = e.target.value; } });
      return el('label', { class: 'isian mendatar' }, el('span', {}, NAMA_KOLOM[k]), input[k]);
    }))),
    status, el('button', { class: 'tombol' }, 'Simpan jam sebelumnya'));
}

function daftarPesawat() {
  const wadah = el('div', {});
  let formulir;
  const gambar = () => wadah.replaceChildren(
    data.atur.pesawat.length ? el('ul', { class: 'grup' }, data.atur.pesawat.map((x) => el('li', { class: 'baris' },
      el('span', { class: 'nama' }, el('strong', {}, x.type), el('small', {}, jenisPesawat(x))),
      el('button', { type: 'button', class: 'hapus-kecil', 'aria-label': `Hapus ${x.type} dari daftar`, onclick: async () => { await simpanAtur({ pesawat: data.atur.pesawat.filter((y) => y.type !== x.type) }); gambar(); } }, 'Hapus')))) : '',
    formulir = formPesawat(async (baru) => { await simpanAtur({ pesawat: [...data.atur.pesawat.filter((x) => x.type !== baru.type), baru] }); gambar(); }));
  gambar();
  wadah.simpanSisa = () => formulir.simpanSisa();
  return wadah;
}
const pilihProfil = (onpilih) => segmen('profil', 'Kamu terbang sebagai', Object.entries(PROFIL).map(([k, x]) => [k, x.nama]), data.atur.profil ?? 'siswa', onpilih);

export function halamanMulai(isi, { selesai }) {
  let profil = 'siswa';
  const pesawat = daftarPesawat();
  const status = el('p', { class: 'kabar', role: 'status' });
  isi.replaceChildren(el('div', { class: 'lebar halaman siap-logbook' },
    el('h1', {}, 'Siapkan logbook-mu.'),
    el('p', { class: 'pengantar' }, 'Jawab dua hal ini, lalu langsung catat. Semuanya bisa diganti nanti.'),
    el('section', {}, el('h2', {}, 'Kamu terbang sebagai apa?'), el('p', { class: 'redup' }, 'Isian di formulirnya mengikuti pilihan ini.'), pilihProfil((k) => { profil = k; })),
    el('section', {}, el('h2', {}, 'Pesawat apa yang biasa kamu terbangkan?'), pesawat),
    el('div', { class: 'aksi' }, tombol('Mulai mencatat', async () => { await pesawat.simpanSisa(); await simpanAtur({ profil }); selesai('#/', ''); }, 'utama')),
    el('p', { class: 'redup' }, 'Punya jam dari logbook lama? Masukkan totalnya di Pengaturan setelah ini.'),
    el('section', { class: 'coba-contoh' }, el('h2', {}, 'Mau lihat dulu?'), el('p', { class: 'redup' }, 'Isi dengan penerbangan karangan. Bisa dikosongkan kapan saja.'),
      el('div', { class: 'aksi' }, tombol('Contoh siswa', async () => { await gantiSemua(contohSiswa()); selesai('#/', ''); }), tombol('Contoh pilot airline', async () => { await gantiSemua(contohAirline()); selesai('#/', ''); }))),
    status));
}

export function halamanAtur(isi, { selesai }) {
  const status = el('p', { class: 'kabar', role: 'status' });
  const berkas = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    const file = berkas.files[0];
    berkas.value = '';
    if (!file) return;
    try {
      const baru = bacaCadangan(await file.text());
      if (!await tanya('Ganti dengan cadangan ini?', `Isinya ${baru.catatan.length} catatan. Yang ada di browser ini sekarang (${data.catatan.length} catatan) akan diganti.`, 'Ganti')) return;
      await gantiSemua(baru);
      selesai('#/', 'Cadangan dipulihkan.');
    } catch (e) { status.className = 'kabar galat'; status.textContent = e.message; }
  } });
  const kosongkan = async () => {
    const contoh = data.atur.contoh;
    if (!await tanya(contoh ? 'Kosongkan data contoh?' : 'Hapus semua catatan?', contoh ? 'Kamu mulai lagi dari logbook kosong.' : `${data.catatan.length} catatan dan semua pengaturan di browser ini akan hilang. Unduh cadangan dulu kalau masih dibutuhkan.`, contoh ? 'Kosongkan' : 'Hapus semua')) return;
    await gantiSemua();
    selesai('#/', '');
  };
  isi.replaceChildren(el('div', { class: 'lebar halaman atur-logbook' },
    el('h1', {}, 'Pengaturan'),
    el('section', {}, el('h2', {}, 'Kamu terbang sebagai'), pilihProfil(async (k) => { await simpanAtur({ profil: k }); })),
    el('section', {}, el('h2', {}, 'Pesawat'), daftarPesawat()),
    el('section', { id: 'awal' }, el('h2', {}, 'Jam dari logbook sebelumnya'),
      el('p', { class: 'redup' }, 'Salin baris Total to Date dari halaman terakhirmu. Kosongkan yang tidak ada. Angkanya jadi Amount Forward di halaman pertama PDF.'), formAwal()),
    el('section', {}, el('h2', {}, 'Data di browser ini'),
      el('p', { class: 'redup' }, 'Ini contoh awal. Catatanmu hanya tersimpan di browser ini, belum di akun. Kalau data browser dibersihkan, catatannya ikut hilang, jadi unduh cadangannya.'),
      el('div', { class: 'aksi' },
        tombol('Unduh cadangan', () => unduh(keCadangan(), `logbook-cadangan-${new Date().toISOString().slice(0, 10)}.json`, 'application/json')),
        tombol('Pulihkan cadangan', () => berkas.click()),
        tombol(data.atur.contoh ? 'Kosongkan data contoh' : 'Hapus semua', kosongkan, 'bahaya'), berkas), status)));
}

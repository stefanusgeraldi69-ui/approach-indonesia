// Latihan dan simulasi.
import { acak, el, gerak, ikon, paragraf, persen, pesanGalat, tanya, tautan, tombol } from './alat.js';
import { DETIK_PER_SOAL, NILAI_LULUS, bank, materiUntuk, namaSubjek, nilai, nilaiSemua } from './data.js';
import { garisTengah } from './gambar.js';
import * as simpan from './simpan.js';

const LAPOR = 'https://github.com/stefanusgeraldi69-ui/approach-indonesia/issues/new';
let sesi = null;
let detak = null;
let sibuk = false;
let isi = null;

const simulasi = () => sesi.mode === 'simulasi';

export function sesiAktif() {
  const s = simpan.ambilSesi();
  return s && !s.selesai && s.ids.every((id) => bank.has(id)) ? s : null;
}

// ---------- Kartu soal: dipakai di kuis dan di beranda ----------

export function kartuPilihan(soal, { dipilih, hasil, onpilih, nama = 'jawaban' }) {
  return el('fieldset', {}, el('legend', { lang: 'en' }, soal.pertanyaan),
    Object.entries(soal.pilihan).map(([huruf, teks]) => {
      const kunci = hasil?.kunci === huruf;
      const keliru = hasil && dipilih === huruf && !kunci;
      const input = el('input', { type: 'radio', name: nama, value: huruf, disabled: Boolean(hasil), onchange: () => onpilih(huruf) });
      input.checked = dipilih === huruf;
      return el('label', { class: ['opsi', hasil && 'terkunci', kunci && 'kunci', keliru && 'keliru'].filter(Boolean).join(' ') },
        input,
        el('span', { class: 'huruf' }, kunci ? ikon('benar') : keliru ? ikon('salah') : huruf),
        el('span', { class: 'isi-opsi' }, el('span', { lang: 'en' }, teks),
          kunci && el('small', {}, dipilih === huruf ? 'Jawabanmu benar' : 'Jawaban yang benar'),
          keliru && el('small', {}, 'Jawabanmu')));
    }));
}

export const kotakPembahasan = (hasil, soal) => el('div', { class: 'bahasan', id: 'bahasan', role: 'status' },
  el('h2', { class: hasil.benar ? 'benar' : 'salah' }, hasil.benar ? 'Benar' : `Belum tepat, jawabannya ${hasil.kunci}`),
  paragraf(hasil.pembahasan),
  el('p', { class: 'rujukan' }, hasil.rujukan),
  !hasil.benar && soal && materiUntuk(soal) && el('p', { class: 'ke-materi' }, tautanMateri(...materiUntuk(soal))));

// Buka materi dari soal. Di halaman materinya nanti muncul tombol untuk kembali ke soal ini.
const tautanMateri = (nama, tujuan) => el('a', { class: 'tombol', href: tujuan, onclick: () => sessionStorage.setItem('dari-kuis', '1') }, `Baca materi: ${nama}`);

// ---------- Memulai ----------

export async function mulai({ mode, judul, ids }) {
  const lama = sesiAktif();
  if (lama && Object.keys(lama.jawaban).length
    && !await tanya('Mulai sesi baru?', `"${lama.judul}" belum selesai, dan jawabannya akan hilang.`, 'Mulai sesi baru')) return;
  sesi = { mode, judul, ids, ke: 0, jawaban: {}, hasil: {}, selesai: false };
  if (mode === 'simulasi') {
    sesi.ids = acak(ids);
    sesi.batas = Date.now() + ids.length * DETIK_PER_SOAL * 1000;
  }
  simpan.simpanSesi(sesi);
  if (location.hash === '#/kuis') window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = '#/kuis';
}

export function halamanKuis(wadah) {
  isi = wadah;
  sesi = simpan.ambilSesi();
  if (!sesi || !sesi.ids.every((id) => bank.has(id))) {
    isi.replaceChildren(el('div', { class: 'lebar halaman' },
      el('h1', {}, 'Belum ada latihan'),
      el('p', { class: 'ukur' }, 'Pilih subjek dulu di bank soal, lalu mulai latihan atau simulasi.'),
      tautan('Buka bank soal', '#/bank', 'tombol utama')));
    return;
  }
  if (sesi.selesai) return halamanHasil();
  if (simulasi()) jalankanWaktu();
  halamanSoal();
}

export function tinggalkanKuis() {
  document.body.classList.remove('fokus');
  clearInterval(detak);
}

// ---------- Halaman soal ----------

function daftarNomor() {
  // Di latihan, yang bisa dibuka hanya soal yang sudah dijawab dan soal berikutnya.
  const batas = simulasi() ? -1 : sesi.ids.findIndex((x) => !sesi.hasil[x]);
  return el('nav', { class: 'nomor', 'aria-label': 'Daftar soal' },
    sesi.ids.map((x, i) => {
      const h = sesi.hasil[x];
      const status = h ? (h.benar ? 'benar' : 'salah') : sesi.jawaban[x] ? 'terisi' : '';
      const arti = { benar: 'benar', salah: 'salah', terisi: 'sudah dijawab' }[status] ?? 'belum dijawab';
      return el('button', {
        type: 'button',
        class: `${status} ${simpan.ditandai(x) ? 'bertanda' : ''}`,
        disabled: batas !== -1 && i > batas,
        'aria-current': i === sesi.ke ? 'true' : undefined,
        'aria-label': `Soal ${i + 1}, ${arti}${simpan.ditandai(x) ? ', ditandai' : ''}`,
        onclick: () => pindah(i),
      }, String(i + 1));
    }));
}

function tombolTanda(id) {
  const tanda = el('button', { type: 'button', class: 'alat' });
  const gambarTanda = () => {
    const aktif = simpan.ditandai(id);
    tanda.setAttribute('aria-pressed', aktif);
    tanda.replaceChildren(ikon('tandai', aktif), aktif ? 'Ditandai' : 'Tandai');
  };
  tanda.addEventListener('click', () => {
    simpan.ubahTanda(id);
    gambarTanda();
    isi.querySelector('.nomor [aria-current]')?.classList.toggle('bertanda', simpan.ditandai(id));
  });
  gambarTanda();
  return tanda;
}

function catatanSoal(id, soal) {
  const kotak = el('textarea', { rows: 3, id: 'catatan-soal', oninput: (e) => simpan.simpanCatatan(id, e.target.value) });
  kotak.value = simpan.catatan(id);
  return el('div', { class: 'bawah-soal' },
    el('details', { class: 'catatan-soal', open: Boolean(kotak.value) },
      el('summary', {}, 'Catatan pribadi', ikon('bawah')),
      el('label', { for: 'catatan-soal', class: 'kecil' }, 'Hanya tersimpan di browser ini.'),
      kotak),
    el('p', { class: 'kecil' }, id, soal.status === 'published' ? '. ' : '. Soal ini masih draft dan belum direview instruktur. ',
      el('a', { target: '_blank', rel: 'noopener', href: `${LAPOR}?title=${encodeURIComponent(`Laporan soal ${id}`)}` }, 'Laporkan soal')));
}

function halamanSoal() {
  const id = sesi.ids[sesi.ke];
  const soal = bank.get(id);
  const hasil = sesi.hasil[id];
  const sim = simulasi();
  const terakhir = sesi.ke === sesi.ids.length - 1;
  const lanjut = sim || hasil;
  // Simulasi selalu menampilkan daftar soal. Latihan menampilkan pembahasan setelah dijawab.
  const sisi = sim ? daftarNomor() : hasil && kotakPembahasan(hasil, soal);

  const form = el('form', {
    class: 'ruang-kerja',
    onsubmit: (e) => { e.preventDefault(); if (!sim && !hasil) periksa(id); },
  },
  el('div', { class: `lebar meja ${sisi ? '' : 'sendiri'}` },
    el('div', { class: 'soal' }, kartuPilihan(soal, { dipilih: sesi.jawaban[id], hasil, onpilih: (h) => pilih(id, h) })),
    sisi && el('div', { class: 'sisi' }, sisi),
    catatanSoal(id, soal)),
  el('div', { class: 'bilah' }, el('div', { class: 'lebar' },
    el('p', { class: 'pintasan' }, el('kbd', {}, 'A'), ' sampai ', el('kbd', {}, 'D'), ' untuk memilih, ', el('kbd', {}, 'Enter'), ' untuk lanjut'),
    sim && tombol('Sebelumnya', () => pindah(sesi.ke - 1), '', { disabled: sesi.ke === 0 }),
    !lanjut && el('button', { type: 'submit', class: 'tombol utama', id: 'periksa', disabled: !sesi.jawaban[id] }, 'Periksa jawaban'),
    lanjut && !terakhir && tombol('Soal berikutnya', () => pindah(sesi.ke + 1), 'utama'),
    lanjut && terakhir && tombol(sim ? 'Selesai dan lihat nilai' : 'Lihat hasil', () => akhiri(), 'utama'))));

  document.body.classList.add('fokus');
  isi.replaceChildren(
    el('div', { class: 'bar-kuis' },
      el('div', { class: 'lebar' },
        el('a', { class: 'alat', href: '#/bank' }, ikon('salah'), 'Tutup'),
        el('div', { class: 'judul-kuis' },
          el('h1', {}, `Soal ${sesi.ke + 1} dari ${sesi.ids.length}`),
          el('p', {}, sim ? sesi.judul : `${namaSubjek(soal.subjek)}, ${soal.topik}`)),
        el('div', { class: 'alat-kanan' },
          sim && el('p', { class: 'waktu', id: 'waktu', role: 'timer' }),
          tombolTanda(id),
          !sim && el('button', { type: 'button', class: 'alat', popovertarget: 'daftar-soal' }, ikon('kisi'), 'Daftar soal'))),
      garisTengah(sesi)),
    ...(sim ? [] : [el('div', { id: 'daftar-soal', popover: 'auto' }, el('p', {}, 'Yang bisa dibuka: soal yang sudah dijawab dan soal berikutnya.'), daftarNomor())]),
    form);
  if (sim) tulisWaktu();
  window.scrollTo(0, 0);
}

function pilih(id, huruf) {
  sesi.jawaban[id] = huruf;
  simpan.simpanSesi(sesi);
  const periksaBtn = document.getElementById('periksa');
  if (periksaBtn) periksaBtn.disabled = false;
  const nomor = simulasi() && isi.querySelector('.nomor [aria-current]');
  if (nomor) {
    nomor.classList.add('terisi');
    nomor.setAttribute('aria-label', `Soal ${sesi.ke + 1}, sudah dijawab`);
  }
}

function pindah(ke) {
  const arah = Math.sign(ke - sesi.ke);
  sesi.ke = ke;
  simpan.simpanSesi(sesi);
  halamanSoal();
  gerak(isi.querySelector('.meja'), { transform: `translateX(${arah * 40}px)`, opacity: 0 });
}

// Mencegah klik ganda selama data diambil.
async function kerjakan(aksi) {
  if (sibuk) return;
  sibuk = true;
  try { await aksi(); } catch (e) {
    isi.querySelector('.galat')?.remove();
    isi.querySelector('.bilah .lebar')?.prepend(el('p', { class: 'galat', role: 'alert' }, pesanGalat(e)));
  } finally { sibuk = false; }
}

const periksa = (id) => kerjakan(async () => {
  sesi.hasil[id] = await nilai(id, sesi.jawaban[id]);
  simpan.catatJawaban(id, sesi.hasil[id].benar);
  simpan.simpanSesi(sesi);
  const kiri = () => isi.querySelector('.soal').getBoundingClientRect().left;
  const semula = kiri();
  halamanSoal();
  // Soalnya bergeser memberi tempat, dan pembahasan datang dari sisi kanan.
  const geser = { transform: `translateX(${semula - kiri()}px)` };
  if (semula !== kiri()) for (const e of isi.querySelectorAll('.soal, .bawah-soal')) gerak(e, geser);
  gerak(isi.querySelector('.sisi'), { transform: 'translateX(48px)', opacity: 0 });
  document.getElementById('bahasan').scrollIntoView({ block: 'nearest' });
});

const akhiri = (waktuHabis = false) => kerjakan(async () => {
  if (simulasi()) {
    const kosong = sesi.ids.filter((id) => !sesi.jawaban[id]).length;
    if (!waktuHabis && kosong
      && !await tanya('Selesai sekarang?', `${kosong} soal belum dijawab dan akan dihitung salah.`, 'Selesai', 'Kembali ke soal')) return;
    const hasil = await nilaiSemua(sesi.ids, sesi.jawaban);
    if (sesi.selesai) return;
    sesi.hasil = Object.fromEntries(hasil.map((h) => [h.id, h]));
    sesi.waktuHabis = waktuHabis;
    for (const h of hasil) if (h.jawaban) simpan.catatJawaban(h.id, h.benar);
    simpan.catatUjian({ judul: sesi.judul, tanggal: Date.now(), benar: hasil.filter((h) => h.benar).length, total: hasil.length });
  }
  sesi.selesai = true;
  simpan.simpanSesi(sesi);
  halamanHasil();
});

// ---------- Hasil ----------

// Soal yang salah dikelompokkan per topik, dari yang paling banyak salahnya.
function perluDiulang(salah) {
  if (!salah.length) return null;
  const topik = new Map();
  for (const soal of salah.map((id) => bank.get(id))) {
    const kunci = `${soal.subjek}|${soal.topik}`;
    topik.set(kunci, [...(topik.get(kunci) ?? []), soal]);
  }
  return el('section', {}, el('h2', {}, 'Yang perlu diulang'),
    el('ul', { class: 'grup ulang' }, [...topik.values()].sort((a, b) => b.length - a.length).map((daftar) => {
      const { subjek, topik: nama } = daftar[0];
      const setopik = [...bank.values()].filter((s) => s.subjek === subjek && s.topik === nama).map((s) => s.id);
      const materi = materiUntuk(daftar[0]);
      return el('li', { class: 'baris' }, el('span', { class: 'nama' }, el('strong', {}, nama), el('small', {}, `${namaSubjek(subjek)}, ${daftar.length} soal salah`)),
        materi && tautanMateri(...materi),
        tombol('Latih topik ini', () => mulai({ mode: 'latihan', judul: `Topik: ${nama}`, ids: setopik })));
    })));
}

function halamanHasil() {
  tinggalkanKuis();
  const total = sesi.ids.length;
  const benar = sesi.ids.filter((id) => sesi.hasil[id].benar).length;
  const salah = sesi.ids.filter((id) => !sesi.hasil[id].benar);
  const lulus = benar * 100 >= NILAI_LULUS * total;
  const sim = simulasi();

  isi.replaceChildren(
    el('div', { class: 'lebar halaman' },
      el('h1', {}, sim ? (lulus ? 'Lulus simulasi' : 'Belum lulus simulasi') : 'Latihan selesai'),
      el('p', { class: 'skor' }, `${benar} dari ${total} benar, ${persen(benar, total)}%`),
      el('p', { class: 'redup' }, sesi.judul, sim && `. Batas lulusnya ${NILAI_LULUS}%, yaitu ${Math.ceil((NILAI_LULUS * total) / 100)} jawaban benar.`),
      sesi.waktuHabis && el('p', {}, 'Waktunya habis. Soal yang belum dijawab dihitung salah.'),
      garisTengah(sesi, 'strip-hasil'),
      el('div', { class: 'aksi' },
        salah.length > 0 && tombol(`Ulangi ${salah.length} soal yang salah`, () => mulai({ mode: 'latihan', judul: `Ulang: ${sesi.judul.replace(/^Ulang: /, '')}`, ids: salah }), 'utama'),
        tautan('Pilih latihan lain', '#/bank')),
      perluDiulang(salah)),
    el('div', { class: 'lebar' }, el('ol', { class: 'daftar-hasil' }, sesi.ids.map((id, i) => {
      const h = sesi.hasil[id];
      const soal = bank.get(id);
      return el('li', {}, el('details', {},
        el('summary', {},
          el('span', { class: `tanda ${h.benar ? 'benar' : 'salah'}` }, ikon(h.benar ? 'benar' : 'salah')),
          el('span', {},
            el('strong', {}, `Soal ${i + 1}, ${h.benar ? 'benar' : h.jawaban ? 'salah' : 'tidak dijawab'}`),
            el('span', { lang: 'en' }, soal.pertanyaan)), ikon('bawah')),
        el('div', { class: 'rinci' },
          !h.benar && h.jawaban && el('p', {}, `Jawabanmu: ${h.jawaban}. `, el('span', { lang: 'en' }, soal.pilihan[h.jawaban])),
          el('p', {}, `Jawaban benar: ${h.kunci}. `, el('span', { lang: 'en' }, soal.pilihan[h.kunci])),
          paragraf(h.pembahasan),
          el('p', { class: 'rujukan' }, `${id}. ${h.rujukan}`))));
    }))));
  window.scrollTo(0, 0);
}

// ---------- Waktu simulasi ----------

const sisaDetik = () => Math.max(0, Math.ceil((sesi.batas - Date.now()) / 1000));

function tulisWaktu() {
  const e = document.getElementById('waktu');
  if (!e) return;
  const sisa = sisaDetik();
  e.textContent = `${Math.floor(sisa / 60)}:${String(sisa % 60).padStart(2, '0')}`;
  e.classList.toggle('mepet', sisa <= 300);
}

function jalankanWaktu() {
  clearInterval(detak);
  detak = setInterval(() => {
    tulisWaktu();
    // Kalau datanya gagal diambil, interval ini mencoba lagi sampai nilainya keluar.
    if (sisaDetik() === 0) {
      document.querySelector('dialog[open]')?.close();
      setTimeout(() => { if (!sesi.selesai) akhiri(true); });
    }
  }, 1000);
}

// ---------- Pintasan keyboard ----------

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const form = document.querySelector('.ruang-kerja');
  if (!form || document.querySelector('dialog[open]') || e.target.closest?.('textarea')) return;
  if (e.key === 'Enter') {
    if (e.target.closest?.('button, a, summary')) return; // elemen yang difokus bekerja seperti biasa
    e.preventDefault();
    form.querySelector('.bilah .utama:not(:disabled)')?.click();
    return;
  }
  const input = /^[a-d]$/i.test(e.key) && form.querySelector(`input[value="${e.key.toUpperCase()}"]`);
  if (input && !input.disabled) {
    input.focus({ preventScroll: true });
    input.click();
  }
});

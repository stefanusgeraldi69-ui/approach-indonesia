// Panduan jalur jadi pilot. Angkanya dari CASR 61 Amdt. 5 (4 Agustus 2017) dan CASR 67, untuk kategori airplane.
import { el, ikon, tautan } from './alat.js';

const TAHAP = [
  {
    kode: 'SPL', nama: 'Student Pilot License', umur: 16, medis: 'Kelas 2', jam: 'Belum ada syarat jam terbang',
    kata: 'Izin untuk belajar terbang. Dengan ini kamu bisa terbang solo setelah instruktur menyatakan kamu siap.', pasal: 'CASR 61.83 dan 61.87',
  },
  {
    kode: 'PPL', nama: 'Private Pilot License', umur: 17, medis: 'Kelas 2', jam: '40 jam', rinci: '20 jam bersama instruktur dan 20 jam solo',
    kata: 'Boleh menerbangkan pesawat sendiri, tetapi tidak boleh dibayar untuk itu. Ada ujian tertulis, lisan, dan terbang.', pasal: 'CASR 61.103, 61.109, dan 61.118',
  },
  {
    kode: 'CPL', nama: 'Commercial Pilot License', umur: 18, medis: 'Kelas 1', jam: '150 atau 200 jam', rinci: '150 jam kalau lewat kursus yang disetujui menurut CASR 141 atau 142, dan 200 jam kalau tidak',
    kata: 'Mulai boleh bekerja sebagai pilot, termasuk menjadi co-pilot di angkutan udara niaga.', pasal: 'CASR 61.123, 61.129, dan 61.139',
  },
  {
    kode: 'IR', nama: 'Instrument Rating', medis: 'Mengikuti lisensinya', jam: '125 jam', rinci: 'termasuk 50 jam cross-country sebagai PIC, ditambah syarat 40 jam instrumen',
    kata: 'Bukan lisensi, melainkan tambahan kemampuan: terbang hanya dengan membaca instrumen, misalnya di dalam awan. Syaratnya sudah punya PPL.', pasal: 'CASR 61.65',
  },
  {
    kode: 'ATPL', nama: 'Airline Transport Pilot License', umur: 21, medis: 'Kelas 1', jam: '1.500 jam', rinci: 'termasuk 250 jam sebagai PIC atau PIC di bawah pengawasan',
    kata: 'Lisensi tertinggi. Syarat lainnya lulus SMA atau sederajat, dan sudah punya CPL.', pasal: 'CASR 61.151 dan 61.155',
  },
];

const TANYA_SEKOLAH = [
  ['Apakah sertifikat sekolahnya masih berlaku?', 'Sekolah penerbangan di Indonesia disertifikasi menurut CASR 141. Minta lihat sertifikat dan tanggal berlakunya.'],
  ['Biayanya sudah termasuk apa saja?', 'Tanyakan jam terbang, ujian, pemeriksaan kesehatan, asrama, seragam, dan buku. Minta rinciannya tertulis.'],
  ['Bagaimana kalau butuh jam terbang tambahan?', 'Tidak semua siswa siap ujian tepat di jam minimal. Tanyakan harga per jam tambahannya.'],
  ['Berapa lama siswa biasanya selesai?', 'Bandingkan dengan jadwal di brosur. Tanyakan juga berapa pesawat yang siap terbang dan berapa siswanya.'],
  ['Apa yang terjadi kalau berhenti di tengah jalan?', 'Baca aturan pengembalian uang sebelum tanda tangan.'],
  ['Ke mana lulusannya bekerja?', 'Minta data, bukan janji. Lisensi tidak otomatis berarti langsung diterima di maskapai.'],
];

function cekUmur() {
  const umur = el('output', {}, '16 tahun');
  const hasil = TAHAP.filter((t) => t.umur).map((t) => ({ t, isi: el('span', { class: 'capaian' }), baris: el('div', { class: 'baris' }) }));
  for (const h of hasil) h.baris.append(el('strong', { class: 'nama' }, h.t.kode), h.isi);
  const gambar = (n) => {
    umur.textContent = `${n} tahun`;
    for (const { t, isi, baris } of hasil) {
      const kurang = t.umur - n;
      isi.textContent = kurang <= 0 ? 'Umurmu sudah cukup' : `${kurang} tahun lagi`;
      baris.classList.toggle('segera', kurang > 0);
    }
  };
  const input = el('input', { type: 'range', min: 12, max: 30, value: 16, oninput: () => gambar(Number(input.value)) });
  gambar(16);
  return el('div', { class: 'peraga' },
    el('div', {}, el('label', { class: 'geser' }, el('span', {}, 'Umurmu sekarang', umur), input),
      el('p', { class: 'redup', style: 'margin-top:1rem' }, 'Ini batas umur paling rendah menurut CASR 61 untuk pesawat bermesin. Sekolah boleh menetapkan batasnya sendiri, termasuk batas atas.')),
    el('div', { class: 'grup umur-lisensi' }, hasil.map((h) => h.baris)));
}

export function halamanJalur(isi) {
  isi.replaceChildren(el('div', { class: 'lebar halaman jalur' },
    el('h1', {}, 'Jalur jadi pilot di Indonesia.'),
    el('p', { class: 'pengantar' }, 'Urutan lisensi, umur, jam terbang, dan pemeriksaan kesehatan yang disyaratkan. Ditulis untuk calon siswa dan orang tuanya.'),
    cekUmur(),
    el('section', {}, el('h2', {}, 'Lima langkah'),
      el('ol', { class: 'langkah-lisensi' }, TAHAP.map((t) => el('li', {},
        el('div', {}, el('h3', {}, t.kode), el('p', { lang: 'en' }, t.nama)),
        el('p', {}, t.kata, el('small', {}, t.pasal)),
        el('dl', {},
          t.umur && el('div', {}, el('dt', {}, 'Umur minimal'), el('dd', {}, `${t.umur} tahun`)),
          el('div', {}, el('dt', {}, 'Jam terbang'), el('dd', {}, t.jam, t.rinci && el('small', {}, t.rinci))),
          el('div', {}, el('dt', {}, 'Medical'), el('dd', {}, t.medis))))))),
    el('section', { class: 'bab' }, el('h2', {}, 'Periksa kesehatan sebelum membayar'),
      el('p', {}, 'Tanpa medical certificate yang sesuai, lisensinya tidak bisa kamu dapatkan. Kelas 2 untuk SPL dan PPL, dan Kelas 1 untuk CPL dan ATPL. Kelas 1 berlaku 6 bulan dan Kelas 2 berlaku 12 bulan, jadi pemeriksaannya berulang selama kamu terbang.'),
      el('p', {}, 'Kalau targetmu jadi pilot maskapai, periksakan diri untuk Kelas 1 sejak awal. Lebih baik tahu sebelum uang sekolah dibayar.')),
    el('section', { class: 'bab' }, el('h2', {}, 'Bahasa Inggris dipakai sejak hari pertama'),
      el('p', {}, 'CASR 61 mensyaratkan kemampuan membaca, berbicara, dan memahami bahasa Inggris. Ujian teorinya juga berbahasa Inggris, dan begitu pula percakapan di radio. Mulai saja dari sekarang.')),
    el('section', { class: 'tanya' }, el('h2', {}, 'Tanyakan ini ke sekolahnya'),
      el('div', { class: 'tanya-jawab' }, TANYA_SEKOLAH.map(([q, j]) => el('details', {}, el('summary', {}, q, ikon('bawah')), el('p', {}, j))))),
    el('footer', { class: 'kaki-materi' },
      el('div', { class: 'aksi' }, tautan('Siapkan bekal dasarnya', '#/persiapan', 'tombol utama'), tautan('Tes potensi terbang', '#/tes')),
      el('p', { class: 'kecil' }, 'Sumber: CASR 61 Amdt. 5 (4 Agustus 2017) dan CASR 67, untuk kategori airplane. Daftar pertanyaan ke sekolah adalah saran kami, bukan syarat dari regulasi. Halaman ini masih draft dan belum direview instruktur. Pastikan syarat terbaru ke DKPPU atau sekolahnya.'))));
}

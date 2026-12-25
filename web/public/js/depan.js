// Halaman depan: memperkenalkan situs ke calon pelanggan.
import { el, ikon, tautan, tombol } from './alat.js';
import { LISENSI } from './data.js';
import { malam } from './malam.js';
import { cobaSoal } from './program.js';
import { kartuOrientasi, sikap, soalOrientasi } from './tes.js';

const lebar = (...anak) => el('div', { class: 'lebar' }, ...anak);

// [aturan, pasal, Indonesia, keterangan, Amerika, keterangan]
const BEDA = [
  ['Pindah ke altimeter 1013.2 mb', 'CASR 91.121', 'Mulai 13.000 kaki', 'di sebelah barat bujur 135° timur. Di sebelah timurnya mulai 18.000 kaki.', 'Mulai 18.000 kaki', 'di mana pun.'],
  ['Terbang VFR malam', 'CASR 91.152', 'Dilarang', 'kecuali diizinkan Director.', 'Boleh', 'dengan syarat cuaca malam.'],
  ['VFR cruising level', 'CASR 91.159', 'Empat kuadran', 'dibagi menurut magnetic track.', 'Dua bagian', 'timur dan barat.'],
  ['Laporan tertulis kecelakaan', 'CASR 830.6', 'Ke KNKT', 'dalam 24 jam.', 'Ke NTSB', ''],
];

const TANYA_JAWAB = [
  ['Apakah soalnya sama dengan soal ujian DKPPU?', 'Berbeda. Semua soal ditulis dari nol berdasarkan regulasi dan handbook yang terbuka untuk umum. Soal ujian asli dan soal bocoran tidak dipakai di sini.'],
  ['Siapa yang memeriksa soalnya?', 'Soal disusun dengan bantuan AI, lalu direview instruktur penerbang sebelum dinyatakan terbit. Di versi demo ini soalnya masih draft, dan statusnya tertulis di bawah tiap soal.'],
  ['Kenapa soalnya berbahasa Inggris?', 'Teks CASR 61 dan 91 berbahasa Inggris, jadi istilahnya sama dengan yang kamu baca di regulasi. Pembahasannya berbahasa Indonesia.'],
  ['Saya belum jadi siswa pilot. Mulai dari mana?', 'Coba tes potensi terbang dulu, lalu buka persiapan sekolah pilot. Keduanya dibuat untuk orang yang belum tahu apa-apa soal penerbangan.'],
  ['Apakah ini pengganti ground school?', 'Bukan. Ini materi persiapan dan latihan soal untuk menemani belajarmu. Pelatihan resmi tetap di sekolah penerbang.'],
];

const foto = (nama, kecil, besar, ukuran, lain) => el('img', {
  src: `foto/${nama}-${besar}.webp`, srcset: `foto/${nama}-${kecil}.webp ${kecil}w, foto/${nama}-${besar}.webp ${besar}w`, sizes: ukuran, ...lain,
});

// Satu soal orientasi ruang yang bisa langsung dimainkan.
function contohOrientasi() {
  const wadah = el('div', { class: 'coba coba-tes' });
  const gambar = () => {
    const soal = soalOrientasi();
    const kata = el('p', { role: 'status' }, 'Pesawat mana yang sikapnya sama dengan instrumen di kiri?');
    const kaki = el('div', { class: 'kaki-tes' }, kata);
    const kartu = kartuOrientasi(soal, (i) => {
      const tombolSikap = kartu.querySelectorAll('button');
      tombolSikap.forEach((b, n) => { b.disabled = true; if (n === soal.kunci) b.classList.add('kunci'); else if (n === i) b.classList.add('keliru'); });
      kata.textContent = `${i === soal.kunci ? 'Benar.' : 'Belum tepat.'} ${sikap([soal.bank, soal.pitch])}.`;
      kaki.append(tombol('Coba lagi', gambar));
    });
    wadah.replaceChildren(kartu, kaki);
  };
  gambar();
  return wadah;
}

export function halamanDepan(isi) {
  const kanvas = el('canvas', { 'aria-hidden': 'true' });
  const pembuka = el('section', { class: 'pembuka' },
    el('div', { class: 'kaca' },
      kanvas,
      el('div', { class: 'lebar kata' },
        el('h1', { lang: 'en' }, 'Your aviation journey starts here.'),
        el('p', {}, 'Dari baru mau mendaftar sampai menyiapkan ujian lisensi, disusun mengikuti aturan Indonesia.'),
        el('div', { class: 'aksi' },
          tautan('Coba gratis', '#/dasbor', 'tombol utama'),
          tautan('Tes potensi terbangmu', '#/tes')))));

  isi.replaceChildren(
    pembuka,
    el('section', { class: 'bagian', id: 'tahap' }, lebar(
      el('h2', {}, 'Kamu sedang di tahap mana?'),
      el('div', { class: 'dua-pintu' },
        el('div', {},
          el('h3', {}, 'Mau daftar sekolah pilot'),
          el('p', {}, 'Kenali dunia penerbangan dari nol: alfabet pilot, arah, dan kenapa pesawat bisa terbang. Cek juga umur dan syarat lisensinya.'),
          el('div', { class: 'aksi' }, tautan('Lihat persiapannya', '#/persiapan'), tautan('Jalur jadi pilot', '#/jalur'))),
        el('div', {},
          el('h3', {}, 'Sudah siswa pilot'),
          el('p', {}, 'Pilih program sesuai lisensi yang kamu kejar. Lihat isinya dulu, lalu coba soalnya.'),
          el('div', { class: 'aksi' }, LISENSI.map((l) => tautan(l.kode, `#/program/${l.kode}`))))))),
    el('section', { class: 'bagian abu', id: 'potensi' }, lebar(
      el('h2', {}, 'Punya bakat terbang? Coba dulu.'),
      el('p', { class: 'pengantar' }, 'Ini satu contoh dari empat tes: koordinasi, orientasi ruang, memori, dan multitasking. Gratis, sekitar lima menit, dan tidak perlu tahu apa pun soal penerbangan.'),
      contohOrientasi(),
      tautan('Mulai tes lengkapnya', '#/tes'))),
    el('section', { class: 'bagian', id: 'contoh' }, lebar(
      el('h2', {}, 'Salah pun ada penjelasannya.'),
      el('p', { class: 'pengantar' }, 'Jawab satu soal Air Law ini. Pembahasan dan pasalnya langsung muncul, dan begitulah cara belajarnya di semua program.'),
      cobaSoal('AL-015'),
      el('div', { class: 'aksi' }, tautan('Lihat isi program', '#/program'), tautan('Lihat harga', '#/harga')))),
    el('section', { class: 'bagian abu' }, lebar(
      el('h2', {}, 'Terbang di sini, aturannya beda.'),
      el('p', { class: 'pengantar' }, 'Banyak buku yang dipakai belajar ditulis untuk Amerika. Empat aturan ini paling sering tertukar.'),
      el('table', { class: 'banding' },
        el('thead', {}, el('tr', {}, ['Aturan', 'Indonesia', 'Amerika'].map((x) => el('th', { scope: 'col' }, x)))),
        el('tbody', {}, BEDA.map(([aturan, pasal, id, idKet, us, usKet]) => el('tr', {},
          el('th', { scope: 'row' }, aturan, el('small', {}, pasal)),
          el('td', {}, el('strong', {}, id), idKet),
          el('td', {}, el('strong', {}, us), usKet))))))),
    el('section', { class: 'bagian', id: 'tanya' }, el('div', { class: 'lebar tanya' },
      el('h2', {}, 'Yang sering ditanyakan.'),
      el('div', { class: 'tanya-jawab' }, TANYA_JAWAB.map(([q, j]) => el('details', {}, el('summary', {}, q, ikon('bawah')), el('p', {}, j)))))),
    el('section', { class: 'penutup' },
      foto('pujungan', 900, 1500, '100vw', { width: 1500, height: 1190, loading: 'lazy', alt: 'Pesawat perintis di airstrip Long Pujungan, Kalimantan, dikelilingi warga' }),
      lebar(
        el('h2', { lang: 'en' }, 'Cleared for takeoff.'),
        el('p', { class: 'pengantar' }, 'Mulai dari satu materi atau satu soal. Tidak perlu daftar, tidak perlu kartu.'),
        tautan('Coba gratis', '#/dasbor', 'tombol utama'))));

  malam(kanvas, () => {
    const jarak = pembuka.offsetHeight - innerHeight;
    return jarak > 0 ? Math.min(1, Math.max(0, scrollY / jarak)) : 0;
  });
  // Selama pembuka terlihat, menu memakai huruf putih tanpa latar.
  const pengamat = new IntersectionObserver(([e]) => {
    if (!pembuka.isConnected) { pengamat.disconnect(); document.body.classList.remove('di-atas-malam'); return; }
    document.body.classList.toggle('di-atas-malam', e.isIntersecting);
  }, { rootMargin: '-40% 0px 0px' });
  pengamat.observe(pembuka);
  document.body.classList.add('di-atas-malam');
}

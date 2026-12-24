// Halaman depan: memperkenalkan situs ke calon pelanggan.
import { el, gerak, ikon, pesanGalat, segmen, tautan, tombol } from './alat.js';
import { mainLift } from './dasar.js';
import { DETIK_PER_SOAL, LISENSI, NILAI_LULUS, SOAL_UJIAN, bank, nilai, programAda } from './data.js';
import { entryHolding } from './gambar.js';
import { daftarPaket } from './halaman.js';
import { kartuPilihan, kotakPembahasan } from './kuis.js';
import { malam } from './malam.js';
import { kartuOrientasi, sikap, soalOrientasi } from './tes.js';

const lebar = (...anak) => el('div', { class: 'lebar' }, ...anak);
const menitUjian = Math.round((SOAL_UJIAN * DETIK_PER_SOAL) / 60);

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

function cobaSatuSoal() {
  const soal = bank.get('AL-015') ?? [...bank.values()][0];
  const kotak = el('div', { class: 'coba' });
  let dipilih = null;
  const gambar = (hasil, galat) => {
    kotak.replaceChildren(
      kartuPilihan(soal, {
        dipilih, hasil, nama: 'coba',
        onpilih: async (huruf) => {
          dipilih = huruf;
          try { gambar(await nilai(soal.id, huruf)); } catch (e) { gambar(null, pesanGalat(e)); }
        },
      }),
      hasil ? kotakPembahasan(hasil)
        : el('p', { class: 'tempat-bahasan', role: galat ? 'alert' : undefined }, galat ?? 'Pilih satu jawaban. Pembahasan dan pasalnya muncul di sini.'));
    if (hasil) gerak(kotak.lastChild, { transform: 'translateX(32px)', opacity: 0 });
  };
  gambar();
  return kotak;
}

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

// Contoh layar simulasi. Hanya pajangan, jadi disembunyikan dari pembaca layar.
const layarSimulasi = () => el('div', { class: 'layar-simulasi', 'aria-hidden': 'true' },
  el('div', { class: 'judul-layar' }, el('span', {}, 'Simulasi Air Law, PPL'), el('span', { class: 'waktu' }, '41:30')),
  el('div', { class: 'nomor' }, Array.from({ length: SOAL_UJIAN }, (_, i) => el('span', { class: i < 13 ? 'terisi' : i === 13 ? 'kini' : '' }, String(i + 1)))));

// Empat contoh isi dalam satu tempat, supaya halaman depan tidak memanjang.
const CONTOH = {
  sayap: ['Kenapa terbang', 'Ubah kecepatan dan sudut sayapnya. Cari tahu kapan pesawatnya naik, dan kapan stall.', mainLift],
  holding: ['Holding', 'Pilih cara entry-nya, lalu lihat pesawatnya terbang mengikuti jalur itu.', entryHolding],
  soal: ['Latihan soal', 'Tiap jawaban dijelaskan dalam bahasa Indonesia, lengkap dengan pasal atau halaman sumbernya.', cobaSatuSoal],
  simulasi: ['Simulasi', `${SOAL_UJIAN} soal, ${menitUjian} menit, batas lulus ${NILAI_LULUS}%, sesuai format ujian DKPPU.`, layarSimulasi],
};
function contohIsi() {
  const kata = el('p', { class: 'pengantar', role: 'status' });
  const wadah = el('div', { class: 'wadah-contoh' });
  const tampil = (k) => { kata.textContent = CONTOH[k][1]; wadah.replaceChildren(CONTOH[k][2]()); };
  tampil('sayap');
  return [segmen('contoh', 'Contoh isi', Object.entries(CONTOH).map(([k, [nama]]) => [k, nama]), 'sayap', (k) => { tampil(k); gerak(wadah.firstChild, { transform: 'translateY(16px)', opacity: 0 }); }), kata, wadah];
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
          el('p', {}, 'Pilih program sesuai lisensi yang kamu kejar. Isinya materi, latihan soal, dan simulasi ujian.'),
          el('div', { class: 'aksi' }, LISENSI.map((l) => (programAda(l.kode)
            ? tautan(l.kode, `#/mulai/${l.kode}`)
            : el('span', { class: 'tombol belum' }, `${l.kode}, menyusul`)))))))),
    el('section', { class: 'bagian abu', id: 'potensi' }, lebar(
      el('h2', {}, 'Punya bakat terbang? Coba dulu.'),
      el('p', { class: 'pengantar' }, 'Ini satu contoh dari empat tes: koordinasi, orientasi ruang, memori, dan multitasking. Gratis, sekitar lima menit, dan tidak perlu tahu apa pun soal penerbangan.'),
      contohOrientasi(),
      tautan('Mulai tes lengkapnya', '#/tes'))),
    el('section', { class: 'bagian', id: 'materi' }, lebar(
      el('h2', {}, 'Belajar dengan mencoba.'), contohIsi())),
    el('section', { class: 'bagian abu' }, lebar(
      el('h2', {}, 'Terbang di sini, aturannya beda.'),
      el('p', { class: 'pengantar' }, 'Banyak buku yang dipakai belajar ditulis untuk Amerika. Empat aturan ini paling sering tertukar.'),
      el('table', { class: 'banding' },
        el('thead', {}, el('tr', {}, ['Aturan', 'Indonesia', 'Amerika'].map((x) => el('th', { scope: 'col' }, x)))),
        el('tbody', {}, BEDA.map(([aturan, pasal, id, idKet, us, usKet]) => el('tr', {},
          el('th', { scope: 'row' }, aturan, el('small', {}, pasal)),
          el('td', {}, el('strong', {}, id), idKet),
          el('td', {}, el('strong', {}, us), usKet))))))),
    el('section', { class: 'bagian', id: 'harga' }, lebar(
      el('h2', {}, 'Bayar program yang kamu butuhkan.'),
      el('p', { class: 'pengantar' }, 'PPL, CPL, IR, dan ATPL dijual sendiri-sendiri. Harganya masih contoh dan pembayaran belum dibuka, jadi sekarang semuanya bisa dicoba gratis.'),
      daftarPaket(),
      tautan('Lihat semua program', '#/harga'))),
    el('section', { class: 'bagian abu', id: 'tanya' }, el('div', { class: 'lebar tanya' },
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

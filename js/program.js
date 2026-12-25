// Dua halaman jualan di ruang umum: isi program, dan harganya.
import { el, gerak, ikon, pesanGalat, segmen, tautan } from './alat.js';
import { DETIK_PER_SOAL, LISENSI, NILAI_LULUS, PROGRAM, SOAL_UJIAN, bank, config, nilai, programAda, soalUntuk, subjekUntuk } from './data.js';
import { entryHolding, lambang } from './gambar.js';
import { kartuPilihan, kotakPembahasan } from './kuis.js';

const lebar = (...anak) => el('div', { class: 'lebar' }, ...anak);
const menitUjian = Math.round((SOAL_UJIAN * DETIK_PER_SOAL) / 60);
const daftarPoin = (isi) => el('ul', { class: 'poin' }, isi.map((x) => el('li', {}, x)));

// Satu soal yang bisa langsung dijawab. Dipakai di sini dan di halaman depan.
export function cobaSoal(id) {
  const soal = bank.get(id) ?? [...bank.values()][0];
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
        : el('p', { class: 'tempat-bahasan', role: galat ? 'alert' : undefined }, galat ?? 'Pilih satu jawaban. Pembahasan dan rujukannya muncul di sini.'));
    if (hasil) gerak(kotak.lastChild, { transform: 'translateX(32px)', opacity: 0 });
  };
  gambar();
  return kotak;
}

// ---------- Program ----------

// [yang bikin mentok, yang didapat di sini]
const MENTOK = [
  ['Buku yang dipakai membahas aturan Amerika.', 'Soal Air Law di sini disusun dari CASR. Aturan yang berbeda, seperti altimeter setting dan VFR malam, ikut dilatih.'],
  ['Kunci jawabannya ada, alasannya tidak.', 'Tiap soal punya pembahasan berbahasa Indonesia, dengan nomor pasal atau halaman sumbernya. Kamu bisa membuka sumbernya sendiri.'],
  ['Holding hanya dibayangkan dari gambar.', 'Di simulator, kamu yang menerbangkannya. Atur anginnya, pilih VOR atau NDB, dan lihat jejak terbangmu setelah selesai.'],
  ['Rasa dikejar waktu baru muncul di ruang ujian.', `Simulasinya memakai format DKPPU: ${SOAL_UJIAN} soal, ${menitUjian} menit, batas lulus ${NILAI_LULUS}%. Waktunya jalan sejak soal pertama.`],
];

// [aturan, pasal, Indonesia, keterangan, Amerika, keterangan]
const BEDA = [
  ['Pindah ke altimeter 1013.2 mb', 'CASR 91.121', 'Mulai 13.000 kaki', 'di sebelah barat bujur 135° timur. Di sebelah timurnya mulai 18.000 kaki.', 'Mulai 18.000 kaki', 'di mana pun.'],
  ['Terbang VFR malam', 'CASR 91.152', 'Dilarang', 'kecuali diizinkan Director.', 'Boleh', 'dengan syarat cuaca malam.'],
  ['VFR cruising level', 'CASR 91.159', 'Empat kuadran', 'dibagi menurut magnetic track.', 'Dua bagian', 'timur dan barat.'],
  ['Laporan tertulis kecelakaan', 'CASR 830.6', 'Ke KNKT', 'dalam 24 jam.', 'Ke NTSB', ''],
];

// Contoh layar simulasi. Hanya pajangan, jadi disembunyikan dari pembaca layar.
const layarSimulasi = () => el('div', { class: 'layar-simulasi', 'aria-hidden': 'true' },
  el('div', { class: 'judul-layar' }, el('span', {}, 'Simulasi Air Law, PPL'), el('span', { class: 'waktu' }, '41:30')),
  el('div', { class: 'nomor' }, Array.from({ length: SOAL_UJIAN }, (_, i) => el('span', { class: i < 13 ? 'terisi' : i === 13 ? 'kini' : '' }, String(i + 1)))));

const langkah = () => [
  ['Lihat polanya', 'Pilih cara entry-nya, lalu ikuti pesawatnya. Bentuknya kamu pahami dulu, namanya menyusul.', entryHolding()],
  ['Terbangkan sendiri', 'Sekarang heading-nya di tanganmu. Pakai kokpit analog atau gaya G1000, sesuai pesawat latihmu.', el('div', { class: 'berdua' },
    el('img', { src: 'foto/simulator-jejak.webp', width: 1100, height: 974, loading: 'lazy', alt: 'Peta di akhir latihan holding: garis putih jalur yang diterbangkan, garis putus-putus jalur yang pas untuk angin dari barat 15 knot.' }),
    el('div', {},
      el('p', {}, 'Selesai terbang, jejakmu dibandingkan dengan jalur yang seharusnya. Garis putih jalur yang kamu terbangkan, dan garis putus-putus jalur yang pas untuk angin saat itu. Tiap titik berjarak satu menit.'),
      el('p', {}, 'Dari situ kelihatan apa yang perlu diperbaiki: entry-nya, koreksi anginnya, atau waktunya.'),
      config.holding && tautan('Buka simulator', 'holding/index.html')))],
  ['Jawab soalnya', 'Soal dan pilihannya berbahasa Inggris, pembahasannya berbahasa Indonesia. Coba yang ini.', cobaSoal('NA-013')],
  ['Ukur dirimu', 'Kerjakan satu subjek dengan waktu yang berjalan, tanpa bantuan.', el('div', { class: 'berdua' },
    layarSimulasi(),
    el('div', {},
      el('p', {}, 'Tandai soal yang ragu, lompat ke nomor mana saja, lalu kumpulkan. Pembahasan baru terbuka setelah selesai.'),
      el('p', {}, 'Hasilnya mengelompokkan jawaban yang salah per topik, jadi kamu tahu harus mengulang apa.')))],
];

function isiProgram(kode) {
  const p = PROGRAM.find((x) => x.kode === kode);
  const jumlah = config.jumlah[kode] ?? {};
  const total = Object.values(jumlah).reduce((a, b) => a + b, 0);
  const terbuka = soalUntuk(kode).length;
  if (!total) return el('div', { class: 'isi-program' }, el('h3', {}, p.nama), el('p', { class: 'pengantar' }, `${p.untuk}. ${p.catatan}`));
  return el('div', { class: 'isi-program' },
    el('h3', {}, `${total} soal untuk ${kode}`),
    el('p', { class: 'pengantar' }, `${p.untuk}. ${p.catatan ?? ''} ${terbuka < total ? `Di situs demo ini, ${terbuka} soal bisa dicoba sekarang.` : ''}`),
    el('ul', { class: 'mapel' }, subjekUntuk(kode).map((s) => el('li', {}, lambang(s.kode),
      el('div', {}, el('strong', {}, s.nama), el('small', {}, s.isi)),
      el('span', {}, jumlah[s.kode] ? `${jumlah[s.kode]} soal` : 'Belum ada')))),
    programAda(kode) && tautan(`Coba ${kode} gratis`, `#/mulai/${kode}`, 'tombol utama'));
}

export function halamanProgram(isi, [kode]) {
  const ada = LISENSI.some((l) => l.kode === kode);
  const awal = ada ? kode : 'PPL';
  const wadah = el('div', {}, isiProgram(awal));
  const pilihan = segmen('program', 'Program', LISENSI.map((l) => [l.kode, l.kode]), awal, (k) => {
    wadah.replaceChildren(isiProgram(k));
    gerak(wadah.firstChild, { transform: 'translateY(16px)', opacity: 0 });
  });
  const bagianIsi = el('section', { class: 'bagian abu', id: 'isi-program' }, lebar(
    el('h2', {}, 'Isi tiap program.'),
    el('p', { class: 'pengantar' }, 'Simulator, materi, dan simulasi ujian ikut di semua program. Yang berbeda bank soalnya.'),
    pilihan, wadah));

  isi.replaceChildren(
    el('section', { class: 'bagian pembuka-program' }, lebar(
      el('h1', {}, 'Siap ujian karena paham.'),
      el('p', { class: 'pengantar' }, 'Materi yang bisa digerakkan, simulator holding, latihan soal, dan simulasi ujian dalam satu program. Aturannya mengikuti CASR, penjelasannya berbahasa Indonesia.'),
      el('div', { class: 'aksi' }, tautan('Coba gratis', '#/dasbor', 'tombol utama'), tautan('Lihat harga', '#/harga')),
      el('figure', {},
        el('img', { src: 'foto/simulator-g1000.webp', width: 1600, height: 729, alt: 'Simulator holding saat pesawat berbelok ke outbound: peta di kiri, kokpit gaya G1000 di kanan.' }),
        el('figcaption', { class: 'kecil' }, 'Simulator holding dengan kokpit gaya G1000, buatan sendiri. Garmin dan G1000 adalah merek dagang Garmin, yang tidak berafiliasi dengan situs ini.')))),
    el('section', { class: 'bagian abu' }, lebar(
      el('h2', {}, 'Kenapa belajar sendirian sering mentok.'),
      el('dl', { class: 'mentok' }, MENTOK.map(([soal, jawab]) => el('div', {}, el('dt', {}, soal), el('dd', {}, jawab)))))),
    el('section', { class: 'bagian' }, lebar(
      el('h2', {}, 'Satu topik, empat langkah.'),
      el('p', { class: 'pengantar' }, 'Contohnya navigasi VOR dan holding. Semuanya bisa kamu coba di halaman ini, tanpa daftar.'),
      el('ol', { class: 'langkah-belajar' }, langkah().map(([judul, kata, peraga]) => el('li', {}, el('h3', {}, judul), el('p', {}, kata), peraga))))),
    bagianIsi,
    el('section', { class: 'bagian', id: 'aturan' }, lebar(
      el('h2', {}, 'Belajar aturan yang berlaku di sini.'),
      el('p', { class: 'pengantar' }, 'Banyak buku pilot ditulis untuk aturan Amerika. Soal Air Law kami disusun dari CASR. Ini empat contoh bedanya.'),
      el('table', { class: 'banding' },
        el('thead', {}, el('tr', {}, ['Aturan', 'Indonesia', 'Amerika'].map((x) => el('th', { scope: 'col' }, x)))),
        el('tbody', {}, BEDA.map(([aturan, pasal, id, idKet, us, usKet]) => el('tr', {},
          el('th', { scope: 'row' }, aturan, el('small', {}, pasal)),
          el('td', {}, el('strong', {}, id), idKet),
          el('td', {}, el('strong', {}, us), usKet))))))),
    el('section', { class: 'bagian abu' }, lebar(
      el('h2', {}, 'Yang kamu dapat hari ini, dan yang menyusul.'),
      el('p', { class: 'pengantar' }, 'Ditulis apa adanya, supaya kamu bisa menilai sebelum membayar.'),
      el('div', { class: 'dua-pintu' },
        el('div', {}, el('h3', {}, 'Sudah bisa dipakai'), daftarPoin([
          'Latihan soal dengan pembahasan dan rujukan',
          'Simulasi ujian berwaktu. Subjek yang soalnya belum sampai 40 memakai versi yang lebih pendek',
          'Simulator holding dan intercept, VOR dan NDB',
          'Materi holding, interaktif dan PDF',
          'Statistik per subjek, tanda soal, dan catatan pribadi',
        ])),
        el('div', {}, el('h3', {}, 'Masih dikerjakan'), daftarPoin([
          'Review instruktur. Sampai selesai, soalnya berlabel draft',
          'Soal khusus CPL dan IR, lalu bank soal ATPL',
          'Materi interaktif: altimeter setting, VFR cruising level, weight and balance, stall, dan METAR',
          'Akun, supaya progresmu bisa dibuka di semua perangkat',
        ])))),
    ),
    el('section', { class: 'bagian' }, lebar(
      el('h2', {}, 'Cocok untukmu?'),
      el('div', { class: 'dua-pintu' },
        el('div', {}, el('h3', {}, 'Cocok kalau kamu'), daftarPoin([
          'sedang ground school, atau bersiap ujian teori PPL, CPL, atau IR',
          'ingin tahu alasan di balik jawaban, sampai ke pasalnya',
          'berlatih soal berbahasa Inggris, tetapi lebih cepat paham kalau dijelaskan dalam bahasa Indonesia',
        ])),
        el('div', {}, el('h3', {}, 'Belum cocok kalau kamu'), daftarPoin([
          'mencari bocoran soal ujian. Semua soal di sini ditulis sendiri',
          'mencari pengganti ground school. Pelatihan resmi tetap di sekolah penerbang',
          'baru mau mendaftar. Mulai dari persiapan sekolah pilot dulu',
        ]), tautan('Lihat persiapan sekolah pilot', '#/persiapan'))))),
    el('section', { class: 'bagian abu ajakan' }, lebar(
      el('h2', {}, 'Coba dulu, putuskan nanti.'),
      el('p', { class: 'pengantar' }, 'Tidak perlu daftar dan tidak perlu kartu. Buka satu materi atau jawab satu soal.'),
      el('div', { class: 'aksi' }, tautan('Coba gratis', '#/dasbor', 'tombol utama'), tautan('Lihat harga', '#/harga')))));
  // Datang dari pilihan lisensi, misalnya #/program/CPL: langsung ke isinya.
  if (ada) requestAnimationFrame(() => bagianIsi.scrollIntoView());
}

// ---------- Harga ----------

// Harganya masih contoh, menunggu keputusan pemilik.
const PAKET = [
  { bulan: 1, harga: 99000, ujian: '1 bulan', cocok: 'Untuk mengejar satu atau dua subjek' },
  { bulan: 3, harga: 249000, ujian: '3 bulan', cocok: 'Untuk satu kali persiapan ujian' },
  { bulan: 6, harga: 449000, ujian: '6 bulan', cocok: 'Untuk belajar bertahap' },
  { bulan: 12, harga: 799000, ujian: '1 tahun', cocok: 'Untuk satu tahun penuh pendidikan' },
];
const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;
const hemat = (p) => PAKET[0].harga * p.bulan - p.harga;

function pilihPaket() {
  const saran = el('p', { class: 'saran-paket', role: 'status' });
  const kartu = PAKET.map((p) => el('li', {},
    el('h3', {}, `${p.bulan} bulan`),
    el('p', { class: 'nominal' }, rupiah(p.harga)),
    el('p', { class: 'kecil' }, p.bulan > 1 ? `sekitar ${rupiah(Math.round(p.harga / p.bulan / 1000) * 1000)} per bulan` : 'tanpa perpanjangan otomatis'),
    el('p', {}, p.cocok)));
  const pilih = (bulan) => {
    const i = PAKET.findIndex((p) => String(p.bulan) === bulan);
    kartu.forEach((k, n) => k.classList.toggle('terpilih', n === i));
    saran.textContent = i ? `Ambil ${bulan} bulan. Hemat ${rupiah(hemat(PAKET[i]))} dibanding membayar bulanan ${bulan} kali.` : 'Ambil 1 bulan. Kalau butuh lebih lama, paket yang lebih panjang lebih hemat.';
  };
  pilih('3');
  return [
    el('div', { class: 'kapan-ujian' }, el('p', { class: 'nama' }, 'Berapa lama lagi ujianmu?'),
      segmen('ujian', 'Berapa lama lagi ujianmu', PAKET.map((p) => [String(p.bulan), p.ujian]), '3', pilih)),
    saran, el('ul', { class: 'paket' }, kartu)];
}

const TANYA_HARGA = [
  ['Apakah diperpanjang otomatis?', 'Rencananya tidak. Kamu membayar sekali di depan, dan aksesnya berhenti sendiri saat masanya habis.'],
  ['Kalau ambil PPL, apakah dapat CPL juga?', 'Tidak. Tiap program dijual sendiri, jadi kamu tidak membayar isi yang belum kamu butuhkan.'],
  ['Berapa harga persiapan sekolah pilot?', 'Rencananya cukup dibayar sekali. Harganya belum ditentukan, dan sekarang materinya bisa dibuka gratis.'],
  ['Apakah harganya bisa berubah?', 'Bisa. Angka di halaman ini masih contoh. Harga akhirnya, termasuk aturan pengembalian uang, ditulis di sini sebelum pembayaran dibuka.'],
];

export function halamanHarga(isi) {
  const FITUR = [
    ['Tes Potensi Terbang dan panduan jalur jadi pilot', 'Ada', 'Ada'],
    ['Contoh soal dengan pembahasan dan rujukan', 'Ada', 'Ada'],
    ['Simulasi dengan batas waktu', 'Ada', 'Ada'],
    ['Bank soal lengkap sesuai programmu', 'Tidak', 'Ada'],
    ['Materi interaktif dan PDF', 'Contoh', 'Ada'],
    ['Simulator holding dan intercept', 'Tidak', config.holding ? 'Ada' : 'Menyusul'],
    ['Progres tersimpan di akun, bisa dibuka di semua perangkat', 'Tidak', 'Menyusul'],
  ];
  isi.replaceChildren(el('div', { class: 'lebar halaman harga' },
    el('h1', {}, 'Bayar selama kamu butuh.'),
    el('p', { class: 'pengantar' }, 'Pilih programmu, lalu pilih lamanya. Harganya sama untuk PPL, CPL, dan IR. ATPL menyusul setelah soalnya ada.'),
    el('p', { class: 'pemberitahuan' }, 'Pembayaran belum dibuka dan angkanya masih contoh. Sekarang semua yang sudah jadi bisa dicoba gratis.'),
    el('section', {}, pilihPaket(),
      el('div', { class: 'aksi' }, tautan('Coba gratis', '#/dasbor', 'tombol utama'), tautan('Lihat isi program', '#/program'))),
    el('section', {}, el('h2', {}, 'Yang gratis dan yang berlangganan'),
      el('table', { class: 'grup tabel-fitur' },
        el('thead', {}, el('tr', {}, ['Fitur', 'Gratis', 'Langganan'].map((x) => el('th', { scope: 'col' }, x)))),
        el('tbody', {}, FITUR.map(([nama, ...ada]) => el('tr', {}, el('th', { scope: 'row' }, nama),
          ada.map((a) => el('td', { class: a === 'Ada' ? '' : 'tidak' }, a === 'Ada' && ikon('benar'), a)))))),
      el('p', {}, 'Pembagian ini berlaku setelah langganan dibuka.')),
    el('section', { class: 'tanya' }, el('h2', {}, 'Tentang pembayaran'),
      el('div', { class: 'tanya-jawab' }, TANYA_HARGA.map(([q, j]) => el('details', {}, el('summary', {}, q, ikon('bawah')), el('p', {}, j)))))));
}

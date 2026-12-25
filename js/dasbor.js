// Ruang belajar: dasbor, materi, simulasi, dan pintu masuknya.
import { acak, el, ikon, persen, tautan, tombol } from './alat.js';
import { MATERI_DASAR, daftarMateri } from './dasar.js';
import { DETIK_PER_SOAL, LISENSI, NILAI_LULUS, PROGRAM, SOAL_UJIAN, namaSubjek, programAda, soalUntuk, subjekUntuk } from './data.js';
import { cincin, lambang } from './gambar.js';
import { mulai, sesiAktif } from './kuis.js';
import * as simpan from './simpan.js';

const halaman = (judul, ...anak) => el('div', { class: 'lebar halaman' }, el('h1', {}, judul), ...anak);
const menit = (n) => Math.round((n * DETIK_PER_SOAL) / 60);
const lulus = (u) => u.benar * 100 >= NILAI_LULUS * u.total;
const tanggal = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

// Siswa pilot belajar di satu program. Tanpa pilihan, anggap PPL.
const lisensiKu = () => (LISENSI.some((l) => l.kode === simpan.program()) ? simpan.program() : 'PPL');
const daftarRingkas = (lisensi) => subjekUntuk(lisensi)
  .map((s) => ({ ...s, ...simpan.ringkas(soalUntuk(lisensi, s.kode)) }))
  .filter((s) => s.total);

// ---------- Masuk ----------

export function halamanMasuk(isi) {
  isi.replaceChildren(el('div', { class: 'lebar halaman masuk' },
    el('h1', {}, 'Masuk ke Penerbang.id'),
    el('p', { class: 'pengantar' }, 'Nanti di sini kamu masuk dengan email setelah berlangganan. Akunnya belum dibuka, jadi sekarang semua orang bisa langsung mencoba.'),
    el('div', { class: 'aksi' }, tautan('Buka ruang belajar', '#/dasbor', 'tombol utama'), tautan('Buka logbook', 'logbook/')),
    el('p', { class: 'kecil' }, 'Progres belajar dan catatan terbangmu disimpan di browser ini saja.')));
}

// ---------- Dasbor ----------

// Pertanyaan pertama setelah masuk, karena calon siswa dan siswa pilot butuh isi yang berbeda.
export function halamanPilih(isi) {
  const pilihan = (p) => {
    const ada = programAda(p.kode);
    const baris = [el('span', { class: 'nama' }, el('strong', {}, p.nama), el('small', {}, p.untuk)), el('span', { class: 'capaian' }, ada ? '' : 'Menyusul'), ada && ikon('kanan')];
    return el('li', {}, ada ? el('a', { class: 'baris', href: `#/mulai/${p.kode}` }, baris) : el('div', { class: 'baris segera' }, baris));
  };
  const [calon, ...siswa] = PROGRAM;
  isi.replaceChildren(el('div', { class: 'lebar halaman pilih-program' },
    el('h1', {}, 'Kamu sedang di tahap mana?'),
    el('p', { class: 'pengantar' }, 'Isi dasbornya menyesuaikan pilihanmu. Bisa diganti kapan saja.'),
    el('section', {}, el('h2', {}, 'Mau daftar sekolah pilot'), el('ul', { class: 'grup' }, pilihan(calon))),
    el('section', {}, el('h2', {}, 'Sudah siswa pilot'), el('ul', { class: 'grup' }, siswa.map(pilihan))),
    el('section', {}, el('h2', {}, 'Sudah jadi pilot'), el('ul', { class: 'grup' }, el('li', {}, el('a', { class: 'baris', href: 'logbook/' },
      el('span', { class: 'nama' }, el('strong', {}, 'Logbook'), el('small', {}, 'Catat jam terbang dan cetak logbook pribadi')), ikon('kanan')))))));
}

function langkahBerikut(daftar, lisensi) {
  const sesi = sesiAktif();
  if (sesi) {
    const terjawab = Object.keys(sesi.jawaban).length;
    return [sesi.judul, `${terjawab} dari ${sesi.ids.length} soal sudah dijawab.`, tautan('Lanjutkan', '#/kuis', 'tombol utama')];
  }
  const lemah = daftar.filter((s) => s.dikerjakan >= 5 && s.benar * 100 < NILAI_LULUS * s.dikerjakan)
    .sort((a, b) => a.benar / a.dikerjakan - b.benar / b.dikerjakan)[0];
  if (lemah) return [`Ulangi ${lemah.nama}`, `Ketepatanmu di sini baru ${persen(lemah.benar, lemah.dikerjakan)}%, di bawah batas lulus ${NILAI_LULUS}%.`, tautan('Latih sekarang', `#/bank/${lisensi}/${lemah.kode}`, 'tombol utama')];
  const baru = daftar.find((s) => s.dikerjakan < s.total) ?? daftar[0];
  return [`${baru.dikerjakan ? 'Lanjutkan' : 'Mulai dari'} ${baru.nama}`, baru.dikerjakan ? `Masih ada ${baru.total - baru.dikerjakan} soal yang belum kamu kerjakan.` : `${baru.isi}.`, tautan('Buka soalnya', `#/bank/${lisensi}/${baru.kode}`, 'tombol utama')];
}

const pintu = (kode, tujuan, nama, kata) => el('a', { class: 'pintu', href: tujuan }, ikon(kode), el('strong', {}, nama), el('span', {}, kata));
const kartuLanjut = (judul, keterangan, aksi) => el('section', { class: 'lanjut' }, el('div', {}, el('h2', {}, judul), el('p', {}, keterangan)), aksi);

function dasborCalon(isi) {
  const semua = Object.entries(MATERI_DASAR);
  const berikut = semua.find(([k]) => !simpan.materiDibuka(k));
  const dibuka = semua.filter(([k]) => simpan.materiDibuka(k)).length;
  isi.replaceChildren(halaman('Persiapan sekolah pilot',
    berikut
      ? kartuLanjut(`${dibuka ? 'Lanjut ke' : 'Mulai dari'} ${berikut[1].nama}`, `${berikut[1].ringkas}. ${dibuka} dari ${semua.length} materi sudah kamu buka.`, tautan('Buka materi', `#/dasar/${berikut[0]}`, 'tombol utama'))
      : kartuLanjut('Semua materi yang ada sudah kamu buka', 'Materi berikutnya sedang ditulis. Sambil menunggu, pahami jalur lisensinya.', tautan('Baca jalur jadi pilot', '#/jalur', 'tombol utama')),
    el('section', {}, el('h2', {}, 'Materi'), daftarMateri()),
    el('section', {}, el('h2', {}, 'Sudah diterima di sekolah pilot?'),
      el('p', { class: 'pengantar' }, 'Ganti ke program PPL untuk mulai berlatih soal ujiannya.'), tautan('Ganti program', '#/pilih'))));
}

export function halamanDasbor(isi) {
  if (!simpan.program()) return halamanPilih(isi);
  if (simpan.program() === 'calon') return dasborCalon(isi);
  const lisensi = lisensiKu();
  const daftar = daftarRingkas(lisensi);
  if (!daftar.length) return halamanPilih(isi);
  const catatan = PROGRAM.find((p) => p.kode === lisensi).catatan;
  const ujian = simpan.daftarUjian()[0];
  const total = simpan.ringkas(soalUntuk(lisensi));

  isi.replaceChildren(halaman(`Program ${lisensi}`,
    catatan && el('p', { class: 'pengantar' }, catatan),
    kartuLanjut(...langkahBerikut(daftar, lisensi)),
    el('nav', { class: 'pintu-pintu', 'aria-label': 'Cara belajar' },
      pintu('buku', '#/materi', 'Materi', 'Pahami konsepnya lewat gambar yang bisa digerakkan.'),
      pintu('daftar', '#/bank', 'Latihan soal', 'Jawab satu per satu, dengan pembahasan langsung.'),
      pintu('jam', '#/simulasi', 'Simulasi ujian', 'Format dan waktu seperti ujian DKPPU.')),
    el('div', { class: 'dasbor-bawah' },
      el('section', {}, el('h2', {}, `Progres ${lisensi}`),
        el('ul', { class: 'grup' }, daftar.map((s) => el('li', {}, el('a', { class: 'baris', href: `#/bank/${lisensi}/${s.kode}` },
          lambang(s.kode), el('span', { class: 'nama' }, s.nama),
          el('span', { class: 'capaian' }, s.dikerjakan ? `${persen(s.benar, s.dikerjakan)}% benar` : 'Belum mulai'),
          cincin(s.dikerjakan, s.total)))))),
      el('section', {}, el('h2', {}, 'Ringkasan'),
        el('dl', { class: 'grup ringkas' },
          el('div', { class: 'baris' }, el('dt', { class: 'nama' }, 'Soal dikerjakan'), el('dd', {}, `${total.dikerjakan} dari ${total.total}`)),
          el('div', { class: 'baris' }, el('dt', { class: 'nama' }, 'Ketepatan terakhir'), el('dd', {}, total.dikerjakan ? `${persen(total.benar, total.dikerjakan)}%` : 'Belum ada')),
          el('div', { class: 'baris' }, el('dt', { class: 'nama' }, 'Soal ditandai'), el('dd', {}, String(simpan.semuaTanda().length))),
          el('div', { class: 'baris' }, el('dt', { class: 'nama' }, 'Simulasi terakhir'), el('dd', {}, ujian ? `${persen(ujian.benar, ujian.total)}%, ${lulus(ujian) ? 'lulus' : 'belum lulus'}` : 'Belum pernah'))),
        tautan('Lihat statistik lengkap', '#/statistik')))));
}

// ---------- Materi ----------

const MATERI = [
  { subjek: 'NA', judul: 'Holding pattern', isi: 'Direct, teardrop, parallel, timing, dan koreksi angin', tujuan: '#/holding' },
];
const RENCANA = [
  ['AL', 'VFR cruising level', 'Putar track-nya, lihat ketinggian yang boleh dipakai'],
  ['AL', 'Altimeter setting', 'Geser posisi pesawat melewati bujur 135° timur'],
  ['FP', 'Weight and balance', 'Pindahkan muatan, lihat titik CG bergeser'],
  ['PF', 'Lift dan stall', 'Ubah angle of attack sampai airfoil-nya stall'],
  ['ME', 'METAR', 'Klik tiap kode untuk melihat artinya'],
];

export function halamanMateri(isi) {
  isi.replaceChildren(halaman('Materi',
    el('p', { class: 'pengantar' }, 'Tiap materi punya bagian yang bisa digerakkan, dan bisa diunduh sebagai PDF untuk dibaca tanpa internet.'),
    el('section', {}, el('h2', {}, 'Bisa dibuka sekarang'),
      el('ul', { class: 'grup daftar-bank' }, MATERI.map((m) => el('li', {}, el('a', { class: 'baris', href: m.tujuan },
        lambang(m.subjek), el('span', { class: 'nama' }, el('strong', {}, m.judul), el('small', {}, m.isi)),
        el('span', { class: 'capaian' }, 'Interaktif dan PDF'), ikon('kanan')))))),
    el('section', {}, el('h2', {}, 'Menyusul'),
      el('ul', { class: 'grup daftar-bank' }, RENCANA.map(([kode, judul, kata]) => el('li', {}, el('div', { class: 'baris segera' },
        lambang(kode), el('span', { class: 'nama' }, el('strong', {}, judul), el('small', {}, kata)),
        el('span', { class: 'capaian' }, namaSubjek(kode)))))))));
}

// ---------- Simulasi ----------

export function halamanSimulasi(isi) {
  const kode = lisensiKu();
  const riwayat = simpan.daftarUjian();
  const daftar = subjekUntuk(kode).map((s) => ({ ...s, soal: soalUntuk(kode, s.kode) })).filter((s) => s.soal.length);
  const mulaiUjian = (s) => mulai({ mode: 'simulasi', judul: `Simulasi ${s.nama}, ${kode}`, ids: acak(s.soal.map((x) => x.id)).slice(0, SOAL_UJIAN) });

  isi.replaceChildren(halaman(`Simulasi ujian ${kode}`,
    el('p', { class: 'pengantar' }, `Ujian DKPPU berisi ${SOAL_UJIAN} soal dalam ${menit(SOAL_UJIAN)} menit per subjek, dengan batas lulus ${NILAI_LULUS}%. Pembahasannya baru terbuka setelah selesai.`),
    el('ul', { class: 'grup daftar-bank' }, daftar.map((s) => {
      const n = Math.min(SOAL_UJIAN, s.soal.length);
      return el('li', {}, el('div', { class: 'baris' }, lambang(s.kode),
        el('span', { class: 'nama' }, el('strong', {}, s.nama), el('small', {}, `${n} soal, ${menit(n)} menit`)),
        tombol('Mulai', () => mulaiUjian(s), '', { 'aria-label': `Mulai simulasi ${s.nama}` })));
    })),
    daftar.some((s) => s.soal.length < SOAL_UJIAN) && el('p', { class: 'kecil', style: 'margin-top:1rem' }, `Subjek yang soalnya belum sampai ${SOAL_UJIAN} memakai jumlah dan waktu yang lebih pendek, dengan waktu per soal yang sama.`),
    riwayat.length > 0 && el('section', {}, el('h2', {}, 'Simulasi terakhir'),
      el('ul', { class: 'grup riwayat' }, riwayat.slice(0, 5).map((u) => el('li', {},
        el('span', { class: `tanda ${lulus(u) ? 'benar' : 'salah'}` }, ikon(lulus(u) ? 'benar' : 'salah')),
        el('span', {}, el('strong', {}, u.judul), el('small', {}, tanggal(u.tanggal))),
        el('span', {}, `${persen(u.benar, u.total)}%`)))))));
}

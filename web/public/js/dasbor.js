// Ruang belajar: dasbor, materi, simulasi, dan pintu masuknya.
import { acak, el, ikon, persen, segmen, tautan, tombol } from './alat.js';
import { DETIK_PER_SOAL, LISENSI, NILAI_LULUS, SOAL_UJIAN, SUBJEK, bank, namaSubjek, soalUntuk, subjekUntuk } from './data.js';
import { cincin, lambang } from './gambar.js';
import { mulai, sesiAktif } from './kuis.js';
import * as simpan from './simpan.js';

const halaman = (judul, ...anak) => el('div', { class: 'lebar halaman' }, el('h1', {}, judul), ...anak);
const menit = (n) => Math.round((n * DETIK_PER_SOAL) / 60);
const lulus = (u) => u.benar * 100 >= NILAI_LULUS * u.total;
const tanggal = (t) => new Date(t).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

const daftarRingkas = () => SUBJEK
  .map((s) => ({ ...s, ...simpan.ringkas(soalUntuk('PPL', s.kode)) }))
  .filter((s) => s.total);

// ---------- Masuk ----------

export function halamanMasuk(isi) {
  isi.replaceChildren(el('div', { class: 'lebar halaman masuk' },
    el('h1', {}, 'Masuk ke ruang belajar'),
    el('p', { class: 'pengantar' }, 'Nanti di sini kamu masuk dengan email setelah berlangganan. Akunnya belum dibuka, jadi sekarang semua orang bisa langsung mencoba.'),
    tautan('Masuk tanpa akun', '#/dasbor', 'tombol utama'),
    el('p', { class: 'kecil' }, 'Progresmu disimpan di browser ini saja.')));
}

// ---------- Dasbor ----------

function langkahBerikut(daftar) {
  const sesi = sesiAktif();
  if (sesi) {
    const terjawab = Object.keys(sesi.jawaban).length;
    return [sesi.judul, `${terjawab} dari ${sesi.ids.length} soal sudah dijawab.`, tautan('Lanjutkan', '#/kuis', 'tombol utama')];
  }
  const lemah = daftar.filter((s) => s.dikerjakan >= 5 && s.benar * 100 < NILAI_LULUS * s.dikerjakan)
    .sort((a, b) => a.benar / a.dikerjakan - b.benar / b.dikerjakan)[0];
  if (lemah) return [`Ulangi ${lemah.nama}`, `Ketepatanmu di sini baru ${persen(lemah.benar, lemah.dikerjakan)}%, di bawah batas lulus ${NILAI_LULUS}%.`, tautan('Latih sekarang', `#/bank/PPL/${lemah.kode}`, 'tombol utama')];
  const baru = daftar.find((s) => s.dikerjakan < s.total) ?? daftar[0];
  return [`${baru.dikerjakan ? 'Lanjutkan' : 'Mulai dari'} ${baru.nama}`, baru.dikerjakan ? `Masih ada ${baru.total - baru.dikerjakan} soal yang belum kamu kerjakan.` : `${baru.isi}.`, tautan('Buka soalnya', `#/bank/PPL/${baru.kode}`, 'tombol utama')];
}

export function halamanDasbor(isi) {
  const daftar = daftarRingkas();
  const [judul, keterangan, aksi] = langkahBerikut(daftar);
  const ujian = simpan.daftarUjian()[0];
  const total = simpan.ringkas([...bank.values()]);
  const pintu = (kode, tujuan, nama, kata) => el('a', { class: 'pintu', href: tujuan }, ikon(kode), el('strong', {}, nama), el('span', {}, kata));

  isi.replaceChildren(halaman('Dasbor',
    el('section', { class: 'lanjut' },
      el('div', {}, el('h2', {}, judul), el('p', {}, keterangan)), aksi),
    el('nav', { class: 'pintu-pintu', 'aria-label': 'Cara belajar' },
      pintu('buku', '#/materi', 'Materi', 'Pahami konsepnya lewat gambar yang bisa digerakkan.'),
      pintu('daftar', '#/bank', 'Latihan soal', 'Jawab satu per satu, dengan pembahasan langsung.'),
      pintu('jam', '#/simulasi', 'Simulasi ujian', 'Format dan waktu seperti ujian DKPPU.'),
      pintu('bidik', '#/tes', 'Tes potensi terbang', 'Koordinasi, orientasi, memori, dan multitasking.')),
    el('div', { class: 'dasbor-bawah' },
      el('section', {}, el('h2', {}, 'Progres PPL'),
        el('ul', { class: 'grup' }, daftar.map((s) => el('li', {}, el('a', { class: 'baris', href: `#/bank/PPL/${s.kode}` },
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

export function halamanSimulasi(isi, [lisensi = 'PPL']) {
  const pilihanLisensi = LISENSI.filter((l) => soalUntuk(l.kode).length);
  const kode = pilihanLisensi.some((l) => l.kode === lisensi) ? lisensi : 'PPL';
  const riwayat = simpan.daftarUjian();
  const daftar = subjekUntuk(kode).map((s) => ({ ...s, soal: soalUntuk(kode, s.kode) })).filter((s) => s.soal.length);
  const mulaiUjian = (s) => mulai({ mode: 'simulasi', judul: `Simulasi ${s.nama}, ${kode}`, ids: acak(s.soal.map((x) => x.id)).slice(0, SOAL_UJIAN) });

  isi.replaceChildren(halaman('Simulasi ujian',
    el('p', { class: 'pengantar' }, `Ujian DKPPU berisi ${SOAL_UJIAN} soal dalam ${menit(SOAL_UJIAN)} menit per subjek, dengan batas lulus ${NILAI_LULUS}%. Pembahasannya baru terbuka setelah selesai.`),
    pilihanLisensi.length > 1 && el('div', { class: 'saring-atas' },
      segmen('lisensi-ujian', 'Lisensi', pilihanLisensi.map((l) => [l.kode, l.kode]), kode, (k) => halamanSimulasi(isi, [k]))),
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

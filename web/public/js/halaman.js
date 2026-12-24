// Semua halaman selain kuis.
import { acak, el, ikon, paragraf, persen, pesanGalat, segmen, tanya, tautan, tombol } from './alat.js';
import {
  DETIK_PER_SOAL, LISENSI, NILAI_LULUS, PROGRAM, SOAL_UJIAN, SUBJEK,
  bank, config, kirimReview, muatReview, namaSubjek, nilai, programAda, soalUntuk, subjekUntuk,
} from './data.js';
import { cincin, entryHolding, lambang } from './gambar.js';
import { mulai } from './kuis.js';
import * as simpan from './simpan.js';

const lebar = (...anak) => el('div', { class: 'lebar' }, ...anak);
const halaman = (judul, ...anak) => el('div', { class: 'lebar halaman' }, el('h1', {}, judul), ...anak);
const demo = () => config.mode === 'demo';
const menitUntuk = (n) => Math.round((n * DETIK_PER_SOAL) / 60);

// ---------- Bank soal ----------

const batang = (bagian, total, label) => el('div', { class: 'batang', role: 'img', 'aria-label': label },
  el('span', { style: `width:${total ? (bagian / total) * 100 : 0}%` }));

function hasilCari(kata) {
  const cocok = [...bank.values()].filter((s) => `${s.id} ${s.pertanyaan} ${s.topik} ${Object.values(s.pilihan).join(' ')}`.toLowerCase().includes(kata));
  if (!cocok.length) return el('p', { class: 'kosong' }, `Tidak ada soal yang memuat "${kata}". Coba kata lain dalam bahasa Inggris, misalnya altimeter.`);
  return el('div', {},
    el('div', { class: 'judul-baris' },
      el('p', { role: 'status' }, `${cocok.length} soal ditemukan`),
      tombol('Latih semua hasil', () => mulai({ mode: 'latihan', judul: `Pencarian: ${kata}`, ids: cocok.map((s) => s.id) }), 'utama')),
    el('ul', { class: 'grup daftar-cari' }, cocok.slice(0, 30).map((s) => el('li', {},
      el('button', { type: 'button', onclick: () => mulai({ mode: 'latihan', judul: `Soal ${s.id}`, ids: [s.id] }) },
        el('small', {}, `${s.id}, ${namaSubjek(s.subjek)}`), el('span', { lang: 'en' }, s.pertanyaan))))),
    cocok.length > 30 && el('p', { class: 'kecil' }, 'Menampilkan 30 soal pertama.'));
}

export function halamanBank(isi, [lisensi = LISENSI.some((l) => l.kode === simpan.program()) ? simpan.program() : 'PPL', subjek]) {
  if (!LISENSI.some((l) => l.kode === lisensi)) return tidakAda(isi);
  if (subjek) return halamanSubjek(isi, lisensi, subjek);

  const daftar = el('ul', { class: 'grup daftar-bank' }, subjekUntuk(lisensi).map((s) => {
    const r = simpan.ringkas(soalUntuk(lisensi, s.kode));
    const isiBaris = [
      lambang(s.kode),
      el('span', { class: 'nama' }, el('strong', {}, s.nama), el('small', {}, s.isi)),
      el('span', { class: 'capaian' }, !r.total ? 'Sedang disiapkan'
        : r.dikerjakan ? `${r.dikerjakan} dari ${r.total}, ${persen(r.benar, r.dikerjakan)}% benar` : `${r.total} soal`),
      r.total > 0 && cincin(r.dikerjakan, r.total),
      r.total > 0 && ikon('kanan')];
    return el('li', {}, r.total ? el('a', { class: 'baris', href: `#/bank/${lisensi}/${s.kode}` }, isiBaris) : el('div', { class: 'baris segera' }, isiBaris));
  }));
  const area = el('div', {}, daftar);

  isi.replaceChildren(halaman(`Latihan soal ${lisensi}`,
    el('p', { class: 'pengantar' }, demo()
      ? 'Pilih subjek, lalu kerjakan sesuai kecepatanmu. Versi demo ini berisi sebagian soal sebagai contoh.'
      : 'Ini bank soal lengkap di laptopmu. Yang online hanya sebagian sebagai contoh.'),
    el('div', { class: 'saring-atas' },
      el('div', { class: 'cari' },
        el('input', {
          id: 'cari', type: 'search', 'aria-label': 'Cari di semua soal', placeholder: 'Cari soal, misalnya altimeter', autocomplete: 'off', enterkeyhint: 'search',
          oninput: (e) => {
            const kata = e.target.value.trim().toLowerCase();
            area.replaceChildren(kata.length < 2 ? daftar : hasilCari(kata));
          },
        }))),
    !soalUntuk(lisensi).length && el('p', { class: 'kosong' }, `Soal ${lisensi} sedang disiapkan. Untuk sekarang, kamu bisa berlatih soal PPL dan CPL.`),
    area));
}

function halamanSubjek(isi, lisensi, kode) {
  const semua = soalUntuk(lisensi, kode);
  if (!semua.length) return tidakAda(isi);
  const topik = [...new Set(semua.map((s) => s.topik))];
  const pilih = { topik: new Set(topik), saring: 'semua', jumlah: 'semua' };
  const SARING = {
    semua: ['Semua soal', () => true],
    baru: ['Belum dikerjakan', (s) => !simpan.riwayat(s.id)],
    salah: ['Terakhir salah', (s) => simpan.riwayat(s.id)?.terakhir === false],
    tanda: ['Yang ditandai', (s) => simpan.ditandai(s.id)],
  };
  const cocok = () => semua.filter((s) => pilih.topik.has(s.topik) && SARING[pilih.saring][1](s));
  const judul = `${namaSubjek(kode)}, ${lisensi}`;

  const info = el('p', { class: 'info-pilihan', role: 'status' });
  const btnLatihan = tombol('Mulai latihan', () => mulai({ mode: 'latihan', judul, ids: ambil() }), 'utama');
  const btnSimulasi = tombol('Mulai simulasi', () => mulai({ mode: 'simulasi', judul: `Simulasi ${judul}`, ids: ambil(true) }));
  const ambil = (acakkan = false) => {
    const c = cocok().map((s) => s.id);
    const n = pilih.jumlah === 'semua' ? c.length : Number(pilih.jumlah);
    return (acakkan || n < c.length ? acak(c) : c).slice(0, n);
  };
  const perbarui = () => {
    const ada = cocok().length;
    const n = pilih.jumlah === 'semua' ? ada : Math.min(ada, Number(pilih.jumlah));
    info.textContent = ada ? `${n} soal siap. Simulasinya ${menitUntuk(n)} menit.` : 'Tidak ada soal yang cocok. Ubah topik atau saringannya.';
    btnLatihan.disabled = btnSimulasi.disabled = !ada;
  };
  const jumlah = ['10', '20', '40'].filter((n) => Number(n) < semua.length);

  isi.replaceChildren(
    el('div', { class: 'lebar halaman atas' },
      el('a', { class: 'balik', href: `#/bank/${lisensi}` }, ikon('kanan'), 'Latihan soal'),
      el('h1', {}, namaSubjek(kode)),
      el('p', { class: 'pengantar' }, `${semua.length} soal untuk ${lisensi}. ${SUBJEK.find((s) => s.kode === kode).isi}.`)),
    el('div', { class: 'lebar atur' },
      el('fieldset', {}, el('legend', {}, 'Topik'),
        el('div', { class: 'grup' }, topik.map((t) => {
          const r = simpan.ringkas(semua.filter((s) => s.topik === t));
          const input = el('input', { type: 'checkbox', onchange: (e) => { pilih.topik[e.target.checked ? 'add' : 'delete'](t); perbarui(); } });
          input.checked = true;
          return el('label', { class: 'baris' }, input, el('span', { class: 'nama' }, t),
            el('span', { class: 'capaian' }, r.dikerjakan ? `${r.dikerjakan} dari ${r.total}` : `${r.total} soal`));
        }))),
      el('div', { class: 'panel' },
        el('fieldset', {}, el('legend', {}, 'Tampilkan'),
          el('div', { class: 'grup' }, Object.entries(SARING).map(([k, [t, uji]]) => {
            const input = el('input', { type: 'radio', name: 'saring', value: k, onchange: () => { pilih.saring = k; perbarui(); } });
            input.checked = k === 'semua';
            return el('label', { class: 'baris' }, input, el('span', { class: 'nama' }, t), el('span', { class: 'capaian' }, String(semua.filter(uji).length)));
          }))),
        jumlah.length > 0 && el('fieldset', {}, el('legend', {}, 'Jumlah soal'),
          segmen('jumlah', 'Jumlah soal', [...jumlah.map((n) => [n, n]), ['semua', 'Semua']], 'semua', (n) => { pilih.jumlah = n; perbarui(); })),
        el('div', { class: 'mulai' },
          info,
          el('div', { class: 'aksi' }, btnLatihan, btnSimulasi),
          el('p', { class: 'kecil' }, 'Latihan menampilkan pembahasan setelah tiap soal. Simulasi memakai batas waktu, dan nilainya muncul di akhir.')))));
  perbarui();
}

// ---------- Statistik ----------

export function halamanStatistik(isi) {
  const semua = [...bank.values()];
  const r = simpan.ringkas(semua);
  const ujian = simpan.daftarUjian();
  if (!simpan.adaProgres() && !simpan.semuaTanda().length) {
    isi.replaceChildren(halaman('Statistik',
      el('p', { class: 'pengantar' }, 'Belum ada yang bisa ditampilkan. Kerjakan beberapa soal dulu, lalu lihat subjek mana yang perlu diulang.'),
      tautan('Buka latihan soal', '#/bank', 'tombol utama')));
    return;
  }
  const baris = SUBJEK.map((s) => ({ ...s, ...simpan.ringkas(semua.filter((x) => x.subjek === s.kode)) })).filter((s) => s.total);
  const terlemah = baris.filter((b) => b.dikerjakan >= 5).sort((a, b) => a.benar / a.dikerjakan - b.benar / b.dikerjakan)[0];
  const salah = semua.filter((s) => simpan.riwayat(s.id)?.terakhir === false).map((s) => s.id);
  const tanda = simpan.semuaTanda().filter((id) => bank.has(id));

  isi.replaceChildren(
    halaman('Statistik',
      el('p', { class: 'pengantar' }, `${r.dikerjakan} dari ${r.total} soal sudah dikerjakan${r.dikerjakan ? `, dan ${persen(r.benar, r.dikerjakan)}% terakhir dijawab benar` : ''}.`),
      el('div', { class: 'aksi' },
        salah.length > 0 && tombol(`Ulangi ${salah.length} soal yang salah`, () => mulai({ mode: 'latihan', judul: 'Ulang: soal yang salah', ids: salah }), 'utama'),
        tanda.length > 0 && tombol(`Latih ${tanda.length} soal bertanda`, () => mulai({ mode: 'latihan', judul: 'Soal bertanda', ids: tanda }))),
      el('section', {}, el('h2', {}, 'Ketepatan per subjek'),
        terlemah && persen(terlemah.benar, terlemah.dikerjakan) < 100 && el('p', {}, `Yang paling perlu diulang: ${terlemah.nama}.`),
        el('table', { class: 'grup tabel-statistik' },
          el('thead', {}, el('tr', {}, ['Subjek', 'Ketepatan', 'Dikerjakan'].map((t, i) => el('th', { scope: 'col', class: i === 2 && 'angka-kanan' }, t)))),
          el('tbody', {}, baris.map((b) => el('tr', {},
            el('th', { scope: 'row' }, b.nama),
            el('td', {}, el('div', { class: 'ketepatan' },
              batang(b.benar, b.dikerjakan, b.dikerjakan ? `${persen(b.benar, b.dikerjakan)}% benar` : 'belum ada data'),
              el('span', {}, b.dikerjakan ? `${persen(b.benar, b.dikerjakan)}%` : 'Belum ada'))),
            el('td', { class: 'angka-kanan' }, `${b.dikerjakan} dari ${b.total}`)))))),
      el('section', {}, el('h2', {}, 'Riwayat simulasi'),
        ujian.length ? el('ul', { class: 'grup riwayat' }, ujian.map((u) => {
          const lulus = u.benar * 100 >= NILAI_LULUS * u.total;
          return el('li', {},
            el('span', { class: `tanda ${lulus ? 'benar' : 'salah'}` }, ikon(lulus ? 'benar' : 'salah')),
            el('span', {}, el('strong', {}, u.judul), el('small', {}, new Date(u.tanggal).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))),
            el('span', {}, `${persen(u.benar, u.total)}%, ${lulus ? 'lulus' : 'belum lulus'}`));
        })) : el('p', {}, 'Belum pernah simulasi. Mulai dari bank soal, lalu pilih subjeknya.')),
      el('section', { class: 'hapus' },
        el('p', { class: 'redup' }, 'Progres hanya tersimpan di browser ini.'),
        tombol('Hapus semua progres', async () => {
          if (!await tanya('Hapus semua progres?', 'Riwayat jawaban, tanda, catatan pribadi, dan hasil simulasi akan hilang permanen.', 'Hapus semua')) return;
          simpan.hapusSemua();
          halamanStatistik(isi);
        }))));
}

// ---------- Program dan harga ----------

export const PAKET = [
  { bulan: 1, harga: 99000, cocok: 'Untuk mengejar satu atau dua subjek' },
  { bulan: 3, harga: 249000, cocok: 'Untuk satu kali persiapan ujian' },
  { bulan: 6, harga: 449000, cocok: 'Untuk belajar bertahap' },
  { bulan: 12, harga: 799000, cocok: 'Untuk satu tahun penuh pendidikan' },
];
export const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;

// Daftar program beserta isinya sekarang. Dipakai di sini dan di halaman depan.
export const daftarProgram = () => el('ul', { class: 'grup daftar-program' }, PROGRAM.map((p) => {
  const ada = programAda(p.kode);
  const jumlah = p.kode === 'calon' ? '' : ada ? `${soalUntuk(p.kode).length} soal ${demo() ? 'contoh' : 'draft'}. ` : '';
  return el('li', { class: 'baris' },
    el('span', { class: 'nama' }, el('strong', {}, p.nama), el('small', {}, p.untuk)),
    el('span', { class: 'isi-program' }, `${p.isi}. ${jumlah}`, p.catatan && el('small', {}, p.catatan)),
    ada ? tautan('Coba gratis', `#/mulai/${p.kode}`) : el('span', { class: 'capaian' }, 'Menyusul'));
}));

export const daftarPaket = () => el('ul', { class: 'paket' }, PAKET.map((p) => el('li', {},
  el('h3', {}, `${p.bulan} bulan`),
  el('p', { class: 'nominal' }, rupiah(p.harga)),
  el('p', { class: 'kecil' }, p.bulan > 1 ? `sekitar ${rupiah(Math.round(p.harga / p.bulan / 1000) * 1000)} per bulan` : 'untuk mencoba sebulan'),
  el('p', {}, p.cocok))));

export function halamanHarga(isi) {
  const FITUR = [
    ['Tes Potensi Terbang dan panduan jalur jadi pilot', 'Ada', 'Ada'],
    ['Contoh soal dengan pembahasan dan rujukan pasal', 'Ada', 'Ada'],
    ['Simulasi dengan batas waktu', 'Ada', 'Ada'],
    ['Bank soal lengkap sesuai programmu', 'Tidak', 'Ada'],
    ['Materi interaktif dan PDF', 'Contoh', 'Ada'],
    ['Progres tersimpan di akun, bisa dibuka di semua perangkat', 'Tidak', 'Menyusul'],
    ['Simulator holding dan intercept', 'Tidak', config.holding ? 'Ada' : 'Menyusul'],
  ];
  isi.replaceChildren(halaman('Program dan harga',
    el('p', { class: 'pengantar' }, 'Tiap program dijual sendiri, jadi kamu hanya membayar yang kamu butuhkan. Pembayaran belum dibuka, dan semua yang sudah jadi bisa dicoba gratis.'),
    el('section', {}, el('h2', {}, 'Pilih programmu'), daftarProgram()),
    el('section', {}, el('h2', {}, 'Harga per program'),
      el('p', { class: 'ukur' }, 'Berlaku untuk PPL, CPL, IR, dan ATPL. Angkanya masih contoh. Dibayar sekali di depan, tanpa perpanjangan otomatis.'),
      daftarPaket(),
      el('p', { class: 'redup' }, 'Persiapan sekolah pilot rencananya cukup dibayar sekali. Harganya belum ditentukan.')),
    el('section', {}, el('h2', {}, 'Yang gratis dan yang berlangganan'),
      el('table', { class: 'grup tabel-fitur' },
        el('thead', {}, el('tr', {}, ['Fitur', 'Gratis', 'Langganan'].map((x) => el('th', { scope: 'col' }, x)))),
        el('tbody', {}, FITUR.map(([nama, ...ada]) => el('tr', {}, el('th', { scope: 'row' }, nama),
          ada.map((a) => el('td', { class: a === 'Ada' ? '' : 'tidak' }, a === 'Ada' && ikon('benar'), a)))))))));
}

// ---------- Holding ----------

export function halamanHolding(isi) {
  isi.replaceChildren(el('div', { class: 'lebar halaman atas' },
    el('a', { class: 'balik', href: '#/materi' }, ikon('kanan'), 'Materi'),
    el('h1', {}, 'Holding pattern'),
    el('p', { class: 'pengantar' }, 'Pilih cara entry-nya, lalu ikuti jalur pesawatnya. Versi PDF-nya memuat ketiga gambar sekaligus.'),
    el('div', { class: 'aksi', style: 'margin-top:1.5rem' },
      config.holding && tautan('Buka simulator', 'holding/index.html', 'tombol utama'),
      el('a', { class: 'tombol', href: 'materi/holding-pattern.pdf', download: 'Penerbang.id - Holding pattern.pdf' }, 'Unduh PDF')),
    entryHolding(),
    el('section', {}, el('h2', {}, 'Timing dan koreksi angin'),
      el('ul', { class: 'poin' },
        el('li', {}, 'Holding standar berbelok ke kanan. Holding non-standar berbelok ke kiri.'),
        el('li', {}, 'Inbound leg ditargetkan 1 menit sampai 14.000 kaki, dan 1½ menit di atasnya. Waktu outbound disesuaikan supaya inbound-nya pas.'),
        el('li', {}, 'Angin dikoreksi di inbound dan outbound, tidak saat berbelok.')),
      el('p', { class: 'rujukan' }, 'Rujukan: Instrument Flying Handbook, FAA-H-8083-15B (2012), Bab 10. Prosedur di chart dan instruksi ATC selalu didahulukan.')),
    el('section', {}, el('h2', {}, 'Latihan soal VOR dan NDB'),
      tautan('Buka soal Navigation', '#/bank/PPL/NA', 'tombol utama'))));
}

// ---------- Review: hanya di laptop pemilik ----------

const STATUS = { draft: 'Draft', in_review: 'Sedang direview', published: 'Disetujui', needs_update: 'Perlu diperbaiki' };

export async function halamanReview(isi) {
  if (!config.review) return tidakAda(isi);
  isi.replaceChildren(halaman('Review soal', el('p', {}, 'Memuat soal…')));
  let semua;
  try { semua = await muatReview(); } catch (e) {
    isi.lastChild.append(el('p', { class: 'galat', role: 'alert' }, pesanGalat(e)));
    return;
  }
  const saring = { subjek: 'AL', status: 'draft' };
  const daftar = el('ol', { class: 'grup daftar-review' });
  const jumlah = el('p', { role: 'status' });
  const setuju = () => semua.filter((s) => s.status === 'published').length;

  const kartu = (s) => {
    const catatan = el('textarea', { rows: 2, id: `c-${s.id}` });
    catatan.value = s.catatanReview;
    const pesan = el('p', { class: 'kecil', role: 'status' });
    const simpanStatus = (status) => async () => {
      if (status === 'needs_update' && !catatan.value.trim()) { pesan.textContent = 'Tulis dulu apa yang perlu diperbaiki.'; catatan.focus(); return; }
      try {
        await kirimReview({ id: s.id, status, catatan: catatan.value });
        Object.assign(s, { status, catatanReview: catatan.value });
        pesan.textContent = `Tersimpan: ${STATUS[status]}.`;
        hitung();
      } catch (e) { pesan.textContent = pesanGalat(e); }
    };
    return el('li', { class: 'review' },
      el('p', { class: 'kecil' }, `${s.id}, ${s.topik}, untuk ${s.lisensi.join(', ')}, ${s.tingkat}`),
      el('h2', { lang: 'en' }, s.pertanyaan),
      el('ul', { lang: 'en' }, Object.entries(s.pilihan).map(([h, t]) => el('li', { class: h === s.kunci ? 'kunci' : '' }, `${h}. ${t}`, h === s.kunci && ikon('benar')))),
      paragraf(s.pembahasan),
      el('p', { class: 'rujukan' }, s.rujukan),
      el('label', { for: `c-${s.id}` }, 'Catatan'), catatan,
      el('div', { class: 'aksi' }, tombol('Setujui', simpanStatus('published'), 'utama'), tombol('Perlu diperbaiki', simpanStatus('needs_update'))),
      pesan);
  };
  const hitung = () => { jumlah.textContent = `${setuju()} dari ${semua.length} soal sudah disetujui.`; };
  const gambar = () => {
    const cocok = semua.filter((s) => s.subjek === saring.subjek && (saring.status === 'semua' || s.status === saring.status));
    daftar.replaceChildren(...(cocok.length ? cocok.map(kartu) : [el('li', { class: 'kosong' }, 'Tidak ada soal dengan status ini.')]));
    hitung();
  };
  const pilihan = (nama, label, opsi) => el('label', {}, label, el('select', { onchange: (e) => { saring[nama] = e.target.value; gambar(); } },
    opsi.map(([v, t]) => el('option', { value: v }, t))));
  isi.replaceChildren(
    halaman('Review soal',
      el('p', { class: 'pengantar' }, 'Halaman ini hanya ada di laptopmu. Soal yang kamu setujui tidak lagi berlabel draft.'), jumlah,
      el('div', { class: 'saring-review' },
        pilihan('subjek', 'Subjek', SUBJEK.map((s) => [s.kode, s.nama])),
        pilihan('status', 'Status', [...Object.entries(STATUS), ['semua', 'Semua status']])),
      daftar));
  gambar();
}

export function tidakAda(isi) {
  isi.replaceChildren(halaman('Halaman ini tidak ada',
    el('p', { class: 'pengantar' }, 'Alamatnya mungkin salah ketik, atau soalnya belum tersedia di versi demo.'),
    tautan('Kembali ke halaman depan', '#/', 'tombol utama')));
}

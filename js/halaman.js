// Semua halaman selain kuis.
import { acak, el, ikon, paragraf, persen, pesanGalat, tanya, tautan, tombol } from './alat.js';
import {
  DETIK_PER_SOAL, LISENSI, NILAI_LULUS, SOAL_UJIAN, SUBJEK,
  bank, config, kirimReview, muatReview, namaSubjek, nilai, soalUntuk, subjekUntuk,
} from './data.js';
import { gambarHolding } from './gambar.js';
import { kartuPilihan, kotakPembahasan, mulai, sesiAktif } from './kuis.js';
import * as simpan from './simpan.js';

const lebar = (...anak) => el('div', { class: 'lebar' }, ...anak);
const halaman = (judul, ...anak) => el('div', { class: 'lebar halaman' }, el('h1', {}, judul), ...anak);
const rambu = (teks) => el('span', { class: 'rambu', 'aria-hidden': 'true' }, teks);
const demo = () => config.mode === 'demo';
const menitUntuk = (n) => Math.round((n * DETIK_PER_SOAL) / 60);

// ---------- Beranda ----------

const BEDA = [
  ['VFR cruising level', 'dibagi empat kuadran magnetic track', 'CASR 91.159', 'Di FAA hanya dua bagian.'],
  ['Altimeter 1013.2 mb', 'dipakai mulai 13.000 kaki di sebelah barat bujur 135° timur, dan mulai 18.000 kaki di sebelah timurnya', 'CASR 91.121', 'Di FAA mulai 18.000 kaki di mana pun.'],
  ['VFR malam', 'dilarang kecuali diizinkan Director', 'CASR 91.152', 'Di FAA boleh, dengan syarat cuaca malam.'],
  ['Kecelakaan', 'dilaporkan tertulis ke KNKT dalam 24 jam', 'CASR 830.6', 'Di Amerika laporannya ke NTSB.'],
];

const TANYA_JAWAB = [
  ['Apakah soalnya sama dengan soal ujian DKPPU?', 'Berbeda. Semua soal ditulis dari nol berdasarkan regulasi dan handbook yang terbuka untuk umum. Soal ujian asli dan soal bocoran tidak dipakai di sini.'],
  ['Siapa yang memeriksa soalnya?', 'Soal disusun dengan bantuan AI, lalu direview instruktur penerbang sebelum dinyatakan terbit. Di versi demo ini soalnya masih draft, dan statusnya tertulis di bawah tiap soal.'],
  ['Kenapa soalnya berbahasa Inggris?', 'Teks CASR 61 dan 91 berbahasa Inggris, jadi istilahnya sama dengan yang kamu baca di regulasi. Pembahasannya berbahasa Indonesia.'],
  ['Progres saya tersimpan di mana?', 'Di browser yang kamu pakai. Belum ada akun, jadi progresnya hilang kalau data browser dihapus.'],
];

function cobaSatuSoal() {
  const soal = bank.get('AL-015') ?? [...bank.values()][0];
  const kotak = el('div', { class: 'coba' });
  let dipilih = null;
  const gambar = (hasil, galat) => kotak.replaceChildren(
    kartuPilihan(soal, {
      dipilih, hasil, nama: 'coba',
      onpilih: async (huruf) => {
        dipilih = huruf;
        try { gambar(await nilai(soal.id, huruf)); } catch (e) { gambar(null, pesanGalat(e)); }
      },
    }),
    hasil ? kotakPembahasan(hasil)
      : el('p', { class: 'tempat-bahasan', role: galat ? 'alert' : undefined }, galat ?? 'Pilih salah satu jawaban. Pembahasan dan pasalnya muncul di sini.'));
  gambar();
  return kotak;
}

const foto = (nama, kecil, besar, ukuran, lain) => el('img', {
  src: `foto/${nama}-${besar}.webp`, srcset: `foto/${nama}-${kecil}.webp ${kecil}w, foto/${nama}-${besar}.webp ${besar}w`, sizes: ukuran, ...lain,
});

export function beranda(isi) {
  const lanjut = sesiAktif();
  isi.replaceChildren(
    el('section', { class: 'depan' },
      lebar(
        el('h1', {}, 'Bank soal ujian teori pilot Indonesia'),
        el('div', {},
          el('p', {}, `${bank.size} soal ${demo() ? 'contoh ' : ''}dari sembilan subjek ujian DKPPU. Kunci jawabannya mengikuti CASR, dan tiap pembahasan menyebut pasal atau halaman sumbernya.`),
          el('div', { class: 'aksi' },
            lanjut ? tautan('Lanjutkan latihan', '#/kuis', 'tombol utama') : tautan('Mulai latihan', '#/bank', 'tombol utama')))),
      foto('final', 1280, 2400, '100vw', { class: 'foto-depan', width: 2400, height: 1262, fetchpriority: 'high', alt: 'Runway terlihat lurus di depan dari kokpit Cessna 172 saat final approach' })),
    el('section', { class: 'bagian' }, lebar(
      el('h2', {}, 'Coba satu soal Air Law'),
      cobaSatuSoal())),
    el('section', { class: 'beda' },
      foto('pujungan', 900, 1500, '(min-width: 60rem) 50vw, 100vw', { width: 1500, height: 1190, loading: 'lazy', alt: 'Pesawat perintis di airstrip Long Pujungan, Kalimantan, dikelilingi warga' }),
      el('div', { class: 'teks' },
        el('h2', {}, 'Empat aturan yang sering tertukar dengan buku FAA'),
        el('dl', {}, BEDA.map(([aturan, isiCasr, pasal, faa]) => el('div', {},
          el('dt', {}, aturan),
          el('dd', {}, `${isiCasr[0].toUpperCase()}${isiCasr.slice(1)} (${pasal}). `, el('span', {}, faa))))))),
    el('section', { class: 'bagian' }, lebar(
      el('h2', {}, 'Sembilan subjek ujian'),
      el('p', { class: 'ukur' }, `Di ujian DKPPU, tiap subjek berisi ${SOAL_UJIAN} soal dalam ${menitUntuk(SOAL_UJIAN)} menit dengan batas lulus ${NILAI_LULUS}%. Mode simulasi memakai waktu per soal yang sama.`),
      el('ul', { class: 'papan' }, subjekUntuk('PPL').map((s) => el('li', {}, el('a', { href: `#/bank/PPL/${s.kode}` },
        rambu(s.kode), el('span', {}, el('strong', {}, s.nama), el('small', {}, `${soalUntuk('PPL', s.kode).length} soal`)))))))),
    el('section', { class: 'pita-kuning' }, lebar(
      el('div', {},
        el('h2', {}, 'Holding pattern dan intercept'),
        el('p', {}, config.holding
          ? 'Latih entry, timing, dan intercept di simulator, dengan instrumen kokpit di samping peta.'
          : 'Simulatornya sedang disiapkan. Materi tentang tiga cara entry, timing, dan koreksi angin sudah bisa dibaca.'),
        tautan(config.holding ? 'Buka simulator' : 'Baca materi holding', '#/holding')),
      gambarHolding())),
    el('section', { class: 'bagian' }, el('div', { class: 'lebar tanya' },
      el('h2', {}, 'Tentang soal di situs ini'),
      el('div', { class: 'tanya-jawab' }, TANYA_JAWAB.map(([t, j]) => el('details', {}, el('summary', {}, t, ikon('bawah')), el('p', {}, j)))))));
}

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
    el('ul', { class: 'daftar-cari' }, cocok.slice(0, 30).map((s) => el('li', {},
      el('button', { type: 'button', onclick: () => mulai({ mode: 'latihan', judul: `Soal ${s.id}`, ids: [s.id] }) },
        el('small', {}, `${s.id}, ${namaSubjek(s.subjek)}`), el('span', { lang: 'en' }, s.pertanyaan))))),
    cocok.length > 30 && el('p', { class: 'kecil' }, 'Menampilkan 30 soal pertama.'));
}

export function halamanBank(isi, [lisensi = 'PPL', subjek]) {
  if (!LISENSI.some((l) => l.kode === lisensi)) return tidakAda(isi);
  if (subjek) return halamanSubjek(isi, lisensi, subjek);

  const daftar = el('ul', { class: 'daftar-bank' }, subjekUntuk(lisensi).map((s) => {
    const milik = soalUntuk(lisensi, s.kode);
    const r = simpan.ringkas(milik);
    const tujuan = `#/bank/${lisensi}/${s.kode}`;
    return el('li', { class: r.total ? '' : 'segera' },
      rambu(s.kode),
      el('div', {}, el('h2', {}, r.total ? el('a', { href: tujuan }, s.nama) : s.nama), el('p', { class: 'kecil' }, s.isi)),
      r.total ? el('div', { class: 'capaian' },
        el('p', { class: 'kecil' }, r.dikerjakan ? `${r.dikerjakan} dari ${r.total}, ${persen(r.benar, r.dikerjakan)}% benar` : `${r.total} soal`),
        r.dikerjakan > 0 && batang(r.dikerjakan, r.total, `${r.dikerjakan} dari ${r.total} soal sudah dikerjakan`))
        : el('p', { class: 'capaian kecil' }, 'Sedang disiapkan'),
      r.total > 0 && el('div', { class: 'aksi' }, tautan('Latihan', tujuan)));
  }));
  const area = el('div', {}, daftar);

  isi.replaceChildren(halaman('Bank soal',
    el('p', { class: 'ukur' }, demo()
      ? 'Versi demo ini berisi sebagian kecil soal sebagai contoh. Semuanya bisa dikerjakan tanpa daftar.'
      : 'Ini bank soal lengkap di laptopmu. Yang online hanya sebagian sebagai contoh.'),
    el('div', { class: 'saring-atas' },
      el('nav', { class: 'tab', 'aria-label': 'Lisensi' }, LISENSI.map((l) => el('a', {
        href: `#/bank/${l.kode}`, 'aria-current': l.kode === lisensi ? 'page' : undefined, title: l.nama,
      }, l.kode))),
      el('div', { class: 'cari' },
        el('label', { for: 'cari' }, 'Cari di semua soal'),
        el('input', {
          id: 'cari', type: 'search', placeholder: 'altimeter, stall, VOR', autocomplete: 'off', enterkeyhint: 'search',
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
  const radio = (nama, nilaiAwal, daftar) => el('div', { class: 'pil-pil' }, daftar.map(([nilaiOpsi, teks]) => {
    const input = el('input', { type: 'radio', name: nama, value: nilaiOpsi, onchange: () => { pilih[nama] = nilaiOpsi; perbarui(); } });
    input.checked = nilaiOpsi === nilaiAwal;
    return el('label', { class: 'pil' }, input, el('span', {}, teks));
  }));
  const jumlah = ['10', '20', '40'].filter((n) => Number(n) < semua.length);

  isi.replaceChildren(
    el('div', { class: 'lebar halaman atas' },
      tautan('Kembali ke bank soal', `#/bank/${lisensi}`, 'balik'),
      el('h1', {}, namaSubjek(kode)),
      el('p', { class: 'ukur' }, `${semua.length} soal untuk ${lisensi}. ${SUBJEK.find((s) => s.kode === kode).isi}.`)),
    el('div', { class: 'lebar atur' },
      el('fieldset', {}, el('legend', {}, 'Topik'),
        el('div', { class: 'topik-topik' }, topik.map((t) => {
          const milik = semua.filter((s) => s.topik === t);
          const r = simpan.ringkas(milik);
          const input = el('input', { type: 'checkbox', onchange: (e) => { pilih.topik[e.target.checked ? 'add' : 'delete'](t); perbarui(); } });
          input.checked = true;
          return el('label', { class: 'topik' }, input, el('span', {}, t),
            el('small', {}, r.dikerjakan ? `${r.dikerjakan} dari ${r.total}` : `${r.total} soal`));
        }))),
      el('div', { class: 'panel' },
        el('fieldset', {}, el('legend', {}, 'Tampilkan'), radio('saring', 'semua', Object.entries(SARING).map(([k, [t]]) => [k, t]))),
        jumlah.length > 0 && el('fieldset', {}, el('legend', {}, 'Jumlah soal'), radio('jumlah', 'semua', [...jumlah.map((n) => [n, n]), ['semua', 'Semua']])),
        info,
        el('div', { class: 'aksi' }, btnLatihan, btnSimulasi),
        el('p', { class: 'kecil' }, `Latihan menampilkan pembahasan setelah tiap soal. Simulasi memakai batas waktu, dan nilainya muncul di akhir.`))));
  perbarui();
}

// ---------- Statistik ----------

export function halamanStatistik(isi) {
  const semua = [...bank.values()];
  const r = simpan.ringkas(semua);
  const ujian = simpan.daftarUjian();
  if (!simpan.adaProgres() && !simpan.semuaTanda().length) {
    isi.replaceChildren(halaman('Statistik',
      el('p', { class: 'ukur' }, 'Belum ada yang bisa ditampilkan. Kerjakan beberapa soal dulu, lalu lihat subjek mana yang perlu diulang.'),
      tautan('Buka bank soal', '#/bank', 'tombol utama')));
    return;
  }
  const baris = SUBJEK.map((s) => ({ ...s, ...simpan.ringkas(semua.filter((x) => x.subjek === s.kode)) })).filter((s) => s.total);
  const terlemah = baris.filter((b) => b.dikerjakan >= 5).sort((a, b) => a.benar / a.dikerjakan - b.benar / b.dikerjakan)[0];
  const salah = semua.filter((s) => simpan.riwayat(s.id)?.terakhir === false).map((s) => s.id);
  const tanda = simpan.semuaTanda().filter((id) => bank.has(id));

  isi.replaceChildren(
    halaman('Statistik',
      el('p', { class: 'ukur' }, `${r.dikerjakan} dari ${r.total} soal sudah dikerjakan${r.dikerjakan ? `, dan ${persen(r.benar, r.dikerjakan)}% terakhir dijawab benar` : ''}.`),
      el('div', { class: 'aksi' },
        salah.length > 0 && tombol(`Ulangi ${salah.length} soal yang salah`, () => mulai({ mode: 'latihan', judul: 'Ulang: soal yang salah', ids: salah }), 'utama'),
        tanda.length > 0 && tombol(`Latih ${tanda.length} soal bertanda`, () => mulai({ mode: 'latihan', judul: 'Soal bertanda', ids: tanda }))),
      el('section', {}, el('h2', {}, 'Ketepatan per subjek'),
        terlemah && persen(terlemah.benar, terlemah.dikerjakan) < 100 && el('p', {}, `Yang paling perlu diulang: ${terlemah.nama}.`),
        el('table', { class: 'tabel-statistik' },
          el('thead', {}, el('tr', {}, ['Subjek', 'Ketepatan', 'Dikerjakan'].map((t, i) => el('th', { scope: 'col', class: i === 2 && 'angka-kanan' }, t)))),
          el('tbody', {}, baris.map((b) => el('tr', {},
            el('th', { scope: 'row' }, b.nama),
            el('td', {}, el('div', { class: 'ketepatan' },
              batang(b.benar, b.dikerjakan, b.dikerjakan ? `${persen(b.benar, b.dikerjakan)}% benar` : 'belum ada data'),
              el('span', {}, b.dikerjakan ? `${persen(b.benar, b.dikerjakan)}%` : 'Belum ada'))),
            el('td', { class: 'angka-kanan' }, `${b.dikerjakan} dari ${b.total}`)))))),
      el('section', {}, el('h2', {}, 'Riwayat simulasi'),
        ujian.length ? el('ul', { class: 'riwayat' }, ujian.map((u) => {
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

// ---------- Harga ----------

const PAKET = [
  { bulan: 1, harga: 99000, cocok: 'Untuk mengejar satu atau dua subjek' },
  { bulan: 3, harga: 249000, cocok: 'Untuk persiapan PPL' },
  { bulan: 6, harga: 449000, cocok: 'Untuk PPL lalu lanjut CPL' },
  { bulan: 12, harga: 799000, cocok: 'Untuk satu tahun penuh pendidikan' },
];
const rupiah = (n) => `Rp${n.toLocaleString('id-ID')}`;

export function halamanHarga(isi) {
  const FITUR = [
    ['Contoh soal di 9 subjek', true, true],
    ['Pembahasan dan rujukan pasal', true, true],
    ['Simulasi dengan batas waktu', true, true],
    ['Tandai soal dan catatan pribadi', true, true],
    ['Bank soal lengkap PPL, CPL, IR, dan ATPL', false, true],
    ['Progres tersimpan di akun, bisa dibuka di semua perangkat', false, true],
    ['Simulator holding dan intercept', false, true],
  ];
  isi.replaceChildren(halaman('Harga',
    el('p', { class: 'ukur' }, 'Selama demo, semua yang ada di situs ini gratis. Harga di bawah masih contoh dan pembayaran belum dibuka.'),
    el('section', {},
      el('h2', {}, 'Langganan bank soal lengkap'),
      el('table', { class: 'tabel-harga' },
        el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Lama'), el('th', { scope: 'col', class: 'angka-kanan' }, 'Harga'))),
        el('tbody', {}, PAKET.map((p) => el('tr', {},
          el('th', { scope: 'row' }, `${p.bulan} bulan`, el('small', {}, p.cocok)),
          el('td', { class: 'angka-kanan' }, rupiah(p.harga), p.bulan > 1 && el('small', {}, `sekitar ${rupiah(Math.round(p.harga / p.bulan / 1000) * 1000)} per bulan`)))))),
      el('p', { class: 'ukur' }, 'Rencananya dibayar sekali di depan dan tidak diperpanjang otomatis.')),
    el('section', {},
      el('h2', {}, 'Yang gratis dan yang berlangganan'),
      el('table', { class: 'tabel-fitur' },
        el('thead', {}, el('tr', {}, ['Fitur', 'Gratis', 'Langganan'].map((t) => el('th', { scope: 'col' }, t)))),
        el('tbody', {}, FITUR.map(([nama, ...ada]) => el('tr', {}, el('th', { scope: 'row' }, nama),
          ada.map((a) => el('td', { class: a ? '' : 'tidak' }, a && ikon('benar'), a ? 'Ada' : 'Tidak'))))))),
    tautan('Coba soal gratis', '#/bank', 'tombol utama')));
}

// ---------- Holding ----------

export function halamanHolding(isi) {
  isi.replaceChildren(halaman('Holding pattern',
    el('p', { class: 'ukur' }, config.holding
      ? 'Buka simulatornya, atau baca dulu dasar-dasarnya di bawah.'
      : 'Simulator holding dan intercept sedang disiapkan. Ini dasar yang perlu dikuasai sebelum memakainya.'),
    config.holding && tautan('Buka simulator', 'holding/index.html', 'tombol utama'),
    el('div', { class: 'dua' },
      gambarHolding(),
      el('div', {},
        el('dl', { class: 'entry' },
          el('div', {}, el('dt', {}, 'Direct'), el('dd', {}, 'Terbang langsung ke fix, lalu belok kanan ke outbound.')),
          el('div', {}, el('dt', {}, 'Teardrop'), el('dd', {}, 'Lewati fix, belok ke heading 30° dari outbound ke arah sisi holding selama 1 menit, lalu belok kanan untuk intercept inbound.')),
          el('div', {}, el('dt', {}, 'Parallel'), el('dd', {}, 'Lewati fix, terbang sejajar inbound course ke arah outbound selama 1 menit, lalu belok ke arah sisi holding lebih dari 180° untuk kembali ke fix atau intercept inbound.'))),
        el('p', { class: 'kecil', style: 'margin-top:1rem' }, 'Gambarnya holding standar dengan inbound course 360°. Nama entry ditulis di arah datangnya pesawat ke fix. Garis miringnya bersudut 70° terhadap inbound course.'))),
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
  const daftar = el('ol', { class: 'daftar-review' });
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
      el('p', { class: 'ukur' }, 'Halaman ini hanya ada di laptopmu. Soal yang kamu setujui tidak lagi berlabel draft.'), jumlah,
      el('div', { class: 'saring-review' },
        pilihan('subjek', 'Subjek', SUBJEK.map((s) => [s.kode, s.nama])),
        pilihan('status', 'Status', [...Object.entries(STATUS), ['semua', 'Semua status']])),
      daftar));
  gambar();
}

export function tidakAda(isi) {
  isi.replaceChildren(halaman('Halaman ini tidak ada',
    el('p', { class: 'ukur' }, 'Alamatnya mungkin salah ketik, atau soalnya belum tersedia di versi demo.'),
    tautan('Kembali ke beranda', '#/', 'tombol utama')));
}

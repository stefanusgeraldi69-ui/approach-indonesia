// Rekap jam per periode, serta unduhan PDF dan CSV.
import { el, segmen, tombol } from '../js/alat.js';
import { unduh } from './atur.js';
import { data, simpanAtur } from './gudang.js';
import { KOLOM, NAMA_KOLOM, dalamPeriode, halamanBuku, isWaktu, jam, jumlahkan, keCsv, kolomDari } from './hitung.js';

const bulanIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
const pilihan = { jenis: 'bulan', bulan: bulanIni(), dari: `${bulanIni()}-01`, sampai: `${bulanIni()}-31` };
export const namaBulan = (ym) => new Date(`${ym}-01T00:00`).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

const skrip = {};
const muatJsPdf = () => (skrip.pdf ??= new Promise((ya, tidak) => {
  const s = el('script', { src: 'vendor/jspdf.umd.min.js', onload: () => ya(window.jspdf.jsPDF), onerror: () => { skrip.pdf = null; s.remove(); tidak(new Error('Pembuat PDF gagal dimuat. Coba lagi.')); } });
  document.head.append(s);
}));

export function halamanRekap(isi) {
  const hasil = el('div', { class: 'meja-rekap' });
  const tanggal = el('div', { class: 'atur-periode' });
  const kotak = (tipe, k, label) => el('label', { class: 'isian' }, el('span', {}, label), el('input', { type: tipe, value: pilihan[k], onchange: (e) => { if (e.target.value) { pilihan[k] = e.target.value; gambar(); } } }));
  const gambarTanggal = () => tanggal.replaceChildren(...(pilihan.jenis === 'bulan' ? [kotak('month', 'bulan', 'Bulan')] : pilihan.jenis === 'rentang' ? [kotak('date', 'dari', 'Dari'), kotak('date', 'sampai', 'Sampai')] : []));

  function gambar() {
    const periode = pilihan.jenis === 'bulan' ? { dari: `${pilihan.bulan}-01`, sampai: `${pilihan.bulan}-31` } : pilihan.jenis === 'rentang' ? { dari: pilihan.dari, sampai: pilihan.sampai } : {};
    if (periode.dari > periode.sampai) { hasil.replaceChildren(el('p', { class: 'kosong' }, 'Tanggal "Dari" harus sebelum "Sampai".')); return; }
    const akhiran = pilihan.jenis === 'bulan' ? pilihan.bulan : pilihan.jenis === 'rentang' ? `${pilihan.dari}_${pilihan.sampai}` : 'semua';
    const judul = pilihan.jenis === 'bulan' ? namaBulan(pilihan.bulan) : pilihan.jenis === 'rentang' ? 'Rentang ini' : 'Semua penerbangan';
    const daftar = data.catatan.filter((c) => dalamPeriode(c, periode));
    const jumlah = jumlahkan(daftar.map(kolomDari));
    const buku = halamanBuku(data.catatan, data.atur.awal, periode);
    const sampaiSini = buku.at(-1).sampaiSini;
    const isiKolom = (k, v) => (isWaktu(k) ? jam(v[k]) : v[k].toLocaleString('id-ID'));

    const perTipe = new Map();
    for (const c of daftar) { const t = perTipe.get(c.aircraftType) ?? { terbang: 0, sim: 0, kali: 0 }; t[c.kind === 'sim' ? 'sim' : 'terbang'] += c.durationMin; t.kali++; perTipe.set(c.aircraftType, t); }

    const status = el('p', { class: 'kabar', role: 'status' });
    const pdf = async (pakai) => {
      status.className = 'kabar'; status.textContent = 'Menyiapkan PDF…';
      try {
        const [JsPDF, { buatPdf }] = await Promise.all([muatJsPdf(), import('./pdf.js')]);
        pakai(buatPdf(halamanBuku(data.catatan, data.atur.awal, periode, data.atur.format), data.atur.format, JsPDF).output('blob'));
        status.textContent = `PDF ${buku.length} halaman sudah jadi.`;
      } catch (e) { status.className = 'kabar galat'; status.textContent = e.message; }
    };
    const lihat = () => {
      // Tab dibuka lebih dulu, karena browser memblokir tab yang dibuka setelah menunggu.
      const tab = window.open('', '_blank');
      pdf((blob) => { const url = URL.createObjectURL(blob); if (tab) tab.location = url; else location.assign(url); });
    };
    hasil.replaceChildren(
      el('section', {}, el('h2', {}, judul),
        el('table', { class: 'tabel-rekap' },
          el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, `${daftar.length} catatan`), el('th', { scope: 'col', class: 'angka-kanan' }, 'Periode ini'), el('th', { scope: 'col', class: 'angka-kanan' }, 'Total to Date'))),
          el('tbody', {}, ['totalDuration', ...KOLOM.filter((k) => k !== 'totalDuration' && isWaktu(k)), ...KOLOM.filter((k) => !isWaktu(k))].filter((k) => sampaiSini[k] || k === 'totalDuration')
            .map((k) => el('tr', { class: k === 'totalDuration' && 'utama' }, el('th', { scope: 'row' }, NAMA_KOLOM[k]), el('td', { class: 'angka-kanan' }, isiKolom(k, jumlah)), el('td', { class: 'angka-kanan' }, isiKolom(k, sampaiSini))))))),
      el('div', { class: 'samping' },
        el('section', { class: 'kartu-pdf' }, el('h2', {}, 'PDF logbook'),
          el('p', { class: 'redup' }, `Format buku, 16 baris per halaman. Periode ini jadi ${buku.length} halaman.`),
          segmen('format', 'Cara menulis jam', [['jam', 'Jam:menit, 1:30'], ['desimal', 'Desimal, 1.5']], data.atur.format, (f) => simpanAtur({ format: f })),
          el('div', { class: 'aksi' }, tombol('Unduh PDF', () => pdf((blob) => unduh(blob, `Logbook-${akhiran}.pdf`)), 'utama'), tombol('Lihat dulu', lihat), tombol('Unduh CSV', () => unduh(keCsv(daftar), `Logbook-${akhiran}.csv`, 'text/csv'))),
          status,
          el('p', { class: 'kecil' }, 'Sebelum dipakai ke DKPPU, cetakannya perlu dicap dan ditandatangani sekolah atau perusahaan tempatmu terbang.')),
        perTipe.size > 0 && el('section', {}, el('h2', {}, 'Per tipe pesawat'),
          el('ul', { class: 'grup' }, [...perTipe].sort((a, b) => b[1].terbang - a[1].terbang).map(([tipe, t]) => el('li', { class: 'baris' }, el('span', { class: 'nama' }, el('strong', {}, tipe), el('small', {}, `${t.kali} catatan${t.sim ? `, simulator ${jam(t.sim)}` : ''}`)), el('span', { class: 'angka-besar' }, jam(t.terbang))))))));
  }
  isi.replaceChildren(el('div', { class: 'lebar halaman' },
    el('h1', {}, 'Rekap dan PDF'),
    el('div', { class: 'pilih-periode' }, segmen('periode', 'Periode', [['bulan', 'Per bulan'], ['rentang', 'Rentang'], ['semua', 'Semua']], pilihan.jenis, (k) => { pilihan.jenis = k; gambarTanggal(); gambar(); }), tanggal),
    hasil));
  gambarTanggal();
  gambar();
}

// PDF logbook pribadi. Susunan kolomnya dari aplikasi Logbook Pilot milik pemilik, sama seperti buku: A4 mendatar, 16 baris per halaman.
import { BARIS_PER_HALAMAN, belah, remark } from './hitung.js';

const W = 'waktu';
const H = 'hitung';
const KOLOM = [
  { id: 'date', label: ['Date'], w: 9 },
  { id: 'aircraftType', label: ['Aircraft', 'Type'], w: 13 },
  { id: 'reg', label: ['Ident.', 'Reg. No.'], w: 12 },
  { id: 'from', label: ['From'], w: 9.5, grup: 'dep' },
  { id: 'depTime', label: ['Time'], w: 7.5, grup: 'dep' },
  { id: 'to', label: ['To'], w: 9.5, grup: 'dep' },
  { id: 'arrTime', label: ['Time'], w: 7.5, grup: 'dep' },
  { id: 'milesFlown', label: ['Miles', 'Flown'], w: 6.5 },
  { id: 'flightNo', label: ['Flight', 'No.'], w: 7.5 },
  { id: 'toDay', label: ['TO', 'Day'], w: 6.5, jenis: H, grup: 'num' },
  { id: 'toNight', label: ['TO', 'Night'], w: 6.5, jenis: H, grup: 'num' },
  { id: 'ldgDay', label: ['LDG', 'Day'], w: 6.5, jenis: H, grup: 'num' },
  { id: 'ldgNight', label: ['LDG', 'Night'], w: 6.5, jenis: H, grup: 'num' },
  { id: 'instrAppr', label: ['No.', 'Instr.', 'Appr.'], w: 7, jenis: H, grup: 'num' },
  { id: 'se', label: ['SE'], w: 9.5, jenis: W, grup: 'cat' },
  { id: 'me', label: ['ME'], w: 9.5, jenis: W, grup: 'cat' },
  { id: 'pic', label: ['PIC'], w: 9.5, jenis: W, grup: 'fn' },
  { id: 'copilot', label: ['Co-Pilot'], w: 9.5, jenis: W, grup: 'fn' },
  { id: 'dual', label: ['Dual', 'Received'], w: 9.5, jenis: W, grup: 'fn' },
  { id: 'instructor', label: ['Instr./', 'Exam./', 'Ck. Pilot'], w: 9.5, jenis: W, grup: 'fn' },
  { id: 'xc', label: ['Cross-', 'Country'], w: 9.5, jenis: W, grup: 'op' },
  { id: 'night', label: ['Night'], w: 9.5, jenis: W, grup: 'op' },
  { id: 'actual', label: ['Actual', 'Instr.'], w: 9.5, jenis: W, grup: 'op' },
  { id: 'hood', label: ['Instr.', '(Hood)'], w: 9.5, jenis: W, grup: 'op' },
  { id: 'synthetic', label: ['Time of', 'Session'], w: 9.5, jenis: W, grup: 'syn' },
  { id: 'instructionType', label: ['Type of', 'Instruc-', 'tion'], w: 11, grup: 'syn' },
  { id: 'device', label: ['Type and', 'Device No.'], w: 16, grup: 'syn' },
  { id: 'totalDuration', label: ['Total', 'Duration', 'of Flight'], w: 9.5, jenis: W },
  { id: 'remarks', label: ['Remarks, Procedures,', 'Maneuvers, Endorse-', 'ments, PIC Name'], w: 29, rata: 'left' },
];
const GRUP = {
  dep: 'Departure & Arrival', num: 'Number of', cat: ['Aircraft Category', 'and Class'], fn: 'Pilot Function', op: 'Operational Conditions', syn: 'Synthetic Flight',
};
const KIRI = 6;
const ATAS = 14;
const T_GRUP = 6;
const T_LABEL = 10;
const T_BARIS = 7.6;
const T_JUMLAH = 5.6;

function muatkan(doc, teks, lebar) {
  let t = String(teks ?? '');
  if (doc.getTextWidth(t) <= lebar) return t;
  while (t.length > 1 && doc.getTextWidth(`${t}…`) > lebar) t = t.slice(0, -1);
  return `${t}…`;
}
function tulis(doc, teks, x, y, w, h, rata = 'center', pinggir = 0.8) {
  const baris = Array.isArray(teks) ? teks : [String(teks ?? '').replace(/\s*[\r\n]+\s*/g, ' ')];
  const tinggi = doc.getFontSize() * 0.3528 * 1.15;
  let ty = y + (h - tinggi * baris.length) / 2 + tinggi * 0.8;
  for (const b of baris) {
    const s = muatkan(doc, b, w - pinggir * 2);
    if (s) {
      if (rata === 'left') doc.text(s, x + pinggir, ty);
      else if (rata === 'right') doc.text(s, x + w - pinggir, ty, { align: 'right' });
      else doc.text(s, x + w / 2, ty, { align: 'center' });
    }
    ty += tinggi;
  }
}
// Angka tidak pernah dipotong: hurufnya yang dikecilkan sampai muat.
function angka(doc, teks, x, y, w, h, rata = 'center', pinggir = 0.4) {
  const s = String(teks ?? '');
  if (!s) return;
  const semula = doc.getFontSize();
  let ukuran = semula;
  while (ukuran > 3.5 && doc.getTextWidth(s) > w - pinggir * 2) { ukuran -= 0.25; doc.setFontSize(ukuran); }
  tulis(doc, s, x, y, w, h, rata, Math.min(pinggir, Math.max(0, (w - doc.getTextWidth(s)) / 2)));
  doc.setFontSize(semula);
}
function selWaktu(doc, nilai, x, y, w, h, format, kosongkanNol) {
  const tengah = x + w * (format === 'desimal' ? 0.68 : 0.62);
  doc.rect(x, y, w, h);
  doc.line(tengah, y, tengah, y + h);
  const [a, b] = belah(nilai, format, kosongkanNol);
  angka(doc, a, x, y, tengah - x, h, 'right', 0.5);
  angka(doc, b, tengah, y, x + w - tengah, h, 'center', 0.2);
}

function kepala(doc, judul) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(judul, KIRI, 10);
  doc.setFontSize(5.5);
  let x = KIRI;
  let i = 0;
  while (i < KOLOM.length) {
    const c = KOLOM[i];
    if (!c.grup) {
      doc.rect(x, ATAS, c.w, T_GRUP + T_LABEL);
      tulis(doc, c.label, x, ATAS, c.w, T_GRUP + T_LABEL, 'center', 0.3);
      x += c.w;
      i++;
      continue;
    }
    const anggota = KOLOM.filter((k) => k.grup === c.grup);
    const lebar = anggota.reduce((t, k) => t + k.w, 0);
    doc.rect(x, ATAS, lebar, T_GRUP);
    tulis(doc, GRUP[c.grup], x, ATAS, lebar, T_GRUP);
    for (const k of anggota) {
      doc.rect(x, ATAS + T_GRUP, k.w, T_LABEL);
      tulis(doc, k.label, x, ATAS + T_GRUP, k.w, T_LABEL, 'center', 0.3);
      x += k.w;
    }
    i += anggota.length;
  }
}

function barisJumlah(doc, label, nilai, y, format) {
  const lebarLabel = KOLOM.slice(0, 9).reduce((t, c) => t + c.w, 0);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7);
  tulis(doc, label, KIRI, y, lebarLabel, T_JUMLAH, 'right', 1.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.5);
  let x = KIRI + lebarLabel;
  for (const c of KOLOM.slice(9)) {
    if (c.jenis === W) selWaktu(doc, nilai[c.id], x, y, c.w, T_JUMLAH, format, false);
    else if (c.jenis === H) { doc.rect(x, y, c.w, T_JUMLAH); angka(doc, String(nilai[c.id] || 0), x, y, c.w, T_JUMLAH); }
    else if (c.id !== 'remarks') doc.rect(x, y, c.w, T_JUMLAH);
    x += c.w;
  }
}

function isiSel(c, id) {
  const sim = c.kind === 'sim';
  if (id === 'date') return `${c.date.slice(8, 10)}/${c.date.slice(5, 7)}`;
  if (id === 'reg') return sim ? '' : c.reg;
  if (id === 'device' || id === 'instructionType') return sim ? c[id] : '';
  return id === 'remarks' ? remark(c) : c[id] ?? '';
}

function gambarHalaman(doc, halaman, format, judul) {
  kepala(doc, judul);
  doc.setFont('helvetica', 'normal');
  let y = ATAS + T_GRUP + T_LABEL;
  for (let r = 0; r < BARIS_PER_HALAMAN; r++) {
    const baris = halaman.baris[r];
    let x = KIRI;
    doc.setFontSize(6);
    for (const c of KOLOM) {
      if (c.jenis === W) selWaktu(doc, baris ? baris.kolom[c.id] : 0, x, y, c.w, T_BARIS, format, true);
      else {
        doc.rect(x, y, c.w, T_BARIS);
        if (baris && c.jenis === H) angka(doc, baris.kolom[c.id] ? String(baris.kolom[c.id]) : '', x, y, c.w, T_BARIS);
        else if (baris && c.id === 'remarks') {
          const potong = doc.splitTextToSize(isiSel(baris.catatan, c.id).replace(/\s*[\r\n]+\s*/g, ' '), c.w - 1);
          tulis(doc, potong.length > 2 ? [potong[0], potong.slice(1).join(' ')] : potong, x, y, c.w, T_BARIS, 'left', 0.5);
        } else if (baris) tulis(doc, isiSel(baris.catatan, c.id), x, y, c.w, T_BARIS, c.rata, 0.5);
      }
      x += c.w;
    }
    y += T_BARIS;
  }
  barisJumlah(doc, 'Page Total', halaman.jumlahHalaman, y, format);
  barisJumlah(doc, 'Amount Forward', halaman.bawaan, y + T_JUMLAH, format);
  barisJumlah(doc, 'Total to Date', halaman.sampaiSini, y + T_JUMLAH * 2, format);
  const bawah = y + T_JUMLAH * 3;
  doc.setFontSize(7);
  doc.setFont('helvetica', 'italic');
  doc.text('I certify that the statements made by me on this form are true.', KIRI + 285, bawah + 5, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text("Pilot's Signature ______________________", KIRI + 285, bawah + 13, { align: 'right' });
}

// `halaman` dari halamanBuku(). JsPDF adalah window.jspdf.jsPDF.
export function buatPdf(halaman, format, JsPDF) {
  const doc = new JsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  doc.setLineWidth(0.15);
  halaman.forEach((h, i) => {
    if (i) doc.addPage();
    // Kolom tanggal hanya DD/MM seperti di buku, jadi tahunnya di judul halaman.
    const tahun = [...new Set(h.baris.map((b) => b.catatan.date.slice(0, 4)))].join(', ');
    gambarHalaman(doc, h, format, `PILOT LOGBOOK${tahun ? `  ·  Year ${tahun}` : ''}  ·  page ${i + 1} of ${halaman.length}`);
  });
  return doc;
}

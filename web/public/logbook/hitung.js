// Hitungan logbook. Semua durasi disimpan sebagai menit bulat. Tidak menyentuh halaman, jadi bisa diuji di Node.

// ---------- Waktu ----------
const dua = (n) => String(n).padStart(2, '0');

// "1:30", "1.5", "1,5", atau "2" menjadi menit. Kosong atau tidak terbaca menjadi null.
export function bacaDurasi(teks) {
  const s = String(teks ?? '').trim();
  const jm = s.match(/^(\d+):(\d{1,2})$/);
  if (jm) return Number(jm[2]) > 59 ? null : Number(jm[1]) * 60 + Number(jm[2]);
  const angka = s.replace(',', '.');
  return /^(\d+(\.\d+)?|\.\d+)$/.test(angka) ? Math.round(Number(angka) * 60) : null;
}
// "830", "0830", "8:30" menjadi "08:30". Kosong menjadi "", tidak terbaca menjadi null.
export function bacaJam(teks) {
  const s = String(teks ?? '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{1,2})[:.]?(\d{2})$/);
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${dua(m[1])}:${m[2]}` : null;
}
// Selisih dua jam UTC. Lewat tengah malam dianggap hari berikutnya.
export function selisih(mulai, selesai) {
  const [a, b] = [mulai, selesai].map((t) => (/^\d{2}:\d{2}$/.test(t ?? '') ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : null));
  return a === null || b === null ? null : (b - a + 1440) % 1440;
}
export const jam = (menit) => {
  const m = Math.max(0, Math.round(menit || 0));
  return `${Math.floor(m / 60).toLocaleString('id-ID')}:${dua(m % 60)}`;
};
// Persepuluh jam, dibulatkan per baris seperti di buku: 6 menit = 0,1 jam.
const persepuluh = (menit) => Math.floor((menit || 0) / 6 + 0.5);

// ---------- Kolom logbook ----------
export const KOLOM_HITUNG = ['toDay', 'toNight', 'ldgDay', 'ldgNight', 'instrAppr'];
export const KOLOM_WAKTU = ['se', 'me', 'pic', 'copilot', 'dual', 'instructor', 'xc', 'night', 'actual', 'hood', 'synthetic', 'totalDuration'];
export const KOLOM = [...KOLOM_HITUNG, ...KOLOM_WAKTU];
export const NAMA_KOLOM = {
  toDay: 'Takeoff siang', toNight: 'Takeoff malam', ldgDay: 'Landing siang', ldgNight: 'Landing malam', instrAppr: 'Instrument approach',
  se: 'Single engine', me: 'Multi engine', pic: 'PIC', copilot: 'Co-pilot', dual: 'Dual received', instructor: 'Instructor',
  xc: 'Cross-country', night: 'Night', actual: 'Actual instrument', hood: 'Instrument (hood)', synthetic: 'Simulator', totalDuration: 'Total flight time',
};
export const isWaktu = (k) => KOLOM_WAKTU.includes(k);

export const PERAN = { dual: 'Dual', solo: 'Solo', pic: 'PIC', picus: 'PICUS', copilot: 'Co-pilot', instructor: 'Instructor' };
// Kolom yang mendapat jam dari tiap peran. Solo ditulis di PIC, PICUS di Co-pilot.
// Instruktur boleh mencatat jam mengajarnya sebagai PIC juga: CASR 61.51(c)(2)(iii).
const KOLOM_PERAN = { dual: ['dual'], solo: ['pic'], pic: ['pic'], picus: ['copilot'], copilot: ['copilot'], instructor: ['instructor', 'pic'] };

const n = (v) => (Number.isFinite(v) ? v : 0);
const kosong = () => Object.fromEntries(KOLOM.map((k) => [k, 0]));

export function kolomDari(c) {
  const k = kosong();
  const sim = c.kind === 'sim';
  const d = n(c.durationMin);
  for (const x of KOLOM_HITUNG) k[x] = n(c[x]);
  k[c.engine === 'ME' ? 'me' : 'se'] = d;
  for (const x of KOLOM_PERAN[c.role] ?? []) if (!(sim && x === 'pic')) k[x] = d;
  k.xc = n(c.xcMin);
  k.night = n(c.nightMin);
  k.actual = n(c.actualMin);
  k.hood = n(c.hoodMin);
  k[sim ? 'synthetic' : 'totalDuration'] = d;
  return k;
}

const keFormat = (k, format) => (format === 'desimal' ? Object.fromEntries(KOLOM.map((x) => [x, isWaktu(x) ? persepuluh(k[x]) : k[x]])) : k);
export const jumlahkan = (daftar) => daftar.reduce((t, k) => { for (const x of KOLOM) t[x] += n(k[x]); return t; }, kosong());
export const saldoAwal = (awal, format) => keFormat({ ...kosong(), ...Object.fromEntries(KOLOM.map((x) => [x, n(awal?.[x])])) }, format);
export const total = (catatan, awal) => jumlahkan([saldoAwal(awal), ...catatan.map(kolomDari)]);

// ---------- Urutan, periode, dan halaman buku ----------
// Yang jamnya kosong ditaruh paling akhir di hari itu.
export const urutkan = (catatan) => [...catatan].sort((a, b) => a.date.localeCompare(b.date)
  || (a.depTime || '99').localeCompare(b.depTime || '99') || (a.createdAt ?? '').localeCompare(b.createdAt ?? ''));
export const dalamPeriode = (c, { dari, sampai } = {}) => (!dari || c.date >= dari) && (!sampai || c.date <= sampai);

export const BARIS_PER_HALAMAN = 16;
export function halamanBuku(catatan, awal, periode = {}, format = 'jam') {
  const urut = urutkan(catatan);
  const isi = (c) => ({ catatan: c, kolom: keFormat(kolomDari(c), format) });
  let bawaan = jumlahkan([saldoAwal(awal, format), ...urut.filter((c) => periode.dari && c.date < periode.dari).map((c) => isi(c).kolom)]);
  const baris = urut.filter((c) => dalamPeriode(c, periode)).map(isi);
  const hasil = [];
  for (let i = 0; i === 0 || i < baris.length; i += BARIS_PER_HALAMAN) {
    const potong = baris.slice(i, i + BARIS_PER_HALAMAN);
    const jumlahHalaman = jumlahkan(potong.map((b) => b.kolom));
    const sampaiSini = jumlahkan([bawaan, jumlahHalaman]);
    hasil.push({ baris: potong, jumlahHalaman, bawaan, sampaiSini });
    bawaan = sampaiSini;
  }
  return hasil;
}
// Nilai waktu dibelah dua seperti di buku: jam | menit, atau jam | persepuluh.
export function belah(nilai, format, kosongkanNol) {
  const v = Math.round(n(nilai));
  if (!v && kosongkanNol) return ['', ''];
  return format === 'desimal' ? [String(Math.floor(v / 10)), String(v % 10)] : [String(Math.floor(v / 60)), dua(v % 60)];
}

// Kolom Remarks: peran yang tidak punya kolom sendiri, nama orang lain, lalu catatan pengguna.
export const remark = (c) => [
  c.role === 'solo' && 'SOLO FLIGHT', c.role === 'picus' && 'PICUS', c.role !== 'solo' && c.role !== 'instructor' && c.person, c.remarks,
].map((x) => String(x || '').trim()).filter(Boolean).join(' · ');

// ---------- Isian ----------
// "zza" menjadi "PK-ZZA". Registrasi asing dibiarkan seperti yang diketik.
export function rapikanReg(teks) {
  const s = String(teks ?? '').trim().toUpperCase();
  const m = s.replace(/[\s-]/g, '').match(/^(?:PK)?([A-Z]{3})$/);
  return m ? `PK-${m[1]}` : s;
}

// Daftar kesalahan: [nama isian, pesan].
export function periksa(c) {
  const salah = [];
  const sim = c.kind === 'sim';
  const d = n(c.durationMin);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(c.date ?? '')) salah.push(['date', 'Isi tanggalnya.']);
  if (!c.aircraftType?.trim()) salah.push(['aircraftType', 'Pilih tipe pesawatnya.']);
  if (!sim && !c.reg?.trim()) salah.push(['reg', 'Isi registrasinya.']);
  if (sim && !c.device?.trim()) salah.push(['device', 'Isi nama simulatornya.']);
  if (!sim) for (const k of ['from', 'to']) if (!c[k]?.trim()) salah.push([k, 'Isi bandaranya.']);
  if (c.depTime === null) salah.push(['depTime', 'Tulis jamnya seperti 0830.']);
  if (c.arrTime === null) salah.push(['arrTime', 'Tulis jamnya seperti 0830.']);
  if (c.depTime !== null && c.arrTime !== null && Boolean(c.depTime) !== Boolean(c.arrTime)) salah.push([c.depTime ? 'arrTime' : 'depTime', 'Isi dua-duanya, atau kosongkan dua-duanya.']);
  if (!(d > 0)) salah.push(['durationMin', 'Durasinya belum ada.']);
  else if (d >= 1440) salah.push(['durationMin', 'Durasinya lebih dari 24 jam.']);
  const NAMA = { nightMin: 'Night', actualMin: 'Actual instrument', hoodMin: 'Hood', xcMin: 'Cross-country' };
  for (const [k, nama] of Object.entries(NAMA)) {
    if (c[k] === null) salah.push([k, 'Tulis seperti 1:30 atau 1.5.']);
    else if (d > 0 && n(c[k]) > d) salah.push([k, `${nama} lebih lama dari durasinya.`]);
  }
  if (d > 0 && n(c.hoodMin) <= d && n(c.actualMin) <= d && n(c.hoodMin) + n(c.actualMin) > d) salah.push(['actualMin', 'Actual ditambah hood lebih lama dari durasinya.']);
  return salah;
}

// ---------- CSV ----------
const KEPALA = ['Date', 'Kind', 'Aircraft Type', 'Reg', 'Device', 'Flight No', 'From', 'To', 'Off (UTC)', 'On (UTC)', 'Role', 'Pilot Flying', 'Name', ...KOLOM.map((k) => ({
  toDay: 'TO Day', toNight: 'TO Night', ldgDay: 'LDG Day', ldgNight: 'LDG Night', copilot: 'Co-Pilot', dual: 'Dual Received', instructor: 'Instructor', synthetic: 'Synthetic', se: 'SE', me: 'ME', hood: 'Hood', actual: 'Actual Instrument',
})[k] ?? NAMA_KOLOM[k]), 'Remarks'];
// Titik koma, karena Excel berbahasa Indonesia memakai koma untuk desimal. Awalan rumus diberi kutip supaya tidak dijalankan Excel.
const sel = (v) => {
  let s = String(v ?? '');
  if (/^[=+\-@\t]/.test(s)) s = `'${s}`;
  return /[";\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};
export function keCsv(catatan) {
  const baris = urutkan(catatan).map((c) => {
    const k = kolomDari(c);
    return [c.date, c.kind === 'sim' ? 'Simulator' : 'Flight', c.aircraftType, c.reg, c.device, c.flightNo, c.from, c.to, c.depTime, c.arrTime, PERAN[c.role],
      c.pilotFlying == null ? '' : c.pilotFlying ? 'PF' : 'PM', c.person, ...KOLOM.map((x) => (isWaktu(x) ? belah(k[x], 'jam').join(':') : k[x])), c.remarks];
  });
  return `\uFEFF${[KEPALA, ...baris].map((b) => b.map(sel).join(';')).join('\r\n')}\r\n`;
}

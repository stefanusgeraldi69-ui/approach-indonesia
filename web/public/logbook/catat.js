// Formulir satu penerbangan atau sesi simulator, dengan pratinjau kolom yang akan terisi di logbook.
import { el, ikon, segmen, tanya, tautan, tombol } from '../js/alat.js';
import { formPesawat } from './atur.js';
import { data, hapusCatatan, simpanAtur, simpanCatatan } from './gudang.js';
import { KOLOM, NAMA_KOLOM, PERAN, bacaDurasi, bacaJam, isWaktu, jam, kolomDari, periksa, rapikanReg, remark, selisih, total } from './hitung.js';
import { labelOrang, peranSim, profilKu } from './profil.js';

const hariIni = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const terbaru = () => data.catatan.reduce((a, c) => (!a || (c.createdAt ?? '') > (a.createdAt ?? '') ? c : a), null);
// Isian yang pernah dipakai, yang terbaru di atas.
const pernah = (...k) => [...new Set([...data.catatan].sort((a, b) => b.date.localeCompare(a.date)).flatMap((c) => k.map((x) => c[x])).filter(Boolean))].slice(0, 60);
const WAKTU = { nightMin: 'Night', actualMin: 'Actual instrument', hoodMin: 'Hood', xcMin: 'Cross-country' };

function draf(lanjut) {
  const p = profilKu(data.atur);
  const asal = terbaru();
  const tipe = data.atur.pesawat.find((x) => x.type === asal?.aircraftType) ?? data.atur.pesawat[0];
  const c = {
    date: hariIni(), kind: 'flight', aircraftType: tipe?.type ?? '', reg: '', device: '', instructionType: '', flightNo: '', from: asal?.kind === 'sim' ? '' : asal?.to ?? '', to: '',
    depTime: '', arrTime: '', durationMin: 0, role: p.peran[0], person: '', pilotFlying: p.kru ? true : null, toDay: null, toNight: null, ldgDay: null, ldgNight: null, instrAppr: null,
    nightMin: 0, actualMin: 0, hoodMin: 0, xcMin: 0, milesFlown: null, remarks: '',
  };
  if (lanjut && asal) Object.assign(c, { date: asal.date, aircraftType: asal.aircraftType, reg: asal.reg, role: asal.role, person: asal.person, pilotFlying: asal.pilotFlying === null ? null : !asal.pilotFlying });
  return c;
}

export function halamanCatat(isi, { id, lanjut, kabar, selesai }) {
  const lama = id && data.catatan.find((c) => c.id === id);
  if (id && !lama) { isi.replaceChildren(el('div', { class: 'lebar halaman' }, el('h1', {}, 'Penerbangan ini tidak ada'), tautan('Lihat semua penerbangan', '#/penerbangan'))); return; }
  const p = profilKu(data.atur);
  const c = lama ? { ...lama } : draf(lanjut);
  const isianEl = {};
  const teks = { depTime: c.depTime ?? '', arrTime: c.arrTime ?? '', durationMin: c.durationMin ? jam(c.durationMin) : '' };
  for (const k of Object.keys(WAKTU)) teks[k] = c[k] ? jam(c[k]) : '';
  // Kolom yang nilainya mengikuti durasi sampai diketik sendiri.
  const ikut = Object.fromEntries(Object.keys(WAKTU).map((k) => [k, Boolean(lama && c[k] && c[k] === c.durationMin)]));
  let xcDisentuh = Boolean(lama);

  const isian = (k, label, input, lain = {}) => {
    const galat = el('small', { class: 'galat-isian', id: `galat-${k}` });
    const nama = el('span', {}, label);
    const wadah = el('label', { class: `isian ${lain.kelas ?? ''}` }, nama, input, lain.sesudah, galat);
    isianEl[k] = { wadah, input, galat, nama };
    input.setAttribute('aria-describedby', galat.id);
    return wadah;
  };
  const kotak = (k, lain = {}) => el('input', { type: 'text', id: `isian-${k}`, value: c[k] ?? '', autocomplete: 'off', oninput: (e) => { c[k] = e.target.value; segarkan(); }, ...lain });
  const besar = (k, lain = {}) => kotak(k, { class: 'besar', autocapitalize: 'characters', spellcheck: 'false', onchange: (e) => { c[k] = e.target.value = e.target.value.trim().toUpperCase(); segarkan(); }, ...lain });
  const kotakJam = (k) => el('input', { type: 'text', id: `isian-${k}`, inputmode: 'numeric', placeholder: '0830', value: teks[k], autocomplete: 'off',
    oninput: (e) => { teks[k] = e.target.value; segarkan(); }, onchange: (e) => { const j = bacaJam(teks[k]); if (j !== null) { teks[k] = e.target.value = j; segarkan(); } } });
  const angka = (k, label) => isian(k, label, el('input', { type: 'number', id: `isian-${k}`, min: 0, max: 99, step: 1, inputmode: 'numeric', value: c[k] ?? '', oninput: (e) => { c[k] = e.target.value === '' ? null : Math.max(0, Math.trunc(Number(e.target.value))); segarkan(); } }));
  const durasi = el('input', { type: 'text', id: 'isian-durationMin', placeholder: '1:30', value: teks.durationMin, autocomplete: 'off', oninput: (e) => { teks.durationMin = e.target.value; segarkan(); } });
  const kondisi = (k) => {
    const semua = el('button', { type: 'button', class: 'semua', 'aria-pressed': String(ikut[k]), 'aria-label': `${WAKTU[k]} sepanjang penerbangan`, onclick: () => { ikut[k] = !ikut[k]; if (k === 'xcMin') xcDisentuh = true; if (!ikut[k]) { teks[k] = ''; isianEl[k].input.value = ''; } segarkan(); } }, 'Semua');
    const input = el('input', { type: 'text', id: `isian-${k}`, placeholder: '0:00', value: teks[k], autocomplete: 'off', oninput: (e) => { ikut[k] = false; if (k === 'xcMin') xcDisentuh = true; teks[k] = e.target.value; segarkan(); } });
    const wadah = isian(k, WAKTU[k], input, { kelas: 'dengan-semua', sesudah: semua });
    isianEl[k].semua = semua;
    return wadah;
  };
  const daftar = (nama, nilai) => el('datalist', { id: nama }, nilai.map((v) => el('option', { value: v })));

  // ---------- Tipe pesawat ----------
  const TAMBAH = '+';
  const pilihTipe = el('select', { id: 'isian-aircraftType', onchange: (e) => {
    if (e.target.value === TAMBAH) { tambahTipe.hidden = false; tambahTipe.querySelector('input').focus(); return; }
    tambahTipe.hidden = true;
    c.aircraftType = e.target.value;
    segarkan();
  } });
  const isiTipe = () => {
    const ada = [...new Set([...data.atur.pesawat.map((x) => x.type), c.aircraftType].filter(Boolean))];
    pilihTipe.replaceChildren(...ada.map((t) => el('option', { value: t }, t)), el('option', { value: TAMBAH }, ada.length ? 'Tambah tipe lain' : 'Tambah tipe pesawat'));
    pilihTipe.value = c.aircraftType || TAMBAH;
  };
  const tambahTipe = formPesawat(async (baru) => {
    await simpanAtur({ pesawat: [...data.atur.pesawat.filter((x) => x.type !== baru.type), baru] });
    c.aircraftType = baru.type;
    tambahTipe.hidden = true;
    isiTipe();
    segarkan();
    pilihTipe.focus();
  });
  isiTipe();
  tambahTipe.hidden = Boolean(c.aircraftType);

  // ---------- Bagian yang berubah mengikuti jenis dan peran ----------
  const wadahPeran = el('div', { class: 'isian lebar-peran' });
  const gambarPeran = () => {
    const pilihan = [...new Set([...(c.kind === 'sim' ? peranSim : p.peran), ...(lama && lama.kind === c.kind ? [lama.role] : [])])];
    if (!pilihan.includes(c.role)) c.role = pilihan[0];
    wadahPeran.replaceChildren(el('span', {}, 'Peranmu'), segmen('peran', 'Peran', pilihan.map((r) => [r, PERAN[r]]), c.role, (r) => { c.role = r; segarkan(); }));
  };
  const jenis = segmen('jenis', 'Jenis catatan', [['flight', 'Penerbangan'], ['sim', 'Simulator']], c.kind, (k) => { c.kind = k; gambarPeran(); segarkan(); });
  const pf = el('div', { class: 'isian' }, el('span', {}, 'Yang menerbangkan'), segmen('pf', 'Yang menerbangkan', [['ya', 'Saya (PF)'], ['tidak', 'Bukan (PM)']], c.pilotFlying === false ? 'tidak' : 'ya', (v) => { c.pilotFlying = v === 'ya'; segarkan(); }));

  const status = el('p', { class: 'kabar', role: 'status' }, kabar ?? '');
  // Isian yang pernah ditandai salah diperiksa ulang selama diketik, supaya tandanya hilang begitu benar.
  const ditandai = new Set();
  const tandai = (salah) => {
    for (const [k, x] of Object.entries(isianEl)) {
      const pesan = ditandai.has(k) && salah.find(([s]) => s === k)?.[1];
      x.galat.textContent = pesan || '';
      if (pesan) x.input.setAttribute('aria-invalid', 'true'); else x.input.removeAttribute('aria-invalid');
    }
    if (ditandai.size && !salah.length) { status.className = 'kabar'; status.textContent = ''; }
  };
  const kirim = async (lanjutkan) => {
    if (!tambahTipe.hidden) await tambahTipe.simpanSisa();
    const salah = susun();
    for (const [k] of salah) ditandai.add(k);
    tandai(salah);
    if (salah.length) { status.className = 'kabar galat'; status.textContent = salah.length === 1 ? 'Satu isian perlu diperbaiki.' : `${salah.length} isian perlu diperbaiki.`; isianEl[salah[0][0]]?.input.focus(); return; }
    c.reg = rapikanReg(c.reg);
    for (const k of ['from', 'to', 'device', 'instructionType', 'flightNo']) c[k] = String(c[k] ?? '').trim().toUpperCase();
    try {
      const baru = await simpanCatatan(c);
      const nama = baru.kind === 'sim' ? `Sesi ${baru.device}` : `${baru.from}–${baru.to}`;
      selesai(lanjutkan ? '#/catat/lanjut' : '#/penerbangan', `${nama}, ${jam(baru.durationMin)}, tersimpan.`);
    } catch (e) { status.className = 'kabar galat'; status.textContent = `Belum tersimpan. ${e.message}`; }
  };

  const heli = () => data.atur.pesawat.find((x) => x.type === c.aircraftType)?.category === 'helicopter';
  // Menyatukan isi formulir ke satu catatan, lalu memeriksanya.
  function susun() {
    const tipe = data.atur.pesawat.find((x) => x.type === c.aircraftType);
    if (tipe) Object.assign(c, { engine: tipe.engine, category: tipe.category });
    c.depTime = bacaJam(teks.depTime);
    c.arrTime = bacaJam(teks.arrTime);
    c.durationMin = selisih(c.depTime, c.arrTime) ?? bacaDurasi(teks.durationMin) ?? 0;
    if (!xcDisentuh && p.kru) ikut.xcMin = c.kind === 'flight' && Boolean(c.from && c.to && c.from !== c.to);
    for (const k of Object.keys(WAKTU)) c[k] = ikut[k] ? c.durationMin : teks[k].trim() ? bacaDurasi(teks[k]) : 0;
    c.reg = c.kind === 'sim' ? '' : c.reg;
    // Bandara asal terisi otomatis. Untuk simulator, dibuang kalau tujuannya tidak diisi.
    if (c.kind === 'sim') Object.assign(c, { flightNo: '', pilotFlying: null, from: c.to ? c.from : '' });
    else Object.assign(c, { device: '', instructionType: '', pilotFlying: p.kru || lama?.pilotFlying != null ? pf.querySelector(':checked').value === 'ya' : null });
    if (c.role === 'solo') c.person = '';
    return periksa({ ...c, reg: rapikanReg(c.reg) });
  }

  const pratinjau = el('div', { class: 'pratinjau' });
  const sebelum = total(data.catatan.filter((x) => x.id !== lama?.id), data.atur.awal).totalDuration;
  function segarkan() {
    tandai(susun());
    const sim = c.kind === 'sim';
    const dariJam = selisih(c.depTime, c.arrTime) !== null;
    durasi.readOnly = dariJam;
    if (dariJam) teks.durationMin = durasi.value = jam(c.durationMin);
    for (const k of Object.keys(WAKTU)) {
      isianEl[k].semua.setAttribute('aria-pressed', String(ikut[k]));
      if (ikut[k]) teks[k] = isianEl[k].input.value = c.durationMin ? jam(c.durationMin) : '';
    }
    for (const [k, ada] of [['reg', !sim], ['device', sim], ['instructionType', sim], ['flightNo', !sim], ['person', c.role !== 'solo'], ['hoodMin', p.hood || sim || c.hoodMin > 0]]) isianEl[k].wadah.hidden = !ada;
    pf.hidden = sim || !(p.kru || lama?.pilotFlying != null);
    isianEl.person.nama.textContent = labelOrang[c.role];
    isianEl.depTime.nama.textContent = sim ? 'Mulai (UTC)' : heli() ? 'Rotor berputar (UTC)' : 'Mulai bergerak (UTC)';
    isianEl.arrTime.nama.textContent = sim ? 'Selesai (UTC)' : heli() ? 'Rotor berhenti (UTC)' : 'Berhenti (UTC)';

    const k = kolomDari(c);
    const terisi = KOLOM.filter((x) => k[x] && x !== 'totalDuration');
    const catatanBuku = remark(c);
    pratinjau.replaceChildren(
      el('h2', {}, 'Yang masuk ke logbook'),
      terisi.length ? el('dl', { class: 'kolom-terisi' }, terisi.map((x) => el('div', {}, el('dt', {}, NAMA_KOLOM[x]), el('dd', {}, isWaktu(x) ? jam(k[x]) : String(k[x])))))
        : el('p', { class: 'redup' }, 'Isi durasinya, lalu kolom yang terisi muncul di sini.'),
      catatanBuku && el('p', { class: 'remark-buku' }, el('span', {}, 'Remarks'), catatanBuku),
      el('div', { class: 'total-baru' }, el('span', {}, sim ? 'Total jam terbang tidak berubah' : 'Total jam terbang setelah ini'), el('strong', {}, jam(sebelum + k.totalDuration))));
  }

  const formulir = el('form', { id: 'formulir', class: 'formulir', novalidate: true, onsubmit: (e) => { e.preventDefault(); kirim(false); } },
    jenis,
    el('div', { class: 'baris-isian tiga' },
      isian('date', 'Tanggal (UTC)', el('input', { type: 'date', id: 'isian-date', value: c.date, oninput: (e) => { c.date = e.target.value; segarkan(); } })),
      isian('aircraftType', 'Tipe pesawat', pilihTipe),
      isian('reg', 'Registrasi', besar('reg', { list: 'daftar-reg', placeholder: 'PK-', onchange: (e) => {
        c.reg = e.target.value = rapikanReg(e.target.value);
        const dikenal = data.catatan.findLast((x) => x.reg === c.reg);
        if (dikenal && data.atur.pesawat.some((x) => x.type === dikenal.aircraftType)) { c.aircraftType = dikenal.aircraftType; isiTipe(); }
        segarkan();
      } })),
      isian('device', 'Nama simulator', besar('device', { list: 'daftar-device', placeholder: 'FNPT II' }))),
    tambahTipe,
    el('div', { class: 'baris-isian tiga' },
      isian('from', 'Dari', besar('from', { list: 'daftar-bandara', placeholder: 'WIII', maxlength: 8 })),
      isian('to', 'Ke', besar('to', { list: 'daftar-bandara', placeholder: 'WADD', maxlength: 8 })),
      isian('flightNo', 'Nomor penerbangan', besar('flightNo', { placeholder: 'Boleh kosong', maxlength: 10 })),
      isian('instructionType', 'Jenis latihan', besar('instructionType', { list: 'daftar-latihan', placeholder: 'DUAL' }))),
    el('div', { class: 'baris-isian tiga' },
      isian('depTime', 'Mulai bergerak (UTC)', kotakJam('depTime')),
      isian('arrTime', 'Berhenti (UTC)', kotakJam('arrTime')),
      isian('durationMin', 'Durasi', durasi)),
    el('div', { class: 'baris-isian peran' }, wadahPeran, isian('person', 'Nama', kotak('person', { list: 'daftar-orang' })), pf),
    el('div', { class: 'baris-isian lima' }, angka('toDay', 'TO siang'), angka('toNight', 'TO malam'), angka('ldgDay', 'LDG siang'), angka('ldgNight', 'LDG malam'), angka('instrAppr', 'Instr. approach')),
    el('div', { class: 'baris-isian empat' }, kondisi('nightMin'), kondisi('actualMin'), kondisi('hoodMin'), kondisi('xcMin')),
    el('div', { class: 'baris-isian catatan' },
      isian('remarks', 'Remarks', kotak('remarks', { placeholder: 'Boleh kosong' })),
      isian('milesFlown', 'Miles flown', el('input', { type: 'number', id: 'isian-milesFlown', min: 0, inputmode: 'numeric', value: c.milesFlown ?? '', oninput: (e) => { c.milesFlown = e.target.value === '' ? null : Number(e.target.value); } }))),
    daftar('daftar-reg', pernah('reg')), daftar('daftar-device', pernah('device')), daftar('daftar-bandara', pernah('from', 'to')), daftar('daftar-latihan', pernah('instructionType')), daftar('daftar-orang', pernah('person')),
  );
  // Tombolnya di samping formulir, supaya selalu terlihat tanpa menggulir.
  const sisi = el('aside', { class: 'sisi-catat' }, pratinjau, status,
    el('button', { type: 'submit', form: 'formulir', class: 'tombol utama' }, lama ? 'Simpan perubahan' : 'Simpan'),
    !lama && tombol('Simpan, lalu sektor berikutnya', () => kirim(true)),
    lama && tombol('Hapus catatan', async () => {
      if (!await tanya('Hapus catatan ini?', 'Jamnya ikut hilang dari total. Ini tidak bisa dibatalkan.', 'Hapus')) return;
      await hapusCatatan(lama.id);
      selesai('#/penerbangan', 'Catatan dihapus.');
    }, 'bahaya'));

  isi.replaceChildren(el('div', { class: 'lebar halaman halaman-catat' },
    el('a', { class: 'balik', href: '#/penerbangan' }, ikon('kanan'), 'Penerbangan'),
    el('h1', {}, lama ? 'Ubah catatan' : lanjut ? 'Sektor berikutnya' : 'Catat penerbangan'),
    el('div', { class: 'meja-catat' }, formulir, sisi)));
  gambarPeran();
  segarkan();
  (lanjut ? isianEl.to.input : lama ? isianEl.date.input : isianEl.reg.input).focus({ preventScroll: true });
}

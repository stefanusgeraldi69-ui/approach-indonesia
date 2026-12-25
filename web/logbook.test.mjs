// Pengujian hitungan logbook. Jalankan: node --test web/logbook.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bacaCadangan } from './public/logbook/gudang.js';
import { bacaDurasi, bacaJam, belah, halamanBuku, jam, keCsv, kolomDari, periksa, rapikanReg, remark, selisih, total, urutkan } from './public/logbook/hitung.js';

const terbang = (lain = {}) => ({
  id: 'a', date: '2026-12-01', kind: 'flight', aircraftType: 'C172', engine: 'SE', category: 'airplane', reg: 'PK-ZZA', from: 'WICC', to: 'WICC',
  depTime: '01:00', arrTime: '02:30', durationMin: 90, role: 'dual', person: '', remarks: '', nightMin: 0, actualMin: 0, hoodMin: 0, xcMin: 0, createdAt: '1', ...lain,
});

test('durasi dan jam dibaca dalam beberapa cara penulisan', () => {
  assert.deepEqual(['1:30', '1.5', '1,5', '2', '.5', '0:06'].map(bacaDurasi), [90, 90, 90, 120, 30, 6]);
  assert.deepEqual(['1:75', 'abc', '', '-1', '1:2:3'].map(bacaDurasi), [null, null, null, null, null]);
  assert.deepEqual(['830', '0830', '8:30', '23.59', ''].map(bacaJam), ['08:30', '08:30', '08:30', '23:59', '']);
  assert.deepEqual(['2460', '2360', '8', 'x'].map(bacaJam), [null, null, null, null]);
  assert.equal(jam(126305), '2.105:05');
});

test('penerbangan yang lewat tengah malam UTC tetap positif', () => {
  assert.equal(selisih('23:20', '01:05'), 105);
  assert.equal(selisih('01:00', '02:30'), 90);
  assert.equal(selisih('', '02:30'), null);
  assert.equal(selisih(null, '02:30'), null);
});

test('jam masuk ke kolom sesuai perannya', () => {
  const isi = (role, lain) => { const k = kolomDari(terbang({ role, ...lain })); return [k.pic, k.copilot, k.dual, k.instructor, k.totalDuration, k.synthetic]; };
  assert.deepEqual(isi('dual'), [0, 0, 90, 0, 90, 0]);
  assert.deepEqual(isi('solo'), [90, 0, 0, 0, 90, 0]);
  assert.deepEqual(isi('pic'), [90, 0, 0, 0, 90, 0]);
  assert.deepEqual(isi('picus'), [0, 90, 0, 0, 90, 0]);
  assert.deepEqual(isi('copilot'), [0, 90, 0, 0, 90, 0]);
  assert.deepEqual(isi('instructor'), [90, 0, 0, 90, 90, 0]);
  // Simulator tidak menambah total jam terbang maupun PIC.
  assert.deepEqual(isi('instructor', { kind: 'sim' }), [0, 0, 0, 90, 0, 90]);
  assert.deepEqual(isi('dual', { kind: 'sim' }), [0, 0, 90, 0, 0, 90]);
  assert.equal(kolomDari(terbang({ engine: 'ME' })).me, 90);
  assert.equal(kolomDari(terbang({ engine: 'ME' })).se, 0);
});

test('total memakai jam sebelumnya', () => {
  const t = total([terbang(), terbang({ id: 'b', kind: 'sim' })], { totalDuration: 600, dual: 300, ldgDay: 12 });
  assert.equal(t.totalDuration, 690);
  assert.equal(t.dual, 480);
  assert.equal(t.synthetic, 90);
  assert.equal(t.ldgDay, 12);
});

test('halaman buku: 16 baris, Amount Forward menyambung, dan jumlahnya cocok dengan yang tercetak', () => {
  const daftar = Array.from({ length: 40 }, (_, i) => terbang({ id: `${i}`, date: `2026-${i < 5 ? '11' : '12'}-${String(1 + (i % 28)).padStart(2, '0')}`, durationMin: 61 + i, createdAt: String(i).padStart(3, '0') }));
  for (const format of ['jam', 'desimal']) {
    const h = halamanBuku(daftar, { totalDuration: 1000 }, { dari: '2026-12-01' }, format);
    assert.deepEqual(h.map((x) => x.baris.length), [16, 16, 3]);
    let bawaan = h[0].bawaan.totalDuration;
    for (const x of h) {
      assert.equal(x.bawaan.totalDuration, bawaan);
      const tercetak = x.baris.reduce((t, b) => { const [a, c] = belah(b.kolom.totalDuration, format).map(Number); return t + a * (format === 'jam' ? 60 : 10) + c; }, 0);
      assert.equal(x.jumlahHalaman.totalDuration, tercetak);
      bawaan += tercetak;
      assert.equal(x.sampaiSini.totalDuration, bawaan);
    }
  }
  assert.equal(halamanBuku(daftar, { totalDuration: 1000 }, { dari: '2026-12-01' })[0].bawaan.totalDuration, 1000 + 61 + 62 + 63 + 64 + 65);
  assert.equal(halamanBuku([], {}).length, 1);
});

test('urutan mengikuti tanggal, lalu jam mulai', () => {
  const c = [terbang({ id: '1', depTime: '05:00' }), terbang({ id: '2', depTime: '01:00' }), terbang({ id: '3', date: '2026-11-30', depTime: '09:00' }), terbang({ id: '4', depTime: '' })];
  assert.deepEqual(urutkan(c).map((x) => x.id), ['3', '2', '1', '4']);
});

test('remarks menulis solo, PICUS, dan nama orang', () => {
  assert.equal(remark(terbang({ role: 'solo', person: 'X', remarks: 'circuit' })), 'SOLO FLIGHT · circuit');
  assert.equal(remark(terbang({ role: 'picus', person: 'Capt. A' })), 'PICUS · Capt. A');
  assert.equal(remark(terbang({ role: 'copilot', person: 'Capt. A' })), 'Capt. A');
  assert.equal(remark(terbang({ role: 'instructor', person: 'Siswa' })), '');
});

test('isian yang salah ditolak dengan nama isiannya', () => {
  const salah = (lain) => periksa(terbang(lain)).map(([k]) => k);
  assert.deepEqual(salah({}), []);
  assert.deepEqual(salah({ reg: '', from: '' }), ['reg', 'from']);
  assert.deepEqual(salah({ kind: 'sim', reg: '', from: '', to: '', device: 'FNPT II' }), []);
  assert.deepEqual(salah({ kind: 'sim' }), ['device']);
  assert.deepEqual(salah({ arrTime: '' }), ['arrTime']);
  assert.deepEqual(salah({ depTime: null }), ['depTime']);
  assert.deepEqual(salah({ durationMin: 0 }), ['durationMin']);
  assert.deepEqual(salah({ nightMin: 91 }), ['nightMin']);
  assert.deepEqual(salah({ hoodMin: null }), ['hoodMin']);
  assert.deepEqual(salah({ hoodMin: 60, actualMin: 40 }), ['actualMin']);
});

test('registrasi Indonesia dirapikan, yang asing dibiarkan', () => {
  assert.deepEqual(['zza', 'pkzza', 'PK ZZA', 'pk-zza', '9m-abc', 'N123AB', ''].map(rapikanReg), ['PK-ZZA', 'PK-ZZA', 'PK-ZZA', 'PK-ZZA', '9M-ABC', 'N123AB', '']);
});

test('CSV aman dibuka di Excel', () => {
  const baris = keCsv([terbang({ remarks: '=1+1; "x"', person: '-A' })]).split('\r\n');
  assert.equal(baris[0].charCodeAt(0), 0xfeff);
  assert.match(baris[1], /"'=1\+1; ""x"""$/);
  assert.match(baris[1], /;'-A;/);
  assert.equal(baris[0].split(';').length, 31);
});

test('cadangan yang rusak atau dari aplikasi lain ditolak', () => {
  assert.throws(() => bacaCadangan('bukan json'), /tidak terbaca/);
  assert.throws(() => bacaCadangan('{"catatan":[]}'), /bukan cadangan/);
  assert.throws(() => bacaCadangan(JSON.stringify({ aplikasi: 'penerbang-logbook', catatan: [{ id: 'a' }] })), /bukan cadangan/);
  assert.equal(bacaCadangan(JSON.stringify({ aplikasi: 'penerbang-logbook', catatan: [terbang()] })).catatan.length, 1);
});

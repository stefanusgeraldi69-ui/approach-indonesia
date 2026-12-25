// Pengujian hitungan simulator holding. Jalankan: node --test web/holding.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bearingKe, bedaSudut, cdi, diCourse, entry, holdingUntukAngin, intercept, jarak, kecepatanDarat, koreksiAngin, lajuBelok,
  langkah, norm, polaAngin, polaNominal, posisiDari, radialDari, radiusBelok, relativeBearing, saatnyaBelok, toFrom, bankUntuk,
  dariHidung, trenHeading, CDI_HSI,
} from './public/holding/hitung.js';
import { buatPenilaiIntercept, ulasHolding } from './public/holding/ulasan.js';

const dekat = (a, b, toleransi, pesan = '') =>
  assert.ok(Math.abs(a - b) <= toleransi, `${pesan} dapat ${a}, seharusnya ${b} (±${toleransi})`);
const ASAL = { x: 0, y: 0 };
const TENANG = { dari: 0, laju: 0 };

// ---------- Sudut dan posisi ----------

test('norm dan beda sudut melewati utara dengan benar', () => {
  assert.equal(norm(-10), 350);
  assert.equal(norm(360), 0);
  assert.equal(bedaSudut(10, 350), 20);
  assert.equal(bedaSudut(350, 10), -20);
});

test('radial dan bearing saling berlawanan di keempat kuadran', () => {
  for (const r of [45, 135, 225, 315]) {
    const p = posisiDari(ASAL, r, 7);
    dekat(radialDari(p, ASAL), r, 1e-9, 'radial');
    dekat(bearingKe(p, ASAL), norm(r + 180), 1e-9, 'bearing');
    dekat(jarak(p, ASAL), 7, 1e-9, 'jarak');
  }
});

// ---------- Sektor entry (IFH 10-12, Figure 10-6) ----------

test('belok kanan: batas ketiga sektor', () => {
  // Inbound course 360. Sudutnya adalah arah datang menuju fix.
  const harapan = [
    [0, 'direct'], [109, 'direct'], [111, 'teardrop'], [150, 'teardrop'], [179, 'teardrop'],
    [181, 'parallel'], [225, 'parallel'], [289, 'parallel'], [291, 'direct'], [359, 'direct'],
  ];
  for (const [arah, jenis] of harapan) assert.equal(entry(0, 'R', arah).jenis, jenis, `arah ${arah}`);
});

test('belok kiri: sektornya cermin dari belok kanan', () => {
  const harapan = [
    [0, 'direct'], [69, 'direct'], [71, 'parallel'], [135, 'parallel'], [179, 'parallel'],
    [181, 'teardrop'], [210, 'teardrop'], [249, 'teardrop'], [251, 'direct'], [359, 'direct'],
  ];
  for (const [arah, jenis] of harapan) assert.equal(entry(0, 'L', arah).jenis, jenis, `arah ${arah}`);
});

test('sektor ikut berputar bersama inbound course', () => {
  for (const belok of ['R', 'L']) for (let arah = 1; arah < 360; arah += 7) for (const course of [37, 90, 250]) {
    assert.equal(entry(course, belok, course + arah).jenis, entry(0, belok, arah).jenis);
  }
});

test('tepat di garis batas: direct didahulukan, lalu teardrop', () => {
  assert.deepEqual([110, 180, 290].map((a) => entry(0, 'R', a).jenis), ['direct', 'teardrop', 'direct']);
  assert.deepEqual([250, 180, 70].map((a) => entry(0, 'L', a).jenis), ['direct', 'teardrop', 'direct']);
});

test('di dekat batas sektor, entry tetangganya ikut disebut', () => {
  assert.equal(entry(0, 'R', 107).tetangga, 'teardrop');
  assert.equal(entry(0, 'R', 113).tetangga, 'direct');
  assert.equal(entry(0, 'R', 183).tetangga, 'teardrop');
  assert.equal(entry(0, 'R', 292).tetangga, 'parallel');
  assert.equal(entry(0, 'L', 68).tetangga, 'parallel');
  assert.equal(entry(0, 'R', 0).tetangga, null);
  assert.equal(entry(0, 'R', 150).tetangga, null);
});

test('heading pertama setelah fix: outbound, atau 30 derajat ke sisi holding untuk teardrop', () => {
  assert.equal(entry(90, 'R', 90).heading, 270);
  assert.equal(entry(90, 'R', 90 + 150).heading, 240);
  assert.equal(entry(90, 'L', 90 + 210).heading, 300);
  assert.equal(entry(90, 'R', 90 + 225).heading, 270);
});

// ---------- VOR ----------

test('TO/FROM di keempat kuadran, dan kosong tepat di samping stasiun', () => {
  const kuadran = [[45, 'FROM'], [135, 'TO'], [225, 'TO'], [315, 'FROM']];
  for (const [radial, tanda] of kuadran) assert.equal(toFrom(0, radial), tanda, `radial ${radial}`);
  assert.equal(toFrom(0, 90), 'OFF');
  assert.equal(toFrom(0, 270), 'OFF');
});

test('CDI menunjuk ke arah course di keempat kuadran', () => {
  // OBS 360. Di timur garis, course ada di kiri. Di barat garis, course ada di kanan.
  assert.ok(cdi(0, 5) < 0, 'timur laut');
  assert.ok(cdi(0, 175) < 0, 'tenggara');
  assert.ok(cdi(0, 185) > 0, 'barat daya');
  assert.ok(cdi(0, 355) > 0, 'barat laut');
  dekat(cdi(0, 5), -5, 1e-9);
  dekat(cdi(0, 185), 5, 1e-9);
});

test('CDI tidak dipengaruhi heading, mentok di 12 derajat, dan terbalik saat OBS dipasang kebalikannya', () => {
  assert.equal(cdi(0, 60), -12);
  assert.equal(cdi(0, 300), 12);
  dekat(cdi(180, 5), 5, 1e-9);
  dekat(cdi(180, 185), -5, 1e-9);
  dekat(cdi(90, 270), 0, 1e-9);
});

// ---------- NDB dan RMI (IFH 9-3 dan 9-4) ----------

test('RBI: MH + RB = MB, memakai contoh IFH', () => {
  // IFH 9-4: MH 045 dan RB 135 memberi MB 180 ke stasiun.
  assert.equal(relativeBearing(45, 180), 135);
  assert.equal(relativeBearing(360, 5), 5);
  assert.equal(relativeBearing(90, 60), 330);
});

test('kepala jarum RMI = bearing ke stasiun, ekornya = radial, di keempat kuadran', () => {
  for (const radial of [30, 120, 210, 300]) for (const hdg of [0, 77, 200, 345]) {
    const p = posisiDari(ASAL, radial, 5);
    const kepala = norm(hdg + relativeBearing(hdg, bearingKe(p, ASAL)));
    dekat(bedaSudut(kepala, radial + 180), 0, 1e-9, 'kepala');
    dekat(bedaSudut(kepala + 180, radialDari(p, ASAL)), 0, 1e-9, 'ekor');
  }
});

// ---------- Belok ----------

test('standard rate: 3 derajat per detik dan radius TAS / (60 pi)', () => {
  assert.equal(lajuBelok(100, 30), 3);
  dekat(radiusBelok(100, 30), 100 / (60 * Math.PI), 1e-9);
  dekat(radiusBelok(180, 30), 0.9549, 1e-4);
});

test('batas bank mengalahkan standard rate di kecepatan tinggi', () => {
  // PHAK 5-38: 120 kt dan bank 30 memberi 5.25 derajat per detik, jadi standard rate yang dipakai.
  assert.equal(lajuBelok(120, 30), 3);
  dekat(lajuBelok(230, 30), (1091 * Math.tan(Math.PI / 6)) / 230, 1e-9);
  assert.ok(lajuBelok(180, 25) < 3);
  dekat(bankUntuk(100, 3), 15.4, 0.1);
});

test('lingkaran penuh dalam 2 menit kembali ke titik awal dengan radius yang benar', () => {
  let s = { x: 0, y: 0, hdg: 0, sisa: 360, tas: 120, bank: 30, t: 0 };
  let terjauh = 0;
  for (let i = 0; i < 1200; i++) { s = langkah(s, TENANG, 0.1); terjauh = Math.max(terjauh, s.x); }
  dekat(jarak(s, ASAL), 0, 1e-3);
  dekat(terjauh, 2 * radiusBelok(120, 30), 1e-3);
  dekat(s.sisa, 0, 1e-6);
});

test('belokan berhenti tepat di heading yang diminta, ke arah yang diminta', () => {
  let s = { x: 0, y: 0, hdg: 10, sisa: -220, tas: 100, bank: 30, t: 0 };
  for (let i = 0; i < 40; i++) s = langkah(s, TENANG, 0.1);
  dekat(s.hdg, 358, 1e-6);
  for (let i = 0; i < 1000; i++) s = langkah(s, TENANG, 0.1);
  dekat(s.hdg, 150, 1e-6);
  assert.equal(s.sisa, 0);
});

// ---------- Angin ----------

test('angin dari barat menggeser pesawat ke timur sebesar laju kali waktu', () => {
  let s = { x: 0, y: 0, hdg: 0, sisa: 0, tas: 100, bank: 30, t: 0 };
  for (let i = 0; i < 36000; i++) s = langkah(s, { dari: 270, laju: 20 }, 0.1);
  dekat(s.x, 20, 1e-6);
  dekat(s.y, 100, 1e-6);
  const g = kecepatanDarat(0, 100, { dari: 270, laju: 20 });
  dekat(g.track, 11.31, 0.01);
  dekat(g.gs, 101.98, 0.01);
});

test('HSI G1000: dua titik = 10 derajat, dan jarum analog tetap 12 derajat', () => {
  assert.equal(cdi(0, 180 + 5, CDI_HSI), 5);        // satu titik
  assert.equal(cdi(0, 180 + 11, CDI_HSI), 10);      // mentok di titik kedua
  assert.equal(cdi(0, 180 - 40, CDI_HSI), -10);
  assert.equal(cdi(0, 180 + 11), 11);
});

test('tren belokan HSI: 18 derajat pada standard rate, lebih pendek saat batas bank tercapai, nol saat lurus', () => {
  assert.equal(trenHeading({ sisa: 90, tas: 100, bank: 30 }), 18);
  assert.equal(trenHeading({ sisa: -90, tas: 100, bank: 30 }), -18);
  assert.ok(trenHeading({ sisa: 90, tas: 230, bank: 25 }) < 18);
  assert.equal(trenHeading({ sisa: 0, tas: 100, bank: 30 }), 0);
});

test('relative bearing dalam kata-kata untuk kokpit tanpa RBI', () => {
  assert.equal(dariHidung(90), '90° right of the nose');
  assert.equal(dariHidung(313), '47° left of the nose');
  assert.equal(dariHidung(359.8), 'on the nose');
  assert.equal(dariHidung(180), 'on the tail');
});

test('bar deviasi HSI tetap di sisi yang benar walau CRS dipasang kebalikannya', () => {
  const RAD = Math.PI / 180;
  for (const course of [0, 90, 200, 315]) for (const geser of [-8, 8]) {
    const radial = course + 180 + geser; // inbound, sedikit di samping course
    const sisi = (crs) => Math.sign(cdi(crs, radial) * Math.cos((crs - course) * RAD)); // dilihat dari hidung pesawat
    assert.equal(sisi(course), sisi(course + 180));
    assert.equal(sisi(course), Math.sign(geser));
  }
});

test('koreksi angin menghasilkan track yang diminta', () => {
  for (const track of [0, 80, 195, 300]) for (const dari of [20, 140, 275]) {
    const angin = { dari, laju: 25 };
    const k = koreksiAngin(track, 100, angin);
    const g = kecepatanDarat(k.heading, 100, angin);
    dekat(bedaSudut(g.track, track), 0, 1e-9, 'track');
    dekat(g.gs, k.gs, 1e-9, 'gs');
  }
  assert.ok(koreksiAngin(0, 100, { dari: 270, laju: 20 }).wca < 0, 'angin dari kiri dikoreksi ke kiri');
  assert.equal(koreksiAngin(0, 50, { dari: 90, laju: 60 }), null);
});

test('pola tanpa angin adalah racetrack: outbound 60 detik di sisi holding', () => {
  const p = polaNominal({ course: 0, belok: 'R', tas: 120, bank: 30, kaki: 60 });
  const kanan = Math.max(...p.map((q) => q.x));
  dekat(kanan, 2 * radiusBelok(120, 30), 1e-3);
  assert.ok(Math.min(...p.map((q) => q.x)) > -1e-6);
  const kiri = polaNominal({ course: 0, belok: 'L', tas: 120, bank: 30, kaki: 60 });
  dekat(Math.min(...kiri.map((q) => q.x)), -2 * radiusBelok(120, 30), 1e-3);
});

test('hitungan holding untuk angin menutup kembali di fix dengan inbound tepat 60 atau 90 detik', () => {
  for (const [tas, bank] of [[110, 30], [230, 25]]) for (const belok of ['R', 'L']) for (const kaki of [60, 90]) for (const dari of [0, 60, 130, 200, 290]) {
    const angin = { dari, laju: 20 };
    const h = holdingUntukAngin({ course: 40, belok, tas, bank, kaki, angin });
    let s = { x: 0, y: 0, hdg: h.headingInbound, sisa: 0, tas, bank, t: 0 };
    const terbang = (detik) => { for (let i = 0; i < Math.round(detik * 100); i++) s = langkah(s, angin, 0.01); };
    const arah = belok === 'R' ? 1 : -1;
    const belokKe = (tujuan) => { s.sisa = arah * norm(arah * (tujuan - s.hdg)); terbang(Math.abs(s.sisa) / lajuBelok(tas, bank) + 0.01); };
    belokKe(h.headingOutbound); terbang(h.detikOutbound); belokKe(h.headingInbound); terbang(kaki);
    dekat(jarak(s, ASAL), 0, 0.03, `${tas} kt ${belok} angin ${dari}`);
    const pola = polaAngin({ course: 40, belok, tas, bank, kaki, angin });
    dekat(jarak(pola.at(-1), ASAL), 0, 1e-6, 'polaAngin menutup');
  }
});

test('tanpa angin, hitungannya kembali ke heading outbound dan 60 detik', () => {
  const h = holdingUntukAngin({ course: 90, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG });
  dekat(h.headingOutbound, 270, 1e-6);
  dekat(h.detikOutbound, 60, 1e-6);
});

// Waktu outbound yang disarankan harus dihitung dari atas fix atau abeam, sama dengan cara siswa menghitungnya (IFH 10-12).
test('waktu outbound dari abeam cocok dengan yang diukur ulasan', () => {
  for (const belok of ['R', 'L']) for (const angin of [TENANG, { dari: 0, laju: 20 }, { dari: 180, laju: 20 }, { dari: 270, laju: 20 }, { dari: 90, laju: 20 }]) {
    const setelan = { course: 0, belok, tas: 100, bank: 30, kaki: 60, angin };
    const h = holdingUntukAngin(setelan);
    const k = belok === 'R' ? 1 : -1;
    let s = { x: 0, y: 0, hdg: h.headingInbound, sisa: 0, tas: 100, bank: 30, t: 0 };
    s = { ...s, ...posisiDari(ASAL, 180, 2) };
    const jejak = [];
    const maju = (selesai) => { do { s = langkah(s, angin, 0.1); jejak.push({ t: s.t, x: s.x, y: s.y, hdg: s.hdg, belok: Math.sign(s.sisa) }); } while (!selesai()); };
    const belokKe = (tujuan) => { s.sisa = k * norm(k * (tujuan - s.hdg)); };
    maju(() => s.y >= 0);
    for (let i = 0; i < 2; i++) {
      belokKe(h.headingOutbound);
      maju(() => s.y < 0 && Math.abs(bedaSudut(s.hdg, 180)) < 90);
      const abeam = s.t;
      maju(() => s.sisa === 0 && s.t - abeam >= h.detikDariAbeam);
      belokKe(h.headingInbound);
      maju(() => s.y >= 0);
    }
    const ket = `${belok} angin ${angin.dari}/${angin.laju}`;
    for (const p of ulasHolding(jejak, setelan).putaran) {
      dekat(p.inbound, 60, 2, `inbound ${ket}`);
      dekat(p.outbound, h.detikDariAbeam, 1, `outbound ${ket}`);
      dekat(p.diFix, 0, 0.05, `di fix ${ket}`);
    }
  }
  const h = holdingUntukAngin({ course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: { dari: 0, laju: 20 } });
  dekat(h.detikDariAbeam, 30, 1);
  assert.equal(h.abeamSaatBelok, true);
  assert.ok(h.rbAbeam > 105, `RB abeam ${h.rbAbeam}`);
});

test('RB saat abeam: 090 untuk belok kanan dan 270 untuk belok kiri tanpa angin', () => {
  for (const [belok, rb] of [['R', 90], ['L', 270]]) {
    const h = holdingUntukAngin({ course: 200, belok, tas: 100, bank: 30, kaki: 60, angin: TENANG });
    dekat(h.rbAbeam, rb, 1);
    dekat(h.detikDariAbeam, 60, 0.5);
    assert.equal(h.abeamSaatBelok, false);
  }
});

test('angin yang membuat pola mustahil tidak diberi heading outbound', () => {
  for (const [tas, laju] of [[70, 25], [100, 35], [90, 30], [70, 30]]) {
    assert.equal(holdingUntukAngin({ course: 0, belok: 'R', tas, bank: 30, kaki: 60, angin: { dari: 0, laju } }), null, `${tas} kt, angin ${laju}`);
  }
  assert.equal(holdingUntukAngin({ course: 0, belok: 'R', tas: 80, bank: 30, kaki: 60, angin: { dari: 20, laju: 25 } }), null);
});

// ---------- Intercept (IFH 9-8 dan 9-14) ----------

test('intercept VOR memakai contoh IFH: radial 160 ke radial 205, heading 295', () => {
  // IFH 9-14: selisih 45, digandakan jadi 90, heading 205 + 90 = 295. Course inbound 025.
  const posisi = posisiDari(ASAL, 160, 10);
  const r = intercept({ posisi, course: 25, arah: 'inbound', sudut: null });
  dekat(r.selisih, 45, 1e-9);
  dekat(r.sudut, 90, 1e-9);
  dekat(r.heading, 295, 1e-9);
  assert.equal(r.mungkin, true);
});

test('intercept NDB memakai contoh IFH: QDM 355 dengan RB 40, heading 075', () => {
  // IFH 9-8: heading 355, RB 40, sudut 80, heading intercept 075, tercapai saat jarum 80 di kiri.
  const posisi = posisiDari(ASAL, 35 + 180, 10);
  const r = intercept({ posisi, course: 355, arah: 'inbound', sudut: null });
  dekat(r.heading, 75, 1e-9);
  dekat(r.rbTercapai, 280, 1e-9);
  assert.equal(r.sisi, 'right');
  // Belok dimulai sedikit sebelumnya, saat jarum belum sampai 280.
  assert.ok(r.lead > 0 && r.lead < 10, `lead ${r.lead}`);
  dekat(r.rbMulai, 280 + r.lead, 1e-9);
});

test('intercept outbound berbelok ke sisi course, dan RB dibaca dari 180', () => {
  const r = intercept({ posisi: posisiDari(ASAL, 20, 5), course: 0, arah: 'outbound', sudut: 30 });
  assert.equal(r.heading, 330);
  assert.equal(r.rbTercapai, 210);
  assert.equal(r.sisi, 'left');
  dekat(r.rbMulai, 210 + r.lead, 1e-9);
  assert.equal(r.mungkin, true);
});

test('sudut dibatasi 20 sampai 90, dan intercept yang mustahil dikenali', () => {
  assert.equal(intercept({ posisi: posisiDari(ASAL, 184, 9), course: 0, arah: 'inbound', sudut: null }).sudut, 20);
  assert.equal(intercept({ posisi: posisiDari(ASAL, 240, 9), course: 0, arah: 'inbound', sudut: null }).sudut, 90);
  assert.equal(intercept({ posisi: posisiDari(ASAL, 230, 9), course: 0, arah: 'inbound', sudut: 30 }).mungkin, false);
  assert.equal(intercept({ posisi: posisiDari(ASAL, 20, 9), course: 0, arah: 'inbound', sudut: 45 }).mungkin, false);
});

test('intercept memperhitungkan angin: hanyut menjauh berarti course tidak tercapai', () => {
  const p = { posisi: posisiDari(ASAL, 200, 9), course: 0, arah: 'inbound', sudut: 20, tas: 80, bank: 30 };
  assert.equal(intercept({ ...p, angin: TENANG }).mungkin, true);
  assert.equal(intercept({ ...p, angin: { dari: 90, laju: 35 } }).mungkin, false);
});

test('diCourse: dekat garis, di sisi stasiun yang benar', () => {
  const cek = (radial, nm, arah) => diCourse(posisiDari(ASAL, radial, nm), 0, arah, 2);
  assert.equal(cek(181, 5, 'inbound'), true);
  assert.equal(cek(181, 5, 'outbound'), false);
  assert.equal(cek(1, 5, 'outbound'), true);
  assert.equal(cek(183, 5, 'inbound'), false);
  assert.equal(cek(182, 15, 'inbound'), false, 'dua derajat di 15 NM masih setengah mil dari garis');
});

test('aba-aba belok datang tepat waktu, dengan atau tanpa angin', () => {
  for (const arahAngin of [90, 270, 180]) for (const sudut of [30, 60, 90]) for (const laju of [0, 25]) {
    const angin = { dari: arahAngin, laju };
    const tujuan = koreksiAngin(0, 100, angin).heading;
    let s = { ...posisiDari(ASAL, 215, 12), hdg: sudut, sisa: 0, tas: 100, bank: 30, t: 0 };
    assert.equal(saatnyaBelok(s, 0, angin), false);
    for (let i = 0; i < 30000 && !saatnyaBelok(s, 0, angin); i++) s = langkah(s, angin, 0.1);
    s.sisa = bedaSudut(tujuan, s.hdg);
    while (s.sisa) s = langkah(s, angin, 0.1);
    dekat(s.x, 0, 0.03, `sudut ${sudut} angin ${arahAngin}/${laju}`);
  }
});

// ---------- Ulasan ----------

// Autopilot kecil untuk menerbangkan entry dan holding sesuai buku.
function pilot({ course, belok, tas = 100, angin = TENANG, radial, jauh = 5 }) {
  let s = { ...posisiDari(ASAL, radial, jauh), hdg: 0, sisa: 0, tas, bank: 30, t: 0 };
  const jejak = [];
  const catat = () => jejak.push({ t: s.t, x: s.x, y: s.y, hdg: s.hdg, belok: Math.sign(s.sisa) });
  const maju = (selesai, batas = 900) => {
    for (let i = 0; i < batas * 10 && !selesai(i / 10); i++) { s = langkah(s, angin, 0.1); if (i % 5 === 0) catat(); }
  };
  const belokKe = (tujuan, arah) => {
    const pendek = bedaSudut(tujuan, s.hdg);
    s.sisa = arah ? arah * norm(arah * (tujuan - s.hdg)) : pendek;
    maju(() => s.sisa === 0);
  };
  const keFix = () => {
    let sebelum = Infinity;
    maju(() => {
      const d = jarak(s, ASAL);
      const lewat = d > sebelum && d < 0.6;
      sebelum = d;
      if (!lewat && d > 0.15) s.sisa = bedaSudut(koreksiAngin(bearingKe(s, ASAL), tas, angin).heading, s.hdg);
      return lewat;
    });
    s.sisa = 0;
  };
  return { get s() { return s; }, set hdg(h) { s.hdg = h; }, jejak, maju, belokKe, keFix, arah: belok === 'R' ? 1 : -1 };
}

const terbangkan = (jenis, opsi) => {
  const p = pilot(opsi);
  p.hdg = norm(opsi.radial + 180);
  p.keFix();
  const out = norm(opsi.course + 180);
  if (jenis === 'direct') { p.belokKe(out, p.arah); p.maju((t) => t >= 60); p.belokKe(opsi.course, p.arah); }
  if (jenis === 'teardrop') { p.belokKe(norm(out - 30 * p.arah)); p.maju((t) => t >= 60); p.belokKe(opsi.course, p.arah); }
  if (jenis === 'parallel') { p.belokKe(out); p.maju((t) => t >= 60); p.belokKe(bearingKe(p.s, ASAL), -p.arah); }
  p.keFix();
  for (let i = 0; i < 2; i++) { p.belokKe(out, p.arah); p.maju((t) => t >= 60); p.belokKe(opsi.course, p.arah); p.keFix(); }
  p.belokKe(out, p.arah);
  return p.jejak;
};

test('ulasan mengenali ketiga entry untuk belok kanan dan kiri', () => {
  const kasus = [['direct', 'R', 180], ['direct', 'R', 230], ['teardrop', 'R', 330], ['parallel', 'R', 45],
    ['direct', 'L', 180], ['teardrop', 'L', 30], ['parallel', 'L', 315]];
  for (const [jenis, belok, radial] of kasus) {
    const setelan = { course: 0, belok, tas: 100, bank: 30, kaki: 60, angin: TENANG };
    const hasil = ulasHolding(terbangkan(jenis, { ...setelan, radial }), setelan);
    assert.equal(hasil.entryDiterbangkan, jenis, `${jenis} ${belok} dari radial ${radial}`);
    assert.equal(entry(0, belok, radial + 180).jenis, jenis);
  }
});

test('ulasan mengukur waktu inbound dan outbound', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  const { putaran } = ulasHolding(terbangkan('direct', { ...setelan, radial: 180 }), setelan);
  assert.equal(putaran.length, 3);
  for (const p of putaran) { dekat(p.outbound, 60, 2, 'outbound'); dekat(p.inbound, 60, 3, 'inbound'); }
  for (const p of putaran) { dekat(p.rollout, 0, 0.1, 'rollout'); dekat(p.diFix, 0, 0.1, 'di fix'); assert.equal(p.arahSalah, false); }
});

test('belok sedikit sebelum fix tidak membuat outbound dihitung sejak tiba', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  const p = pilot({ ...setelan, radial: 220 });
  p.hdg = 40;
  p.maju(() => jarak(p.s, ASAL) < 0.15);
  p.s.sisa = 140;
  p.maju(() => p.s.y < 0 && p.s.hdg > 90); // abeam, masih berbelok
  const abeam = p.s.t;
  p.maju(() => p.s.sisa === 0 && p.s.t - abeam >= 60);
  p.belokKe(0, 1); p.keFix(); p.belokKe(180, 1);
  const [pertama] = ulasHolding(p.jejak, setelan).putaran;
  dekat(pertama.outbound, 60, 2, 'outbound');
});

test('headwind inbound membuat inbound lebih lama', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: { dari: 0, laju: 20 } };
  const { putaran } = ulasHolding(terbangkan('direct', { ...setelan, radial: 180 }), setelan);
  assert.ok(putaran[1].inbound > 75, `inbound ${putaran[1].inbound}`);
});

test('holding yang diterbangkan ke arah salah dikenali', () => {
  // Diminta belok kanan, diterbangkan belok kiri. Datang dari tiga arah.
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  for (const radial of [180, 45, 330]) {
    const p = pilot({ ...setelan, belok: 'L', radial });
    p.hdg = norm(radial + 180);
    p.keFix();
    for (let i = 0; i < 3; i++) { p.belokKe(180, -1); p.maju((t) => t >= 60); p.belokKe(0, -1); p.keFix(); }
    const hasil = ulasHolding(p.jejak, setelan);
    assert.equal(hasil.putaran.at(-1).arahSalah, true, `radial ${radial}`);
    if (radial === 180) assert.equal(hasil.entryDiterbangkan, null);
  }
});

test('entry yang benar tidak dituduh salah arah', () => {
  for (const [jenis, belok, radial] of [['direct', 'R', 180], ['teardrop', 'R', 330], ['parallel', 'R', 45], ['parallel', 'L', 315]]) {
    const setelan = { course: 0, belok, tas: 100, bank: 30, kaki: 60, angin: TENANG };
    assert.ok(ulasHolding(terbangkan(jenis, { ...setelan, radial }), setelan).putaran.every((p) => !p.arahSalah), `${jenis} ${belok}`);
  }
});

test('teardrop yang terlambat dimulai tetap dikenali sebagai teardrop', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  const p = pilot({ ...setelan, radial: 346 });
  p.hdg = 166;
  p.keFix(); p.maju((t) => t >= 6);
  p.belokKe(150); p.maju((t) => t >= 60); p.belokKe(0, 1); p.keFix();
  assert.equal(ulasHolding(p.jejak, setelan).entryDiterbangkan, 'teardrop');
});

test('direct dengan koreksi angin besar tidak bisa dibedakan dari teardrop, jadi keduanya disebut', () => {
  const setelan = { course: 0, belok: 'L', tas: 100, bank: 30, kaki: 60, angin: { dari: 270, laju: 20 } };
  const p = pilot({ ...setelan, radial: 81 });
  p.hdg = 261;
  p.keFix();
  p.belokKe(holdingUntukAngin(setelan).headingOutbound, -1); p.maju((t) => t >= 60); p.belokKe(0, -1); p.keFix();
  assert.ok(ulasHolding(p.jejak, setelan).entryMungkin.includes('direct'));
});

test('rollout: positif di sisi holding, negatif kalau melewati course', () => {
  for (const [belok, k] of [['R', 1], ['L', -1]]) for (const geser of [0.5, -0.5]) {
    const setelan = { course: 0, belok, tas: 100, bank: 30, kaki: 60, angin: TENANG };
    const p = pilot({ ...setelan, radial: 180 });
    p.keFix(); p.belokKe(180, k); p.maju((t) => t >= 60);
    p.s.x += geser * k;
    p.belokKe(0, k); p.maju(() => p.s.y > 0.1);
    dekat(ulasHolding(p.jejak, setelan).putaran[0].rollout, geser, 0.1, belok);
  }
});

test('jeda sebentar di tengah belokan inbound tidak memulai hitungan inbound', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  const p = pilot({ ...setelan, radial: 180 });
  p.keFix(); p.belokKe(180, 1); p.maju((t) => t >= 60); p.belokKe(310, 1); p.maju((t) => t >= 1); p.belokKe(0, 1); p.keFix(); p.maju((t) => t >= 2);
  dekat(ulasHolding(p.jejak, setelan).putaran[0].inbound, 60, 4);
});

test('berputar-putar di fix tidak dihitung sebagai putaran', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  const p = pilot({ ...setelan, radial: 180 });
  p.keFix(); p.s.y = 0.1;
  for (let i = 0; i < 4; i++) { p.belokKe(180, 1); p.belokKe(0, 1); }
  assert.ok(ulasHolding(p.jejak, setelan).putaran.every((q) => q.outbound >= 10));
});

test('ulasan kosong kalau fix belum pernah dilewati', () => {
  const setelan = { course: 0, belok: 'R', tas: 100, bank: 30, kaki: 60, angin: TENANG };
  const jejak = [{ t: 0, x: 0, y: -8, hdg: 0, belok: 0 }, { t: 1, x: 0, y: -7.9, hdg: 0, belok: 0 }];
  const hasil = ulasHolding(jejak, setelan);
  assert.equal(hasil.tibaDiFix, null);
  assert.deepEqual(hasil.putaran, []);
});

test('intercept: course baru tertangkap setelah jarum di tengah dan track-nya sejajar', () => {
  const nilai = buatPenilaiIntercept({ course: 0, arah: 'inbound', toleransi: 2 });
  let s = { ...posisiDari(ASAL, 200, 12), hdg: 45, sisa: 0, tas: 120, bank: 30, t: 0 };
  let hasil;
  let mulaiBelok = false;
  for (let i = 0; i < 4000 && !hasil?.tertangkap; i++) {
    if (!mulaiBelok && s.x > -radiusBelok(120, 30) * (1 - Math.cos(Math.PI / 4))) { mulaiBelok = true; s.sisa = -45; }
    s = langkah(s, TENANG, 0.1);
    hasil = nilai({ t: s.t, x: s.x, y: s.y, track: s.hdg });
    if (!mulaiBelok) assert.equal(hasil.tertangkap, null);
  }
  assert.ok(hasil.tertangkap, 'tidak pernah tertangkap');
  dekat(hasil.lewat, 0, 0.05, 'overshoot');
});

test('intercept: menyeberang tanpa belok tercatat sebagai overshoot, bukan tertangkap', () => {
  const nilai = buatPenilaiIntercept({ course: 0, arah: 'inbound', toleransi: 2 });
  let s = { ...posisiDari(ASAL, 200, 12), hdg: 45, sisa: 0, tas: 120, bank: 30, t: 0 };
  let hasil;
  for (let i = 0; i < 2000; i++) { s = langkah(s, TENANG, 0.1); hasil = nilai({ t: s.t, x: s.x, y: s.y, track: s.hdg }); }
  assert.equal(hasil.tertangkap, null);
  assert.ok(hasil.lewat > 0.5);
});

test('intercept: terbang sejajar tanpa berbuat apa-apa bukan intercept', () => {
  const nilai = buatPenilaiIntercept({ course: 0, arah: 'outbound', toleransi: 5 });
  let s = { ...posisiDari(ASAL, 10, 4), hdg: 0, sisa: 0, tas: 100, bank: 30, t: 0 };
  let hasil;
  for (let i = 0; i < 6000; i++) { s = langkah(s, TENANG, 0.1); hasil = nilai({ t: s.t, x: s.x, y: s.y, track: s.hdg }); }
  assert.equal(hasil.tertangkap, null);
});

test('intercept outbound tertangkap, lalu penyimpangan sesudahnya terlihat', () => {
  const nilai = buatPenilaiIntercept({ course: 0, arah: 'outbound', toleransi: 2 });
  const di = (t, x, y, track = 0) => nilai({ t, x, y, track });
  assert.equal(di(0, 0.05, 5).tertangkap, null);
  assert.equal(di(4, 0.05, 5.1).tertangkap, null, 'belum lima detik');
  assert.equal(di(5, 0.05, 5.2).tertangkap.t, 0);
  assert.equal(di(6, 0.05, 5.3).diCourse, true);
  const hasil = di(60, 0.8, 6);
  assert.equal(hasil.diCourse, false);
  dekat(hasil.simpanganSetelah, 7.6, 0.1);
});

test('intercept: di luar toleransi atau track belum sejajar tidak dihitung', () => {
  for (const [x, track] of [[0.25, 0], [0.05, 20]]) {
    const nilai = buatPenilaiIntercept({ course: 0, arah: 'outbound', toleransi: 2 });
    let hasil;
    for (let t = 0; t < 20; t++) hasil = nilai({ t, x, y: 5, track });
    assert.equal(hasil.tertangkap, null, `x ${x} track ${track}`);
  }
});

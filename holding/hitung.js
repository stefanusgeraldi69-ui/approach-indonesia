// Hitungan simulator holding dan intercept. Tanpa DOM, supaya bisa diuji di Node: web/holding.test.mjs
// Satuan: NM, knot, detik, derajat magnetik. x ke timur, y ke utara. Variasi magnetik dianggap nol.
// Rujukan halaman IFH dan PHAK ditulis lengkap di help.html.

const RAD = Math.PI / 180;
export const STANDARD_RATE = 3;       // derajat per detik, IFH 10-12
export const CDI_PENUH = 12;          // jarum mentok, IFH 9-11
export const CDI_HSI = 10;            // dua titik di HSI G1000. Angkanya dari pengguna G1000, manual Garmin tidak menyebutnya. Lihat help.html
// Tiga batas berikut pilihan simulator ini, bukan dari IFH. Ditulis juga di help.html.
export const ZONA_BATAS = 5;          // derajat dari garis sektor
export const KOREKSI_MAKS = 60;       // derajat koreksi outbound; lebih dari ini polanya tidak lagi berbentuk holding
export const LINTANG_COURSE = 0.3;    // NM dari garis course yang masih disebut di course
const TENANG = { dari: 0, laju: 0 };

export const norm = (a) => ((a % 360) + 360) % 360;
/** Selisih terpendek a - b, antara -180 dan 180. Positif berarti a searah jarum jam dari b. */
export const bedaSudut = (a, b) => { const d = norm(a - b); return d > 180 ? d - 360 : d; };
const vektor = (arah, besar = 1) => ({ x: Math.sin(arah * RAD) * besar, y: Math.cos(arah * RAD) * besar });
const arahVektor = (v) => norm(Math.atan2(v.x, v.y) / RAD);
const vektorAngin = (angin) => vektor(angin.dari + 180, angin.laju);

export const jarak = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const bearingKe = (dari, ke) => arahVektor({ x: ke.x - dari.x, y: ke.y - dari.y });
export const radialDari = (posisi, stasiun) => bearingKe(stasiun, posisi);
export const posisiDari = (stasiun, radial, nm) => { const v = vektor(radial, nm); return { x: stasiun.x + v.x, y: stasiun.y + v.y }; };
/** Posisi terhadap garis course lewat stasiun: maju = searah course, kanan = di kanan garis. */
export const terhadapCourse = (p, course) => {
  const u = vektor(course);
  return { maju: p.x * u.x + p.y * u.y, kanan: p.x * u.y - p.y * u.x };
};

// ---------- Instrumen ----------

/** Tanda TO/FROM. Hanya tergantung OBS dan radial, tidak pada heading (IFH 9-11). */
export function toFrom(obs, radial) {
  const beda = Math.abs(bedaSudut(radial, obs));
  if (Math.abs(beda - 90) < 0.05) return 'OFF';
  return beda < 90 ? 'FROM' : 'TO';
}
/** Simpangan jarum CDI dalam derajat. Positif = jarum ke kanan. */
export function cdi(obs, radial, penuh = CDI_PENUH) {
  const dari = bedaSudut(radial, obs);
  const simpang = Math.abs(dari) <= 90 ? -dari : bedaSudut(radial + 180, obs);
  return Math.max(-penuh, Math.min(penuh, simpang));
}
/** MH + RB = MB (IFH 9-4). */
export const relativeBearing = (heading, bearing) => norm(bearing - heading);

/** Relative bearing dalam kata-kata, untuk kokpit yang tidak punya RBI. */
export function dariHidung(rb) {
  const a = norm(Math.round(rb));
  if (a === 0) return 'on the nose';
  if (a === 180) return 'on the tail';
  return a < 180 ? `${a}° right of the nose` : `${360 - a}° left of the nose`;
}

// ---------- Terbang ----------

/** Laju belok: standard rate, kecuali batas bank tercapai lebih dulu. Rumus rate of turn dari PHAK 5-38. */
export const lajuBelok = (tas, bank) => Math.min(STANDARD_RATE, (1091 * Math.tan(bank * RAD)) / tas);
export const bankUntuk = (tas, laju) => Math.atan((laju * tas) / 1091) / RAD;
export const radiusBelok = (tas, bank) => tas / 3600 / (lajuBelok(tas, bank) * RAD);

/** Panjang vektor tren di HSI elektronik: perubahan heading 6 detik ke depan pada laju belok sekarang (IFH 6-26). */
export const trenHeading = ({ sisa, tas, bank }) => (Math.abs(sisa) < 0.01 ? 0 : Math.sign(sisa) * 6 * lajuBelok(tas, bank));

export function kecepatanDarat(heading, tas, angin) {
  const [u, w] = [vektor(heading, tas), vektorAngin(angin)];
  const v = { x: u.x + w.x, y: u.y + w.y };
  return { gs: Math.hypot(v.x, v.y), track: arahVektor(v) };
}
/** Heading supaya track-nya tepat. null kalau anginnya terlalu kuat. wca negatif = koreksi ke kiri. */
export function koreksiAngin(track, tas, angin) {
  const sisi = (angin.laju * Math.sin((angin.dari - track) * RAD)) / tas;
  if (Math.abs(sisi) >= 1) return null;
  const wca = Math.asin(sisi) / RAD;
  const gs = tas * Math.cos(wca * RAD) - angin.laju * Math.cos((angin.dari - track) * RAD);
  return gs > 0 ? { wca, gs, heading: norm(track + wca) } : null;
}

/**
 * Satu langkah terbang. sisa = derajat belokan yang belum selesai, positif ke kanan.
 * Busurnya dihitung tepat, jadi hasilnya tidak tergantung panjang langkah.
 */
export function langkah(s, angin, dt) {
  const laju = lajuBelok(s.tas, s.bank);
  const kecepatan = s.tas / 3600;
  const w = vektorAngin(angin);
  const selesai = Math.abs(s.sisa) <= laju * dt + 1e-9;
  const waktuBelok = selesai ? Math.abs(s.sisa) / laju : dt;
  const putar = selesai ? s.sisa : Math.sign(s.sisa) * laju * dt;
  let { x, y } = s;
  if (putar) {
    const r = kecepatan / (Math.sign(putar) * laju * RAD);
    const [a, b] = [s.hdg * RAD, (s.hdg + putar) * RAD];
    x += r * (Math.cos(a) - Math.cos(b));
    y += r * (Math.sin(b) - Math.sin(a));
  }
  const lurus = vektor(s.hdg + putar, kecepatan * (dt - waktuBelok));
  return {
    ...s,
    x: x + lurus.x + (w.x * dt) / 3600,
    y: y + lurus.y + (w.y * dt) / 3600,
    hdg: norm(s.hdg + putar),
    sisa: selesai ? 0 : s.sisa - putar,
    t: s.t + dt,
  };
}

// ---------- Holding ----------

export const arahBelok = (belok) => (belok === 'R' ? 1 : -1);
/** Derajat belokan dari satu heading ke heading lain, searah belok. Positif ke kanan. */
const belokKe = (dari, ke, belok) => arahBelok(belok) * norm(arahBelok(belok) * (ke - dari));

/**
 * Entry menurut IFH 10-12, Figure 10-6. arah = arah terbang menuju fix.
 * Belok kiri adalah cerminnya. Tepat di garis batas, IFH tidak menentukan: simulator memilih direct, lalu teardrop.
 */
export function entry(course, belok, arah) {
  const k = arahBelok(belok);
  const beda = norm(k * (arah - course)); // dicerminkan ke holding belok kanan
  const jenis = beda <= 110 || beda >= 290 ? 'direct' : beda <= 180 ? 'teardrop' : 'parallel';
  const batas = [[110, 'direct', 'teardrop'], [180, 'teardrop', 'parallel'], [290, 'parallel', 'direct']]
    .find(([b]) => Math.abs(beda - b) <= ZONA_BATAS);
  const outbound = norm(course + 180);
  return {
    jenis,
    tetangga: batas ? batas.slice(1).find((j) => j !== jenis) : null,
    heading: jenis === 'teardrop' ? norm(outbound - 30 * k) : outbound,
    beda,
  };
}

/** Titik-titik jalur dari serangkaian perintah [belokan dalam derajat, detik terbang lurus]. */
export function lintasan(awal, perintah, angin) {
  let s = { t: 0, ...awal, sisa: 0 };
  const titik = [{ x: s.x, y: s.y }];
  const maju = (dt) => { s = langkah(s, angin, dt); titik.push({ x: s.x, y: s.y }); };
  for (const [putar, detik] of perintah) {
    const lama = Math.abs(putar) / lajuBelok(s.tas, s.bank);
    const n = Math.ceil(lama / 2);
    s.sisa = putar;
    for (let i = 0; i < n; i++) maju(lama / n);
    s.sisa = 0;
    if (detik > 0) maju(detik);
  }
  return titik;
}

/** Racetrack tanpa angin, dimulai dan berakhir di fix. */
export function polaNominal({ course, belok, tas, bank, kaki }) {
  const k = 180 * arahBelok(belok);
  return lintasan({ x: 0, y: 0, hdg: course, tas, bank }, [[k, kaki], [k, kaki]], TENANG);
}

/**
 * Heading dan waktu outbound supaya pola menutup di fix dengan inbound selama `kaki` detik.
 * Dua belokannya berjumlah 360 derajat, jadi tanpa angin saling meniadakan. Yang tersisa hanya
 * hanyutnya angin selama berbelok dan kaki inbound; outbound harus membayar keduanya.
 * null kalau anginnya terlalu kuat untuk pola yang wajar.
 */
export function holdingUntukAngin({ course, belok, tas, bank, kaki, angin }) {
  const masuk = koreksiAngin(course, tas, angin);
  if (!masuk) return null;
  const w = vektorAngin(angin);
  const putaran = 360 / lajuBelok(tas, bank);
  const inbound = vektor(course, masuk.gs * kaki);
  const d = { x: -inbound.x - w.x * putaran, y: -inbound.y - w.y * putaran };
  // (tas * u + w) * waktu = d, dengan q = 1 / waktu
  const [a, b, c] = [d.x ** 2 + d.y ** 2, d.x * w.x + d.y * w.y, w.x ** 2 + w.y ** 2 - tas ** 2];
  if (a < 1e-6 || c >= 0) return null;
  const q = (b + Math.sqrt(b * b - a * c)) / a;
  const headingOutbound = arahVektor({ x: d.x * q - w.x, y: d.y * q - w.y });
  if (Math.abs(bedaSudut(headingOutbound, course + 180)) > KOREKSI_MAKS) return null;

  // Siswa menghitung waktu dari abeam, bukan dari roll-out (IFH 10-12). Terbangkan belokannya untuk mencari abeam.
  const putar = belokKe(masuk.heading, headingOutbound, belok);
  const lamaBelok = Math.abs(putar) / lajuBelok(tas, bank);
  let s = { x: 0, y: 0, hdg: masuk.heading, sisa: putar, tas, bank, t: 0 };
  do s = langkah(s, angin, 0.1);
  while (s.t < 600 && !(terhadapCourse(s, course).maju < 0 && Math.abs(bedaSudut(s.hdg, course + 180)) < 90));
  return {
    headingInbound: masuk.heading, wcaInbound: masuk.wca, headingOutbound,
    detikOutbound: 1 / q,                          // sejak roll-out, untuk menggambar pola
    detikDariAbeam: lamaBelok + 1 / q - s.t,       // sejak abeam, untuk siswa
    rbAbeam: relativeBearing(s.hdg, bearingKe(s, { x: 0, y: 0 })),
    abeamSaatBelok: s.t < lamaBelok - 2,
  };
}

/** Jalur holding yang sudah dikoreksi angin, dari fix kembali ke fix. */
export function polaAngin(setelan) {
  const h = holdingUntukAngin(setelan);
  if (!h) return null;
  const k = arahBelok(setelan.belok);
  const keluar = belokKe(h.headingInbound, h.headingOutbound, setelan.belok);
  return lintasan({ x: 0, y: 0, hdg: h.headingInbound, tas: setelan.tas, bank: setelan.bank },
    [[keluar, h.detikOutbound], [k * 360 - keluar, setelan.kaki]], setelan.angin);
}

// ---------- Intercept ----------

/** Di course: simpangannya dalam toleransi, dekat garisnya, dan di sisi stasiun yang benar. */
export function diCourse(posisi, course, arah, toleransi) {
  const radial = radialDari(posisi, { x: 0, y: 0 });
  return Math.abs(bedaSudut(radial, arah === 'inbound' ? course + 180 : course)) <= toleransi
    && Math.abs(terhadapCourse(posisi, course).kanan) <= LINTANG_COURSE;
}

/** Keadaan sesudah berbelok dari heading sekarang ke heading yang menahan course, termasuk hanyutnya. */
function sesudahBelok(s, course, angin) {
  const sisa = bedaSudut(koreksiAngin(course, s.tas, angin)?.heading ?? course, s.hdg);
  return langkah({ ...s, sisa }, angin, Math.abs(sisa) / lajuBelok(s.tas, s.bank));
}
/** Benar kalau belokan yang dimulai sekarang selesai tepat di garis course, atau sudah melewatinya. */
export function saatnyaBelok(s, course, angin) {
  const kini = terhadapCourse(s, course).kanan;
  return kini * terhadapCourse(sesudahBelok(s, course, angin), course).kanan <= 0;
}

/**
 * Heading intercept menuju course lewat stasiun di (0,0). sudut null = gandakan selisihnya,
 * paling kecil 20 dan paling besar 90 (IFH 9-14). lead = derajat sebelum course saat belokan harus dimulai.
 */
export function intercept({ posisi, course, arah, sudut, tas = 100, bank = 30, angin = TENANG }) {
  const masuk = arah === 'inbound';
  const radial = radialDari(posisi, { x: 0, y: 0 });
  const selisih = Math.abs(bedaSudut(masuk ? radial + 180 : radial, course));
  const pakai = sudut ?? Math.min(90, Math.max(20, 2 * Math.round(selisih)));
  const { maju, kanan } = terhadapCourse(posisi, course);
  const sisi = kanan > 0 ? -1 : 1; // belok ke arah garis course
  const heading = norm(course + sisi * pakai);

  const { gs, track } = kecepatanDarat(heading, tas, angin);
  const laju = terhadapCourse(vektor(track, gs), course);
  const mendekat = laju.kanan * sisi > 1e-6;
  const memotong = mendekat ? maju + (Math.abs(kanan) * laju.maju) / Math.abs(laju.kanan) : NaN;
  const geser = sisi * terhadapCourse(sesudahBelok({ x: 0, y: 0, hdg: heading, tas, bank }, course, angin), course).kanan;
  const lead = mendekat ? Math.atan2(Math.max(0, geser), Math.abs(memotong)) / RAD : 0;
  const rbTercapai = relativeBearing(heading, masuk ? course : course + 180);
  return {
    selisih, sudut: pakai, heading, sisi: sisi > 0 ? 'right' : 'left', maju, memotong, lead,
    rbTercapai, rbMulai: norm(rbTercapai + (masuk ? sisi : -sisi) * lead),
    mungkin: masuk ? memotong < 0 : memotong > 0,
  };
}

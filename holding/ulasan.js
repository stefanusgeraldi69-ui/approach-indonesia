// Membaca jejak terbang dan mencatat apa yang terjadi. Tanpa skor. Tanpa DOM.
import { arahBelok, bedaSudut, diCourse, norm, radialDari, terhadapCourse } from './hitung.js';

const ASAL = { x: 0, y: 0 };
const DEKAT_FIX = 1;       // NM. Lewat lebih jauh dari ini belum dianggap tiba di fix.
const SEJAJAR = 60;        // derajat. Masih dianggap satu kaki walau sedang mengoreksi angin.
const RATA = 3;            // detik sayap rata sebelum roll-out dihitung.
const PUTARAN_MIN = 10;    // detik outbound. Lebih singkat dari ini hanya berputar di fix.

/**
 * jejak: [{ t, x, y, hdg, belok }], belok = -1, 0, atau 1. Fix ada di (0,0).
 * Di hasilnya, rollout dan diFix adalah jarak dari course dalam NM, positif di sisi holding.
 */
export function ulasHolding(jejak, { course, belok }) {
  const k = arahBelok(belok);
  const keluar = norm(course + 180);
  const titik = jejak.map((j) => {
    const { maju, kanan } = terhadapCourse(j, course);
    return { ...j, maju, sisi: k * kanan, d: Math.hypot(j.x, j.y) };
  });
  const cari = (dari, syarat) => { for (let i = dari; i < titik.length; i++) if (syarat(titik[i], i)) return i; return -1; };
  const searah = (p, arah) => Math.abs(bedaSudut(p.hdg, arah)) <= SEJAJAR;
  /** Jumlah belokan antara dua titik. Positif = searah holding. */
  const putar = (a, b) => { let n = 0; for (let i = a + 1; i <= b; i++) n += k * bedaSudut(titik[i].hdg, titik[i - 1].hdg); return n; };
  const rataSejak = (i, batas) => {
    let j = i;
    while (j <= batas && titik[j].t - titik[i].t < RATA) if (titik[j++].belok !== 0) return false;
    return true;
  };

  const hasil = { tibaDiFix: null, entryDiterbangkan: null, entryMungkin: [], putaran: [] };
  const tiba = cari(1, (p, i) => i + 1 < titik.length && p.d < DEKAT_FIX && titik[i + 1].d > p.d && titik[i - 1].d >= p.d);
  if (tiba < 0) return hasil;
  hasil.tibaDiFix = titik[tiba].t;

  /** Dikenali dari belokannya, bukan dari posisinya, supaya angin tidak mengecoh. */
  function kenaliEntry(akhir, berbalik) {
    // Kaki outbound = bagian terpanjang dengan sayap rata, jadi terlambat berbelok tidak mengubah jenisnya.
    let [awalKaki, panjang] = [akhir, 0];
    for (let i = tiba; i <= akhir; i++) {
      if (titik[i].belok !== 0 || !searah(titik[i], keluar)) continue;
      const a = i;
      while (i < akhir && titik[i + 1].belok === 0) i++;
      if (titik[i].t - titik[a].t > panjang) [awalKaki, panjang] = [a, titik[i].t - titik[a].t];
    }
    const masuk = putar(tiba, awalKaki);
    const geser = k * bedaSudut(keluar, titik[awalKaki].hdg); // derajat ke sisi holding
    if (masuk <= -130) return []; // berputar jauh melawan arah holding, bukan salah satu dari ketiga entry
    if (berbalik >= 0 && putar(akhir, berbalik) < 0) return ['parallel'];
    if (masuk >= 55) return geser >= 10 && masuk < 75 ? ['direct', 'teardrop'] : ['direct'];
    if (geser >= 10) return masuk >= 25 ? ['teardrop', 'direct'] : ['teardrop'];
    return ['parallel'];
  }

  for (let awal = tiba, pertama = true; ; pertama = false) {
    // Outbound dihitung dari atas fix atau abeam, mana yang lebih akhir (IFH 10-12).
    const abeam = cari(awal, (p) => p.maju < 0 && Math.abs(bedaSudut(p.hdg, keluar)) < 90);
    if (abeam < 0) break;
    const sejajar = cari(abeam, (p) => searah(p, keluar));
    if (sejajar < 0) break;
    const berbalik = cari(sejajar, (p) => !searah(p, keluar));
    let akhir = berbalik < 0 ? titik.length - 1 : berbalik;
    while (berbalik >= 0 && akhir > abeam && titik[akhir].belok !== 0) akhir--;
    if (pertama) {
      hasil.entryMungkin = kenaliEntry(akhir, berbalik);
      hasil.entryDiterbangkan = hasil.entryMungkin[0] ?? null;
    }
    if (berbalik < 0) break;

    const diFix = cari(berbalik, (p, i) => p.maju >= 0 && titik[i - 1].maju < 0 && Math.abs(bedaSudut(p.hdg, course)) <= 90);
    if (diFix < 0) break;
    // Inbound dihitung sejak sayap rata menghadap course.
    let mulai = diFix;
    while (mulai > berbalik && searah(titik[mulai - 1], course)) mulai--;
    const rata = cari(mulai, (p, i) => i >= diFix || rataSejak(i, diFix));
    if (rata < diFix) mulai = rata;

    const balik = putar(akhir, mulai);
    const entry = pertama ? hasil.entryDiterbangkan : undefined;
    const outbound = titik[akhir].t - titik[abeam].t;
    if (outbound >= PUTARAN_MIN) {
      hasil.putaran.push({
        t: titik[diFix].t, entry, outbound, inbound: titik[diFix].t - titik[mulai].t,
        rollout: titik[mulai].sisi, diFix: titik[diFix].sisi,
        // Entry parallel berbalik melawan arah holding. Selain itu semua belokan harus searah holding.
        arahSalah: pertama ? entry === null || (entry === 'parallel' ? balik > 0 : balik < 0) : balik < 0 || putar(awal, akhir) < 0,
      });
    }
    awal = diFix;
  }
  return hasil;
}

const TAHAN = 5;          // detik jarum harus tetap di tengah
const TRACK_SEJAJAR = 10; // derajat

/**
 * Menilai intercept sambil terbang. Course tertangkap kalau pesawat ada di course
 * dan track-nya sejajar selama lima detik. Sesudah itu simpangannya terus dicatat.
 */
export function buatPenilaiIntercept({ course, arah, toleransi }) {
  const radialTujuan = arah === 'inbound' ? course + 180 : course;
  let sisiAwal = 0;
  let sejak = null;
  const hasil = { simpangan: 0, lintang: 0, diCourse: false, tertangkap: null, lewat: 0, simpanganSetelah: 0 };
  return (s) => {
    const { kanan } = terhadapCourse(s, course);
    const d = Math.hypot(s.x, s.y);
    hasil.simpangan = bedaSudut(radialDari(s, ASAL), radialTujuan);
    hasil.lintang = kanan;
    hasil.diCourse = diCourse(s, course, arah, toleransi);
    sisiAwal ||= Math.sign(kanan);
    if (hasil.tertangkap) {
      // Di dekat stasiun, simpangan kecil pun membuat jarum bergerak jauh.
      if (d > 1 && Math.abs(hasil.simpangan) <= 90) hasil.simpanganSetelah = Math.max(hasil.simpanganSetelah, Math.abs(hasil.simpangan));
      return hasil;
    }
    hasil.lewat = Math.max(hasil.lewat, -sisiAwal * kanan);
    sejak = hasil.diCourse && Math.abs(bedaSudut(s.track, course)) <= TRACK_SEJAJAR ? sejak ?? s.t : null;
    if (sejak !== null && s.t - sejak >= TAHAN) hasil.tertangkap = { t: sejak, jarak: d };
    return hasil;
  };
}

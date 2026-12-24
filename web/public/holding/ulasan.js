// Membaca jejak terbang dan mencatat apa yang terjadi. Tanpa skor. Tanpa DOM.
import { arahBelok, bedaSudut, norm, radialDari, terhadapCourse } from './hitung.js';

const ASAL = { x: 0, y: 0 };
const DEKAT_FIX = 1;       // NM. Lewat lebih jauh dari ini belum dianggap tiba di fix.
const SEJAJAR = 60;        // derajat. Masih dianggap satu kaki walau sedang mengoreksi angin.

/** jejak: [{ t, x, y, hdg, belok }], belok = -1, 0, atau 1. Fix ada di (0,0). */
export function ulasHolding(jejak, { course, belok }) {
  const k = arahBelok(belok);
  const keluar = norm(course + 180);
  const titik = jejak.map((j) => {
    const { maju, kanan } = terhadapCourse(j, course);
    return { ...j, maju, sisi: k * kanan, d: Math.hypot(j.x, j.y) }; // sisi positif = sisi holding
  });
  const cari = (dari, syarat) => { for (let i = dari; i < titik.length; i++) if (syarat(titik[i], i)) return i; return -1; };
  const searah = (p, arah) => Math.abs(bedaSudut(p.hdg, arah)) <= SEJAJAR;

  const tiba = cari(1, (p, i) => i + 1 < titik.length && p.d < DEKAT_FIX && titik[i + 1].d > p.d && titik[i - 1].d >= p.d);
  if (tiba < 0) return { tibaDiFix: null, entryDiterbangkan: null, putaran: [], outboundTerakhir: null };

  const putaran = [];
  let outboundTerakhir = null;
  for (let awal = tiba; ;) {
    // Outbound dihitung dari atas fix atau abeam, mana yang lebih akhir (IFH 10-12).
    const abeam = cari(awal, (p) => p.maju < 0 && Math.abs(bedaSudut(p.hdg, keluar)) < 90);
    if (abeam < 0) break;
    const keluarSejajar = cari(abeam, (p) => searah(p, keluar));
    if (keluarSejajar < 0) break;
    const berbalik = cari(keluarSejajar, (p) => !searah(p, keluar));
    let akhir = berbalik < 0 ? titik.length - 1 : berbalik;
    while (berbalik >= 0 && akhir > abeam && titik[akhir].belok !== 0) akhir--;
    const outbound = titik[akhir].t - titik[abeam].t;
    if (berbalik < 0) { outboundTerakhir = outbound; break; }

    const diFix = cari(berbalik, (p, i) => p.maju >= 0 && titik[i - 1].maju < 0 && Math.abs(bedaSudut(p.hdg, course)) <= 90);
    if (diFix < 0) break;
    // Inbound dihitung sejak pertama kali sayap rata menghadap course.
    let mulai = diFix;
    while (mulai > berbalik && searah(titik[mulai - 1], course)) mulai--;
    const rata = cari(mulai, (p, i) => p.belok === 0 || i >= diFix);
    if (rata < diFix) mulai = rata;
    const kaki = titik.slice(mulai, diFix + 1);
    putaran.push({
      t: titik[diFix].t, outbound, inbound: titik[diFix].t - titik[mulai].t,
      rollout: titik[mulai].sisi, diFix: titik[diFix].sisi,
      simpanganMaks: Math.max(...kaki.map((p) => Math.abs(p.sisi))),
    });
    awal = diFix;
  }
  return { tibaDiFix: titik[tiba].t, entryDiterbangkan: kenaliEntry(titik, tiba, k, keluar), putaran, outboundTerakhir };
}

// Dikenali dari belokannya, bukan dari posisinya, supaya angin tidak mengecoh.
function kenaliEntry(titik, tiba, k, keluar) {
  let putar = 0;
  for (let i = tiba + 1; i < titik.length; i++) {
    putar += k * bedaSudut(titik[i].hdg, titik[i - 1].hdg);
    if (titik[i].belok !== 0 || titik[i].t < titik[tiba].t + 5 || Math.abs(bedaSudut(titik[i].hdg, keluar)) > SEJAJAR) continue;
    if (putar >= 55) return 'direct';
    return k * bedaSudut(keluar, titik[i].hdg) >= 15 ? 'teardrop' : 'parallel';
  }
  return null;
}

const TAHAN = 5;          // detik jarum harus tetap di tengah
const TRACK_SEJAJAR = 10; // derajat

/**
 * Menilai intercept sambil terbang. Course tertangkap kalau simpangannya di dalam toleransi
 * dan track-nya sejajar course selama lima detik.
 */
export function buatPenilaiIntercept({ course, arah, toleransi }) {
  const radialTujuan = arah === 'inbound' ? course + 180 : course;
  let sisiAwal = 0;
  let sejak = null;
  const hasil = { simpangan: 0, lintang: 0, tertangkap: null, lewat: 0, simpanganSetelah: 0 };
  return (s) => {
    const { kanan } = terhadapCourse(s, course);
    const d = Math.hypot(s.x, s.y);
    hasil.simpangan = bedaSudut(radialDari(s, ASAL), radialTujuan);
    hasil.lintang = kanan;
    sisiAwal ||= Math.sign(kanan);
    const diCourse = Math.abs(hasil.simpangan) <= toleransi;
    if (hasil.tertangkap) {
      // Di dekat stasiun, simpangan kecil pun membuat jarum bergerak jauh.
      if (d > 1 && Math.abs(hasil.simpangan) <= 90) hasil.simpanganSetelah = Math.max(hasil.simpanganSetelah, Math.abs(hasil.simpangan));
      return hasil;
    }
    hasil.lewat = Math.max(hasil.lewat, -sisiAwal * kanan);
    sejak = diCourse && Math.abs(bedaSudut(s.track, course)) <= TRACK_SEJAJAR ? sejak ?? s.t : null;
    if (sejak !== null && s.t - sejak >= TAHAN) hasil.tertangkap = { t: sejak, jarak: d };
    return hasil;
  };
}

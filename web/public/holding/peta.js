// Peta dari atas, utara di atas, digambar di canvas.
import { arahBelok, posisiDari } from './hitung.js';

const RAD = Math.PI / 180;
const ASAL = { x: 0, y: 0 };
const WARNA = { teks: '#f5f5f7', redup: '#a1a1a8', samar: '#7f7f86', garis: '#3a3a3e', halus: '#242427', jejak: '#d6d6db', pola: '#8e8e96', kuning: '#ffcc00', sorot: 'rgb(255 255 255 / .07)' };
const NAMA = { direct: 'Direct', teardrop: 'Teardrop', parallel: 'Parallel' };

export function buatPeta(canvas) {
  const c = canvas.getContext('2d');
  let lebar = 0; let tinggi = 0;
  let pandang = null;       // { x, y, skala } dalam NM dan px per NM
  let zoom = 1;
  let terkunci = false;

  const px = (p) => [lebar / 2 + (p.x - pandang.x) * pandang.skala, tinggi / 2 - (p.y - pandang.y) * pandang.skala];
  const garis = (titik, warna, tebal, putus = []) => {
    if (titik.length < 2) return;
    c.beginPath();
    titik.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...px(p)));
    c.strokeStyle = warna; c.lineWidth = tebal; c.setLineDash(putus); c.stroke(); c.setLineDash([]);
  };
  const teks = (isi, x, y, warna = WARNA.redup, rata = 'center', tebal = 400) => {
    c.font = `${tebal} 13px ${getComputedStyle(canvas).fontFamily}`;
    c.textAlign = rata; c.textBaseline = 'middle';
    c.lineWidth = 4; c.strokeStyle = '#000'; c.lineJoin = 'round'; c.strokeText(isi, x, y);
    c.fillStyle = warna; c.fillText(isi, x, y);
  };

  function ukur() {
    const [w, h, r] = [canvas.clientWidth, canvas.clientHeight, devicePixelRatio || 1];
    if (canvas.width !== Math.round(w * r) || canvas.height !== Math.round(h * r)) {
      canvas.width = Math.round(w * r); canvas.height = Math.round(h * r);
    }
    [lebar, tinggi] = [w, h];
    c.setTransform(r, 0, 0, r, 0, 0);
  }

  function bidik(titik, langsung) {
    if (terkunci && pandang) return;
    const [xs, ys] = [titik.map((p) => p.x), titik.map((p) => p.y)];
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const tuju = {
      x: (x0 + x1) / 2, y: (y0 + y1) / 2,
      skala: Math.min((lebar - 110) / Math.max(x1 - x0, 3), (tinggi - 120) / Math.max(y1 - y0, 3), 130) * zoom,
    };
    if (!pandang || langsung) { pandang = tuju; return; }
    for (const k of ['x', 'y', 'skala']) pandang[k] += (tuju[k] - pandang[k]) * 0.08;
  }

  /** Tulisan di sepanjang satu arah dari stasiun, digeser mendekat kalau terpotong tepi peta. */
  const muat = (x, y, m = 34) => x > m && x < lebar - m && y > 16 && y < tinggi - 16;

  function cincinJarak(k) {
    const langkahNm = [1, 2, 5, 10, 20].find((n) => n * pandang.skala >= 70) ?? 50;
    const [x, y] = px(ASAL);
    const terjauh = Math.hypot(lebar, tinggi) / pandang.skala + Math.hypot(pandang.x, pandang.y);
    const cincin = [];
    for (let r = langkahNm; r < terjauh; r += langkahNm) {
      c.beginPath(); c.arc(x, y, r * pandang.skala, 0, 7); c.strokeStyle = WARNA.halus; c.lineWidth = 1; c.stroke();
      cincin.push(r);
    }
    // Angkanya sebisa mungkin di sisi luar holding, jauh dari garis course dan nama sektor.
    const dasar = k.course + (k.mode === 'intercept' && k.arah === 'outbound' ? 0 : 180);
    const angka = [78, 35, -78, -35].map((geser) => {
      const a = (dasar + geser * arahBelok(k.belok)) * RAD;
      return cincin.map((r) => [r, x + Math.sin(a) * r * pandang.skala, y - Math.cos(a) * r * pandang.skala]).filter(([, tx, ty]) => muat(tx, ty));
    });
    for (const [r, tx, ty] of angka.find((d) => d.length > 1) ?? angka[0]) teks(`${r} NM`, tx, ty, WARNA.samar);
  }

  function sektor(k) {
    const b = arahBelok(k.belok);
    const [x, y] = px(ASAL);
    const r = Math.min(lebar, tinggi) * 0.42;
    // Sudutnya posisi dilihat dari fix, jadi arah datang ditambah 180.
    const dari = (beda) => k.course + b * beda + 180;
    const ruas = { direct: [-70, 110], teardrop: [110, 180], parallel: [180, 290] };
    if (k.entryJenis) {
      const [a0, a1] = ruas[k.entryJenis].map((q) => (dari(q) - 90) * RAD);
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, r, Math.min(a0, a1), Math.max(a0, a1)); c.closePath();
      c.fillStyle = WARNA.sorot; c.fill();
    }
    for (const q of [110, 180, 290]) {
      const a = dari(q) * RAD;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r);
      c.strokeStyle = WARNA.samar; c.lineWidth = 1; c.setLineDash([5, 5]); c.stroke(); c.setLineDash([]);
    }
    for (const [jenis, [q0, q1]] of Object.entries(ruas)) {
      const a = dari((q0 + q1) / 2 + (jenis === 'direct' ? 22 : 0)) * RAD;
      const f = [0.8, 0.65, 0.5].find((n) => muat(x + Math.sin(a) * r * n, y - Math.cos(a) * r * n, 44));
      const terpilih = k.entryJenis === jenis;
      if (f) teks(NAMA[jenis], x + Math.sin(a) * r * f, y - Math.cos(a) * r * f, terpilih ? WARNA.teks : WARNA.redup, 'center', terpilih ? 600 : 400);
    }
  }

  function stasiun(jenis, arahNama) {
    const [x, y] = px(ASAL);
    c.fillStyle = '#000'; c.strokeStyle = WARNA.teks; c.lineWidth = 2;
    if (jenis === 'VOR') {
      c.beginPath();
      for (let i = 0; i < 6; i++) c[i ? 'lineTo' : 'moveTo'](x + 9 * Math.cos(i * 60 * RAD), y + 9 * Math.sin(i * 60 * RAD));
      c.closePath(); c.fill(); c.stroke();
    } else {
      for (const r of [6, 10]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.setLineDash([2, 2.500]); c.stroke(); }
      c.setLineDash([]);
    }
    c.beginPath(); c.arc(x, y, 2.200, 0, 7); c.fillStyle = WARNA.teks; c.fill();
    teks(jenis, x + Math.sin(arahNama * RAD) * 30, y - Math.cos(arahNama * RAD) * 24, WARNA.teks, 'center', 600);
  }

  function panahCourse(p, arah) {
    const [x, y] = px(p);
    c.save(); c.translate(x, y); c.rotate(arah * RAD);
    c.beginPath(); c.moveTo(0, -7); c.lineTo(5.500, 5); c.lineTo(-5.500, 5); c.closePath();
    c.fillStyle = WARNA.pola; c.fill(); c.restore();
  }

  function pesawat(p) {
    const [x, y] = px(p);
    c.save(); c.translate(x, y); c.rotate(p.hdg * RAD);
    c.fillStyle = WARNA.kuning; c.strokeStyle = '#000'; c.lineWidth = 2;
    const b = new Path2D('M0 -13 L2.500 -4 L13 2 L13 5 L2.500 2.500 L1.800 9 L5 11.500 L5 13.500 L0 12 L-5 13.500 L-5 11.500 L-1.800 9 L-2.500 2.500 L-13 5 L-13 2 L-2.500 -4 Z');
    c.stroke(b); c.fill(b); c.restore();
  }

  function angin(a) {
    const y = 24;
    const isi = a.laju > 0 ? `Wind ${String(a.dari || 360).padStart(3, '0')}/${String(a.laju).padStart(2, '0')}` : 'No wind';
    teks(isi, lebar - 16, y, WARNA.teks, 'right');
    if (!a.laju) return;
    c.save(); c.translate(lebar - 16 - c.measureText(isi).width - 20, y); c.rotate((a.dari + 180) * RAD);
    c.strokeStyle = WARNA.teks; c.lineWidth = 1.800; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    c.moveTo(0, 10); c.lineTo(0, -10); c.moveTo(-4.500, -4.500); c.lineTo(0, -10); c.lineTo(4.500, -4.500); c.stroke(); c.restore();
  }

  return {
    /** k: { mode, stasiun, course, arah, belok, pola, polaAngin, sektor, entryJenis, posisi, jejak, angin, headingSaran, semuaJejak } */
    gambar(k, langsung = false) {
      ukur();
      if (!lebar || !tinggi) return;
      const arahGaris = k.mode === 'intercept' && k.arah === 'outbound' ? k.course : k.course + 180;
      bidik([ASAL, ...(k.pola ?? [posisiDari(ASAL, arahGaris, 6)]), ...(k.posisi ? [k.posisi] : []), ...(k.semuaJejak ? k.jejak : [])], langsung);
      c.fillStyle = '#000'; c.fillRect(0, 0, lebar, tinggi);
      cincinJarak(k);
      if (k.sektor) sektor(k);
      const jauh = (Math.hypot(lebar, tinggi) * 1.5) / pandang.skala;
      garis([ASAL, posisiDari(ASAL, arahGaris, jauh)], WARNA.pola, k.mode === 'intercept' ? 2 : 1);
      if (k.mode === 'intercept') {
        garis([ASAL, posisiDari(ASAL, arahGaris + 180, jauh)], WARNA.garis, 1);
        for (const n of [2.500, 6]) panahCourse(posisiDari(ASAL, arahGaris, n), k.course);
        if (k.posisi && k.headingSaran != null) garis([k.posisi, posisiDari(k.posisi, k.headingSaran, jauh)], WARNA.pola, 1, [3, 5]);
      }
      if (k.pola) {
        garis(k.pola, WARNA.pola, 2.500);
        panahCourse(posisiDari(ASAL, arahGaris, Math.hypot(k.pola.at(-2).x, k.pola.at(-2).y) / 2), k.course);
      }
      if (k.polaAngin) garis(k.polaAngin, WARNA.teks, 1.500, [6, 5]);
      if (k.jejak?.length) {
        // Penerbangan panjang ditipiskan supaya tetap lancar digambar.
        const tiap = Math.ceil(k.jejak.length / 3000);
        const titik = tiap > 1 ? k.jejak.filter((_, i) => i % tiap === 0) : k.jejak;
        garis(k.posisi ? [...titik, k.posisi] : titik, WARNA.jejak, 2);
        let berikut = 60;
        for (const p of k.jejak) if (p.t >= berikut) { // titik tiap menit
          const [x, y] = px(p); c.beginPath(); c.arc(x, y, 3, 0, 7); c.fillStyle = WARNA.teks; c.fill(); berikut += 60;
        }
      }
      stasiun(k.stasiun, k.course - 40 * arahBelok(k.belok));
      if (k.posisi) pesawat(k.posisi);
      angin(k.angin);
      teks('North up', 16, 24, WARNA.samar, 'left');
    },
    keDunia(ev) {
      const r = canvas.getBoundingClientRect();
      return { x: pandang.x + (ev.clientX - r.left - lebar / 2) / pandang.skala, y: pandang.y - (ev.clientY - r.top - tinggi / 2) / pandang.skala };
    },
    kunci(ya) { terkunci = ya; },
    perbesar(kali) { zoom = kali === 0 ? 1 : Math.min(6, Math.max(0.3, zoom * kali)); },
    ulang() { pandang = null; zoom = 1; terkunci = false; },
  };
}

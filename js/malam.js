// Pembuka halaman depan: final approach malam hari, dilihat dari kokpit.
// Semuanya titik cahaya di ruang tiga dimensi (satuan meter) yang diproyeksikan ke kanvas.
// x ke kanan, z menjauh dari kamera, z = 0 di threshold.
import { gerakDikurangi } from './alat.js';

const GLIDE = Math.tan((3 * Math.PI) / 180);
const JAUH = 2300;
const DEKAT = 190;

// Acak yang selalu sama, supaya pemandangannya tidak berubah tiap dibuka.
function pengacak(benih) {
  let a = benih;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lampuBandara() {
  const l = [];
  const pasang = (x, z, warna, kuat = 1) => l.push({ x, z, warna, kuat });
  for (let z = 0; z <= 3000; z += 60) for (const x of [-24, 24]) pasang(x, z, z > 2400 ? 'kuning' : 'putih', 1);
  for (let z = 15; z <= 3000; z += 30) pasang(0, z, z > 2700 ? 'merah' : 'putih', 0.55);
  for (let z = 30; z <= 900; z += 60) for (const s of [-1, 1]) for (const x of [9, 10.5, 12]) pasang(s * x, z, 'putih', 0.5);
  for (let x = -24; x <= 24; x += 3) pasang(x, -2, 'hijau', 1);
  for (const s of [-1, 1]) for (let x = 27; x <= 39; x += 3) pasang(s * x, -2, 'hijau', 0.9);
  for (let x = -24; x <= 24; x += 6) pasang(x, 3002, 'merah', 1);
  // Lampu approach 900 meter dengan lima palang.
  for (let z = -30; z >= -900; z -= 30) for (const x of [-2, 0, 2]) pasang(x, z, 'putih', 0.95);
  for (const [z, lebar] of [[-150, 11], [-300, 15], [-450, 19], [-600, 23], [-750, 27]]) for (let x = 4; x <= lebar; x += 2.7) for (const s of [-1, 1]) pasang(s * x, z, 'putih', 0.9);
  // PAPI di kiri: dua putih dan dua merah berarti tepat di glide path.
  [[-39, 'merah'], [-48, 'merah'], [-57, 'putih'], [-66, 'putih']].reverse().forEach(([x, w]) => pasang(x, 300, w, 1.9));
  // Taxiway.
  for (let z = 60; z <= 2900; z += 55) for (const x of [150, 173]) pasang(x, z, 'biru', 0.6);
  for (const z of [90, 800, 1500, 2300, 2850]) for (let x = 36; x < 150; x += 19) { pasang(x, z, 'biru', 0.5); pasang(x, z + 23, 'biru', 0.5); }
  return l;
}

function lampuKota() {
  const r = pengacak(21);
  const l = [];
  const bebas = (x, z) => Math.abs(x) < 520 && z > -1700 && z < 3900;
  const pasang = (x, z, kuat) => { if (!bebas(x, z)) l.push({ x, z, kuat, warna: r() < 0.72 ? '255,186,112' : r() < 0.7 ? '255,232,205' : '190,214,255', kedip: r() * 6.3 }); };
  const pusat = Array.from({ length: 62 }, () => [(r() - 0.5) * 22000, 1500 + r() * 21000, 300 + r() * 1500]);
  for (const [cx, cz, sebar] of pusat) {
    const n = 60 + r() * 80;
    for (let i = 0; i < n; i++) pasang(cx + (r() + r() + r() - 1.5) * sebar, cz + (r() + r() + r() - 1.5) * sebar, 0.35 + r() * 0.65);
  }
  for (let i = 0; i < 700; i++) pasang((r() - 0.5) * 9000, -2900 + r() * 8000, 0.25 + r() * 0.45);
  // Jalan: deretan lampu yang berkelok.
  for (let j = 0; j < 15; j++) {
    let x = (r() - 0.5) * 9000; let z = -2600 + r() * 3000; let arah = (r() - 0.5) * 1.6;
    for (let i = 0; i < 130; i++) { x += Math.sin(arah) * 62; z += Math.cos(arah) * 62; arah += (r() - 0.5) * 0.16; pasang(x, z, 0.6); }
  }
  return l;
}

const RGB = { putih: '255,244,224', kuning: '255,196,84', merah: '255,64,48', hijau: '70,255,150', biru: '88,132,255' };

function buatPendar(rgb) {
  const k = document.createElement('canvas');
  k.width = k.height = 64;
  const c = k.getContext('2d');
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.1, `rgba(${rgb},.95)`);
  g.addColorStop(0.28, `rgba(${rgb},.28)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  return k;
}

// Siluet gunung: gabungan kerucut landai dan bukit kecil. Hasilnya tinggi dalam pecahan layar.
const kerucut = (x, pusat, tinggi, lebar) => { const d = Math.abs(x - pusat) / lebar; return d > 1 ? 0 : tinggi * (1 - d) ** 1.75; };
const GUNUNG = [
  [(x) => 0.018 + kerucut(x, 0.17, 0.125, 0.3) + kerucut(x, 0.86, 0.085, 0.27) + 0.006 * Math.sin(x * 23) + 0.004 * Math.sin(x * 51 + 1), '#17203a'],
  [(x) => 0.012 + kerucut(x, 0.68, 0.05, 0.3) + kerucut(x, 0.02, 0.05, 0.24) + 0.005 * Math.sin(x * 31 + 2) + 0.003 * Math.sin(x * 77), '#0d1326'],
];

export function malam(kanvas, kemajuan) {
  const c = kanvas.getContext('2d', { alpha: false });
  const bandara = lampuBandara();
  const kota = lampuKota();
  const pendar = Object.fromEntries(Object.entries(RGB).map(([k, v]) => [k, buatPendar(v)]));
  const r = pengacak(5);
  const bintang = Array.from({ length: 150 }, () => [r() * 1.2 - 0.1, r() ** 1.4 * 0.5, 0.2 + r() * 0.6, r() * 6.3]);
  let [L, T] = [0, 0];
  let posisi = 0; let miring = 0; let tetikus = 0; let bingkai = 0; let tampak = true;

  const ukur = () => {
    const skala = Math.min(devicePixelRatio || 1, 2);
    L = kanvas.clientWidth; T = kanvas.clientHeight;
    kanvas.width = Math.round(L * skala); kanvas.height = Math.round(T * skala);
    c.setTransform(skala, 0, 0, skala, 0, 0);
  };

  function gambar(waktu) {
    const D = JAUH * (DEKAT / JAUH) ** posisi;
    const tinggi = (D + 300) * GLIDE;
    const f = T * 2.8;
    const cakrawala = T * (0.63 - 0.05 * posisi);
    const cx = L / 2;
    c.save();
    c.translate(cx, cakrawala); c.rotate(miring); c.translate(-cx, -cakrawala);

    const langit = c.createLinearGradient(0, -40, 0, cakrawala);
    [[0, '#04060d'], [0.45, '#0a1128'], [0.75, '#1a2549'], [0.91, '#4b3f5e'], [0.975, '#9a6257'], [1, '#d08a58']].forEach(([p, w]) => langit.addColorStop(p, w));
    c.fillStyle = langit;
    c.fillRect(-90, -90, L + 180, cakrawala + 91);
    for (const [x, y, a, fase] of bintang) {
      c.fillStyle = `rgba(225,232,255,${a * (0.75 + 0.25 * Math.sin(waktu / 900 + fase))})`;
      c.fillRect(x * L, y * T, 1.3, 1.3);
    }
    for (const [bentuk, warna] of GUNUNG) {
      c.beginPath(); c.moveTo(-90, cakrawala + 2);
      for (let x = -90; x <= L + 90; x += 5) c.lineTo(x, cakrawala - bentuk(x / L) * T);
      c.lineTo(L + 90, cakrawala + 2); c.fillStyle = warna; c.fill();
    }
    const tanah = c.createLinearGradient(0, cakrawala, 0, T);
    tanah.addColorStop(0, '#0e1427'); tanah.addColorStop(0.3, '#080b16'); tanah.addColorStop(1, '#030408');
    c.fillStyle = tanah;
    c.fillRect(-90, cakrawala, L + 180, T - cakrawala + 90);

    // Pendar kota di kaki gunung.
    const kabut = c.createLinearGradient(0, cakrawala - 26, 0, cakrawala + 46);
    kabut.addColorStop(0, 'rgba(255,176,104,0)'); kabut.addColorStop(0.4, 'rgba(255,176,104,.13)'); kabut.addColorStop(1, 'rgba(255,176,104,0)');
    c.fillStyle = kabut;
    c.fillRect(-90, cakrawala - 26, L + 180, 72);

    const titik = (x, z) => { const j = z + D; return [cx + (x * f) / j, cakrawala + (tinggi * f) / j, j]; };
    // Permukaan runway, samar terkena lampunya sendiri.
    const a = titik(-23, Math.max(0, 12 - D)); const b = titik(23, Math.max(0, 12 - D)); const d = titik(23, 3000); const e = titik(-23, 3000);
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath();
    c.fillStyle = '#12151f'; c.fill();

    for (const k of kota) {
      const j = k.z + D;
      if (j < 260) continue;
      const x = cx + (k.x * f) / j;
      if (x < -90 || x > L + 90) continue;
      const y = cakrawala + (tinggi * f) / j;
      const u = Math.min(3, 1.1 + 1900 / j);
      c.fillStyle = `rgba(${k.warna},${k.kuat * (0.86 + 0.14 * Math.sin(waktu / 430 + k.kedip)) * Math.min(1, 0.5 + 6000 / j)})`;
      c.fillRect(x - u / 2, y - u / 2, u, u);
    }

    c.globalCompositeOperation = 'lighter';
    const nyala = (x, z, warna, kuat) => {
      const j = z + D;
      if (j < 26) return;
      const px = cx + (x * f) / j; const py = cakrawala + (tinggi * f) / j;
      if (px < -120 || px > L + 120 || py > T + 120) return;
      const u = Math.min(70, 2.6 + (1.5 * f) / j) * (0.62 + 0.38 * kuat);
      c.globalAlpha = Math.min(1, kuat * (0.55 + 900 / j));
      c.drawImage(pendar[warna], px - u, py - u, u * 2, u * 2);
    };
    for (const k of bandara) nyala(k.x, k.z, k.warna, k.kuat);
    // Lampu kilat berurutan yang berlari ke threshold, dua kali tiap detik.
    const lari = ((waktu / 500) % 1) * 1.35;
    for (let i = 0; i < 21; i++) {
      const selisih = lari - i / 21;
      if (selisih >= 0 && selisih < 0.09) nyala(0, -900 + i * 30, 'putih', 2.6 * (1 - selisih / 0.09));
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
    c.restore();
  }

  const langkah = (waktu) => {
    bingkai = 0;
    if (!kanvas.isConnected) { bersihkan(); return; }
    posisi += (kemajuan() - posisi) * 0.12;
    miring += (tetikus * 0.028 + Math.sin(waktu / 3100) * 0.004 - miring) * 0.05;
    gambar(waktu);
    if (tampak) bingkai = requestAnimationFrame(langkah);
  };
  const jalan = () => { if (!bingkai && tampak && !gerakDikurangi()) bingkai = requestAnimationFrame(langkah); };
  const saatTetikus = (e) => { tetikus = e.clientX / innerWidth - 0.5; };
  const pengamat = new IntersectionObserver(([e]) => { tampak = e.isIntersecting; jalan(); });
  const pengukur = new ResizeObserver(() => { ukur(); if (gerakDikurangi() || !tampak) gambar(1200); });
  function bersihkan() { pengamat.disconnect(); pengukur.disconnect(); removeEventListener('pointermove', saatTetikus); }

  addEventListener('pointermove', saatTetikus, { passive: true });
  pengamat.observe(kanvas);
  pengukur.observe(kanvas);
}

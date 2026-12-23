import { svg } from './alat.js';

// Runway malam dilihat dari final. PAPI dua putih dua merah: tepat di glide path.
export function gambarRunway() {
  const g = svg('svg', { viewBox: '0 0 400 250', class: 'runway', 'aria-hidden': 'true' });
  const lampu = (cx, cy, r, fill, kelas = '') => svg('circle', { cx, cy, r, fill, class: kelas });
  const HORIZON = 46;
  const y = (s) => HORIZON + s * 84; // s = 0 di horizon, 1 di threshold
  const x = (sisi, s) => 200 + sisi * s * 46;

  g.append(svg('defs', {}, svg('linearGradient', { id: 'fajar', x1: 0, y1: 0, x2: 0, y2: 1 },
    svg('stop', { offset: 0, 'stop-color': '#0e1b4d' }), svg('stop', { offset: 1, 'stop-color': '#2f4fae' }))));
  g.append(svg('rect', { x: -1600, y: 0, width: 3200, height: HORIZON, fill: 'url(#fajar)' }));
  g.append(svg('path', { d: 'M-1600 46 L-1600 38 L-900 40 L-840 30 L-790 38 L-640 41 L-560 34 L-500 40 L-430 31 L-385 37 L-340 22 L-300 33 L-262 27 L-205 39 L-120 41 L-70 35 L-30 40 L20 40 L58 28 L84 35 L118 20 L156 38 L196 42 L262 41 L300 33 L330 37 L372 26 L410 40 L520 36 L600 41 L690 29 L760 40 L1600 38 L1600 46 Z', fill: '#0a1438' }));
  for (const [a, b] of [[22, 52], [38, 57], [61, 51], [83, 60], [291, 53], [318, 59], [341, 51], [366, 56], [384, 52]]) g.append(lampu(a, b, 0.9, '#ffc78f'));

  g.append(svg('path', { d: `M${x(-1, 0.16)} ${y(0.16)} L${x(1, 0.16)} ${y(0.16)} L${x(1, 1)} ${y(1)} L${x(-1, 1)} ${y(1)} Z`, fill: '#081030' }));
  for (const [a, b] of [[0.2, 0.235], [0.28, 0.33], [0.39, 0.46], [0.54, 0.63], [0.73, 0.83]]) {
    const l = 46 * 0.035;
    g.append(svg('path', { d: `M${200 - a * l} ${y(a)} L${200 + a * l} ${y(a)} L${200 + b * l} ${y(b)} L${200 - b * l} ${y(b)} Z`, fill: '#e8eeff' }));
  }
  for (const s of [0.16, 0.2, 0.25, 0.32, 0.41, 0.53, 0.69, 0.88]) {
    for (const sisi of [-1.06, 1.06]) g.append(lampu(x(sisi, s), y(s), 0.7 + s * 1.3, '#fff'));
  }
  for (let i = -5; i <= 5; i++) g.append(lampu(200 + i * 9.4, y(1) + 1, 2, '#4ade80'));
  ['#fff', '#fff', '#ff5a5a', '#ff5a5a'].forEach((w, i) => g.append(lampu(112 + i * 9, y(0.72), 2.6, w)));

  // Approach lights menyala berurutan menuju threshold.
  [238, 214, 194, 177, 163, 151].forEach((b, i) => {
    const skala = (b - HORIZON) / 84;
    const lebar = i === 2 ? 5 : 2;
    const grup = svg('g', { class: 'kilat', style: `animation-delay:${i * 0.09}s` });
    for (let k = -lebar; k <= lebar; k++) grup.append(lampu(200 + k * 5.4 * skala, b, 1.15 * skala, '#fff'));
    g.append(grup);
  });
  return g;
}

const PESAWAT = 'M12 0 C10 -2.4 7 -3 4 -3 L-7 -3 L-11 -8 L-13.5 -8 L-11.5 -1.5 C-9 1.6 -4 2 0 2 L8 2 C10.5 2 12 1.2 12 0 Z M2 0.5 L-5 5 L-2.5 5 L5 0.5 Z';
let posisiPesawat = null;
export const ulangPesawat = () => { posisiPesawat = null; };

// Tiap soal adalah satu lampu di glide path. Pesawat turun dari soal pertama ke runway.
export function gambarProfil(sesi, denganPesawat = true) {
  const n = sesi.ids.length;
  const titik = (i) => {
    const t = n === 1 ? 1 : i / (n - 1);
    return [14 + t * 294, 16 + t * 36];
  };
  const r = n > 24 ? 2.4 : 3.5;
  const g = svg('svg', { viewBox: '0 0 360 62', class: 'profil', 'aria-hidden': 'true' });
  const [x0, y0] = titik(0);
  g.append(
    svg('line', { class: 'lintasan', x1: x0, y1: y0, x2: 324, y2: 58 }),
    svg('line', { class: 'tanah', x1: 0, y1: 59, x2: 360, y2: 59 }),
    svg('line', { class: 'landasan', x1: 320, y1: 59, x2: 360, y2: 59 }),
  );
  sesi.ids.forEach((id, i) => {
    const [x, y] = titik(i);
    const h = sesi.hasil[id];
    if (h && !h.benar) {
      const s = r * 0.85;
      g.append(svg('path', { class: 'silang', d: `M${x - s} ${y - s} L${x + s} ${y + s} M${x - s} ${y + s} L${x + s} ${y - s}` }));
    } else {
      g.append(svg('circle', { class: `lampu ${h ? 'benar' : sesi.jawaban[id] ? 'terisi' : ''}`, cx: x, cy: y, r }));
    }
  });
  if (!denganPesawat) return g;

  const tujuan = titik(sesi.ke);
  const letak = ([a, b]) => `translate(${a}px, ${b - 11}px) rotate(7deg)`;
  const pesawat = svg('path', { class: 'pesawat', d: PESAWAT });
  pesawat.style.transform = letak(posisiPesawat ?? tujuan);
  g.append(pesawat);
  requestAnimationFrame(() => requestAnimationFrame(() => { pesawat.style.transform = letak(tujuan); }));
  posisiPesawat = tujuan;
  return g;
}

// Holding standar (belok kanan) dilihat dari atas, inbound course 360, lengkap dengan sektor entry.
// Garis pembagi sektor membentuk sudut 70 derajat terhadap inbound course.
export function gambarHolding() {
  const g = svg('svg', { viewBox: '0 0 400 330', class: 'holding', role: 'img', 'aria-label': 'Holding pattern standar dengan belok kanan dan tiga sektor entry: direct, teardrop, dan parallel' });
  const [fx, fy, R] = [180, 130, 118];
  const arah = (deg, r) => [fx + r * Math.sin(deg * Math.PI / 180), fy - r * Math.cos(deg * Math.PI / 180)];
  // Sektor digambar menurut arah DATANGNYA pesawat (posisi terhadap fix), bukan heading.
  const sektor = (dari, sampai, kelas) => {
    const [x1, y1] = arah(dari, R);
    const [x2, y2] = arah(sampai, R);
    return svg('path', { class: kelas, d: `M${fx} ${fy} L${x1} ${y1} A${R} ${R} 0 ${sampai - dari > 180 ? 1 : 0} 1 ${x2} ${y2} Z` });
  };
  const tulis = (x, y, teks, kelas = '') => { const t = svg('text', { x, y, class: kelas, 'text-anchor': 'middle' }); t.textContent = teks; return t; };
  g.append(
    sektor(110, 290, 'sektor direct'),
    sektor(290, 360, 'sektor teardrop'),
    sektor(0, 110, 'sektor parallel'),
    svg('path', { class: 'lintas', d: `M${fx} ${fy + 130} L${fx} ${fy} A34 34 0 0 1 ${fx + 68} ${fy} L${fx + 68} ${fy + 130} A34 34 0 0 1 ${fx} ${fy + 130} Z` }),
    svg('path', { class: 'panah', d: `M${fx - 6} ${fy + 74} L${fx} ${fy + 62} L${fx + 6} ${fy + 74} M${fx + 62} ${fy + 56} L${fx + 68} ${fy + 68} L${fx + 74} ${fy + 56}` }),
    svg('path', { class: 'fix', d: `M${fx} ${fy - 9} L${fx + 8} ${fy + 5} L${fx - 8} ${fy + 5} Z` }),
    tulis(fx - 66, fy + 60, 'Direct', 'label'),
    tulis(fx - 44, fy - 62, 'Teardrop', 'label'),
    tulis(fx + 78, fy - 48, 'Parallel', 'label'),
    tulis(fx - 38, fy + 112, 'Inbound'),
    tulis(fx + 112, fy + 112, 'Outbound'),
  );
  return g;
}

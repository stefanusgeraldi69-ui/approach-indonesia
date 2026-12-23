import { el, svg } from './alat.js';

// Garis tengah runway: satu strip untuk satu soal.
export function garisTengah(sesi, kelas = 'garis-tengah') {
  return el('div', { class: kelas, 'aria-hidden': 'true' }, sesi.ids.map((id, i) => {
    const h = sesi.hasil[id];
    return el('span', { class: i === sesi.ke && !sesi.selesai ? 'kini' : h ? (h.benar ? 'benar' : 'salah') : sesi.jawaban[id] ? 'terisi' : '' });
  }));
}

// Holding standar (belok kanan), inbound course 360. Garis putus-putus membagi tiga sektor entry;
// garis miringnya membentuk sudut 70 derajat terhadap inbound course.
export function gambarHolding() {
  const [fx, fy, R] = [190, 150, 138];
  const arah = (deg, r) => [fx + r * Math.sin((deg * Math.PI) / 180), fy - r * Math.cos((deg * Math.PI) / 180)];
  const garis = (deg) => { const [x, y] = arah(deg, R); return svg('path', { class: 'sektor', d: `M${fx} ${fy} L${x} ${y}` }); };
  const tulis = (x, y, teks, kelas = '') => { const t = svg('text', { x, y, class: kelas, 'text-anchor': 'middle' }); t.textContent = teks; return t; };
  return svg('svg', { viewBox: '0 0 400 370', class: 'holding', role: 'img', 'aria-label': 'Holding pattern standar dengan belok kanan. Datang dari selatan memakai direct entry, dari barat laut teardrop, dan dari timur laut parallel.' },
    garis(0), garis(110), garis(290),
    svg('path', { class: 'lintas', d: `M${fx} ${fy + 140} L${fx} ${fy} A40 40 0 0 1 ${fx + 80} ${fy} L${fx + 80} ${fy + 140} A40 40 0 0 1 ${fx} ${fy + 140} Z` }),
    svg('path', { class: 'panah', d: `M${fx - 11} ${fy + 82} L${fx} ${fy + 66} L${fx + 11} ${fy + 82} M${fx + 69} ${fy + 62} L${fx + 80} ${fy + 78} L${fx + 91} ${fy + 62}` }),
    svg('path', { class: 'fix', d: `M${fx} ${fy - 13} L${fx + 12} ${fy + 8} L${fx - 12} ${fy + 8} Z` }),
    tulis(fx - 82, fy + 74, 'Direct', 'label'),
    tulis(fx - 66, fy - 62, 'Teardrop', 'label'),
    tulis(fx + 92, fy - 62, 'Parallel', 'label'),
    tulis(fx - 38, fy + 128, 'Inbound'),
    tulis(fx + 122, fy + 128, 'Outbound'));
}

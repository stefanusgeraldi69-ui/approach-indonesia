import { el, gerakDikurangi, segmen, svg } from './alat.js';

// Kemajuan sesi: satu ruas untuk satu soal, seperti garis tengah runway.
export function garisTengah(sesi, kelas = 'garis-tengah') {
  return el('div', { class: kelas, 'aria-hidden': 'true' }, sesi.ids.map((id, i) => {
    const h = sesi.hasil[id];
    return el('span', { class: i === sesi.ke && !sesi.selesai ? 'kini' : h ? (h.benar ? 'benar' : 'salah') : sesi.jawaban[id] ? 'terisi' : '' });
  }));
}

// Lambang subjek: gambar garis satu warna.
const LAMBANG = {
  AL: ['M16 5v22 M10.5 27h11 M5.5 9.5c4 0 7-1 10.5-2.5 3.5 1.5 6.5 2.5 10.5 2.5',
    'M7.5 10L3.5 18.5h8z M3.5 18.5a4 4 0 0 0 8 0 M24.5 10l-4 8.5h8z M20.5 18.5a4 4 0 0 0 8 0'],
  AG: ['M16 16m-12 0a12 12 0 1 0 24 0a12 12 0 1 0-24 0',
    'M16 16m-2.2 0a2.2 2.2 0 1 0 4.4 0a2.2 2.2 0 1 0-4.4 0 M16 13.8c-2-2.3-1.8-5.3 0-7.3 1.8 2 2 5 0 7.3 M17.9 17.1c3-.6 5.5 1.1 6.3 3.7-2.6.5-5.3-.8-6.3-3.7 M14.1 17.1c-3-.6-5.5 1.1-6.3 3.7 2.6.5 5.3-.8 6.3-3.7'],
  FP: ['M16 19l5 8H11z M4 19h24',
    'M6 19v-9h8v9 M20 19v-5h6v5'],
  HP: ['M16 27C9 22.5 4.5 18 4.5 12.5A6 6 0 0 1 16 10a6 6 0 0 1 11.5 2.5C27.5 18 23 22.5 16 27z',
    'M4.5 16.5h6l2.5-4 4 7.5 2.5-3.5h8'],
  ME: ['M10 20.5a5.5 5.5 0 0 1-.3-11A7.5 7.5 0 0 1 24 10.5a5 5 0 0 1-.5 10',
    'M17 14.5l-4 6.5h6l-4 6.5'],
  NA: ['M16 16m-12 0a12 12 0 1 0 24 0a12 12 0 1 0-24 0 M16 4v2.5 M16 25.5V28 M4 16h2.5 M25.5 16H28',
    'M20.8 11.2l-2.7 6.9-6.9 2.7 2.7-6.9z'],
  OP: ['M11 7H7.5v20h17V7H21 M12 5h8v4.5h-8z M17.5 15.5h3 M17.5 21.5h3',
    'M11 15.3l1.4 1.4 2.4-2.9 M11 21.3l1.4 1.4 2.4-2.9'],
  PF: ['M3.5 23c0-4 4-6.5 9-6 6.5.6 11.5 3.8 16 8.5-7 1.2-14 1.4-19.5.4C5.5 25.4 3.5 24.6 3.5 23z',
    'M14 13V4.5 M10.3 8.2L14 4.5l3.7 3.7'],
  RT: ['M6 18v-2.5a10 10 0 0 1 20 0V18 M6 17.5h3.5v7H6z M22.5 17.5H26v7h-3.5z',
    'M24.5 24.5c0 2.5-1.5 3.5-4 3.5h-2.5 M14.5 28h3.5'],
  TK: ['M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24z M16 1.5v7 M16 23.5v7 M1.5 16h7 M23.5 16h7', 'M16 14.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'],
  TO: ['M16 4a12 12 0 1 0 0 24 12 12 0 0 0 0-24z M5 21l22-10', 'M9.5 16.5h4l2.5 2.5 2.5-2.5h4'],
  TM: ['M4 7h24v18H4z', 'M9.5 13l1.5-1v8 M14.5 13.2c.6-1.5 3.4-1.500 3.4.5 0 1.8-3.4 3.4-3.4 6.3H18 M21.500 12h3l-1.7 3c2.7.3 2.2 5-1.3 4.700'],
  TG: ['M4 4h15v15H4z M23.500 13H28v15H13v-4.500', 'M8 11.500h7 M11.500 8v7'],
};

export const lambang = (kode) => svg('svg', { viewBox: '-5.5 -5.5 43 43', class: `lambang lambang-${kode}`, 'aria-hidden': 'true' },
  svg('path', { d: LAMBANG[kode].join(' ') }));

export const cincin = (bagian, total) => svg('svg', { viewBox: '0 0 24 24', class: 'cincin', 'aria-hidden': 'true' },
  svg('circle', { cx: 12, cy: 12, r: 9.5 }),
  svg('circle', { cx: 12, cy: 12, r: 9.5, class: 'isi', pathLength: 100, 'stroke-dasharray': `${total ? (bagian / total) * 100 : 0} 100` }));

// Holding standar (belok kanan), inbound course 360°. Fix di (190,150), utara di atas.
// Garis putus-putus membagi tiga sektor entry, dan yang miring bersudut 70° terhadap inbound course.
// Tiap jalur: datang ke fix, manuver entry, lalu kembali ke fix lewat inbound.
export const ENTRY = {
  direct: ['Direct', 'Datang dari selatan. Terbang langsung ke fix, lalu belok kanan ke outbound.',
    'M120 282 L190 150 A42.5 42.5 0 0 1 270 170 L270 290 A40 40 0 0 1 190 290 L190 150'],
  teardrop: ['Teardrop', 'Datang dari barat laut. Lewati fix, belok ke heading 30° dari outbound ke arah sisi holding selama 1 menit, lalu belok kanan untuk intercept inbound.',
    'M106 50 L190 150 L260 271 A37.5 37.5 0 1 1 190 290 L190 150'],
  parallel: ['Parallel', 'Datang dari timur laut. Lewati fix, terbang sejajar inbound course ke arah outbound selama 1 menit, lalu belok ke arah sisi holding lebih dari 180° untuk kembali ke fix atau intercept inbound.',
    'M290 66 L190 150 Q172 165 172 190 L172 290 A40 40 0 1 0 248.2 272.9 L190 150'],
};
const LAJU = 230; // satuan gambar per detik

export function entryHolding() {
  const tulis = (x, y, teks, kelas = '') => { const t = svg('text', { x, y, class: kelas }); t.textContent = teks; return t; };
  const jalur = svg('path', { class: 'jalur' });
  const pesawat = svg('path', { class: 'pesawat', d: 'M0 -13 L2.500 -4 L13 2 L13 5 L2.500 2.500 L1.800 9 L5 11.500 L5 13.500 L0 12 L-5 13.500 L-5 11.500 L-1.800 9 L-2.500 2.500 L-13 5 L-13 2 L-2.500 -4 Z' });
  const nama = Object.fromEntries([['direct', 88, 214], ['teardrop', 86, 90], ['parallel', 236, 66]].map(([k, x, y]) => [k, tulis(x, y, ENTRY[k][0], 'sektor-nama')]));
  const penjelasan = el('p', { class: 'penjelasan', role: 'status' });
  let bingkai = 0;

  const letakkan = (jarak) => {
    const [a, b] = [jalur.getPointAtLength(jarak - 0.5), jalur.getPointAtLength(jarak + 0.5)];
    const arah = (Math.atan2(b.x - a.x, a.y - b.y) * 180) / Math.PI;
    pesawat.setAttribute('transform', `translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${arah})`);
  };
  const pilih = (kunci, terbang = true) => {
    cancelAnimationFrame(bingkai);
    jalur.setAttribute('d', ENTRY[kunci][2]);
    penjelasan.textContent = ENTRY[kunci][1];
    for (const [k, t] of Object.entries(nama)) t.classList.toggle('aktif', k === kunci);
    const panjang = jalur.getTotalLength();
    jalur.setAttribute('stroke-dasharray', `${panjang} ${panjang}`);
    if (!terbang || gerakDikurangi()) { jalur.setAttribute('stroke-dashoffset', 0); letakkan(panjang - 1); return; }
    const mulai = performance.now();
    const langkah = (kini) => {
      const jarak = Math.min(panjang - 1, Math.max(1, ((kini - mulai) / 1000) * LAJU));
      jalur.setAttribute('stroke-dashoffset', panjang - jarak);
      letakkan(jarak);
      if (jarak < panjang - 1 && jalur.isConnected) bingkai = requestAnimationFrame(langkah);
    };
    langkah(mulai);
  };

  const gambar = svg('svg', { viewBox: '30 10 330 335', class: 'holding', role: 'img', 'aria-label': 'Holding pattern standar dengan belok kanan. Datang dari selatan memakai direct entry, dari barat laut teardrop, dan dari timur laut parallel.' },
    svg('path', { class: 'sektor', d: 'M190 150 L190 20 M60.300 102.800 L319.700 197.200' }),
    svg('path', { class: 'lintas', d: 'M190 290 L190 150 A40 40 0 0 1 270 150 L270 290 A40 40 0 0 1 190 290 Z' }),
    jalur,
    svg('path', { class: 'fix', d: 'M190 140 L199 156 L181 156 Z' }),
    pesawat,
    ...Object.values(nama),
    tulis(146, 318, 'Inbound'), tulis(314, 318, 'Outbound'));
  const kotak = el('div', { class: 'entry' },
    gambar,
    el('div', { class: 'entry-teks' },
      segmen('entry', 'Cara entry', Object.entries(ENTRY).map(([k, [n]]) => [k, n]), 'direct', (k) => pilih(k)),
      penjelasan,
      el('p', { class: 'kecil' }, 'Holding standar, inbound course 360°. Garis putus-putus membagi arah datangnya pesawat, dan yang miring bersudut 70° terhadap inbound course.')));
  pilih('direct', false);
  return kotak;
}

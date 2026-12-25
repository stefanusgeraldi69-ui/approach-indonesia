// Empat instrumen bundar. Digambar sendiri dengan SVG, bukan salinan dari buku mana pun.
import { bearingKe, cdi, norm, radialDari, relativeBearing, toFrom } from './hitung.js';

const NS = 'http://www.w3.org/2000/svg';
export const s = (tag, atribut = {}, ...anak) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(atribut)) e.setAttribute(k, v);
  e.append(...anak);
  return e;
};
export const tulis = (x, y, teks, atribut = {}) => { const t = s('text', { x, y, ...atribut }); t.textContent = teks; return t; };
export const putar = (e, sudut) => e.setAttribute('transform', `rotate(${sudut.toFixed(2)})`);

const HURUF = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
const PESAWAT = 'M0 -20 L3 -7 L20 2 L20 6 L3 2.500 L2 14 L7 18 L7 21 L0 19 L-7 21 L-7 18 L-2 14 L-3 2.500 L-20 6 L-20 2 L-3 -7 Z';

const wajah = (nama, ...anak) => s('svg', { viewBox: '-120 -120 240 240', role: 'img', 'aria-label': nama, class: 'dial' },
  s('circle', { r: 117, class: 'muka' }), ...anak);

export function kartu(label = (a) => HURUF[a] ?? a / 10) {
  const g = s('g', { class: 'kartu' });
  for (let a = 0; a < 360; a += 5) {
    g.append(s('line', { y1: -104, y2: a % 10 ? -99 : a % 30 ? -94 : -91, transform: `rotate(${a})`, class: a % 30 ? 'garis' : 'garis tebal' }));
    if (a % 30 === 0) g.append(tulis(0, -73, label(a), { transform: `rotate(${a})`, class: HURUF[a] && label(a) === HURUF[a] ? 'angka mata' : 'angka' }));
  }
  return g;
}
const lubber = () => s('path', { d: 'M0 -104 L-6.500 -115.500 L6.500 -115.500 Z', class: 'lubber' });
const jarumBearing = () => s('g', { class: 'jarum' },
  s('path', { d: 'M0 -90 L8 -72 L2.500 -72 L2.500 -26 L-2.500 -26 L-2.500 -72 L-8 -72 Z' }),
  s('path', { d: 'M0 82 L8 90 L8 84 L2.500 78 L2.500 26 L-2.500 26 L-2.500 78 L-8 84 L-8 90 Z' }));
const pesawatKecil = (kelas) => s('path', { d: PESAWAT, class: kelas });

function headingIndicator() {
  const ring = kartu();
  const bug = s('path', { d: 'M-11 -105 L-6.500 -105 L0 -95 L6.500 -105 L11 -105 L11 -90 L-11 -90 Z', class: 'bug' });
  const svg = wajah('Heading indicator', ring, lubber(), bug, pesawatKecil('pesawat'));
  return { svg, perbarui: (k) => { putar(ring, -k.hdg); putar(bug, k.sisa); } };
}

const PX_PER_DERAJAT = 5;
function vor() {
  const ring = kartu();
  const titik = [4, 6, 8, 10].flatMap((d) => [-d, d]).map((d) => s('circle', { cx: d * PX_PER_DERAJAT, r: 2.200, class: 'titik' }));
  const jarum = s('line', { y1: -54, y2: 54, class: 'cdi' });
  const ke = s('g', { class: 'tanda' }, s('path', { d: 'M34 -36 L42 -22 L26 -22 Z' }), tulis(34, -42, 'TO'));
  const dari = s('g', { class: 'tanda' }, s('path', { d: 'M34 36 L42 22 L26 22 Z' }), tulis(34, 49, 'FROM'));
  const mati = s('g', { class: 'bendera' }, s('rect', { x: 18, y: -9, width: 32, height: 18, rx: 2 }), tulis(34, 4.500, 'OFF'));
  const svg = wajah('VOR indicator with course deviation needle',
    ring, lubber(), s('circle', { r: 2 * PX_PER_DERAJAT, class: 'lingkar' }), ...titik, ke, dari, mati, jarum);
  return {
    svg,
    perbarui(k) {
      const radial = radialDari(k, { x: 0, y: 0 });
      const tanda = toFrom(k.obs, radial);
      putar(ring, -k.obs);
      jarum.setAttribute('transform', `translate(${(cdi(k.obs, radial) * PX_PER_DERAJAT).toFixed(2)})`);
      ke.classList.toggle('nyala', tanda === 'TO');
      dari.classList.toggle('nyala', tanda === 'FROM');
      mati.classList.toggle('nyala', tanda === 'OFF');
    },
  };
}

function rbi() {
  const jarum = jarumBearing();
  const svg = wajah('Relative bearing indicator, fixed card', kartu((a) => a / 10), lubber(), jarum, pesawatKecil('siluet'));
  return { svg, perbarui: (k) => putar(jarum, relativeBearing(k.hdg, bearingKe(k, { x: 0, y: 0 }))) };
}

function rmi() {
  const ring = kartu();
  const jarum = jarumBearing();
  const svg = wajah('Radio magnetic indicator', ring, lubber(), jarum, pesawatKecil('siluet'));
  return { svg, perbarui: (k) => { putar(ring, -k.hdg); putar(jarum, relativeBearing(k.hdg, bearingKe(k, { x: 0, y: 0 }))); } };
}

export const menit = (detik) => `${String(Math.floor(detik / 60)).padStart(2, '0')}:${String(Math.floor(detik % 60)).padStart(2, '0')}`;

function jam() {
  const g = s('g', { class: 'kartu' });
  for (let d = 0; d < 60; d++) {
    g.append(s('line', { y1: -108, y2: d % 5 ? -103 : -96, transform: `rotate(${d * 6})`, class: d % 15 ? 'garis' : 'garis tebal' }));
    if (d % 15 === 0) { const a = (d * Math.PI) / 30; g.append(tulis(Math.sin(a) * 79, 5.500 - Math.cos(a) * 79, d || 60, { class: 'angka' })); }
  }
  const detik = s('path', { d: 'M0 -92 L-5.500 -109 L5.500 -109 Z', class: 'detik' });
  const angka = tulis(0, 2, '00:00', { class: 'digital' });
  const dme = tulis(0, 50, '', { class: 'dme' });
  const svg = wajah('Stopwatch and DME', g, detik, angka, tulis(0, -34, 'Stopwatch', { class: 'label' }), dme, tulis(0, 31, 'DME', { class: 'label' }));
  return {
    svg,
    perbarui(k) {
      putar(detik, (k.stopwatch % 60) * 6);
      angka.textContent = menit(k.stopwatch);
      dme.textContent = k.stasiun === 'VOR' ? `${Math.hypot(k.x, k.y).toFixed(1)} NM` : 'None at NDB';
    },
  };
}

export const buatInstrumen = { hi: headingIndicator, vor, rbi, rmi, jam };

/** Sudut penunjuk mouse dari puncak instrumen, searah jarum jam. */
export function sudutPada(svg, ev) {
  const r = svg.getBoundingClientRect();
  return norm((Math.atan2(ev.clientX - r.left - r.width / 2, r.top + r.height / 2 - ev.clientY) * 180) / Math.PI);
}

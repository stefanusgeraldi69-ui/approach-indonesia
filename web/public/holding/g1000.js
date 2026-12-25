// Layar PFD gaya Garmin G1000. Digambar sendiri dengan SVG, bukan salinan dari manual Garmin.
// Susunannya mengikuti IFH 6-26 (tren belokan) dan Figure 9-14 (HSI di PFD).
import { CDI_PENUH, bearingKe, cdi, kecepatanDarat, norm, radialDari, relativeBearing, toFrom, trenHeading } from './hitung.js';
import { kartu, menit, putar, s, tulis } from './instrumen.js';

const ASAL = { x: 0, y: 0 };
const TENGAH = 300;
const SIKAP = 150;                    // y tengah attitude indicator
const HSI = { y: 386, skala: 1.135 }; // kartu() beradius 104, jadi HSI beradius 118
const DEVIASI_PENUH = 38;             // titik kedua dari tengah
const KNOT = 3;                       // px per knot di pita kecepatan
const KAKI = 0.6;                     // px per kaki di pita ketinggian
const KETINGGIAN = 5000;              // tetap, karena simulator ini tidak punya ketinggian
const tiga = (a) => `${String(norm(Math.round(a)) || 360).padStart(3, '0')}°`;

const kotak = (x, y, w, h, kelas = 'kotak') => s('rect', { x, y, width: w, height: h, rx: 3, class: kelas });
const kiri = (x, y, teks, kelas = '') => tulis(x, y, teks, { class: `kiri ${kelas}` });
const kanan = (x, y, teks, kelas = '') => tulis(x, y, teks, { class: `kanan ${kelas}` });
/** Titik di lingkaran beradius r, sudut dari puncak searah jarum jam. */
const titik = (r, sudut) => `${(r * Math.sin((sudut * Math.PI) / 180)).toFixed(2)} ${(-r * Math.cos((sudut * Math.PI) / 180)).toFixed(2)}`;

function sikap() {
  const langit = s('g', {},
    s('rect', { x: -800, y: -800, width: 1600, height: 800, class: 'langit' }),
    s('rect', { x: -800, y: 0, width: 1600, height: 800, class: 'tanah' }),
    s('line', { x1: -800, x2: 800, class: 'cakrawala' }));
  for (const p of [-10, -5, 5, 10]) {
    const [y, w] = [-p * 5, p % 10 ? 16 : 32];
    langit.append(s('line', { x1: -w, x2: w, y1: y, y2: y, class: 'tangga' }));
    if (p % 10 === 0) langit.append(tulis(-w - 13, y + 4.5, Math.abs(p), { class: 'kecil' }), tulis(w + 13, y + 4.5, Math.abs(p), { class: 'kecil' }));
  }
  // Skala roll menempel pada cakrawala, penunjuknya menempel pada pesawat (IFH 7-37).
  langit.append(s('path', { d: `M${titik(98, -60)} A98 98 0 0 1 ${titik(98, 60)}`, class: 'busur' }), s('path', { d: 'M0 -98 L-7 -110 L7 -110 Z', class: 'putih' }));
  for (const a of [10, 20, 30, 45, 60].flatMap((n) => [-n, n])) langit.append(s('line', { y1: -98, y2: a % 30 ? -105 : -111, transform: `rotate(${a})`, class: 'busur' }));
  const tetap = s('g', { transform: `translate(${TENGAH} ${SIKAP})` }, langit,
    s('path', { d: 'M0 -96 L-7 -85 L7 -85 Z M-8 -82 L8 -82 L9 -78 L-9 -78 Z', class: 'putih' }),
    s('path', { d: 'M0 0 L-46 21 L-24 21 L0 8 L24 21 L46 21 Z', class: 'chevron' }),
    s('path', { d: 'M-106 -3 L-78 -3 L-72 0 L-78 3 L-106 3 Z M106 -3 L78 -3 L72 0 L78 3 L106 3 Z', class: 'chevron' }));
  return { g: tetap, langit };
}

/** Pita angka tegak lurus. Nilai besar di atas. svg di dalam svg memotong isinya sendiri. */
function pita(x, lebar, px, dari, sampai, tiap, tandaKanan) {
  const isi = s('g');
  for (let n = dari; n <= sampai; n += tiap / 2) {
    const besar = n % tiap === 0;
    const y = -n * px;
    isi.append(s('line', { x1: tandaKanan ? lebar : 0, x2: tandaKanan ? lebar - (besar ? 10 : 6) : besar ? 10 : 6, y1: y, y2: y, class: 'tangga' }));
    if (besar) isi.append(tandaKanan ? kanan(lebar - 14, y + 5, n) : kiri(14, y + 5, n));
  }
  const svg = s('svg', { x, y: SIKAP - 88, width: lebar, height: 176 }, s('rect', { width: lebar, height: 176, class: 'pita' }), isi);
  return { svg, geser: (nilai) => isi.setAttribute('transform', `translate(0 ${(88 + nilai * px).toFixed(2)})`) };
}

export function buatPfd({ vor }) {
  // ----- Atas: sikap, kecepatan, ketinggian -----
  const att = sikap();
  const laju = pita(66, 62, KNOT, 40, 270, 10, true);
  const tinggi = pita(472, 68, KAKI, KETINGGIAN - 400, KETINGGIAN + 400, 100, false);
  tinggi.geser(KETINGGIAN);
  const nLaju = kanan(112, SIKAP + 7.5, '', 'besar');
  const nTas = kiri(74, 257, '');
  const jarakAtas = kiri(118, 19, '');
  const nTrack = tulis(396, 19, '');
  const nGs = kanan(586, 19, '');

  // ----- HSI. Di dalam grup ini radius kartunya 104. -----
  const ring = kartu();
  const bug = s('path', { d: 'M-10 -110 L-5 -110 L0 -103 L5 -110 L10 -110 L10 -97 L-10 -97 Z', class: 'biru tepi' });
  const jejak = s('path', { d: 'M0 -109 L4.5 -103 L0 -97 L-4.5 -103 Z', class: 'magenta tepi' });
  const tren = s('path', { class: 'tren' });
  const ke = s('path', { d: 'M0 -46 L-7 -34 L7 -34 Z', class: 'hijau' });
  const dari = s('path', { d: 'M0 46 L-7 34 L7 34 Z', class: 'hijau' });
  const batang = s('line', { y1: -30, y2: 30, class: 'batang' });
  const skala = [-1, -0.5, 0.5, 1].map((n) => s('circle', { cx: n * DEVIASI_PENUH, r: 2.6, class: 'titik-cdi' }));
  const course = s('g', {}, ...(vor ? skala : []),
    s('path', { d: 'M0 -96 L-8 -82 L-2 -82 L-2 -48 L2 -48 L2 -82 L8 -82 Z M-2 48 L2 48 L2 96 L-2 96 Z', class: 'hijau tepi' }),
    ...(vor ? [ke, dari, batang] : []));
  const bearing = s('g', {},
    s('path', { d: 'M0 -97 L0 -57 M-9 -84 L0 -97 L9 -84 M0 57 L0 97', class: 'brg-tepi' }),
    s('path', { d: 'M0 -97 L0 -57 M-9 -84 L0 -97 L9 -84 M0 57 L0 97', class: 'brg' }));
  const cincin = s('circle', { r: 56, class: 'cincin' });
  const luar = s('circle', { r: 116, class: 'sentuh' });
  const dalam = s('circle', { r: 58, class: 'sentuh' });
  const lajuBelokan = [-18, -9, 9, 18].map((a) => s('line', { y1: -106, y2: a % 18 ? -112 : -116, transform: `rotate(${a})`, class: 'tangga' }));
  const hsi = s('g', { transform: `translate(${TENGAH} ${HSI.y}) scale(${HSI.skala})` },
    s('circle', { r: 104, class: 'muka-hsi' }), ring, ...lajuBelokan, tren, cincin, bearing, course,
    vor ? tulis(-26, -20, 'VOR1', { class: 'teks-hijau kecil bergaris' }) : '', jejak, bug,
    s('path', { d: 'M0 -11 L2 -3 L12 3 L12 5.5 L2 3 L1.500 9 L5 12 L5 13.500 L0 12.500 L-5 13.500 L-5 12 L-1.500 9 L-2 3 L-12 5.500 L-12 3 L-2 -3 Z', class: 'putih tepi' }),
    luar, dalam);

  const nHeading = tulis(TENGAH, 256, '', { class: 'besar' });
  const nBug = kanan(254, 256, '', 'teks-biru');
  const nCourse = kanan(424, 256, '', 'teks-hijau');

  // ----- Kotak di sudut -----
  const panahAngin = s('path', { d: 'M0 13 L0 -13 M-6 -5 L0 -13 L6 -5', class: 'panah' });
  const nAngin = kiri(60, 311, '');
  const nLajuAngin = kiri(60, 330, '');
  const nBearing = kiri(66, 497, '', 'teks-brg');
  const nJarak = kiri(20, 479, '');
  const kotakBearing = s('g', {}, kotak(14, 446, 126, 60),
    kiri(20, 462, 'BRG1', 'kecil redup'), kanan(134, 462, vor ? 'NAV1' : 'ADF', 'kecil teks-brg'), nJarak, kiri(20, 497, 'To', 'kecil redup'), nBearing);
  const nJam = kanan(580, 495, '', 'besar');
  const kotakJam = s('g', { class: 'bisa-klik' }, kotak(476, 456, 110, 50), kiri(482, 472, 'Timer', 'kecil redup'), nJam);

  const svg = s('svg', { viewBox: '0 0 600 520', role: 'img', class: 'dial pfd', 'aria-label': `Primary flight display in the style of a G1000, with ${vor ? 'a VOR on the HSI' : 'an ADF bearing pointer on the HSI'}` },
    s('defs', {}, s('clipPath', { id: 'pfd-tepi' }, s('rect', { width: 600, height: 520, rx: 14 }))),
    s('g', { 'clip-path': 'url(#pfd-tepi)' },
      att.g, laju.svg, tinggi.svg,
      s('path', { d: `M60 ${SIKAP - 16} H118 V${SIKAP - 6} L126 ${SIKAP} L118 ${SIKAP + 6} V${SIKAP + 16} H60 Z`, class: 'kotak' }), nLaju,
      s('path', { d: `M546 ${SIKAP - 16} H484 V${SIKAP - 6} L476 ${SIKAP} L484 ${SIKAP + 6} V${SIKAP + 16} H546 Z`, class: 'kotak' }), kanan(540, SIKAP + 7.5, KETINGGIAN, 'besar'),
      kotak(66, 241, 96, 22), nTas,
      s('rect', { width: 600, height: 28, class: 'pita-atas' }),
      kiri(14, 19, vor ? 'NAV1 VOR' : 'ADF NDB', vor ? 'teks-hijau' : 'teks-brg'), jarakAtas, nTrack, nGs,
      hsi,
      kotak(TENGAH - 32, 238, 64, 25), nHeading, s('path', { d: `M${TENGAH} 274 L${TENGAH - 7} 263 L${TENGAH + 7} 263 Z`, class: 'putih tepi' }),
      kotak(170, 240, 90, 22), kiri(176, 256, 'HDG', 'kecil redup'), nBug, kotak(340, 240, 90, 22), kiri(346, 256, 'CRS', 'kecil redup'), nCourse,
      kotak(14, 292, 98, 46), s('g', { transform: 'translate(36 315)' }, panahAngin), nAngin, nLajuAngin,
      kotakBearing, kotakJam));

  let miring = 0;
  return {
    svg, luar, dalam, jam: kotakJam,
    perbarui(k) {
      const radial = radialDari(k, ASAL);
      const { gs, track } = kecepatanDarat(k.hdg, k.tas, k.angin);
      // Pesawatnya berguling seketika. Gambarnya dihaluskan supaya enak dilihat.
      miring += (k.miring - miring) * 0.18;
      putar(att.langit, -miring);
      laju.geser(k.tas);
      nLaju.textContent = k.tas; nTas.textContent = `TAS ${k.tas}KT`;
      nTrack.textContent = `TRK ${tiga(track)}`; nGs.textContent = `GS ${Math.round(gs)}KT`;

      putar(ring, -k.hdg); putar(bug, k.sisa); putar(jejak, track - k.hdg); putar(course, k.obs - k.hdg);
      const t = trenHeading(k);
      tren.setAttribute('d', Math.abs(t) < 0.5 ? '' : `M${titik(109, 0)} A109 109 0 0 ${t > 0 ? 1 : 0} ${titik(109, t)}`);
      nHeading.textContent = tiga(k.hdg); nBug.textContent = tiga(k.hdg + k.sisa); nCourse.textContent = tiga(k.obs);
      if (vor) {
        const tanda = toFrom(k.obs, radial);
        batang.setAttribute('transform', `translate(${((cdi(k.obs, radial) / CDI_PENUH) * DEVIASI_PENUH).toFixed(2)})`);
        ke.classList.toggle('sembunyi', tanda !== 'TO');
        dari.classList.toggle('sembunyi', tanda !== 'FROM');
      }
      for (const e of [bearing, cincin, kotakBearing]) e.classList.toggle('sembunyi', !k.brg);
      const ke0 = bearingKe(k, ASAL);
      putar(bearing, relativeBearing(k.hdg, ke0));
      nBearing.textContent = tiga(ke0);
      const jauh = `${Math.hypot(k.x, k.y).toFixed(1)}NM`;
      nJarak.textContent = vor ? jauh : 'NDB'; jarakAtas.textContent = vor ? `DIS ${jauh}` : '';

      putar(panahAngin, k.angin.dari + 180 - k.hdg);
      panahAngin.classList.toggle('sembunyi', !k.angin.laju);
      nAngin.textContent = k.angin.laju ? tiga(k.angin.dari) : 'No'; nLajuAngin.textContent = k.angin.laju ? `${k.angin.laju}KT` : 'wind';
      nJam.textContent = menit(k.stopwatch);
    },
  };
}

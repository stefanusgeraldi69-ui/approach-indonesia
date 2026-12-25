// Kokpit kaca gaya Garmin G1000. Digambar sendiri dengan SVG, bukan salinan gambar dari manual.
// Perilakunya mengikuti Garmin G1000 Pilot's Guide for Cessna Nav III, 190-00498-08 Rev. A, halaman 47-72.
// Tanpa altimeter: simulator ini tidak punya ketinggian.
import { CDI_HSI, bearingKe, cdi, kecepatanDarat, norm, radialDari, relativeBearing, toFrom, trenHeading } from './hitung.js';
import { menit, putar, s, tulis } from './instrumen.js';

const ASAL = { x: 0, y: 0 };
const X = 320;                        // sumbu tengah layar
const SIKAP = 150;                    // y tengah attitude indicator
const HSI = { y: 396, skala: 1.077 }; // di dalam grup HSI, radius kartunya 104
const DUA_TITIK = 47;                 // simpangan penuh = titik kedua
const KNOT = 2.8;                     // px per knot, sekitar 60 knot terlihat
const PITCH = 4;                      // px per derajat
// Stasiun latihan ini rekaan, supaya tidak tertukar dengan stasiun sungguhan.
const STASIUN = { ident: 'TRN', nav: '113.00', adf: '300.0' };
const RAD = Math.PI / 180;

const tiga = (a) => `${String(norm(Math.round(a)) || 360).padStart(3, '0')}°`;
const kotak = (x, y, w, h, kelas = 'kotak') => s('rect', { x, y, width: w, height: h, class: kelas });
const kiri = (x, y, teks, kelas = '') => tulis(x, y, teks, { class: `kiri ${kelas}` });
const kanan = (x, y, teks, kelas = '') => tulis(x, y, teks, { class: `kanan ${kelas}` });
const titik = (r, sudut) => `${(r * Math.sin(sudut * RAD)).toFixed(2)} ${(-r * Math.cos(sudut * RAD)).toFixed(2)}`;
const busur = (r, dari, ke) => `M${titik(r, dari)} A${r} ${r} 0 0 ${ke > dari ? 1 : 0} ${titik(r, ke)}`;
const tampil = (e, ya) => e.classList.toggle('sembunyi', !ya);

function sikap() {
  const langit = s('g', {},
    s('rect', { x: -900, y: -900, width: 1800, height: 900, fill: 'url(#pfd-langit)' }),
    s('rect', { x: -900, y: 0, width: 1800, height: 900, fill: 'url(#pfd-tanah)' }),
    s('line', { x1: -900, x2: 900, class: 'garis-putih' }));
  for (let p = -17.5; p <= 17.5; p += 2.5) {
    if (!p) continue;
    const w = p % 5 ? 7 : p % 10 ? 14 : 28;
    langit.append(s('line', { x1: -w, x2: w, y1: -p * PITCH, y2: -p * PITCH, class: 'garis-putih' }));
    if (p % 10 === 0) for (const sisi of [-1, 1]) langit.append(tulis(sisi * 41, -p * PITCH + 4.5, Math.abs(p), { class: 'kecil' }));
  }
  // Skala roll menempel pada cakrawala, penunjuk dan slip/skid menempel pada pesawat (manual hlm. 52, IFH 7-37).
  langit.append(s('path', { d: busur(96, -60, 60), class: 'garis-putih' }), s('path', { d: 'M0 -96 L-7 -107 L7 -107 Z', class: 'putih' }));
  for (const a of [10, 20, 30, 45, 60].flatMap((n) => [-n, n])) langit.append(s('line', { y1: -96, y2: a % 30 ? -102 : -108, transform: `rotate(${a})`, class: 'garis-putih' }));
  const g = s('g', { transform: `translate(${X} ${SIKAP})` }, langit,
    s('path', { d: 'M0 -94 L-7 -83.500 L7 -83.500 Z M-8 -81 L8 -81 L10 -77 L-10 -77 Z', class: 'putih' }),
    s('path', { d: 'M0 0 L-62 20 L-34 20 Z M0 0 L62 20 L34 20 Z', class: 'simbol' }),
    s('path', { d: 'M-128 -3 L-98 -3 L-92 0 L-98 3 L-128 3 Z M128 -3 L98 -3 L92 0 L98 3 L128 3 Z', class: 'simbol' }));
  return { g, langit };
}

/** Pita kecepatan: angka tiap 10 knot, garis kecil tiap 5 knot (manual hlm. 50). svg di dalam svg memotong isinya sendiri. */
function pitaKecepatan(x, y, lebar, tinggi) {
  const isi = s('g');
  for (let n = 20; n <= 280; n += 5) {
    isi.append(s('line', { x1: lebar, x2: lebar - (n % 10 ? 6 : 11), y1: -n * KNOT, y2: -n * KNOT, class: 'garis-putih' }));
    if (n % 10 === 0) isi.append(kanan(lebar - 16, -n * KNOT + 5, n));
  }
  const svg = s('svg', { x, y, width: lebar, height: tinggi }, kotak(0, 0, lebar, tinggi, 'pita'), isi);
  return { svg, geser: (v) => isi.setAttribute('transform', `translate(0 ${(tinggi / 2 + v * KNOT).toFixed(2)})`) };
}

function kartuHsi() {
  const g = s('g', { class: 'kartu' });
  const huruf = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' };
  for (let a = 0; a < 360; a += 5) {
    g.append(s('line', { y1: -103, y2: a % 10 ? -97 : -92, transform: `rotate(${a})`, class: 'garis-putih' }));
    if (a % 30 === 0) g.append(tulis(0, -76, huruf[a] ?? a / 10, { transform: `rotate(${a})`, class: huruf[a] ? 'mata' : '' }));
  }
  return g;
}

/** Jendela di sudut bawah HSI. Tepi dalamnya melengkung mengikuti kartu (manual Figure 2-18). */
function jendela(sisi, atas, bawah) {
  const tepi = (y) => X + sisi * Math.sqrt(126 ** 2 - (y - HSI.y) ** 2);
  const luar = X + sisi * 226;
  return s('path', { d: `M${luar} ${atas} H${tepi(atas).toFixed(1)} A126 126 0 0 ${sisi > 0 ? 1 : 0} ${tepi(bawah).toFixed(1)} ${bawah} H${luar} Z`, class: 'kotak' });
}

const POINTER = {
  brg1: { kepala: 'M0 -60 V-84 M-8 -73 L0 -84 L8 -73', ekor: 'M0 60 V88', ikon: 'M20 0 H-20 M-11 -6 L-20 0 L-11 6' },
  brg2: { kepala: 'M-3.500 -60 V-78 M3.500 -60 V-78 M-10 -72 L0 -84 L10 -72', ekor: 'M-3.500 60 V88 M3.500 60 V88 M-3.500 88 H3.500', ikon: 'M20 -3.500 H-13 M20 3.500 H-13 M20 -3.500 V3.500 M-10 -8 L-20 0 L-10 8' },
};

export function buatPfd({ vor, layar }) {
  const att = sikap();
  const laju = pitaKecepatan(84, SIKAP - 84, 62, 168);
  const nLaju = kanan(132, SIKAP + 7, '', 'besar');
  const nTas = kanan(141, 251, '');

  // ----- HSI -----
  const ring = kartuHsi();
  const bug = s('path', { d: 'M-10 -104 L-5.500 -104 L0 -97 L5.500 -104 L10 -104 L10 -94 L-10 -94 Z', class: 'biru tepi' });
  const jejak = s('path', { d: 'M0 -106 L4.500 -99 L0 -92 L-4.500 -99 Z', class: 'magenta tepi' });
  const tren = s('path', { class: 'tren' });
  const ke = s('path', { d: 'M0 -52 L-8 -42 L8 -42 Z', class: 'hijau tepi' });
  const dari = s('path', { d: 'M0 52 L-8 42 L8 42 Z', class: 'hijau tepi' });
  const batang = s('rect', { x: -2.5, y: -39, width: 5, height: 78, class: 'hijau tepi' });
  const course = s('g', {},
    ...[-1, -0.5, 0.5, 1].map((n) => s('circle', { cx: n * DUA_TITIK, r: 3.2, class: 'titik-cdi' })),
    s('path', { d: 'M0 -97 L-8.500 -83 L-2.500 -83 L-2.500 -53 L2.500 -53 L2.500 -83 L8.500 -83 Z M-2.500 53 H2.500 V90 H-2.500 Z', class: 'hijau tepi' }),
    ke, dari, batang);
  const cincin = s('circle', { r: 60, class: 'cincin' });
  const pointer = Object.fromEntries(Object.entries(POINTER).map(([nama, p]) => {
    const d = `${p.kepala} ${p.ekor}`;
    return [nama, s('g', {}, s('path', { d, class: 'brg-tepi' }), s('path', { d, class: 'brg' }))];
  }));
  const luar = s('circle', { r: 116, class: 'sentuh' });
  const dalam = s('circle', { r: 60, class: 'sentuh' });
  const hsi = s('g', { transform: `translate(${X} ${HSI.y}) scale(${HSI.skala})` },
    s('path', { d: `${busur(115, -24, 24)} L${titik(104, 24)} A104 104 0 0 0 ${titik(104, -24)} Z`, class: 'sektor' }),
    s('circle', { r: 104, class: 'muka-hsi' }), ring,
    ...[-18, -9, 9, 18].map((a) => s('line', { y1: -106, y2: -114, transform: `rotate(${a})`, class: 'garis-putih' })),
    ...[45, 90, 135, 225, 270, 315].map((a) => s('line', { y1: -107, y2: -115, transform: `rotate(${a})`, class: 'garis-putih' })),
    tren, cincin, pointer.brg1, pointer.brg2, course, tulis(-29, -21, 'VOR1', { class: 'teks-hijau bergaris' }), bug, jejak,
    s('path', { d: 'M0 -15 L2.500 -5 L15 3 L15 6 L2.500 3.500 L2 10 L6 13.500 L6 15 L0 14 L-6 15 L-6 13.500 L-2 10 L-2.500 3.500 L-15 6 L-15 3 L-2.500 -5 Z', class: 'putih tepi' }),
    luar, dalam);

  const nHeading = tulis(X, 262, '', { class: 'heading' });
  const nBug = kanan(278, 260, '', 'teks-biru');
  const nCourse = kanan(440, 260, '', 'teks-hijau');

  // ----- Angin, di kiri atas HSI (manual hlm. 71) -----
  const panah = () => s('path', { d: 'M0 11 V-11 M-5.500 -4 L0 -11 L5.500 -4', class: 'panah' });
  const [satu, tegak, datar] = [panah(), panah(), panah()];
  const angin1 = [kiri(196, 285, ''), kiri(176, 303, '')];
  const angin2 = kiri(188, 294, '');
  const angin3 = [kanan(238, 285, ''), kanan(238, 302, '')];
  const opsi = {
    1: s('g', {}, s('g', { transform: 'translate(176 283) scale(.8)' }, tegak, datar), ...angin1),
    2: s('g', {}, s('g', { transform: 'translate(172 289)' }, satu), angin2),
    3: s('g', {}, s('g', { transform: 'translate(174 289)' }, satu.cloneNode(true)), ...angin3),
  };
  const tenang = tulis(199, 294, 'CALM', {});
  const kotakAngin = s('g', {}, kotak(156, 270, 86, 38), ...Object.values(opsi), tenang);

  // ----- Jendela bearing, DME, dan timer -----
  const buatBearing = (nama, sisi) => {
    const tulisSisi = sisi < 0 ? kiri : kanan;
    const x = X + sisi * 219;
    const [jauh, ident, sumber] = [tulisSisi(x, 469, ''), tulisSisi(x, 486, '', 'teks-biru'), tulisSisi(x, 503, '')];
    const ikon = s('g', { transform: `translate(${X + sisi * 122} 498) scale(${-sisi} 1)` }, s('path', { d: POINTER[nama].ikon, class: 'brg' }));
    return { g: s('g', {}, jendela(sisi, 453, 510), jauh, ident, sumber, ikon), jauh, ident, sumber, ikon };
  };
  const bearing = { brg1: buatBearing('brg1', -1), brg2: buatBearing('brg2', 1) };
  const nDme = kiri(101, 444, '');
  const kotakDme = s('g', {}, jendela(-1, 386, 450), kiri(101, 402, 'DME1'), kiri(101, 416, 'NAV1', 'teks-biru'), kiri(101, 430, STASIUN.nav, 'teks-biru'), nDme);
  const nTimer = kiri(500, 440, '', 'teks-biru');
  const nAksi = kanan(630, 440, '', 'teks-pilih');
  const latarAksi = kotak(578, 427, 55, 17, 'pilih');
  const kotakTimer = s('g', {}, kotak(454, 402, 182, 46), kotak(454, 402, 182, 18, 'judul-kotak'), tulis(545, 415.5, 'REFERENCES', { class: 'kecil' }),
    kiri(459, 440, 'TIMER', 'kecil'), nTimer, tulis(565, 440, 'UP', { class: 'kecil' }), latarAksi, nAksi);

  const svg = s('svg', { viewBox: '0 0 640 516', role: 'img', class: 'dial pfd', 'aria-label': `Primary flight display in the style of a G1000. ${vor ? 'NAV1 is tuned to the VOR.' : 'The ADF is tuned to the NDB.'}` },
    s('defs', {},
      s('clipPath', { id: 'pfd-tepi' }, s('rect', { width: 640, height: 516, rx: 8 })),
      ...[['langit', '#0b3f9e', '#4f93dd', -170, 0], ['tanah', '#74461c', '#4e2d10', 0, 380]].map(([nama, a, b, y1, y2]) =>
        s('linearGradient', { id: `pfd-${nama}`, gradientUnits: 'userSpaceOnUse', x1: 0, x2: 0, y1, y2 }, s('stop', { offset: 0, 'stop-color': a }), s('stop', { offset: 1, 'stop-color': b })))),
    s('g', { 'clip-path': 'url(#pfd-tepi)' },
      att.g, laju.svg,
      s('path', { d: `M80 ${SIKAP - 15} H136 V${SIKAP - 6} L144 ${SIKAP} L136 ${SIKAP + 6} V${SIKAP + 15} H80 Z`, class: 'kotak' }), nLaju,
      kotak(62, 236, 84, 20), kiri(67, 251, 'TAS', 'kecil'), nTas,
      // Kotak frekuensi: siaga di kiri, aktif di sebelahnya. Hijau = yang dipakai CDI.
      kotak(0, 0, 640, 38, 'pita-atas'), s('path', { d: 'M196 0 V38 M452 0 V38', class: 'sekat' }),
      kiri(6, 15, 'NAV1', 'kecil redup'), kiri(45, 15, '108.00', 'teks-biru'), tulis(101, 15, '↔', { class: 'kecil' }), kiri(111, 15, STASIUN.nav, 'teks-hijau'), kiri(162, 15, vor ? STASIUN.ident : '', 'teks-hijau'),
      kiri(6, 32, 'NAV2', 'kecil redup'), kiri(45, 32, '108.00'), kiri(111, 32, '117.95'),
      kiri(214, 24, 'DIS', 'kecil redup'), kiri(240, 24, '__._NM', 'teks-magenta'), kiri(346, 24, 'BRG', 'kecil redup'), kiri(376, 24, '___°', 'teks-magenta'),
      kiri(462, 15, '136.975', 'teks-biru'), tulis(527, 15, '↔', { class: 'kecil' }), kiri(538, 15, '118.000', 'teks-hijau'), kanan(634, 15, 'COM1', 'kecil redup'),
      kiri(462, 32, '136.975'), kiri(538, 32, '118.000'), kanan(634, 32, 'COM2', 'kecil redup'),
      hsi,
      kotak(X - 34, 240, 68, 27, 'kotak polos'), nHeading, s('path', { d: `M${X} 285 L${X - 8} 268 L${X + 8} 268 Z`, class: 'putih tepi' }),
      kotak(200, 244, 82, 21), kiri(205, 259.5, 'HDG', 'kecil'), nBug, kotak(358, 244, 86, 21), kiri(363, 259.5, 'CRS', 'kecil'), nCourse,
      kotakAngin, kotakDme, bearing.brg1.g, bearing.brg2.g, kotakTimer));

  let miring = 0;
  return {
    svg, luar, dalam, jam: kotakTimer,
    perbarui(k) {
      const radial = radialDari(k, ASAL);
      const arahStasiun = bearingKe(k, ASAL);
      const jauh = `${Math.hypot(k.x, k.y).toFixed(1)}NM`;
      // Pesawatnya berguling seketika. Gambarnya dihaluskan supaya enak dilihat.
      miring += (k.miring - miring) * 0.18;
      putar(att.langit, -miring);
      laju.geser(k.tas);
      nLaju.textContent = k.tas; nTas.textContent = `${k.tas}KT`;

      putar(ring, -k.hdg); putar(bug, k.sisa); putar(course, k.obs - k.hdg);
      putar(jejak, kecepatanDarat(k.hdg, k.tas, k.angin).track - k.hdg);
      const t = trenHeading(k);
      tren.setAttribute('d', Math.abs(t) < 0.5 ? '' : busur(110, 0, t));
      nHeading.textContent = tiga(k.hdg); nBug.textContent = tiga(k.hdg + k.sisa); nCourse.textContent = tiga(k.obs);
      // Tanpa sinyal VOR, bar deviasi dan TO/FROM hilang. Course pointer dan skalanya tetap ada (manual hlm. 57 dan 62).
      const tanda = vor ? toFrom(k.obs, radial) : 'OFF';
      tampil(ke, tanda === 'TO'); tampil(dari, tanda === 'FROM'); tampil(batang, vor);
      if (vor) batang.setAttribute('transform', `translate(${((cdi(k.obs, radial, CDI_HSI) / CDI_HSI) * DUA_TITIK).toFixed(2)})`);

      for (const nama of ['brg1', 'brg2']) {
        const [b, sumber] = [bearing[nama], layar[nama]];
        const terima = sumber === 'NAV1' ? vor : sumber === 'ADF' && !vor;
        tampil(b.g, sumber); tampil(b.ikon, sumber); tampil(pointer[nama], terima);
        if (!sumber) continue;
        putar(pointer[nama], relativeBearing(k.hdg, arahStasiun));
        b.jauh.textContent = terima && sumber === 'NAV1' ? jauh : '';
        b.ident.textContent = sumber === 'ADF' ? STASIUN.adf : terima ? STASIUN.ident : 'NO DATA';
        b.sumber.textContent = sumber;
      }
      tampil(cincin, layar.brg1 || layar.brg2);
      tampil(kotakDme, layar.dme); nDme.textContent = vor ? jauh : '-.--NM';

      tampil(kotakAngin, layar.angin);
      const { dari: asal, laju: knot } = k.angin;
      for (const n of [1, 2, 3]) tampil(opsi[n], layar.angin === n && knot);
      tampil(tenang, layar.angin && !knot);
      const relatif = (asal - k.hdg) * RAD;
      const [depan, samping] = [knot * Math.cos(relatif), knot * Math.sin(relatif)];
      putar(tegak, depan >= 0 ? 180 : 0); putar(datar, samping >= 0 ? 270 : 90);
      angin1[0].textContent = Math.abs(Math.round(samping)); angin1[1].textContent = Math.abs(Math.round(depan));
      for (const n of [2, 3]) putar(opsi[n].firstChild.firstChild, asal + 180 - k.hdg);
      angin2.textContent = knot; angin3[0].textContent = `${tiga(asal)}T`; angin3[1].textContent = `${knot}KT`;

      tampil(kotakTimer, layar.timer);
      nTimer.textContent = `00:${menit(k.stopwatch)}`;
      nAksi.textContent = k.stopwatchJalan ? 'STOP?' : k.stopwatch ? 'RESET?' : 'START?';
    },
  };
}

const SUMBER = { brg1: ['NAV1', 'GPS', 'ADF', null], brg2: ['NAV2', 'GPS', 'ADF', null] };

/** Dua belas softkey di bawah layar, tiga tingkat. Yang redup ada di G1000 tetapi tidak disimulasikan. */
export function buatSoftkey(layar, berubah) {
  const bar = document.createElement('div');
  bar.className = 'softkey';
  bar.setAttribute('role', 'group');
  bar.setAttribute('aria-label', 'Softkeys');
  let tingkat = 'utama';
  const ke = (t) => () => { tingkat = t; };
  const balik = (k) => () => { layar[k] = !layar[k]; };
  const ganti = (k) => () => { const d = SUMBER[k]; layar[k] = d[(d.indexOf(layar[k]) + 1) % d.length]; };
  const angin = (n) => [n ? `OPTN ${n}` : 'OFF', () => { layar.angin = n; }, () => layar.angin === n];
  const dme = ['DME', balik('dme'), () => layar.dme];
  const TINGKAT = {
    utama: [null, ['INSET'], null, ['PFD', ke('pfd')], ['OBS'], ['CDI'], dme, ['XPDR'], ['IDENT'], ['TMR/REF', balik('timer'), () => layar.timer], ['NRST'], ['ALERTS']],
    pfd: [null, ['DFLTS'], ['WIND', ke('angin')], dme, ['BRG1', ganti('brg1'), () => layar.brg1], ['HSI FRMT'], ['BRG2', ganti('brg2'), () => layar.brg2], null, ['ALT UNIT'], ['STD BARO'], ['BACK', ke('utama')], ['ALERTS']],
    angin: [null, null, angin(1), angin(2), angin(3), angin(0), null, null, null, null, ['BACK', ke('pfd')], ['ALERTS']],
  };
  function susun(fokus = -1) {
    bar.replaceChildren(...TINGKAT[tingkat].map((isi, i) => {
      const [nama = '', aksi, nyala] = isi ?? [];
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = nama;
      b.disabled = !aksi;
      if (!nama) b.setAttribute('aria-hidden', 'true');
      if (nyala) b.setAttribute('aria-pressed', String(!!nyala()));
      if (aksi) b.addEventListener('click', (ev) => { aksi(); susun(ev.detail ? -1 : i); berubah(); });
      return b;
    }));
    bar.children[fokus]?.focus();
  }
  susun();
  return { elemen: bar, susun };
}

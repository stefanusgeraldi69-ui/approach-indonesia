// Persiapan Sekolah Pilot: program untuk orang awam yang baru mau mendaftar ke sekolah penerbangan.
import { acak, el, gerakDikurangi, ikon, svg, tautan, tombol } from './alat.js';
import { lambang } from './gambar.js';
import * as simpan from './simpan.js';

const halaman = (judul, ...anak) => el('div', { class: 'lebar halaman' }, el('h1', {}, judul), ...anak);
const s = (tag, atribut, ...anak) => svg(tag, atribut, ...anak);

// ---------- Alfabet dan angka ----------
// Kata dan pelafalan: ICAO, seperti tercetak di FAA JO 7110.65CC, TBL 2-4-1.
export const ALFABET = {
  A: ['Alfa', 'AL-FAH'], B: ['Bravo', 'BRAH-VOH'], C: ['Charlie', 'CHAR-LEE'], D: ['Delta', 'DELL-TAH'], E: ['Echo', 'ECK-OH'],
  F: ['Foxtrot', 'FOKS-TROT'], G: ['Golf', 'GOLF'], H: ['Hotel', 'HOH-TELL'], I: ['India', 'IN-DEE-AH'], J: ['Juliett', 'JEW-LEE-ETT'],
  K: ['Kilo', 'KEY-LOH'], L: ['Lima', 'LEE-MAH'], M: ['Mike', 'MIKE'], N: ['November', 'NO-VEM-BER'], O: ['Oscar', 'OSS-CAH'],
  P: ['Papa', 'PAH-PAH'], Q: ['Quebec', 'KEH-BECK'], R: ['Romeo', 'ROW-ME-OH'], S: ['Sierra', 'SEE-AIR-AH'], T: ['Tango', 'TANG-GO'],
  U: ['Uniform', 'YOU-NEE-FORM'], V: ['Victor', 'VIK-TAH'], W: ['Whiskey', 'WISS-KEY'], X: ['X-ray', 'ECK-SRAY'], Y: ['Yankee', 'YANG-KEY'], Z: ['Zulu', 'ZOO-LOO'],
};
export const ANGKA = [['Zero', 'ZE-RO'], ['One', 'WUN'], ['Two', 'TOO'], ['Three', 'TREE'], ['Four', 'FOW-ER'], ['Five', 'FIFE'], ['Six', 'SIX'], ['Seven', 'SEV-EN'], ['Eight', 'AIT'], ['Nine', 'NIN-ER']];
const dariTanda = (c) => (/[0-9]/.test(c) ? ANGKA[Number(c)] : ALFABET[c]);
export const ejaAngka = (teks) => [...teks].map((c) => ANGKA[Number(c)][0].toLowerCase()).join(' ');

const adaSuara = 'speechSynthesis' in window;
function ucapkan(kata) {
  if (!adaSuara) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(kata);
  u.lang = 'en-US'; u.rate = 0.85;
  speechSynthesis.speak(u);
}

// Ketik nama, lihat ejaannya. Dipakai di materi dan di halaman depan.
export function ejaNama(awal = 'Garuda') {
  const hasil = el('ol', { class: 'ejaan', 'aria-live': 'polite' });
  const kotak = el('input', { type: 'text', id: 'eja-nama', maxlength: 14, autocomplete: 'off', spellcheck: 'false', autocapitalize: 'words' });
  const huruf = () => [...kotak.value.toUpperCase()].filter((c) => /[A-Z0-9]/.test(c));
  const gambar = () => hasil.replaceChildren(...huruf().map((c) => el('li', {}, el('span', {}, c), el('strong', { lang: 'en' }, dariTanda(c)[0]), el('small', { lang: 'en' }, dariTanda(c)[1]))));
  kotak.value = awal;
  kotak.addEventListener('input', gambar);
  gambar();
  return el('div', { class: 'eja' },
    el('div', { class: 'eja-atas' }, el('label', { for: 'eja-nama' }, 'Ketik namamu'), kotak,
      adaSuara && tombol('Dengarkan', () => ucapkan(huruf().map((c) => dariTanda(c)[0]).join(', ')))),
    hasil);
}

function kuisAlfabet() {
  const wadah = el('div', { class: 'kuis-huruf' });
  let sisa = []; let benar = 0; let ke = 0; const JUMLAH = 10;
  const mulai = () => { sisa = acak(Object.keys(ALFABET)).slice(0, JUMLAH); benar = 0; ke = 0; soal(); };
  const soal = () => {
    const kunci = sisa[ke];
    const pilihan = acak([kunci, ...acak(Object.keys(ALFABET).filter((h) => h !== kunci)).slice(0, 3)]);
    const kabar = el('p', { role: 'status', class: 'redup' }, `Soal ${ke + 1} dari ${JUMLAH}`);
    const tombolTombol = pilihan.map((h) => el('button', { type: 'button', class: 'opsi-huruf', lang: 'en', onclick: () => {
      tombolTombol.forEach((b, i) => { b.disabled = true; if (pilihan[i] === kunci) b.classList.add('kunci'); else if (pilihan[i] === h) b.classList.add('keliru'); });
      if (h === kunci) benar++;
      kabar.textContent = h === kunci ? 'Benar.' : `Belum tepat. ${kunci} dibaca ${ALFABET[kunci][0]}.`;
      ke++;
      const lanjut = tombol(ke < JUMLAH ? 'Berikutnya' : 'Lihat hasil', ke < JUMLAH ? soal : hasil, 'utama');
      wadah.append(lanjut); lanjut.focus({ preventScroll: true });
    } }, ALFABET[h][0]));
    wadah.replaceChildren(kabar, el('p', { class: 'huruf-besar' }, kunci), el('div', { class: 'opsi-opsi' }, tombolTombol));
  };
  const hasil = () => wadah.replaceChildren(el('p', { class: 'huruf-besar' }, `${benar}/${JUMLAH}`),
    el('p', {}, benar === JUMLAH ? 'Semua benar. Coba eja plat nomor kendaraan di jalan untuk latihan.' : 'Ulangi sampai sepuluh-sepuluhnya benar tanpa berpikir lama.'), tombol('Ulangi', mulai, 'utama'));
  wadah.append(el('p', {}, 'Sepuluh huruf acak. Pilih kata yang benar.'), tombol('Mulai kuis', mulai, 'utama'));
  return wadah;
}

const daftarKata = (isi) => el('ul', { class: 'daftar-kata' }, isi.map(([c, [kata, lafal]]) => el('li', {},
  el('button', { type: 'button', 'aria-label': `${c}, ${kata}. Dengarkan`, onclick: () => ucapkan(kata), disabled: !adaSuara },
    el('span', {}, c), el('strong', { lang: 'en' }, kata), el('small', { lang: 'en' }, lafal)))));

// ---------- Heading ----------

const PESAWAT_ATAS = 'M0 -46 C5 -46 7 -38 7 -30 V-14 L46 8 V17 L7 7 V27 L18 36 V43 L0 38 L-18 43 V36 L-7 27 V7 L-46 17 V8 L-7 -14 V-30 C-7 -38 -5 -46 0 -46 Z';
const ARAH = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'];
export const tulisHeading = (h) => String(((Math.round(h) + 359) % 360) + 1).padStart(3, '0');
export const nomorRunway = (h) => String(Math.round((((Math.round(h) + 359) % 360) + 1) / 10) || 36).padStart(2, '0');

export function mainHeading() {
  let h = 60; let sasaran = null;
  const jarum = s('path', { d: PESAWAT_ATAS, class: 'pesawat-atas' });
  const garis = Array.from({ length: 72 }, (_, i) => s('path', { d: `M0 -${i % 6 === 0 ? 128 : i % 2 === 0 ? 134 : 139}V-145`, transform: `rotate(${i * 5})`, class: i % 6 === 0 ? 'besar' : '' }));
  const angka = Array.from({ length: 12 }, (_, i) => {
    const t = s('text', { transform: `rotate(${i * 30}) translate(0 -106)`, class: i % 3 === 0 ? 'mata' : '' });
    t.textContent = ['N', '030', '060', 'E', '120', '150', 'S', '210', '240', 'W', '300', '330'][i];
    return t;
  });
  const tanda = s('path', { d: 'M0 -146l8 -13h-16z', class: 'sasaran', visibility: 'hidden' });
  const kompas = s('svg', { viewBox: '-165 -165 330 330', class: 'kompas', role: 'slider', tabindex: 0, 'aria-label': 'Arah hidung pesawat', 'aria-valuemin': 1, 'aria-valuemax': 360 },
    s('circle', { r: 146 }), ...garis, ...angka, tanda, jarum);
  const besar = el('p', { class: 'angka-heading' });
  const isi = Object.fromEntries(['Arah', 'Dibaca di radio', 'Kalau ini runway'].map((n) => [n, el('dd', {})]));
  const kabar = el('p', { role: 'status', class: 'kabar-heading' }, 'Putar pesawatnya dengan mouse, atau pakai tombol panah.');

  const gambar = () => {
    const teks = tulisHeading(h);
    jarum.setAttribute('transform', `rotate(${h})`);
    kompas.setAttribute('aria-valuenow', Number(teks)); kompas.setAttribute('aria-valuetext', `${teks} derajat`);
    besar.textContent = `${teks}°`;
    const arah = ARAH[Math.round(h / 45) % 8];
    isi.Arah.textContent = arah[0].toUpperCase() + arah.slice(1);
    isi['Dibaca di radio'].textContent = `heading ${ejaAngka(teks)}`;
    isi['Kalau ini runway'].textContent = `nomornya ${nomorRunway(h)}, dan ujung satunya ${nomorRunway((h + 180) % 360)}`;
  };
  const periksa = () => {
    if (sasaran === null) return;
    const beda = Math.abs(((h - sasaran + 540) % 360) - 180);
    kabar.textContent = beda <= 3 ? `Tepat, itu ${tulisHeading(sasaran)}.` : `Belum pas. Carilah heading ${ejaAngka(tulisHeading(sasaran))}.`;
    if (beda <= 3) { sasaran = null; btn.textContent = 'Tantangan lain'; }
  };
  const btn = tombol('Beri aku tantangan', () => {
    do sasaran = 10 * (1 + Math.floor(Math.random() * 36)) % 360; while (Math.abs(((h - sasaran + 540) % 360) - 180) < 30);
    kabar.textContent = `Arahkan pesawat ke heading ${ejaAngka(tulisHeading(sasaran))}.`;
    btn.textContent = 'Ganti tantangan';
  });
  const dariTitik = (e) => {
    const b = kompas.getBoundingClientRect();
    h = (Math.round((Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) * 180) / Math.PI) + 360) % 360;
    gambar();
  };
  kompas.addEventListener('pointerdown', (e) => { kompas.setPointerCapture(e.pointerId); dariTitik(e); });
  kompas.addEventListener('pointermove', (e) => { if (kompas.hasPointerCapture(e.pointerId)) dariTitik(e); });
  kompas.addEventListener('pointerup', periksa);
  kompas.addEventListener('keydown', (e) => {
    const g = { ArrowRight: 1, ArrowUp: 10, ArrowLeft: -1, ArrowDown: -10 }[e.key];
    if (!g) return;
    e.preventDefault(); h = (h + g + 360) % 360; gambar();
    if (sasaran !== null && Math.abs(((h - sasaran + 540) % 360) - 180) <= 3) periksa();
  });
  gambar();
  return el('div', { class: 'peraga' }, kompas, el('div', {}, besar,
    el('dl', { class: 'baca-heading' }, Object.entries(isi).map(([n, d]) => el('div', {}, el('dt', {}, n), d))), kabar, btn));
}

// ---------- Gaya angkat ----------
// Bentuk kurvanya disederhanakan: naik sampai sudut kritis 20°, lalu turun cepat (lihat PHAK gambar 5-5).
export const KRITIS = 20;
export const koefisien = (a) => (a <= KRITIS ? 0.25 + 1.25 * Math.sin((Math.PI / 2) * (a / KRITIS)) : Math.max(0.3, 0.42 - (a - KRITIS) * 0.02));
export const gayaAngkat = (laju, a) => (laju / 100) ** 2 * (koefisien(a) / koefisien(6)); // 1 = sama dengan berat pesawat

export function mainLift() {
  let laju = 100; let sudut = 6; let tinggi = 0; let lalu = 0; let alir = 0;
  const garis = Array.from({ length: 9 }, () => s('path', { class: 'alir' }));
  const sayap = s('g', {}, s('path', { d: 'M-92 6 C-96 -12 -66 -29 -24 -28 C28 -26 72 -8 100 8 C60 12 -20 15 -64 14 C-82 13 -91 11 -92 6 Z', class: 'sayap' }));
  const panah = (kelas) => s('g', { class: kelas }, s('path', { class: 'batang-panah' }), s('path', { class: 'kepala-panah' }));
  const [naik, turun] = [panah('gaya-naik'), panah('gaya-turun')];
  const label = (teks, kelas) => { const t = s('text', { class: kelas }); t.textContent = teks; return t; };
  const [lNaik, lTurun] = [label('Lift', 'gaya-naik'), label('Weight', 'gaya-turun')];
  const layar = s('svg', { viewBox: '-250 -170 500 340', class: 'terowongan', role: 'img', 'aria-label': 'Penampang sayap di dalam aliran udara, dengan panah lift dan weight' }, ...garis, sayap, turun, naik, lNaik, lTurun);
  const mungil = s('path', { d: 'M-15 -1 C-12 -5 6 -5 13 -2 L17 -10 H20 L19 1 C10 4 -10 4 -15 -1 Z M-3 0 L6 9 H10 L6 0 Z', class: 'mungil' });
  const langit = s('svg', { viewBox: '0 0 60 340', class: 'tangga-langit', 'aria-hidden': 'true' }, s('path', { d: 'M12 10V330 M12 10H22 M12 90H18 M12 170H22 M12 250H18 M12 330H22', class: 'skala' }), mungil);
  const kabar = el('p', { role: 'status', class: 'kabar-lift' });
  const geser = (nama, satuan, min, maks, nilai, ubah) => {
    const tulis = (n) => (satuan === '°' ? `${n}°` : `${n} ${satuan}`);
    const angka = el('output', {}, tulis(nilai));
    const input = el('input', { type: 'range', min, max: maks, value: nilai, oninput: () => { angka.textContent = tulis(input.value); ubah(Number(input.value)); gambar(); } });
    return el('label', { class: 'geser' }, el('span', {}, nama, angka), input);
  };
  const gambarPanah = (g, x, dari, ke) => {
    const arah = Math.sign(ke - dari) || 1;
    g.children[0].setAttribute('d', `M${x} ${dari}V${ke - arah * 12}`);
    g.children[1].setAttribute('d', `M${x} ${ke}l-9 ${-arah * 15}h18z`);
  };
  const gambar = () => {
    const L = gayaAngkat(laju, sudut); const stall = sudut > KRITIS;
    sayap.setAttribute('transform', `rotate(${sudut})`);
    const panjang = Math.min(150, 82 * L);
    gambarPanah(naik, -24, -14, -14 - Math.max(16, panjang)); gambarPanah(turun, -24, 6, 6 + 82);
    lNaik.setAttribute('x', -6); lNaik.setAttribute('y', Math.max(-150, -Math.max(16, panjang) - 2)); lTurun.setAttribute('x', -6); lTurun.setAttribute('y', 92);
    const belok = Math.min(1.5, koefisien(sudut)) * 26;
    garis.forEach((p, i) => {
      const y0 = -120 + i * 30; const atas = y0 < 0; const dekat = Math.exp(-Math.abs(y0) / 62);
      let d = '';
      for (let x = -250; x <= 250; x += 10) {
        const lewat = 1 / (1 + Math.exp(-(x - 40) / 34)); const gelembung = Math.exp(-((x + 20) ** 2) / 6200);
        let y = y0 + (atas ? -1 : 1) * gelembung * dekat * (atas ? 26 + sudut * 1.1 : 17) + lewat * belok * (0.35 + dekat);
        if (stall && atas && y0 > -95 && x > -40) y += Math.sin(x / 11 + i * 1.7 + alir / 9) * Math.min(1, (x + 40) / 70) * 13 * dekat - Math.min(1, (x + 40) / 90) * 22 * dekat;
        d += `${d ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
      }
      p.setAttribute('d', d);
      p.classList.toggle('kacau', stall && atas && y0 > -95);
    });
    kabar.textContent = stall ? 'Stall. Sudutnya melewati batas kritis, udara lepas dari permukaan atas sayap, dan lift turun tiba-tiba.'
      : Math.abs(L - 1) < 0.07 ? 'Lift sama besar dengan weight, jadi pesawat terbang mendatar.'
        : L > 1 ? 'Lift lebih besar dari weight, jadi pesawat mulai naik.' : 'Lift lebih kecil dari weight, jadi pesawat mulai turun.';
    kabar.classList.toggle('bahaya', stall);
  };
  const langkah = (kini) => {
    if (lalu && !layar.isConnected) return;
    const dt = lalu ? Math.min(0.05, (kini - lalu) / 1000) : 0; lalu = kini;
    const L = gayaAngkat(laju, sudut); const beda = Math.abs(L - 1) < 0.07 ? 0 : Math.max(-1, Math.min(1, L - 1));
    tinggi = Math.max(-1, Math.min(1, tinggi + beda * dt * 0.55));
    mungil.setAttribute('transform', `translate(37 ${170 - tinggi * 148}) scale(.85) rotate(${beda * 12})`);
    alir += dt * laju;
    for (const p of garis) p.setAttribute('stroke-dashoffset', -alir * 1.4);
    if (sudut > KRITIS) gambar();
    if (!gerakDikurangi()) requestAnimationFrame(langkah);
  };
  gambar(); requestAnimationFrame(langkah);
  return el('div', { class: 'peraga peraga-lift' }, el('div', { class: 'layar-lift' }, layar, langit),
    el('div', {}, geser('Kecepatan', 'knot', 50, 140, laju, (v) => { laju = v; }), geser('Sudut sayap terhadap udara', '°', 0, 25, sudut, (v) => { sudut = v; }), kabar));
}

// ---------- Daftar materi ----------

const bab = (judul, ...isi) => el('section', { class: 'bab' }, el('h2', {}, judul), ...isi);
const p = (teks) => el('p', {}, teks);

export const MATERI_DASAR = {
  alfabet: {
    gambar: 'RT', nama: 'Alfabet penerbangan', ringkas: 'Mengeja huruf dan angka seperti pilot',
    pengantar: 'Di radio, B, D, dan P terdengar hampir sama. Karena itu pilot di seluruh dunia mengeja dengan kata yang sama.',
    isi: () => [
      ejaNama(),
      bab('26 huruf', p('Klik untuk mendengar. Tulisan kecilnya cara membaca, dan suku katanya dipisah tanda hubung.'), daftarKata(Object.entries(ALFABET))),
      bab('Angka juga punya aturan', p('Angka dibaca satu per satu. 240 dibaca "two four zero", bukan "two hundred forty". Perhatikan tiga, lima, dan sembilan: tree, fife, dan niner.'), daftarKata(ANGKA.map((a, i) => [String(i), a]))),
      bab('Uji hafalanmu', kuisAlfabet()),
    ],
    sumber: 'Kata dan pelafalan ICAO, seperti tercetak di FAA JO 7110.65CC, TBL 2-4-1. Anjuran memakainya di radio: Pilot\'s Handbook of Aeronautical Knowledge (PHAK), FAA-H-8083-25C, hal. 14-23.',
  },
  heading: {
    gambar: 'NA', nama: 'Heading dan nomor runway', ringkas: 'Membaca arah dalam derajat, dari 001 sampai 360',
    pengantar: 'Pilot tidak bilang "belok ke kanan sedikit". Semua arah disebut dalam derajat, dihitung searah jarum jam dari utara.',
    isi: () => [
      mainHeading(),
      bab('Heading itu arah hidung pesawat', p('Timur 090, selatan 180, barat 270, dan utara 360. Selalu disebut tiga angka, jadi 60 derajat ditulis 060.')),
      bab('Kenapa disebut magnetic', p('Kompas menunjuk kutub utara magnetik, yang letaknya tidak sama dengan kutub utara di peta. Selisih sudut antara keduanya disebut variation, dan besarnya berbeda di tiap tempat. Arah yang diukur dari utara magnetik disebut magnetic heading.')),
      bab('Nomor runway berasal dari heading', p('Ambil arah magnetik runway, bagi sepuluh, lalu bulatkan. Runway yang mengarah ke 243° diberi nomor 24. Dari ujung sebaliknya arahnya 063°, jadi nomornya 06. Satu landasan yang sama punya dua nomor.'), p('Kalau ada runway sejajar, nomornya ditambah huruf: L untuk kiri, C untuk tengah, dan R untuk kanan.')),
    ],
    sumber: 'PHAK, FAA-H-8083-25C, hal. 8-24 (variation), 16-6 (heading), 14-5 dan 14-8 (nomor runway).',
  },
  terbang: {
    gambar: 'PF', nama: 'Kenapa pesawat bisa terbang', ringkas: 'Empat gaya, sayap, dan kenapa pesawat bisa stall',
    pengantar: 'Pesawat seberat puluhan ton bisa naik karena sayapnya terus membelokkan udara. Coba ubah kecepatan dan sudutnya, lalu lihat apa yang terjadi.',
    isi: () => [
      mainLift(),
      bab('Empat gaya', el('dl', { class: 'empat-gaya' }, [['Lift', 'Gaya angkat dari sayap, melawan weight.'], ['Weight', 'Berat pesawat beserta isinya, menarik ke bawah.'], ['Thrust', 'Dorongan ke depan dari mesin atau baling-baling.'], ['Drag', 'Hambatan udara, menahan ke belakang.']].map(([a, b]) => el('div', {}, el('dt', { lang: 'en' }, a), el('dd', {}, b)))),
        p('Saat terbang lurus, mendatar, dan kecepatannya tetap, gaya yang berlawanan saling meniadakan: lift dengan weight, thrust dengan drag.')),
      bab('Dari mana lift muncul', p('Udara di atas sayap bergerak lebih cepat, dan tekanannya jadi lebih rendah daripada di bawah sayap. Sayap juga membelokkan udara ke bawah, dan sebagai reaksinya udara mendorong sayap ke atas. Lift berasal dari keduanya, tidak dari salah satunya saja.')),
      bab('Dua cara menambah lift', p('Pertama, terbang lebih cepat. Lift sebanding dengan kuadrat kecepatan, jadi dua kali lebih cepat menghasilkan empat kali lift. Kedua, memperbesar sudut sayap terhadap arah datangnya udara, yang disebut angle of attack.'),
        p('Cara kedua ada batasnya. Lewat dari sudut kritis, udara tidak lagi mengikuti permukaan atas sayap dan lift turun cepat. Itulah stall. Penyebabnya sudut yang terlalu besar, bukan mesin yang mati.')),
    ],
    catatan: 'Peraganya disederhanakan. Sudut kritis 20° diambil dari contoh sayap di PHAK gambar 5-5, dan angka kecepatannya hanya contoh. Tiap pesawat berbeda.',
    sumber: 'PHAK, FAA-H-8083-25C, hal. 3-2 (empat gaya), 4-7 dan 4-8 (asal lift), 5-2 (angle of attack), 5-4 (kuadrat kecepatan), 5-5 dan 5-25 (sudut kritis dan stall).',
  },
};
const MENYUSUL = [
  ['AG', 'Bagian pesawat dan kemudinya', 'Aileron, elevator, rudder, dan fungsinya'],
  ['TO', 'Enam instrumen dasar', 'Membaca ketinggian, kecepatan, dan sikap pesawat'],
  ['FP', 'Satuan di penerbangan', 'Knot, feet, dan nautical mile, lengkap dengan cara mengubahnya'],
  ['ME', 'Cuaca untuk pemula', 'Awan, angin, dan kapan pesawat menunda berangkat'],
  ['OP', 'Mengenal bandara', 'Runway, taxiway, apron, dan arti lampunya'],
];

export const daftarMateri = (denganJalur = true) => el('ul', { class: 'grup daftar-bank' },
  [...Object.entries(MATERI_DASAR).map(([k, m]) => [`#/dasar/${k}`, m.gambar, m.nama, m.ringkas, simpan.materiDibuka(k) ? 'Sudah dibuka' : 'Interaktif dan PDF']),
    ...(denganJalur ? [['#/jalur', 'AL', 'Jalur jadi pilot di Indonesia', 'Urutan lisensi, umur, jam terbang, dan pemeriksaan kesehatan', 'Panduan gratis']] : [])]
    .map(([tujuan, gambar, nama, ringkas, jenis]) => el('li', {}, el('a', { class: 'baris', href: tujuan }, lambang(gambar),
      el('span', { class: 'nama' }, el('strong', {}, nama), el('small', {}, ringkas)), el('span', { class: 'capaian' }, jenis), ikon('kanan')))));
const daftarMenyusul = () => el('ul', { class: 'grup daftar-bank' }, MENYUSUL.map(([g, a, b]) => el('li', {}, el('div', { class: 'baris segera' }, lambang(g), el('span', { class: 'nama' }, el('strong', {}, a), el('small', {}, b))))));

// Ruang belajar: daftar materi, atau satu materi.
export function halamanDasar(isi, [id]) {
  const m = MATERI_DASAR[id];
  if (!m) {
    isi.replaceChildren(halaman('Persiapan sekolah pilot',
      el('p', { class: 'pengantar' }, 'Bekal paling dasar sebelum mendaftar ke sekolah penerbangan. Tidak perlu tahu apa-apa dulu. Mulai dari atas.'),
      el('section', {}, el('h2', {}, 'Bisa dibuka sekarang'), daftarMateri()),
      el('section', {}, el('h2', {}, 'Menyusul'), daftarMenyusul())));
    return;
  }
  simpan.bukaMateri(id);
  const semua = Object.keys(MATERI_DASAR); const lanjut = semua[semua.indexOf(id) + 1];
  isi.replaceChildren(el('div', { class: 'lebar halaman atas materi-dasar' },
    el('a', { class: 'balik', href: '#/dasar' }, ikon('kanan'), 'Persiapan sekolah pilot'),
    el('h1', {}, m.nama), el('p', { class: 'pengantar' }, m.pengantar),
    m.isi(),
    el('footer', { class: 'kaki-materi' },
      el('div', { class: 'aksi' }, lanjut ? tautan(`Lanjut: ${MATERI_DASAR[lanjut].nama}`, `#/dasar/${lanjut}`, 'tombol utama') : tautan('Kembali ke daftar materi', '#/dasar', 'tombol utama'),
        el('a', { class: 'tombol', href: `materi/${id}.pdf`, download: `Penerbang.id - ${m.nama}.pdf` }, 'Unduh PDF')),
      m.catatan && el('p', { class: 'kecil' }, m.catatan),
      el('p', { class: 'kecil' }, `Sumber: ${m.sumber} Materi ini masih draft dan belum direview instruktur.`))));
}

// Halaman umum yang menjual programnya.
export function halamanPersiapan(isi) {
  isi.replaceChildren(el('div', { class: 'lebar halaman persiapan' },
    el('h1', {}, 'Masuk sekolah pilot dengan bekal.'),
    el('p', { class: 'pengantar' }, 'Untuk kamu yang baru mau mendaftar dan belum tahu apa-apa soal penerbangan. Mulai dari mana saja.'),
    el('div', { class: 'tiga-pintu' }, [
      ['Tes potensi terbang', 'Empat tes singkat: koordinasi, orientasi ruang, memori, dan multitasking. Gratis, sekitar lima menit.', tautan('Mulai tes', '#/tes')],
      ['Materi dasar', 'Dijelaskan pelan-pelan, dengan gambar yang bisa kamu mainkan sendiri. Tiga materi sudah bisa dibuka, lima menyusul.', tautan('Mulai materi pertama', '#/mulai/calon', 'tombol utama')],
      ['Jalur jadi pilot', 'Urutan lisensinya dari awal, lengkap dengan umur, jam terbang, dan syarat tiap tahap.', tautan('Lihat jalurnya', '#/jalur')],
    ].map(([judul, kata, tuju]) => el('div', {}, el('h2', {}, judul), el('p', {}, kata), tuju))),
    el('section', {}, el('h2', {}, 'Kenapa pesawat bisa terbang?'), el('p', { class: 'pengantar' }, 'Contoh materinya. Buat pesawatnya naik, lalu cari tahu kapan sayapnya menyerah.'), mainLift()),
    el('section', {}, el('h2', {}, 'Isi materi dasarnya'), daftarMateri(false), el('h3', { class: 'sub' }, 'Menyusul'), daftarMenyusul()),
    el('section', { class: 'tanya' }, el('h2', {}, 'Sebelum kamu mulai'), el('div', { class: 'tanya-jawab' }, [
      ['Apakah ini menjamin saya diterima?', 'Tidak. Tiap sekolah punya seleksi sendiri. Program ini memberi pengetahuan dasar supaya kamu tidak mulai dari nol saat tes masuk, wawancara, atau hari pertama belajar.'],
      ['Apakah ada bocoran soal seleksi?', 'Tidak ada. Semua materi ditulis sendiri dari buku dan aturan yang terbuka untuk umum.'],
      ['Saya bukan anak IPA. Bisa ikut?', 'Bisa. Hitungannya dijelaskan dari awal, dan istilah bahasa Inggrisnya selalu diberi arti. Cek juga syarat jurusan di sekolah tujuanmu.'],
      ['Berapa harganya?', 'Belum ditentukan. Selama demo, semua materi yang sudah jadi bisa dibuka gratis.'],
    ].map(([q, j]) => el('details', {}, el('summary', {}, q, ikon('bawah')), el('p', {}, j)))))));
}

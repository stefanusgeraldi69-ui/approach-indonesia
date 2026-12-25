// Data contoh untuk mencoba logbook. Nama, registrasi, dan penerbangannya karangan.
const tanggal = (mundur) => { const d = new Date(); d.setDate(d.getDate() - mundur); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const jam = (m) => `${String(Math.floor((m % 1440) / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
// Angka acak yang selalu sama, supaya contohnya tidak berubah-ubah.
const pengacak = (benih) => () => { benih = (benih * 48271) % 2147483647; return benih / 2147483647; };
// Menit malam di Indonesia barat, dikira-kira dari pukul 11.00 sampai 22.45 UTC.
const malam = (mulai, lama) => { let n = 0; for (let m = mulai; m < mulai + lama; m++) if (m % 1440 >= 660 && m % 1440 < 1365) n++; return n; };

function buat(i, c, mulai) {
  const siang = malam(mulai + c.durationMin, 1) === 0;
  const pegang = c.pilotFlying !== false;
  const tl = c.landing ?? (pegang ? 1 : 0);
  return {
    id: `contoh-${i}`, kind: 'flight', category: 'airplane', engine: 'SE', device: '', instructionType: '', flightNo: '', milesFlown: null, instrAppr: null,
    hoodMin: 0, actualMin: 0, xcMin: 0, person: '', remarks: '', pilotFlying: null,
    depTime: jam(mulai), arrTime: jam(mulai + c.durationMin), nightMin: malam(mulai, c.durationMin),
    toDay: siang ? tl : null, ldgDay: siang ? tl : null, toNight: siang ? null : tl, ldgNight: siang ? null : tl,
    createdAt: `contoh-${String(i).padStart(4, '0')}`, ...c,
  };
}

export function contohSiswa() {
  const r = pengacak(41);
  const catatan = [];
  for (let i = 0; i < 46; i++) {
    const mundur = 168 - Math.round(i * 3.6);
    const c = { date: tanggal(mundur), aircraftType: 'C172', reg: ['PK-ZZA', 'PK-ZZB', 'PK-ZZC'][Math.floor(r() * 3)], from: 'WICC', to: 'WICC', durationMin: 60 + Math.round(r() * 6) * 5, role: 'dual', person: 'Capt. Contoh', landing: 1 + Math.floor(r() * 5) };
    let mulai = 60 + Math.floor(r() * 40) * 5;
    if (i % 8 === 5) catatan.push(buat(i, { ...c, kind: 'sim', reg: '', device: 'FNPT II', instructionType: 'DUAL', durationMin: 60, hoodMin: 60, landing: 1 }, mulai));
    else {
      if (i > 15 && i % 3 === 0) Object.assign(c, { role: 'solo', person: '' });
      if (i > 22 && i % 4 === 2) Object.assign(c, { to: 'WAHL', durationMin: 100 + Math.round(r() * 8) * 5, landing: 1 });
      if (c.to !== c.from) c.xcMin = c.durationMin;
      if (i === 30 || i === 34) mulai = 11 * 60 + 20;
      if (i > 25 && i % 5 === 1 && c.role === 'dual') c.hoodMin = 30;
      catatan.push(buat(i, c, mulai));
    }
  }
  return { catatan, atur: { profil: 'siswa', pesawat: [{ type: 'C172', engine: 'SE', pilots: 1, category: 'airplane' }], contoh: true } };
}

export function contohAirline() {
  const r = pengacak(97);
  const RUTE = [['WADD', 115], ['WARR', 95], ['WAAA', 145], ['WIMM', 140], ['WAHI', 70], ['WIPP', 70]];
  const catatan = [];
  let i = 0;
  for (let mundur = 88; mundur >= 1; mundur--) {
    if (mundur % 7 > 3) continue;
    const reg = ['PK-ZZL', 'PK-ZZM', 'PK-ZZN', 'PK-ZZP'][Math.floor(r() * 4)];
    let mulai = 23 * 60 + Math.floor(r() * 90) * 5;
    const person = ['Capt. Contoh A', 'Capt. Contoh B', 'Capt. Contoh C'][Math.floor(r() * 3)];
    for (let s = 0; s < (r() > 0.6 ? 2 : 1); s++) {
      const [tuju, lama] = RUTE[Math.floor(r() * RUTE.length)];
      for (const [from, to] of [['WIII', tuju], [tuju, 'WIII']]) {
        const durationMin = lama + Math.round(r() * 5) * 3;
        const lewat = Math.floor(mulai / 1440);
        catatan.push(buat(i++, {
          date: tanggal(mundur - lewat), aircraftType: 'B738', engine: 'ME', reg, flightNo: `ZZ${100 + Math.floor(r() * 800)}`, from, to, durationMin, xcMin: durationMin,
          role: r() > 0.85 ? 'picus' : 'copilot', person, pilotFlying: r() > 0.5, actualMin: r() > 0.5 ? 10 + Math.round(r() * 5) * 5 : 0, instrAppr: 1,
        }, mulai));
        mulai += durationMin + 45;
      }
    }
  }
  const awal = { toDay: 640, toNight: 210, ldgDay: 635, ldgNight: 215, instrAppr: 590, se: 9300, me: 117000, pic: 7200, copilot: 109800, dual: 9300, xc: 115200, night: 33600, actual: 12000, hood: 2400, synthetic: 7800, totalDuration: 126300 };
  return { catatan: catatan.filter((c) => c.date <= tanggal(0)), atur: { profil: 'airline', pesawat: [{ type: 'B738', engine: 'ME', pilots: 2, category: 'airplane' }], awal, contoh: true } };
}

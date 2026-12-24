// Mengambil soal. Di laptop datanya dari server lokal, di situs online dari berkas statis.

export const DETIK_PER_SOAL = 90; // format DKPPU: 60 menit untuk 40 soal
export const SOAL_UJIAN = 40;
export const NILAI_LULUS = 70; // persen, SI 8900-5.2

export const SUBJEK = [
  { kode: 'AL', nama: 'Air Law', isi: 'CASR 61 dan 91, right of way, altimeter setting, ruang udara' },
  { kode: 'AG', nama: 'Aircraft General Knowledge', isi: 'Mesin, sistem bahan bakar dan listrik, instrumen' },
  { kode: 'FP', nama: 'Flight Performance, Planning & Loading', isi: 'Weight and balance, density altitude, takeoff dan landing' },
  { kode: 'HP', nama: 'Human Performance', isi: 'Hipoksia, disorientasi, kelelahan, pengambilan keputusan' },
  { kode: 'ME', nama: 'Meteorology', isi: 'Awan, angin, kestabilan udara, badai, METAR dan TAF' },
  { kode: 'NA', nama: 'Navigation', isi: 'Peta, kompas, dead reckoning, VOR, NDB, GNSS' },
  { kode: 'OP', nama: 'Operational Procedures', isi: 'Wake turbulence, wind shear, keadaan darurat, bahan bakar' },
  { kode: 'PF', nama: 'Principles of Flight', isi: 'Lift, drag, stall, stabilitas, load factor' },
  { kode: 'RT', nama: 'Radiotelephony', isi: 'Fraseologi, call sign, distress, urgency, gagal komunikasi' },
];

// Materi yang benar-benar membahas topik soalnya. Topik lain belum punya materi, jadi tidak ditulis di sini.
const MATERI_TOPIK = {
  'NA|Kompas dan variasi': ['Heading dan nomor runway', '#/dasar/heading'],
  'PF|Gaya aerodinamika': ['Kenapa pesawat bisa terbang', '#/dasar/terbang'],
  'PF|Stall dan spin': ['Kenapa pesawat bisa terbang', '#/dasar/terbang'],
  'RT|Angka, huruf, dan call sign': ['Alfabet penerbangan', '#/dasar/alfabet'],
  'AL|Lisensi, rating, dan medical': ['Jalur jadi pilot', '#/jalur'],
  'AL|Student pilot dan solo': ['Jalur jadi pilot', '#/jalur'],
  'AL|Syarat dan kewenangan PPL/CPL': ['Jalur jadi pilot', '#/jalur'],
};
export const materiUntuk = (soal) => MATERI_TOPIK[`${soal.subjek}|${soal.topik}`] ?? null;

export const LISENSI = [
  { kode: 'PPL', nama: 'Private Pilot License' },
  { kode: 'CPL', nama: 'Commercial Pilot License' },
  { kode: 'IR', nama: 'Instrument Rating' },
  { kode: 'ATPL', nama: 'Airline Transport Pilot License' },
];

// Keadaan isi tiap program ditulis apa adanya, supaya pembeli tahu yang sudah dan belum ada.
export const PROGRAM = [
  { kode: 'calon', nama: 'Persiapan sekolah pilot', untuk: 'Baru mau mendaftar dan belum tahu apa-apa', isi: 'Materi dasar interaktif dan PDF', catatan: 'Sebagian materinya masih ditulis.' },
  { kode: 'PPL', nama: 'Program PPL', untuk: 'Siswa yang mengejar Private Pilot License', isi: 'Latihan soal, simulasi, dan materi' },
  { kode: 'CPL', nama: 'Program CPL', untuk: 'Siswa yang lanjut ke Commercial Pilot License', isi: 'Latihan soal, simulasi, dan materi', catatan: 'Sebagian besar soalnya masih sama dengan PPL. Soal khusus CPL sedang ditulis.' },
  { kode: 'IR', nama: 'Program IR', untuk: 'Pilot yang mengambil Instrument Rating', isi: 'Latihan soal, simulasi, dan materi holding', catatan: 'Soal khusus IR sedang ditulis.' },
  { kode: 'ATPL', nama: 'Program ATPL', untuk: 'Pilot yang menyiapkan Airline Transport Pilot License', isi: 'Bank soal ATPL', catatan: 'Menyusul. Belum ada soal yang bisa dibuka.' },
];
export const programAda = (kode) => kode === 'calon' || soalUntuk(kode).length > 0;

export const namaSubjek = (kode) => SUBJEK.find((s) => s.kode === kode)?.nama ?? kode;

// Principles of Flight tidak diujikan untuk IR (SE DJPU 05/2025).
export const subjekUntuk = (lisensi) => SUBJEK.filter((s) => lisensi !== 'IR' || s.kode !== 'PF');

export let config = { mode: 'demo', holding: false, review: false };
export let bank = new Map();
const jawaban = new Map();

async function ambil(jalur, opsi) {
  const res = await fetch(jalur, opsi);
  if (!res.ok) {
    const pesan = await res.json().then((d) => d.pesan, () => null);
    throw new Error(pesan ?? 'Data tidak ditemukan. Muat ulang halaman, lalu coba lagi.');
  }
  return res.json();
}

export async function muat() {
  const [c, soal] = await Promise.all([ambil('data/config.json'), ambil('data/soal.json')]);
  config = c;
  bank = new Map(soal.map((s) => [s.id, s]));
}

export const soalUntuk = (lisensi, subjek) =>
  [...bank.values()].filter((s) => s.lisensi.includes(lisensi) && (!subjek || s.subjek === subjek));

// Kunci baru diambil setelah soal dijawab.
export async function nilai(id, pilihan) {
  if (!jawaban.has(id)) jawaban.set(id, await ambil(`data/jawaban/${id}.json`));
  const j = jawaban.get(id);
  return { id, jawaban: pilihan ?? null, benar: pilihan === j.kunci, ...j };
}

export const nilaiSemua = (ids, pilihan) => Promise.all(ids.map((id) => nilai(id, pilihan[id])));

export const muatReview = () => ambil('api/review');
export const kirimReview = (data) => ambil('api/review', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
});

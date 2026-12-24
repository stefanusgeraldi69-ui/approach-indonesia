// Progres belajar, tersimpan di browser ini saja.

const KUNCI = 'approach-indonesia-v1';
const kosong = () => ({ soal: {}, tandai: [], catatan: {}, ujian: [], bakat: {}, materi: [], program: null, sesi: null });

let data = kosong();
try {
  data = { ...kosong(), ...JSON.parse(localStorage.getItem(KUNCI)) };
} catch { /* penyimpanan diblokir atau rusak: mulai dari kosong */ }

function tulis() {
  try { localStorage.setItem(KUNCI, JSON.stringify(data)); } catch { /* kuis tetap jalan tanpa tersimpan */ }
}

export const ambilSesi = () => data.sesi;
export function simpanSesi(sesi) { data.sesi = sesi; tulis(); }

export function catatJawaban(id, benar) {
  const s = data.soal[id] ?? { kali: 0, benar: 0 };
  data.soal[id] = { kali: s.kali + 1, benar: s.benar + (benar ? 1 : 0), terakhir: benar };
  tulis();
}
export const riwayat = (id) => data.soal[id] ?? null;

export const ditandai = (id) => data.tandai.includes(id);
export const semuaTanda = () => data.tandai;
export function ubahTanda(id) {
  data.tandai = ditandai(id) ? data.tandai.filter((x) => x !== id) : [...data.tandai, id];
  tulis();
  return ditandai(id);
}

export const catatan = (id) => data.catatan[id] ?? '';
export function simpanCatatan(id, teks) {
  if (teks.trim()) data.catatan[id] = teks;
  else delete data.catatan[id];
  tulis();
}

export const daftarUjian = () => data.ujian;
export function catatUjian(hasil) { data.ujian = [hasil, ...data.ujian].slice(0, 50); tulis(); }

// Hasil Tes Potensi Terbang: skor terakhir dan terbaik tiap tes.
export const bakat = (id) => data.bakat[id] ?? null;
export function catatBakat(id, skor) {
  data.bakat[id] = { terakhir: skor, terbaik: Math.max(skor, data.bakat[id]?.terbaik ?? 0) };
  tulis();
}

// Program yang dipilih: "calon" untuk calon siswa, atau kode lisensi untuk siswa pilot.
export const program = () => data.program;
export function pilihProgram(kode) { data.program = kode; tulis(); }

export const materiDibuka = (id) => data.materi.includes(id);
export function bukaMateri(id) { if (!materiDibuka(id)) { data.materi = [...data.materi, id]; tulis(); } }

export const adaProgres = () => Object.keys(data.soal).length > 0 || data.ujian.length > 0;
export function hapusSemua() { data = kosong(); tulis(); }

export function ringkas(soal) {
  const dikerjakan = soal.filter((s) => riwayat(s.id));
  return { total: soal.length, dikerjakan: dikerjakan.length, benar: dikerjakan.filter((s) => riwayat(s.id).terakhir).length };
}

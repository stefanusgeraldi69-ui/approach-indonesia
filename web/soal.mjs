// Membaca bank soal (Markdown) dan mengubahnya menjadi data untuk situs.
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const POLA_ID = /^## ([A-Z]{2}-\d{3})\s*$/m;
const ambil = (blok, nama) => blok.match(new RegExp(`^- ${nama}: (.+)$`, 'm'))?.[1].trim();

export function parseSoal(markdown) {
  const potongan = markdown.replace(/\r\n/g, '\n').split(POLA_ID).slice(1);
  const hasil = [];
  for (let i = 0; i < potongan.length; i += 2) {
    const id = potongan[i];
    const blok = potongan[i + 1];
    const pilihan = Object.fromEntries(
      [...blok.matchAll(/^- ([A-D])\. (.+)$/gm)].map((m) => [m[1], m[2].trim()]),
    );
    const soal = {
      id,
      subjek: id.slice(0, 2),
      topik: ambil(blok, 'Topik')?.replace(/^\d+\. /, ''),
      lisensi: ambil(blok, 'Lisensi')?.split(/,\s*/),
      tingkat: ambil(blok, 'Tingkat'),
      status: ambil(blok, 'Status'),
      rujukan: ambil(blok, 'Rujukan'),
      pertanyaan: blok.match(/^- Rujukan: .+\n+([\s\S]+?)\n+- A\. /m)?.[1].trim(),
      pilihan,
      kunci: blok.match(/\*\*Jawaban: ([A-D])\*\*/)?.[1],
      pembahasan: blok.match(/\*\*Pembahasan:\*\*\s*([\s\S]+?)\n+\*\*Review:\*\*/)?.[1].trim(),
    };
    const kosong = Object.keys(soal).filter((k) => !soal[k]);
    if (Object.keys(pilihan).length !== 4) kosong.push('pilihan A-D');
    if (kosong.length) throw new Error(`Soal ${id} belum lengkap: ${kosong.join(', ')}`);
    soal.catatanReview = blok.match(/\*\*Review:\*\*[ \t]*(.*)/)?.[1].trim() ?? '';
    hasil.push(soal);
  }
  return hasil;
}

const daftarBerkas = async (folder) => (await readdir(folder)).filter((n) => n.endsWith('.md')).sort();

export async function muatSoal(folder) {
  const isi = await Promise.all((await daftarBerkas(folder)).map((n) => readFile(join(folder, n), 'utf8')));
  const semua = isi.flatMap(parseSoal);
  const kembar = semua.map((s) => s.id).filter((id, i, a) => a.indexOf(id) !== i);
  if (kembar.length) throw new Error(`Nomor soal kembar: ${kembar.join(', ')}`);
  return semua;
}

// Versi yang aman dikirim sebelum dijawab: tanpa kunci, pembahasan, dan rujukan.
export const versiPublik = ({ id, subjek, topik, lisensi, tingkat, status, pertanyaan, pilihan }) => ({
  id, subjek, topik, lisensi, tingkat, status, pertanyaan, pilihan,
});

// Jumlah soal per lisensi dan subjek, untuk ditulis di halaman Program.
export function hitungSoal(semua) {
  const jumlah = {};
  for (const { subjek, lisensi } of semua) {
    for (const l of lisensi) {
      jumlah[l] ??= {};
      jumlah[l][subjek] = (jumlah[l][subjek] ?? 0) + 1;
    }
  }
  return jumlah;
}

export const versiJawaban = ({ kunci, pembahasan, rujukan }) => ({ kunci, pembahasan, rujukan });

// Menyimpan hasil review ke berkas Markdown. Hanya dipanggil dari halaman Review di laptop pemilik.
export async function simpanReview(folder, id, status, catatan) {
  for (const nama of await daftarBerkas(folder)) {
    const jalur = join(folder, nama);
    const teks = await readFile(jalur, 'utf8');
    const awal = teks.search(new RegExp(`^## ${id}\\s*$`, 'm'));
    if (awal === -1) continue;
    const berikut = teks.slice(awal + 3).search(/^## [A-Z]{2}-\d{3}\s*$/m);
    const akhir = berikut === -1 ? teks.length : awal + 3 + berikut;
    const blok = teks.slice(awal, akhir)
      .replace(/^- Status: .+$/m, () => `- Status: ${status}`)
      .replace(/\*\*Review:\*\*.*/, () => `**Review:** ${catatan}`.trimEnd());
    await writeFile(jalur, teks.slice(0, awal) + blok + teks.slice(akhir));
    return true;
  }
  return false;
}

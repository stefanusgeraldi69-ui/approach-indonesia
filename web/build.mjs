// Membuat folder situs/ yang siap diunggah: halaman + sebagian kecil soal contoh.
// Jalankan: node web/build.mjs
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { adaSimulator } from './server.mjs';
import { hitungSoal, muatSoal, versiJawaban, versiPublik } from './soal.mjs';

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..');
export const PER_SUBJEK = 10;
const WAJIB = ['AL-014', 'AL-015', 'AL-019', 'NA-013']; // AL-015 dan NA-013 jadi contoh di halaman depan dan halaman Program

// Ambil soal secara merata dari awal sampai akhir tiap subjek, supaya topiknya beragam.
export function pilihContoh(semua, jumlah = PER_SUBJEK) {
  const hasil = [];
  for (const subjek of new Set(semua.map((s) => s.subjek))) {
    const milik = semua.filter((s) => s.subjek === subjek);
    const terpilih = new Set(milik.filter((s) => WAJIB.includes(s.id)));
    for (let i = 0; i < jumlah && terpilih.size < jumlah; i++) terpilih.add(milik[Math.floor((i * milik.length) / jumlah)]);
    for (const s of milik) if (terpilih.size < jumlah) terpilih.add(s);
    hasil.push(...milik.filter((s) => terpilih.has(s)));
  }
  return hasil;
}

export async function bangun(tujuan = join(AKAR, 'situs'), folderSoal = join(AKAR, 'konten', 'soal')) {
  const semua = await muatSoal(folderSoal);
  const contoh = pilihContoh(semua);
  await rm(tujuan, { recursive: true, force: true });
  await cp(join(AKAR, 'web', 'public'), tujuan, { recursive: true });
  await mkdir(join(tujuan, 'data', 'jawaban'), { recursive: true });
  const tulis = (nama, isi) => writeFile(join(tujuan, 'data', nama), JSON.stringify(isi));
  await tulis('config.json', { mode: 'demo', holding: adaSimulator(), review: false, jumlah: hitungSoal(semua) });
  await tulis('soal.json', contoh.map(versiPublik));
  await Promise.all(contoh.map((s) => tulis(join('jawaban', `${s.id}.json`), versiJawaban(s))));
  await writeFile(join(tujuan, '.nojekyll'), '');
  return contoh.length;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  console.log(`Folder situs/ selesai dibuat dengan ${await bangun()} soal contoh.`);
}

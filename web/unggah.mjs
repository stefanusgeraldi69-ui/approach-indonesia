// Membuat ulang situs/ lalu mengunggahnya ke cabang gh-pages (alamat situs online).
// Jalankan: node web/unggah.mjs "pesan singkat"
import { execFileSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bangun } from './build.mjs';

const AKAR = join(dirname(fileURLToPath(import.meta.url)), '..');
const INDEKS = join(AKAR, '.git', 'index-situs');
const git = (argumen, env = {}) => execFileSync('git', argumen, {
  cwd: AKAR, encoding: 'utf8', env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'inherit'],
}).trim();
const cabangOnline = () => git(['ls-remote', 'origin', 'refs/heads/gh-pages']).split('\t')[0];

console.log(`Situs dibuat dengan ${await bangun()} soal contoh. Mengunggah...`);
rmSync(INDEKS, { force: true });
// Indeks terpisah, supaya isi folder kerja dan cabang utama tidak tersentuh.
git(['--work-tree', join(AKAR, 'situs'), 'add', '-A', '-f', '.'], { GIT_INDEX_FILE: INDEKS });
const pohon = git(['write-tree'], { GIT_INDEX_FILE: INDEKS });
rmSync(INDEKS, { force: true });

const induk = cabangOnline();
if (induk) git(['fetch', '-q', 'origin', 'gh-pages']);
if (induk && git(['rev-parse', `${induk}^{tree}`]) === pohon) {
  console.log('Tidak ada yang berubah sejak unggahan terakhir.');
} else {
  const commit = git(['commit-tree', pohon, ...(induk ? ['-p', induk] : []), '-m', process.argv[2] ?? 'Perbarui situs']);
  git(['push', '-q', 'origin', `${commit}:refs/heads/gh-pages`]);
  console.log('Terunggah. Perubahannya muncul dalam 1-2 menit di:');
}
console.log('https://stefanusgeraldi69-ui.github.io/approach-indonesia/');

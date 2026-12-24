// Membuat ulang semua PDF materi dari web/materi/*.html memakai Chrome atau Edge yang terpasang.
// Jalankan: node web/buat-pdf.mjs
import { execFile } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const WEB = dirname(fileURLToPath(import.meta.url));
const BROWSER = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(existsSync);
if (!BROWSER) throw new Error('Chrome atau Edge tidak ditemukan.');
const TIPE = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.css': 'text/css' };

// Halamannya memakai modul JavaScript, jadi harus dibuka lewat server, bukan langsung dari berkas.
const server = createServer(async (req, res) => {
  try {
    const berkas = join(WEB, normalize(new URL(req.url, 'http://x').pathname));
    res.writeHead(200, { 'content-type': `${TIPE[extname(berkas)] ?? 'application/octet-stream'}; charset=utf-8` });
    res.end(await readFile(berkas));
  } catch { res.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((siap) => server.once('listening', siap));

for (const nama of readdirSync(join(WEB, 'materi')).filter((n) => n.endsWith('.html'))) {
  const hasil = join(WEB, 'public', 'materi', nama.replace('.html', '.pdf'));
  await promisify(execFile)(BROWSER, ['--headless=new', '--no-pdf-header-footer', '--virtual-time-budget=4000',
    `--user-data-dir=${mkdtempSync(join(tmpdir(), 'pdf-'))}`, `--print-to-pdf=${hasil}`,
    `http://127.0.0.1:${server.address().port}/materi/${nama}`], { timeout: 60000 });
  console.log(`Selesai: ${hasil}`);
}
server.close();

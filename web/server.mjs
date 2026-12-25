// Server kecil untuk mencoba situs di laptop dengan bank soal lengkap.
// Jalankan: node web/server.mjs
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { hitungSoal, muatSoal, simpanReview, versiJawaban, versiPublik } from './soal.mjs';

const DI_SINI = dirname(fileURLToPath(import.meta.url));
const PUBLIK = join(DI_SINI, 'public');
const FOLDER_SOAL = join(DI_SINI, '..', 'konten', 'soal');

const TIPE = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

const kirim = (res, status, isi, tipe) => {
  res.writeHead(status, {
    'Content-Type': tipe ?? TIPE['.json'],
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(tipe ? isi : JSON.stringify(isi));
};

async function bacaJson(req) {
  let teks = '';
  for await (const potong of req) {
    teks += potong;
    if (teks.length > 20_000) throw new SyntaxError('Data terlalu besar');
  }
  const data = JSON.parse(teks);
  if (data === null || typeof data !== 'object') throw new SyntaxError('Data tidak valid');
  return data;
}

// Review hanya dari browser di laptop ini, dan bukan dari situs lain yang sedang terbuka.
function dariLaptopIni(req) {
  const lokal = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  const asal = req.headers.origin;
  const hostLokal = /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '');
  return lokal && hostLokal && (!asal || asal === `http://${req.headers.host}`);
}

async function kirimBerkas(res, pathname) {
  const jalur = resolve(PUBLIK, `.${pathname.endsWith('/') ? `${pathname}index.html` : pathname}`);
  const tipe = TIPE[extname(jalur)];
  if (!jalur.startsWith(PUBLIK + sep) || !tipe) return kirim(res, 404, { pesan: 'Halaman tidak ditemukan' });
  try {
    return kirim(res, 200, await readFile(jalur), tipe);
  } catch (e) {
    if (['ENOENT', 'EISDIR', 'ENOTDIR'].includes(e.code)) return kirim(res, 404, { pesan: 'Halaman tidak ditemukan' });
    throw e;
  }
}

export const adaSimulator = () => existsSync(join(PUBLIK, 'holding', 'index.html'));

export function buatServer(folderSoal = FOLDER_SOAL) {
  return createServer(async (req, res) => {
    try {
      const pathname = decodeURIComponent(new URL(req.url, 'http://lokal').pathname);

      if (req.method === 'GET') {
        if (pathname === '/data/config.json') {
          return kirim(res, 200, { mode: 'lokal', holding: adaSimulator(), review: dariLaptopIni(req), jumlah: hitungSoal(await muatSoal(folderSoal)) });
        }
        if (pathname === '/data/soal.json') return kirim(res, 200, (await muatSoal(folderSoal)).map(versiPublik));
        const id = pathname.match(/^\/data\/jawaban\/([A-Z]{2}-\d{3})\.json$/)?.[1];
        if (id) {
          const soal = (await muatSoal(folderSoal)).find((s) => s.id === id);
          return soal ? kirim(res, 200, versiJawaban(soal)) : kirim(res, 404, { pesan: 'Soal tidak ditemukan' });
        }
        if (pathname === '/api/review') {
          if (!dariLaptopIni(req)) return kirim(res, 403, { pesan: 'Review hanya bisa dibuka di laptop ini' });
          return kirim(res, 200, await muatSoal(folderSoal));
        }
        return kirimBerkas(res, pathname);
      }

      if (req.method === 'POST' && pathname === '/api/review') {
        if (!dariLaptopIni(req)) return kirim(res, 403, { pesan: 'Review hanya bisa dari laptop ini' });
        const { id, status, catatan } = await bacaJson(req);
        if (!/^[A-Z]{2}-\d{3}$/.test(id) || !['draft', 'in_review', 'published', 'needs_update'].includes(status)
          || typeof catatan !== 'string') return kirim(res, 400, { pesan: 'Data tidak valid' });
        const satuBaris = catatan.replace(/\s+/g, ' ').trim().slice(0, 1000);
        const ok = await simpanReview(folderSoal, id, status, satuBaris);
        return kirim(res, ok ? 200 : 404, ok ? { ok } : { pesan: 'Soal tidak ditemukan' });
      }

      return kirim(res, 404, { pesan: 'Halaman tidak ditemukan' });
    } catch (e) {
      if (e instanceof SyntaxError || e instanceof URIError) return kirim(res, 400, { pesan: 'Data tidak valid' });
      console.error(e);
      return kirim(res, 500, { pesan: 'Server gagal membaca soal. Lihat pesan di jendela server.' });
    }
  });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const port = Number(process.env.PORT) || 3000;
  const server = buatServer();
  server.on('error', (e) => {
    console.error(e.code === 'EADDRINUSE'
      ? `Port ${port} sudah dipakai. Kemungkinan Penerbang.id sudah jalan, buka http://localhost:${port}`
      : e);
    process.exit(1);
  });
  server.listen(port, '0.0.0.0', () => {
    console.log('\nPenerbang.id sudah jalan.\n');
    console.log(`  Di komputer ini       : http://localhost:${port}`);
    for (const alamat of Object.values(networkInterfaces()).flat()) {
      if (alamat.family === 'IPv4' && !alamat.internal) {
        console.log(`  Di tablet/HP (WiFi sama): http://${alamat.address}:${port}`);
      }
    }
    console.log('\nTutup jendela ini untuk mematikan.\n');
  });
}

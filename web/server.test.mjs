// Jalankan: node --test web/server.test.mjs
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { bangun, PER_SUBJEK, pilihContoh } from './build.mjs';
import { buatServer } from './server.mjs';
import { muatSoal, parseSoal } from './soal.mjs';

const contohSoal = (id, status = 'draft') => `## ${id}
- Topik: 1. Uji
- Lisensi: PPL, CPL
- Tingkat: mudah
- Status: ${status}
- Rujukan: CASR 91.3

Question for ${id}?

- A. One.
- B. Two.
- C. Three.
- D. Four.

**Jawaban: B**

**Pembahasan:** Penjelasan ${id}.

**Review:**

`;

let folder;
let server;
let alamat;

before(async () => {
  folder = await mkdtemp(join(tmpdir(), 'approach-'));
  await writeFile(join(folder, 'uji.md'), contohSoal('AL-001') + contohSoal('AL-002') + contohSoal('ME-001'));
  server = buatServer(folder);
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  alamat = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { server.close(); await rm(folder, { recursive: true, force: true }); });

const review = (isi, headers = {}) => fetch(`${alamat}/api/review`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof isi === 'string' ? isi : JSON.stringify(isi),
});

test('daftar soal tidak memuat kunci, pembahasan, atau rujukan', async () => {
  const teks = await (await fetch(`${alamat}/data/soal.json`)).text();
  assert.equal(JSON.parse(teks).length, 3);
  assert.doesNotMatch(teks, /kunci|pembahasan|Penjelasan|rujukan|catatanReview/);
});

test('jumlah soal per lisensi dan subjek ikut dikirim, tanpa kunci', async () => {
  const config = await (await fetch(`${alamat}/data/config.json`)).json();
  assert.deepEqual(config.jumlah, { PPL: { AL: 2, ME: 1 }, CPL: { AL: 2, ME: 1 } });
});

test('jawaban dikirim per soal, setelah diminta', async () => {
  assert.deepEqual(await (await fetch(`${alamat}/data/jawaban/AL-001.json`)).json(),
    { kunci: 'B', pembahasan: 'Penjelasan AL-001.', rujukan: 'CASR 91.3' });
  assert.equal((await fetch(`${alamat}/data/jawaban/AL-999.json`)).status, 404);
});

test('halaman dan modulnya terkirim dengan tipe yang benar', async () => {
  for (const [jalur, tipe] of [['/', 'text/html'], ['/style.css', 'text/css'], ['/js/app.js', 'text/javascript'], ['/ikon.svg', 'image/svg']]) {
    const res = await fetch(alamat + jalur);
    assert.equal(res.status, 200, jalur);
    assert.ok(res.headers.get('content-type').startsWith(tipe), jalur);
  }
});

test('berkas di luar folder public tidak bisa dibuka', async () => {
  const mentah = (path) => new Promise((ok, gagal) => {
    const { port } = server.address();
    request({ port, host: '127.0.0.1', path }, (r) => { r.resume(); ok(r.statusCode); }).on('error', gagal).end();
  });
  for (const p of ['/../server.mjs', '/%2e%2e/server.mjs', '/..%2fsoal.mjs', '/..%5c..%5cCLAUDE.md', '/js/', '/%00', '/server.mjs']) {
    assert.ok([400, 404].includes(await mentah(p)), p);
  }
});

test('review tersimpan ke soal yang tepat saja', async () => {
  assert.equal((await review({ id: 'AL-002', status: 'published', catatan: 'Bagus $& \n baris dua' })).status, 200);
  const soal = await muatSoal(folder);
  assert.deepEqual(soal.map((s) => s.status), ['draft', 'published', 'draft']);
  assert.equal(soal[1].catatanReview, 'Bagus $& baris dua');
  assert.equal(soal[1].pembahasan, 'Penjelasan AL-002.');
});

test('review dari situs lain atau dengan data rusak ditolak', async () => {
  assert.equal((await review({ id: 'AL-001', status: 'published', catatan: '' }, { Origin: 'https://contoh.com' })).status, 403);
  assert.equal((await review({ id: 'AL-001', status: 'bebas', catatan: '' })).status, 400);
  assert.equal((await review({ id: '../x', status: 'draft', catatan: '' })).status, 400);
  assert.equal((await review('{rusak')).status, 400);
  assert.equal((await muatSoal(folder))[0].status, 'draft');
});

test('soal yang tidak lengkap atau kembar memberi pesan yang menyebut nomornya', async () => {
  assert.throws(() => parseSoal('## AL-777\n- Topik: 1. Uji\n'), /AL-777 belum lengkap/);
  await writeFile(join(folder, 'kembar.md'), contohSoal('AL-001'));
  await assert.rejects(muatSoal(folder), /kembar: AL-001/);
  await rm(join(folder, 'kembar.md'));
});

test('contoh untuk situs online dibatasi per subjek dan tersebar merata', () => {
  const semua = Array.from({ length: 40 }, (_, i) => ({ id: `ME-${String(i + 1).padStart(3, '0')}`, subjek: 'ME' }));
  const contoh = pilihContoh(semua);
  assert.equal(contoh.length, PER_SUBJEK);
  assert.equal(new Set(contoh).size, PER_SUBJEK);
  assert.ok(contoh.at(-1).id > 'ME-030');
});

test('situs hasil build hanya memuat soal contoh dan tidak membawa kunci di daftarnya', async () => {
  const tujuan = await mkdtemp(join(tmpdir(), 'situs-'));
  try {
    await bangun(tujuan, folder);
    const daftar = await readFile(join(tujuan, 'data', 'soal.json'), 'utf8');
    assert.doesNotMatch(daftar, /kunci|pembahasan|Penjelasan/);
    assert.equal((await readdir(join(tujuan, 'data', 'jawaban'))).length, JSON.parse(daftar).length);
    const config = JSON.parse(await readFile(join(tujuan, 'data', 'config.json'), 'utf8'));
    assert.equal(config.mode, 'demo');
    assert.deepEqual(config.jumlah.PPL, { AL: 2, ME: 1 });
    assert.match(await readFile(join(tujuan, 'index.html'), 'utf8'), /noindex/);
  } finally { await rm(tujuan, { recursive: true, force: true }); }
});

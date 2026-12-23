# Penerbang.id

Situs latihan soal ujian teori pilot Indonesia berdasarkan CASR, dengan pembahasan berbahasa Indonesia. Versi demo:
https://stefanusgeraldi69-ui.github.io/approach-indonesia/

Materi persiapan dan latihan soal, bukan training resmi dan tidak berafiliasi dengan DKPPU.

## Isi repo
- `web/public/`: halaman situs (HTML, CSS, dan JavaScript tanpa framework).
- `web/server.mjs`: server lokal untuk mencoba situs dengan bank soal lengkap.
- `web/build.mjs`: membuat situs statis berisi soal contoh.
- `web/unggah.mjs`: mengunggah hasilnya ke cabang `gh-pages`.
- `web/materi/` dan `web/buat-pdf.mjs`: sumber PDF materi dan pembuatnya.

Bank soal lengkap tidak disertakan di repo ini.

## Menjalankan
Butuh Node.js 22 atau lebih baru, tanpa paket tambahan.

```
node web/server.mjs
node --test web/server.test.mjs
```

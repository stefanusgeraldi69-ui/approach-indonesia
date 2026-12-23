// Alat bantu kecil untuk membuat elemen halaman.

export function el(tag, atribut = {}, ...anak) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(atribut)) {
    if (v === undefined || v === false || v === null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...anak.flat(Infinity).filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

export function svg(tag, atribut = {}, ...anak) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(atribut)) e.setAttribute(k, v);
  e.append(...anak);
  return e;
}

const GAMBAR_IKON = {
  benar: 'M3 8.5 6.5 12 13 4.5',
  salah: 'M4 4 12 12 M12 4 4 12',
  tandai: 'M4 2.5h8v11L8 10.5l-4 3z',
  menu: 'M2.5 4.5h11 M2.5 8h11 M2.5 11.5h11',
};

export const ikon = (nama, isi = false) => svg('svg', {
  viewBox: '0 0 16 16', class: 'ikon', fill: isi ? 'currentColor' : 'none', stroke: 'currentColor',
  'stroke-width': nama === 'benar' || nama === 'salah' ? 2.5 : 1.6,
  'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
}, svg('path', { d: GAMBAR_IKON[nama] }));

export const tombol = (teks, aksi, kelas = '', lain = {}) =>
  el('button', { type: 'button', class: `tombol ${kelas}`, onclick: aksi, ...lain }, teks);

export const tautan = (teks, tujuan, kelas = 'tombol') => el('a', { href: tujuan, class: kelas }, teks);

export function paragraf(teks) {
  const hasil = [];
  let daftar = null;
  for (const baris of teks.split('\n').map((b) => b.trim())) {
    if (baris.startsWith('- ')) {
      if (!daftar) hasil.push(daftar = el('ul'));
      daftar.append(el('li', {}, baris.slice(2)));
    } else {
      daftar = null;
      if (baris) hasil.push(el('p', {}, baris));
    }
  }
  return hasil;
}

export function acak(daftar) {
  const d = [...daftar];
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

export const persen = (bagian, total) => (total ? Math.floor((bagian / total) * 100) : 0);

export const pesanGalat = (e) => (e instanceof TypeError
  ? 'Data tidak bisa diambil. Periksa sambungan internet atau jendela server, lalu coba lagi.'
  : e.message);

// Pertanyaan konfirmasi di dalam halaman. Hasilnya true kalau tombol "ya" ditekan.
export function tanya(judul, penjelasan, ya, tidak = 'Batal') {
  return new Promise((selesai) => {
    const dialog = el('dialog', { 'aria-labelledby': 'judul-dialog' },
      el('h2', { id: 'judul-dialog' }, judul),
      el('p', {}, penjelasan),
      el('form', { method: 'dialog', class: 'aksi' },
        el('button', { class: 'tombol', value: 'tidak' }, tidak),
        el('button', { class: 'tombol utama', value: 'ya' }, ya)));
    dialog.addEventListener('close', () => {
      dialog.remove();
      selesai(dialog.returnValue === 'ya');
    });
    document.body.append(dialog);
    dialog.showModal();
  });
}

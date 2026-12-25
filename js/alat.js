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
  bawah: 'M3 5.5 8 10.5l5-5',
  kanan: 'M6 3l5 5-5 5',
  rumah: 'M2.5 7.2 8 2.5l5.5 4.7v6.3h-3.7V9.8H6.2v3.7H2.5z',
  buku: 'M8 4.2C6.5 3 4.5 2.7 2 2.9v9.3c2.5-.2 4.5.1 6 1.3 1.5-1.2 3.5-1.5 6-1.3V2.9c-2.5-.2-4.5.1-6 1.3z M8 4.2v9.3',
  daftar: 'M2.2 4.2l1.2 1.2 2-2.4 M2.2 10.7l1.2 1.2 2-2.4 M8 4.5h6 M8 11h6',
  jam: 'M8 14.2a5.7 5.7 0 1 0 0-11.4 5.7 5.7 0 0 0 0 11.4z M8 5.3v3.2l2 1.3 M6.5 1h3',
  grafik: 'M2.5 13.5V9 M6.2 13.5V5.5 M9.9 13.5V8 M13.5 13.5V2.5',
  pena: 'M10.8 2.7l2.5 2.5-7.6 7.6-3.2.7.7-3.2z',
  sayap: 'M1.5 9.5c0-2.6 2.5-4 5.3-3.7 3.3.3 5.7 2 7.7 4.5-3.5.7-7 .8-10 .4C2.7 10.5 1.5 10.2 1.5 9.5z M3 13.3h9.5',
  bidik: 'M8 2.8a5.2 5.2 0 1 0 0 10.4A5.2 5.2 0 0 0 8 2.8z M8 1v3.200 M8 11.800V15 M1 8h3.200 M11.800 8H15',
  keluar: 'M6 2.5H2.8v11H6 M10 4.8 13.2 8 10 11.2 M13 8H6',
  kisi: 'M2.5 2.5h4v4h-4z M9.5 2.5h4v4h-4z M2.5 9.5h4v4h-4z M9.5 9.5h4v4h-4z',
};

export const ikon = (nama, isi = false) => svg('svg', {
  viewBox: '0 0 16 16', class: 'ikon', fill: isi ? 'currentColor' : 'none', stroke: 'currentColor',
  'stroke-width': ['benar', 'salah', 'bawah', 'kanan'].includes(nama) ? 2 : 1.4,
  'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
}, svg('path', { d: GAMBAR_IKON[nama] }));

export const tombol = (teks, aksi, kelas = '', lain = {}) =>
  el('button', { type: 'button', class: `tombol ${kelas}`, onclick: aksi, ...lain }, teks);

export const tautan = (teks, tujuan, kelas = 'tombol') => el('a', { href: tujuan, class: kelas }, teks);

// Pilihan satu dari beberapa, dengan penanda putih yang bergeser ke pilihan aktif.
export function segmen(nama, label, opsi, aktif, onpilih) {
  const wadah = el('div', { class: 'segmen', role: 'radiogroup', 'aria-label': label });
  const geser = (i) => wadah.style.setProperty('--i', i);
  wadah.style.setProperty('--n', opsi.length);
  opsi.forEach(([nilai, teks], i) => {
    const input = el('input', { type: 'radio', name: nama, value: nilai, onchange: () => { geser(i); onpilih(nilai); } });
    if (nilai === aktif) { input.checked = true; geser(i); }
    wadah.append(el('label', {}, input, el('span', {}, teks)));
  });
  return wadah;
}

// Pegas teredam penuh: cepat di awal, lalu berhenti halus tanpa memantul.
const PEGAS = 'linear(0, .09 6.25%, .264 12.5%, .442 18.75%, .594 25%, .713 31.25%, .801 37.5%, .864 43.75%, .908 50%, .96 62.5%, .983 75%, .993 87.5%, 1)';
const tenang = matchMedia('(prefers-reduced-motion: reduce)');
export const gerakDikurangi = () => tenang.matches;

export function gerak(elemen, dari, durasi = 480) {
  if (!elemen) return;
  if (tenang.matches) { elemen.animate([{ opacity: 0 }, { opacity: 1 }], 160); return; }
  elemen.animate([dari, {}], { duration: durasi, easing: PEGAS });
}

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

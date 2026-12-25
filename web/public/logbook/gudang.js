// Penyimpanan di browser (IndexedDB). Nanti disambungkan ke akun; halaman lain tidak perlu tahu datanya di mana.
const janji = (minta) => new Promise((ya, tidak) => { minta.onsuccess = () => ya(minta.result); minta.onerror = () => tidak(minta.error); });
const tuntas = (tx) => new Promise((ya, tidak) => { tx.oncomplete = () => ya(); tx.onerror = tx.onabort = () => tidak(tx.error ?? new Error('Catatan gagal disimpan.')); });

export const BAWAAN = { profil: null, pesawat: [], awal: {}, format: 'jam' };
export const data = { catatan: [], atur: { ...BAWAAN } };
let db;

export async function buka() {
  const minta = indexedDB.open('penerbang-logbook', 1);
  minta.onupgradeneeded = () => { minta.result.createObjectStore('catatan', { keyPath: 'id' }); minta.result.createObjectStore('lain'); };
  db = await janji(minta);
  const tx = db.transaction(['catatan', 'lain']);
  const [catatan, atur] = await Promise.all([janji(tx.objectStore('catatan').getAll()), janji(tx.objectStore('lain').get('atur'))]);
  data.catatan = catatan;
  data.atur = { ...BAWAAN, ...atur };
}

export async function simpanCatatan(c) {
  const sekarang = new Date().toISOString();
  const baru = { ...c, id: c.id ?? crypto.randomUUID(), createdAt: c.createdAt ?? sekarang, updatedAt: sekarang };
  const tx = db.transaction('catatan', 'readwrite');
  tx.objectStore('catatan').put(baru);
  await tuntas(tx);
  data.catatan = [...data.catatan.filter((x) => x.id !== baru.id), baru];
  return baru;
}
export async function hapusCatatan(id) {
  const tx = db.transaction('catatan', 'readwrite');
  tx.objectStore('catatan').delete(id);
  await tuntas(tx);
  data.catatan = data.catatan.filter((x) => x.id !== id);
}
export async function simpanAtur(perubahan) {
  const baru = { ...data.atur, ...perubahan };
  const tx = db.transaction('lain', 'readwrite');
  tx.objectStore('lain').put(baru, 'atur');
  await tuntas(tx);
  data.atur = baru;
}
// Mengganti semuanya sekaligus: data contoh, pulihkan cadangan, atau kosongkan.
export async function gantiSemua({ catatan = [], atur = {} } = {}) {
  const tx = db.transaction(['catatan', 'lain'], 'readwrite');
  const gudang = tx.objectStore('catatan');
  gudang.clear();
  for (const c of catatan) gudang.put(c);
  const lengkap = { ...BAWAAN, ...atur };
  tx.objectStore('lain').put(lengkap, 'atur');
  await tuntas(tx);
  data.catatan = [...catatan];
  data.atur = lengkap;
}

export const keCadangan = () => JSON.stringify({ aplikasi: 'penerbang-logbook', versi: 1, dibuat: new Date().toISOString(), ...data }, null, 1);
export function bacaCadangan(teks) {
  let isi;
  try { isi = JSON.parse(teks); } catch { throw new Error('File ini tidak terbaca. Pilih file cadangan logbook berakhiran .json.'); }
  const sah = isi?.aplikasi === 'penerbang-logbook' && Array.isArray(isi.catatan)
    && isi.catatan.every((c) => typeof c?.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.date) && Number.isFinite(c.durationMin));
  if (!sah) throw new Error('File ini bukan cadangan logbook Penerbang.id.');
  return { catatan: isi.catatan, atur: isi.atur ?? {} };
}

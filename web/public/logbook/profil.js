// Isian mana yang tampil untuk tiap jenis pilot.
export const PROFIL = {
  siswa: { nama: 'Siswa', peran: ['dual', 'solo', 'pic'], hood: true, kru: false },
  instruktur: { nama: 'Instruktur', peran: ['instructor', 'pic', 'dual'], hood: true, kru: false },
  airline: { nama: 'Airline', peran: ['copilot', 'picus', 'pic', 'instructor'], hood: false, kru: true },
  swasta: { nama: 'Swasta', peran: ['pic', 'copilot', 'picus', 'instructor'], hood: false, kru: true },
};
export const profilKu = (atur) => PROFIL[atur.profil] ?? PROFIL.siswa;
export const peranSim = ['dual', 'instructor'];
export const labelOrang = { dual: 'Nama instruktur', solo: 'Nama instruktur', pic: 'Pilot kedua', picus: 'Nama PIC', copilot: 'Nama PIC', instructor: 'Nama siswa' };
export const jenisPesawat = (p) => [p.engine === 'ME' ? 'Multi engine' : 'Single engine', p.pilots === 2 ? 'dua pilot' : 'satu pilot', p.category === 'helicopter' && 'helikopter'].filter(Boolean).join(', ');

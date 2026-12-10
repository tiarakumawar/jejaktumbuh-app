// Tata letak kartu profil di layar Akun. Tidak meng-import modul React Native supaya bisa dites.

// Perkiraan lebar teks Poppins 12 px (sekitar 6,4 px per huruf)
const LEBAR_HURUF = 6.4;
const IKON = 14 + 4; // ikon kecil + jarak ke teks
const PEMISAH = 16; // " · "
export const perkiraanLebarTeks = (teks) => Math.ceil(String(teks || '').length * LEBAR_HURUF);

// Email dan telepon satu baris (dipisah titik) kalau muat; kalau tidak, telepon turun ke baris kedua.
export function kontakSatuBaris(email, telepon, lebarTersedia) {
  if (!telepon) return true;
  const perlu = IKON + perkiraanLebarTeks(email) + PEMISAH + IKON + perkiraanLebarTeks(telepon);
  return perlu <= lebarTersedia;
}

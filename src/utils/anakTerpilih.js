// Anak yang sedang dipilih di Beranda. Disimpan per akun di AsyncStorage.
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const kunciAnakTerpilih = (userId) => `jejaktumbuh_anak_terpilih_${userId}`;

// Anak yang tersimpan kalau masih ada; kalau sudah dihapus atau belum pernah memilih, anak pertama.
export function tentukanAnakTerpilih(daftar, idTersimpan) {
  if (!Array.isArray(daftar) || daftar.length === 0) return null;
  return daftar.find((a) => a.id === idTersimpan) || daftar[0];
}

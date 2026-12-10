// Rekomendasi kelas Kuis Gizi dari usia anak.
// Kuis LiterasiGizi (Kelompok Aiko) untuk anak SD, kelas 1 sampai 6 (lihat KELAS di src/screens/kuis.js).
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const KELAS_TERSEDIA = [1, 2, 3, 4, 5, 6];
const KELAS_MIN = KELAS_TERSEDIA[0];
const KELAS_MAKS = KELAS_TERSEDIA[KELAS_TERSEDIA.length - 1];

// Usia dalam tahun penuh menurut kalender. birthDate: "YYYY-MM-DD..." (tanggal lahir dari server)
export function usiaTahun(birthDate, sekarang = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(birthDate || ''));
  if (!m) return null;
  const [y, bln, tgl] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let usia = sekarang.getFullYear() - y;
  const belumUlangTahun = sekarang.getMonth() + 1 < bln || (sekarang.getMonth() + 1 === bln && sekarang.getDate() < tgl);
  if (belumUlangTahun) usia -= 1;
  return usia < 0 ? null : usia;
}

// Hasil: { kelas, usia, alasan } atau null (di bawah 6 tahun atau tanggal lahir tidak ada).
// 6-7 tahun -> kelas 1, 8 -> 2, ..., 12 -> 6, 13 tahun ke atas -> kelas 6 (tertinggi yang tersedia).
export function rekomendasiKelas(child, sekarang = new Date()) {
  const usia = usiaTahun(child?.birth_date, sekarang);
  if (usia === null || usia < 6) return null;
  if (usia >= 13) {
    return { kelas: KELAS_MAKS, usia, alasan: `Kuis ditujukan untuk anak SD. Disarankan kelas ${KELAS_MAKS} (tertinggi yang tersedia).` };
  }
  const kelas = Math.min(KELAS_MAKS, Math.max(KELAS_MIN, usia - 6));
  const nama = String(child?.name || '').trim() || 'anak';
  return { kelas, usia, alasan: `Disarankan kelas ${kelas} sesuai usia ${nama} (${usia} tahun)` };
}

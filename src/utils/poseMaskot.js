// Pose maskot di kartu anak sesuai status gizi pengukuran terakhir (kategori Permenkes 2/2020 dari server).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
//   ceria    : semua status baik atau normal (TB/U "tinggi" juga dianggap normal)
//   semangat : berat badan (sangat) kurang, (sangat) pendek, gizi kurang, gizi buruk
//   aktif    : risiko berat badan lebih, gizi lebih, obesitas
//   meteran  : belum ada pengukuran
// Kalau ada status kurang dan lebih sekaligus (misalnya pendek dan gizi lebih), "semangat" didahulukan
// karena kurang gizi dan pendek perlu perhatian lebih dulu.
const KURANG = /kurang|buruk|pendek/;
const LEBIH = /lebih|obesitas/;

export function poseUntukStatus(m) {
  if (!m) return 'meteran';
  const status = [m.status_bb_u, m.status_tb_u, m.status_imt_u].filter(Boolean).map((s) => String(s).toLowerCase());
  if (!status.length) return 'meteran';
  if (status.some((s) => KURANG.test(s))) return 'semangat';
  if (status.some((s) => LEBIH.test(s))) return 'aktif';
  return 'ceria';
}

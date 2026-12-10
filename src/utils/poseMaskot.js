// Pose maskot di kartu anak sesuai status gizi pengukuran terakhir (kategori Permenkes 2/2020 dari server).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
//   ceria    : semua status baik atau normal (TB/U "tinggi" juga dianggap normal)
//   khawatir : berat badan (sangat) kurang, (sangat) pendek, gizi kurang, gizi buruk,
//              risiko berat badan lebih, gizi lebih, obesitas. Wajah khawatir (alis turun, mulut datar,
//              tetes keringat kecil, tangan di pipi), tidak menangis dan tidak menyindir bentuk badan.
//   meteran  : belum ada pengukuran
const PERLU_PERHATIAN = /kurang|buruk|pendek|lebih|obesitas/;

export function poseUntukStatus(m) {
  if (!m) return 'meteran';
  const status = [m.status_bb_u, m.status_tb_u, m.status_imt_u].filter(Boolean).map((s) => String(s).toLowerCase());
  if (!status.length) return 'meteran';
  return status.some((s) => PERLU_PERHATIAN.test(s)) ? 'khawatir' : 'ceria';
}

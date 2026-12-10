// Badge status gizi di kartu anak: tingkat, label singkat, warna penuh, dan ikon.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

// Warna penuh dengan teks putih. Kontras teks terhadap latar sudah dicek >= 4,5 (WCAG AA teks kecil),
// lihat tests/kartuAnak.test.js.
export const WARNA_TINGKAT = {
  baik: { bg: '#1C7F4E', teks: '#FFFFFF', ikon: 'check' }, // hijau
  waspada: { bg: '#B8520C', teks: '#FFFFFF', ikon: 'alert' }, // oranye
  bahaya: { bg: '#C2463D', teks: '#FFFFFF', ikon: 'alert' }, // merah lembut
};

const BAHAYA = ['berat badan sangat kurang', 'sangat pendek', 'gizi buruk', 'obesitas'];
const WASPADA = ['berat badan kurang', 'pendek', 'risiko berat badan lebih', 'gizi kurang', 'gizi lebih'];
const URUTAN = { baik: 0, waspada: 1, bahaya: 2 };

// Label singkat supaya badge muat satu baris di kolom kanan kartu (layar 360)
const LABEL = {
  'berat badan sangat kurang': 'Berat sangat kurang',
  'berat badan kurang': 'Berat kurang',
  'risiko berat badan lebih': 'Risiko berat lebih',
  'sangat pendek': 'Sangat pendek',
  pendek: 'Pendek',
  'gizi buruk': 'Gizi buruk',
  'gizi kurang': 'Gizi kurang',
  'gizi lebih': 'Gizi lebih',
  obesitas: 'Obesitas',
};

// Satu status (teks dari server) -> 'baik' | 'waspada' | 'bahaya'
export function tingkatStatus(status) {
  const st = String(status || '').trim().toLowerCase();
  if (BAHAYA.includes(st)) return 'bahaya';
  if (WASPADA.includes(st)) return 'waspada';
  return 'baik';
}

// Pengukuran -> { tingkat, label, bg, teks, ikon } dari status terburuk; null kalau belum ada pengukuran.
// Balita: BB/U lalu TB/U. Anak 5-18 tahun: IMT/U lalu TB/U (dan BB/U kalau ada).
export function badgeGizi(m) {
  if (!m) return null;
  const remaja = m.kelompok_usia === 'anak_remaja';
  const urutan = remaja ? ['status_imt_u', 'status_tb_u', 'status_bb_u'] : ['status_bb_u', 'status_tb_u', 'status_imt_u'];
  let terburuk = null;
  for (const k of urutan) {
    const st = String(m[k] || '').trim().toLowerCase();
    if (!st) continue;
    const t = tingkatStatus(st);
    if (!terburuk || URUTAN[t] > URUTAN[terburuk.tingkat]) terburuk = { tingkat: t, status: st };
  }
  if (!terburuk || terburuk.tingkat === 'baik') {
    return { tingkat: 'baik', label: remaja ? 'Gizi baik' : 'Normal', ...WARNA_TINGKAT.baik };
  }
  return { tingkat: terburuk.tingkat, label: LABEL[terburuk.status] || terburuk.status, ...WARNA_TINGKAT[terburuk.tingkat] };
}

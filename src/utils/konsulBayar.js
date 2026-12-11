// Pembayaran simulasi konsultasi (kontrak 1.5.1): fee, payment_status, payment_method, paid_at.
// Konsultasi ke dokter berbiaya dibuat berstatus menunggu_bayar dan baru terlihat dokter setelah lunas.
// Biaya 0 berarti dokter belum mencantumkan biaya: langsung terbuka, tanpa langkah bayar.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

const angka = (n) => {
  const x = Number(n);
  return Number.isFinite(x) && x > 0 ? x : 0;
};
export const rupiahKonsul = (n) => `Rp${angka(n).toLocaleString('id-ID')}`;

// Teks biaya di ringkasan sebelum mengirim (dari profil dokter; server yang menentukan fee sebenarnya)
export const BIAYA_BELUM_DICANTUMKAN = 'Biaya belum dicantumkan dokter';
export function teksBiayaKonsul(biaya) {
  return angka(biaya) ? rupiahKonsul(biaya) : BIAYA_BELUM_DICANTUMKAN;
}

// Perlu langkah bayar setelah mengirim? (dipakai untuk label tombol dan catatan di ringkasan)
export const perluBayar = (dokter) => angka(dokter?.biaya_konsultasi) > 0;

// Langkah konsultasi untuk orang tua setelah dibuat:
// 'bayar'      : menunggu_bayar, tampilkan pembayaran simulasi dan tombol batalkan
// 'terkirim'   : terbuka, ditangani, atau ditutup (sudah lunas atau tanpa biaya)
// 'dibatalkan' : dibatalkan orang tua sebelum membayar
export function langkahKonsul(k) {
  if (!k) return 'memuat';
  if (k.status === 'dibatalkan') return 'dibatalkan';
  if (k.status === 'menunggu_bayar') return 'bayar';
  return 'terkirim';
}

// Badge status pembayaran di riwayat dan detail. null untuk konsultasi tanpa biaya, data lama (fee 0),
// dan konsultasi yang dibatalkan sebelum dibayar (chip status sudah menjelaskan).
export const STATUS_BAYAR_KONSUL = {
  belum_bayar: { label: 'Menunggu bayar', tone: 'orange' },
  lunas: { label: 'Lunas', tone: 'green' },
};
export function badgeBayarKonsul(k) {
  if (!k || !angka(k.fee)) return null;
  if (k.payment_status === 'lunas') return STATUS_BAYAR_KONSUL.lunas;
  if (k.status === 'menunggu_bayar') return STATUS_BAYAR_KONSUL.belum_bayar;
  return null;
}

// Orang tua pemilik boleh membayar atau membatalkan hanya selama menunggu_bayar
export const bisaBayarKonsul = (k, role) => role === 'orang_tua' && k?.status === 'menunggu_bayar';
export const bisaBatalKonsul = bisaBayarKonsul;

// Jumlah konsultasi menunggu bayar milik orang tua (ikut badge menu Konsultasi)
export function hitungMenungguBayar(list) {
  return (Array.isArray(list) ? list : []).filter((k) => k?.status === 'menunggu_bayar').length;
}

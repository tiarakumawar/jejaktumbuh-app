// Label dan aturan status jadwal, home service, dan konsultasi (sesuai kontrak backend).
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const STATUS_JADWAL = {
  menunggu: { label: 'Menunggu konfirmasi', tone: 'yellow' },
  dikonfirmasi: { label: 'Dikonfirmasi', tone: 'green' },
  ditolak: { label: 'Ditolak', tone: 'red' },
  selesai: { label: 'Selesai', tone: 'blue' },
  selesai_mandiri: { label: 'Selesai (ukur mandiri)', tone: 'blue' },
  dibatalkan: { label: 'Dibatalkan', tone: 'orange' },
};

export const STATUS_HOME = {
  menunggu: { label: 'Menunggu dokter', tone: 'yellow' },
  diterima: { label: 'Diterima dokter', tone: 'green' },
  ditolak: { label: 'Ditolak', tone: 'red' },
  selesai: { label: 'Selesai', tone: 'blue' },
  dibatalkan: { label: 'Dibatalkan', tone: 'orange' },
};

export const STATUS_BAYAR = {
  belum_bayar: { label: 'Belum dibayar', tone: 'orange' },
  lunas: { label: 'Lunas (simulasi)', tone: 'green' },
};

export const STATUS_KONSUL = {
  menunggu_bayar: { label: 'Belum dikirim', tone: 'orange' },
  terbuka: { label: 'Menunggu dokter', tone: 'yellow' },
  ditangani: { label: 'Ditangani dokter', tone: 'green' },
  ditutup: { label: 'Ditutup', tone: 'blue' },
  dibatalkan: { label: 'Dibatalkan', tone: 'red' },
};

export const METODE_BAYAR = {
  transfer_bank: 'Transfer bank',
  e_wallet: 'Dompet digital (e-wallet)',
  tunai: 'Tunai',
};

export const infoStatus = (peta, status) => peta[status] || { label: status || '-', tone: 'primary' };

// Orang tua boleh membatalkan jadwal TAMBAHAN yang masih menunggu atau sudah dikonfirmasi.
// Jadwal wajib tidak bisa dibatalkan orang tua (kontrak 1.4.0, dibalas 403).
export const bisaBatalJadwal = (a) => a?.jenis !== 'wajib' && (a?.status === 'menunggu' || a?.status === 'dikonfirmasi');

// Aksi petugas per jadwal (kontrak 1.4.2, PATCH /appointments/{id}):
// - tambahan: menunggu -> dikonfirmasi / ditolak (alasan wajib); dikonfirmasi -> selesai / ditolak.
// - wajib: menunggu -> dikonfirmasi / dibatalkan; dikonfirmasi -> selesai / dibatalkan.
// - keduanya: pindah ke slot lain selama menunggu atau dikonfirmasi; 'ukur' = catat pengukuran lewat jadwal
//   (POST /measurements dengan appointment, hanya jadwal dikonfirmasi; jadwal otomatis selesai).
export function aksiPetugasJadwal(a) {
  if (!['menunggu', 'dikonfirmasi'].includes(a?.status)) return [];
  const henti = a.jenis === 'wajib' ? 'dibatalkan' : 'ditolak';
  return a.status === 'menunggu' ? ['dikonfirmasi', henti, 'pindah'] : ['ukur', 'selesai', henti, 'pindah'];
}

// Orang tua boleh membatalkan home service hanya sebelum diterima dokter (dan belum lunas)
export const bisaBatalHome = (h) => h?.status === 'menunggu' && h?.payment_status !== 'lunas';

// Bayar (simulasi) setelah pesanan diterima dokter, selama belum lunas
export const bisaBayarHome = (h) => (h?.status === 'diterima' || h?.status === 'selesai') && h?.payment_status !== 'lunas';

// Bagian daftar pesanan di tab dokter. Kontrak 1.4.0+: dokter hanya melihat pesanan yang memilih dirinya.
export const BAGIAN_HOME_DOKTER = [['menunggu', 'Menunggu'], ['diterima', 'Diterima'], ['selesai', 'Selesai'], ['ditolak', 'Ditolak']];
export function cocokHomeDokter(bagian, h, dokterId) {
  if (bagian === 'menunggu') return h?.status === 'menunggu' && !h?.doctor && h?.rejected_by !== dokterId;
  if (bagian === 'diterima') return h?.status === 'diterima' && h?.doctor === dokterId;
  if (bagian === 'selesai') return h?.status === 'selesai' && h?.doctor === dokterId;
  if (bagian === 'ditolak') return h?.rejected_by === dokterId || (h?.status === 'ditolak' && h?.assigned_doctor === dokterId);
  return false;
}

// Aksi dokter per pesanan. dokterId: id akun dokter yang login
export function aksiDokterHome(h, dokterId) {
  if (h?.status === 'menunggu' && !h?.doctor && h?.rejected_by !== dokterId) return ['diterima', 'ditolak'];
  if (h?.status === 'diterima' && h?.doctor === dokterId) return ['selesai'];
  return [];
}

// Konsultasi masih bisa dibalas oleh orang tua pemilik atau dokter yang dipilih.
// Kontrak 1.4.0+: `doctor` diisi sejak konsultasi dibuka, jadi konsultasi terbuka yang ditujukan ke dokter ini
// bisa dibalas (balasan pertama mengubah status menjadi ditangani). Konsultasi lama tanpa dokter juga bisa.
// Kontrak 1.5.1: konsultasi menunggu_bayar dan dibatalkan tidak bisa dibalas siapa pun.
const KONSUL_AKTIF = ['terbuka', 'ditangani'];
export function bisaBalasKonsul(k, role, userId) {
  if (!k || !KONSUL_AKTIF.includes(k.status)) return false;
  if (role === 'orang_tua') return true;
  if (role === 'dokter') return k.status === 'terbuka' ? (!k.doctor || k.doctor === userId) : k.doctor === userId;
  return false;
}

// Yang boleh menutup: orang tua pemilik atau dokter penangan
export function bisaTutupKonsul(k, role, userId) {
  if (!k || !KONSUL_AKTIF.includes(k.status)) return false;
  if (role === 'orang_tua') return true;
  return role === 'dokter' && k.doctor === userId;
}

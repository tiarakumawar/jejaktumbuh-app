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
  terbuka: { label: 'Menunggu dokter', tone: 'yellow' },
  ditangani: { label: 'Ditangani dokter', tone: 'green' },
  ditutup: { label: 'Ditutup', tone: 'blue' },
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

// Aksi petugas per status jadwal
export function aksiPetugasJadwal(a) {
  if (a?.status === 'menunggu') return ['dikonfirmasi', 'ditolak'];
  if (a?.status === 'dikonfirmasi') return ['selesai', 'ditolak'];
  return [];
}

// Orang tua boleh membatalkan home service hanya sebelum diterima dokter (dan belum lunas)
export const bisaBatalHome = (h) => h?.status === 'menunggu' && h?.payment_status !== 'lunas';

// Bayar (simulasi) setelah pesanan diterima dokter, selama belum lunas
export const bisaBayarHome = (h) => (h?.status === 'diterima' || h?.status === 'selesai') && h?.payment_status !== 'lunas';

// Aksi dokter per pesanan. dokterId: id akun dokter yang login
export function aksiDokterHome(h, dokterId) {
  if (h?.status === 'menunggu' && !h?.doctor && h?.rejected_by !== dokterId) return ['diterima', 'ditolak'];
  if (h?.status === 'diterima' && h?.doctor === dokterId) return ['selesai'];
  return [];
}

// Konsultasi masih bisa dibalas oleh orang tua pemilik atau dokter yang menangani (atau dokter mana pun selama terbuka)
export function bisaBalasKonsul(k, role, userId) {
  if (!k || k.status === 'ditutup') return false;
  if (role === 'orang_tua') return true;
  if (role === 'dokter') return k.status === 'terbuka' ? !k.doctor : k.doctor === userId;
  return false;
}

// Yang boleh menutup: orang tua pemilik atau dokter penangan
export function bisaTutupKonsul(k, role, userId) {
  if (!k || k.status === 'ditutup') return false;
  if (role === 'orang_tua') return true;
  return role === 'dokter' && k.doctor === userId;
}

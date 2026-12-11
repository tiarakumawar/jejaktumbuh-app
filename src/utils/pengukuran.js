// Aturan form Catat Pengukuran sesuai kontrak backend 1.4.1.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

// Posisi ukur bawaan sesuai umur (Permenkes RI No. 2 Tahun 2020): di bawah 24 bulan berbaring
// (panjang badan), 24 bulan ke atas berdiri (tinggi badan).
export const posisiBawaan = (bulan) => (typeof bulan === 'number' && bulan < 24 ? 'berbaring' : 'berdiri');

export const POSISI_UKUR = [['berbaring', 'Berbaring'], ['berdiri', 'Berdiri']];

// Label kolom tinggi mengikuti posisi
export const labelTinggi = (posisi) => (posisi === 'berbaring' ? 'Panjang badan (cm)' : 'Tinggi badan (cm)');

// Catatan kecil kalau posisi berbeda dari posisi baku untuk umurnya (server akan mengoreksi 0,7 cm)
export function catatanPosisi(posisi, bulan) {
  if (posisi === posisiBawaan(bulan)) return null;
  return posisi === 'berdiri'
    ? 'Anak di bawah 2 tahun yang diukur berdiri akan dikoreksi +0,7 cm (Permenkes 2/2020).'
    : 'Anak 2 tahun ke atas yang diukur berbaring akan dikoreksi -0,7 cm (Permenkes 2/2020).';
}

// Kirim `appointment` HANYA untuk jadwal wajib yang masih menunggu/dikonfirmasi (jadwal jadi selesai_mandiri).
// Dari jadwal tambahan atau dari tempat lain: tanpa appointment (pencatatan bebas).
// peran 'petugas': jadwal apa pun yang sudah dikonfirmasi di faskesnya (sumber faskes, jadwal menjadi selesai).
export function appointmentUntukUkur(jadwal, peran = 'orang_tua') {
  if (peran === 'petugas') return jadwal?.status === 'dikonfirmasi' ? jadwal.id : null;
  if (!jadwal || jadwal.jenis !== 'wajib') return null;
  return ['menunggu', 'dikonfirmasi'].includes(jadwal.status) ? jadwal.id : null;
}

// Tinggi terkoreksi dari server (koreksi_posisi_cm dan tinggi_terkoreksi_cm). null kalau tidak ada koreksi.
export function infoKoreksi(m) {
  const koreksi = Number(m?.koreksi_posisi_cm) || 0;
  if (!koreksi || !m?.tinggi_terkoreksi_cm) return null;
  return {
    koreksi,
    tinggi: Number(m.tinggi_terkoreksi_cm),
    catatan: `Dikoreksi ${String(Math.abs(koreksi)).replace('.', ',')} cm karena posisi ukur (Permenkes 2/2020)`,
  };
}

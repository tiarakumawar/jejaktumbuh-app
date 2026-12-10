// Pembagian daftar konsultasi di tab dokter. Tidak meng-import modul React Native supaya bisa dites.
// Kontrak 1.4.0: orang tua memilih dokter saat membuka konsultasi, jadi `doctor` sudah terisi sejak awal.
// "Belum dibalas" mencakup konsultasi terbuka tanpa dokter (kontrak lama) dan yang ditujukan ke dokter ini.
export const konsulBelumDibalas = (k, saya) => k.status === 'terbuka' && (!k.doctor || k.doctor === saya);
export const konsulSudahDibalas = (k, saya) => k.doctor === saya && k.status !== 'terbuka';

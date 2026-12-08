// Konfigurasi API kelompok lain yang dipanggil aplikasi.
// Isi URL di file .env (EXPO_PUBLIC_MITRA1_URL, EXPO_PUBLIC_MITRA2_URL, EXPO_PUBLIC_MITRA2_KEY).

export const MITRA = [
  {
    // CekJajan tidak punya daftar produk publik. Yang dipakai adalah penilaian cepat
    // dari angka label gizi (lihat cekJajanCepat di ApiService.js dan layar CekJajan).
    key: 'mitra1',
    nama: 'CekJajan',
    deskripsi: 'Penilaian kadar gula, garam, dan lemak jajanan anak',
    baseUrl: process.env.EXPO_PUBLIC_MITRA1_URL || 'https://mandabita.stei.site/api',
    path: '/assessments/quick',
  },
  {
    // LiterasiGizi: kuis gizi anak. Semua endpoint /open memakai header X-API-Key.
    // URL dan key diisi di .env (EXPO_PUBLIC_MITRA2_URL, EXPO_PUBLIC_MITRA2_KEY), jangan ditulis di kode.
    key: 'mitra2',
    nama: 'LiterasiGizi (Kelompok Aiko)',
    deskripsi: 'Kuis literasi gizi untuk anak sekolah dasar',
    baseUrl: process.env.EXPO_PUBLIC_MITRA2_URL || '',
    apiKey: process.env.EXPO_PUBLIC_MITRA2_KEY || '',
    path: '/open',
  },
];

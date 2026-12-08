// Konfigurasi API kelompok lain yang dipanggil aplikasi.
// Isi URL di file .env (EXPO_PUBLIC_MITRA1_URL, EXPO_PUBLIC_MITRA2_URL).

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
    key: 'mitra2',
    nama: 'Kelompok Mitra 2',
    deskripsi: 'Isi dengan layanan dari kelompok kedua',
    baseUrl: process.env.EXPO_PUBLIC_MITRA2_URL || '',
    path: '/items', // ganti sesuai endpoint GET dari kelompok mitra
    fieldJudul: ['name', 'nama', 'title', 'judul'],
    fieldKeterangan: ['description', 'deskripsi', 'summary', 'category', 'kategori'],
  },
];

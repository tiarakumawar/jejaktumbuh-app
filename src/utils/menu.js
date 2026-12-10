// Data menu Beranda (orang tua), beranda tamu, dan fitur yang butuh akun.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
// tujuan: { layar, params } untuk navigation.navigate; tab memakai layar 'Tabs' dengan screen di params.

// Agenda ada di dalam navigator tab (nested). Selalu kirim `bagian` lengkap supaya sampai ke bagian tujuan,
// baik tab Agenda sudah pernah dibuka maupun belum; `dari` menampilkan tombol kembali ke Beranda.
export const keAgenda = (bagian) => ({ layar: 'Tabs', params: { screen: 'Agenda', params: { bagian, dari: 'Beranda' } } });

// Menu Beranda orang tua: SATU baris berisi 4 menu (komponen MenuGrid di ui.js), tanpa teks keterangan.
// ilustrasi: nama di src/components/ilustrasi.js. tone: warna latar pastel dari NADA di ui.js (beda tiap menu).
// rotasi dan varian: kemiringan dan bentuk gumpalan latar, sengaja berbeda tiap menu.
// Tidak ada di sini: catat pertumbuhan (detail anak), jadwal (kartu jadwal dan tab Agenda),
// fasilitas (tab Fasilitas), dan artikel (daftar "Artikel terbaru" di bawah Beranda).
export const MENU_BERANDA = [
  { label: 'Cek Jajan', ilustrasi: 'jajan', tone: 'orange', rotasi: -6, varian: 0, tujuan: { layar: 'CekJajan' }, pakaiAnak: true },
  { label: 'Konsultasi', ilustrasi: 'konsultasi', tone: 'blue', rotasi: 5, varian: 1, baru: true, tujuan: keAgenda('konsul') },
  { label: 'Dokter', ilustrasi: 'dokter', tone: 'green', rotasi: -3, varian: 2, baru: true, tujuan: keAgenda('home') },
  { label: 'Kuis', ilustrasi: 'kuis', tone: 'yellow', rotasi: 7, varian: 3, tujuan: { layar: 'KuisGizi' }, pakaiAnak: true },
];

// Menu beranda tamu: komponen yang sama, 4 fitur yang tidak butuh akun
export const MENU_TAMU = [
  { label: 'Cek Jajan', ilustrasi: 'jajan', tone: 'orange', rotasi: -6, varian: 0, tujuan: { layar: 'CekJajan' } },
  { label: 'Kuis', ilustrasi: 'kuis', tone: 'yellow', rotasi: 5, varian: 3, tujuan: { layar: 'KuisGizi' } },
  { label: 'Fasilitas', ilustrasi: 'fasilitas', tone: 'green', rotasi: -4, varian: 1, tujuan: { layar: 'Fasilitas', params: { kembali: true } } },
  { label: 'Artikel', ilustrasi: 'artikel', tone: 'blue', rotasi: 6, varian: 2, tujuan: { layar: 'Artikel' } },
];

// Menu Profil Anak: komponen yang sama dengan Beranda. Anak yang sedang dibuka otomatis terisi (pakaiAnak).
export const MENU_ANAK = [
  { label: 'Jadwal', ilustrasi: 'jadwal', tone: 'blue', rotasi: -5, varian: 2, tujuan: { layar: 'BuatJadwal' }, pakaiAnak: true },
  { label: 'Dokter', ilustrasi: 'dokter', tone: 'green', rotasi: 4, varian: 0, tujuan: { layar: 'PesanHomeService' }, pakaiAnak: true },
  { label: 'Konsultasi', ilustrasi: 'konsultasi', tone: 'orange', rotasi: -3, varian: 3, tujuan: { layar: 'BukaKonsultasi' }, pakaiAnak: true },
  { label: 'Kuis', ilustrasi: 'kuis', tone: 'yellow', rotasi: 6, varian: 1, tujuan: { layar: 'KuisGizi' }, pakaiAnak: true },
];

// Argumen navigation.navigate untuk satu menu: [layar, params].
// PENTING: selalu buat objek params BARU (salinan dalam) setiap kali menu ditekan, ditambah `kunci` unik.
// React Navigation 7 menandai params bersarang { screen, params } sebagai "sudah dipakai" berdasarkan
// identitas objek. Dulu objek konstanta MENU_BERANDA dikirim ulang apa adanya, sehingga tekan kedua
// (menu yang sama, atau kembali ke menu yang pernah ditekan) diabaikan dan tidak sampai ke tab Agenda.
let urutanKunci = 0;
export function tujuanMenu(item, child, sekarang = Date.now()) {
  urutanKunci += 1;
  const kunci = `${sekarang}-${urutanKunci}`;
  const salin = (p) => (p && typeof p === 'object' ? JSON.parse(JSON.stringify(p)) : {});
  const params = salin(item.tujuan.params);
  if (params.screen) params.params = { ...salin(params.params), kunci };
  else params.kunci = kunci;
  if (item.pakaiAnak && child) {
    if (params.screen) params.params.child = child;
    else params.child = child;
  }
  return [item.tujuan.layar, params];
}

// Layar yang bisa dibuka tamu (didaftarkan di stack tamu App.js)
export const LAYAR_TAMU = [
  'BerandaTamu', 'Login', 'Register', 'Artikel', 'ArtikelDetail', 'Fasilitas', 'FasilitasDetail', 'CekJajan', 'KuisGizi',
];

// Layar yang butuh akun. Kalau tamu membukanya (misalnya "Buat Jadwal" dari detail fasilitas),
// yang tampil adalah ajakan masuk, bukan pesan error.
export const FITUR_BUTUH_AKUN = {
  BuatJadwal: 'membuat jadwal pemeriksaan di fasilitas kesehatan',
  SimpanJajan: 'menyimpan hasil Cek Jajanan ke riwayat anak',
  TambahAnak: 'menambah profil anak dan mencatat pertumbuhannya',
  PesanHomeService: 'memesan dokter ke rumah',
  BukaKonsultasi: 'berkonsultasi dengan dokter',
};

export function teksAjakMasuk(namaLayar) {
  const fitur = FITUR_BUTUH_AKUN[namaLayar] || 'memakai fitur ini';
  return `Masuk atau daftar gratis untuk ${fitur}.`;
}

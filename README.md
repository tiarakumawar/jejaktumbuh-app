# JejakTumbuh App (React Native / Expo)

Aplikasi mobile untuk orang tua memantau tumbuh kembang anak: mencatat berat dan tinggi badan,
melihat status gizi otomatis (standar WHO), membaca artikel gizi, tumbuh kembang, dan kesehatan
gigi anak, serta mencari posyandu, puskesmas, atau dokter gigi anak.
Bagian dari Tugas Besar TST x PAWM 2026, tema Health & Wellbeing.

## Akun demo

| Email | Password | Peran |
|---|---|---|
| demo@jejaktumbuh.id | demo12345 | orang tua (2 anak contoh) |
| petugas.dago@jejaktumbuh.id | petugas12345 | petugas UPTD Puskesmas Dago |
| dokter@jejaktumbuh.id | dokter12345 | dokter |

## Cara menjalankan

1. Pasang Node.js (versi LTS) dan aplikasi **Expo Go** di HP.
2. Di folder proyek:
   ```bash
   npm install
   npx expo start
   ```
3. Pindai QR code yang muncul memakai kamera HP (iPhone) atau aplikasi Expo Go (Android).
4. Login memakai akun demo di atas, atau daftar akun baru.

URL API diatur di file `.env`:

```
EXPO_PUBLIC_API_URL=https://jejaktumbuh.stei.fun/api
EXPO_PUBLIC_MITRA1_URL=   # API kelompok lain 1
EXPO_PUBLIC_MITRA2_URL=   # API kelompok lain 2
```

Setelah mengubah `.env`, jalankan ulang dengan `npx expo start --clear`.

## Layar dan navigasi

Navigasi memakai **Stack** (login, detail, form) dan **Bottom Tab** yang berbeda per peran akun (lihat `App.js`).

| Peran | Tab | Isi utama |
|---|---|---|
| Orang tua | Beranda, Anakku, Fasilitas, Agenda, Akun | kartu anak yang bisa digeser, pengukuran dan status gizi, puskesmas per anak, layanan fasilitas, jadwal pemeriksaan, home service dengan pembayaran simulasi, konsultasi, Cek Jajanan dan riwayat jajan, Kuis Gizi |
| Petugas | Jadwal, Layanan, Anak, Akun | konfirmasi/tolak/selesaikan jadwal di fasilitasnya, kelola layanan fasilitas, data dasar anak (hanya-baca) |
| Dokter | Home Service, Konsultasi, Pasien, Akun | terima/tolak/selesaikan pesanan, ambil dan balas konsultasi, data anak terkait (hanya-baca) |

Tanpa login, layar Cek Jajanan tetap bisa dibuka dari layar Masuk (tanpa tombol simpan).

## Struktur penting

| File | Isi |
|---|---|
| `src/services/ApiService.js` | semua pemanggilan API JejakTumbuh dan API mitra |
| `src/utils/pesanError.js` | semua pesan error untuk pengguna (tanpa kode HTTP atau isi HTML) |
| `src/utils/tokenStore.js` | token di SecureStore, data akun di AsyncStorage, peralihan dari versi lama |
| `src/context/AuthContext.js`, `AnakContext.js` | sesi login dan anak yang sedang dipilih |
| `src/utils/waktu.js` | tanggal dan jam: tampil waktu lokal, disimpan UTC |
| `src/utils/kelas.js`, `jajan.js`, `status.js` | rekomendasi kelas kuis, perhitungan riwayat jajan, aturan status |

## Tes

```bash
npm test
```

Tes memakai `node --test` (folder `tests/`) dan juga dijalankan GitHub Actions (`.github/workflows/ci.yml`)
di setiap push dan pull request, dengan versi Node dari `.nvmrc`.

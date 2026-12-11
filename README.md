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
| admin.demo@jejaktumbuh.id | admin12345 | admin (verifikasi akun dokter dan petugas) |

## Cara menjalankan

1. Pasang Node.js (versi LTS) dan aplikasi **Expo Go** di HP.
2. Di folder proyek:
   ```bash
   npm install
   npx expo start
   ```
3. Pindai QR code yang muncul memakai kamera HP (iPhone) atau aplikasi Expo Go (Android).
4. Aplikasi terbuka di beranda tamu. Tekan **Masuk** untuk memakai akun demo di atas, atau **Daftar** untuk akun baru.

URL API diatur di file `.env`:

```
EXPO_PUBLIC_API_URL=https://jejaktumbuh.stei.fun/api
EXPO_PUBLIC_MITRA1_URL=   # API kelompok lain 1
EXPO_PUBLIC_MITRA2_URL=   # API kelompok lain 2
```

Setelah mengubah `.env`, jalankan ulang dengan `npx expo start --clear`.

## Layar dan navigasi

Navigasi memakai **Stack** (detail, form) dan **Bottom Tab** yang berbeda per peran akun (lihat `App.js`).

| Peran | Tab | Isi utama |
|---|---|---|
| Tamu (belum login) | tanpa tab, mulai dari beranda tamu | sapaan, tombol Masuk dan Daftar, 4 menu (Cek Jajan, Kuis, Fasilitas, Artikel), Tips hari ini, Artikel terbaru |
| Orang tua | Beranda, Anakku, Fasilitas, Agenda, Akun | sapaan sesuai waktu, kartu anak yang bisa digeser (warna tema, hitung mundur periksa), 4 menu (Cek Jajan, Konsultasi, Dokter, Kuis), kartu jadwal pemeriksaan, Tips sesuai umur anak, Artikel terbaru; pengukuran dan status gizi, puskesmas per anak, layanan fasilitas, jadwal pemeriksaan (layanan wajib dipilih), home service dengan pembayaran simulasi, konsultasi, riwayat jajan |
| Petugas | Dashboard, Jadwal, Layanan, Anak, Akun | dashboard (faskes, angka hari ini, jadwal hari ini dengan Catat pengukuran, menu cepat); konfirmasi, tolak, batalkan (jadwal wajib), pindah, catat pengukuran, dan selesaikan jadwal di fasilitasnya; kelola layanan dan jam layanan; terima atau tolak pengajuan penghubungan anak; data dasar anak (hanya-baca) |
| Dokter | Dashboard, Home Service, Konsultasi, Pasien, Akun | dashboard (status jam konsultasi, angka, kunjungan hari ini, menu cepat); pesanan dokter ke rumah (menunggu, diterima, selesai, ditolak), balas konsultasi, data anak terkait (hanya-baca); Akun: Profil dokter dan Jam praktik |
| Admin | Dashboard, Verifikasi, Akun | akun menunggu verifikasi dan angka ringkasan; terima atau tolak (alasan wajib) akun dokter dan petugas, terima ulang akun yang ditolak. Akun admin tidak bisa dibuat lewat Daftar |
| Dokter / petugas belum diverifikasi | Status, Akun | layar "Akun sedang diverifikasi" atau "Akun ditolak" beserta alasan; aksi peran terkunci sampai admin menyetujui |

Catatan perilaku:

- Tamu yang membuka fitur yang butuh akun (misalnya **Buat Jadwal** dari detail fasilitas) melihat ajakan masuk, bukan
  pesan error. Daftar layar tamu dan fitur yang butuh akun ada di `src/utils/menu.js`.
- Catat pertumbuhan dibuka dari detail anak lewat tombol **Catat pertumbuhan di luar jadwal**, bukan dari menu utama.
  Pemeriksaan wajib tetap mengikuti jadwal di Agenda.
- Tab Agenda punya tombol berlabel per bagian: **Buat jadwal tambahan**, **Pesan home service**, **Mulai konsultasi**.
- Warna kartu anak (6 warna pastel) dipilih lewat **Ubah warna** di detail anak dan hanya disimpan di HP
  (AsyncStorage `jejaktumbuh_tema_<idAkun>`). Anak yang belum dipilih warnanya otomatis berbeda dari saudaranya.
- **Tips** berganti tiap hari dan mengikuti umur anak yang sedang tampil di kartu (0-2, 2-5, 5-12, 12-18 tahun; kalau
  belum ada, tips umum). Setiap tips diringkas dari artikel yang ada di aplikasi, mencantumkan sumber, dan paling
  banyak 72 huruf supaya muat 2 baris (`src/utils/tips.js`). Jangan menambah tips tanpa artikel sumber.
- Kontrak 1.5.0: angka badge dan dashboard dari `GET /ringkasan-saya` lewat `src/context/RingkasanContext.js`, dimuat
  saat login, saat pindah layar (paling sering tiap 3 detik), saat aplikasi kembali dari latar belakang, saat layar ditarik,
  dan sesudah aksi yang mengubahnya. Bulatan merah (`Badge` di `ui.js`, maksimal "9+") ada di ikon tab
  (`BADGE_TAB` di `src/utils/ringkasan.js`), menu Konsultasi Beranda, chip Konsultasi di Agenda, judul Jadwal terdekat,
  dan kartu Faskes di Profil Anak. Membuka konsultasi memanggil `POST /consultations/{id}/dibaca`; kartu Faskes menandai
  pengajuan yang ditolak lewat `POST /facility-links/{id}/dibaca`.
- Konsultasi berbayar (kontrak 1.5.1): ringkasan sebelum kirim, lalu langkah bayar simulasi (`BayarSimulasi` di
  `src/components/bayarSimulasi.js`, dipakai juga Dokter ke Rumah) di layar `BayarKonsultasi`. Biaya 0 langsung terkirim.
  Aturan langkah dan badge pembayaran ada di `src/utils/konsulBayar.js`. Konsultasi menunggu bayar ikut badge Konsultasi
  orang tua (dihitung dari daftar konsultasi, karena `/ringkasan-saya` tidak memuatnya).
- Tab Pantau admin (kontrak 1.6.0): `/admin/pantau/*` dan `/admin/faskes`, hanya baca dan tanpa data kesehatan.
  Saringan, label status, dan isi kartu ada di `src/utils/pantau.js`.
- Aksi dengan catatan atau alasan (petugas: status jadwal dan tolak pengajuan; dokter: tolak dan selesaikan pesanan;
  admin: tolak akun) memakai `LembarAksi` di `src/components/lembarAksi.js`: kolom catatan selalu di atas tombol, isi
  digulir ke kolom yang diketik, dan keyboard tidak menutupi kolom (`KeyboardAvoidingView` padding di iOS dan Android,
  karena Android edge-to-edge tidak lagi mengecilkan jendela). Lembar pindah jadwal memakai kerangka `LembarBawah` yang sama.
- Ringkasan sebelum mengirim pesanan memakai `KartuRingkasan` (`formulir.js`): label kiri, nilai kanan, garis tipis di atas biaya.
- Dashboard dokter, petugas, dan admin ada di `src/screens/dashboard.js` (maskot pose `stetoskop`, `papan`, `kaca` di
  `maskotPose.js`); verifikasi admin di `src/screens/admin.js` (aturan di `src/utils/admin.js`).
- Daftar akun memilih peran: orang tua (langsung aktif), dokter (spesialisasi lewat chip, Lainnya minimal 3 huruf; tempat praktik, layanan dan biaya), atau
  petugas faskes (faskes tempat bertugas). Body dibuat `bodyDaftar` di `src/utils/akunPeran.js`. Status verifikasi dibaca
  dari `status_akun` dan disegarkan lewat `auth-refresh` (tombol Cek lagi).
- Anak dihubungkan ke faskes lewat `/facility-links` (kontrak 1.4.2). `facility_id` anak tidak pernah dikirim ke
  `/children` (server membalas 403). Tambah anak dengan faskes mengirim pengajuan otomatis setelah anak dibuat. Profil
  Anak punya kartu Faskes: belum terhubung, menunggu persetujuan, terhubung (ganti atau lepas), atau ditolak dengan
  alasan. Faskes lama tetap berlaku sampai pengajuan baru diterima (`src/utils/faskesAnak.js`).
- Kartu **Jadwal terdekat** di Beranda: satu baris per anak (warna tema, faskes, hari, jam WIB), urut dari yang terdekat,
  maksimal 3 baris lalu Lihat semua ke Agenda. Sumber: `GET /next-checkup` per anak, `GET /appointments`, dan
  `GET /facility-links` (`susunJadwalTerdekat` di `src/utils/jadwalTerdekat.js`). Anak tanpa jadwal tampil sebagai belum
  terhubung (tombol Hubungkan), menunggu persetujuan, atau belum ada jadwal. Kartu anak hanya memuat status gizi.
- Kartu anak (Beranda, Profil Anak, Anakku) memakai komponen `KartuAnak` yang sama: jerapah maskot (pose status
  gizi, persegi 100x100) diperbesar di kiri dengan proporsi asli; badannya terpotong rapi oleh tepi bawah kartu.
  Nama, umur, badge, dan baris angka satu kelompok di tengah sisi kanan.
- `buatIndeks` (pencarian toleran salah ketik) menerima fungsi `item => [teks]` atau daftar nama kolom.
- Pose maskot sesuai status gizi terakhir (`src/utils/poseMaskot.js`, gambar di `src/components/maskotPose.js`):
  ceria (normal), khawatir (gizi kurang, pendek, buruk, atau lebih), meteran (belum ada pengukuran).
- Badge status gizi berwarna penuh (`src/utils/statusGizi.js`): hijau, oranye, atau merah lembut, dengan kontras
  teks minimal 4,5 yang dites.
- Baris Jadwal terdekat berwarna oranye penuh untuk jadwal hari ini atau besok, kuning untuk 2-7 hari lagi
  (`tingkatJadwal` di `src/utils/jadwalTerdekat.js`, selisih hari kalender WIB).
- Detail jadwal wajib punya pilihan Cara pemeriksaan: di fasilitas atau ukur sendiri. Ukur sendiri hanya bisa dipilih
  pada hari pemeriksaan (tanggal WIB) dan menampilkan panduan dari `GET /panduan-ukur` sebelum form Catat Pengukuran
  yang mengirim appointment jadwal itu.
- Navigasi menu memakai `tujuanMenu()` di `src/utils/menu.js`, yang membuat objek params BARU setiap tekan.
  React Navigation 7 mengabaikan params bersarang `{ screen, params }` yang identitas objeknya sudah pernah dipakai,
  sehingga mengirim ulang objek konstanta menu membuat tekan kedua tidak sampai ke tab Agenda.
- Catat Pengukuran (kontrak 1.4.1): pilihan posisi ukur Berbaring/Berdiri dengan bawaan sesuai umur (di bawah 24 bulan
  berbaring). `appointment` hanya dikirim kalau dibuka dari jadwal wajib yang masih aktif (jadwal menjadi
  `selesai_mandiri`); selain itu pencatatan bebas. Hasil menampilkan `tinggi_terkoreksi_cm` bila ada koreksi 0,7 cm.
- Konsultasi dan Dokter ke Rumah wajib memilih dokter (`GET /doctors`, komponen `src/components/pilihDokter.js`):
  satu kolom di form, daftar dan pencarian di lembar bawah. Konsultasi menampilkan ketersediaan dokter
  (`tersedia_sekarang`, `tersedia_berikutnya`, kontrak 1.4.2) dan mengurutkan yang tersedia di atas.
  Dokter ke Rumah memilih slot dari `GET /doctors/{id}/slots` sebagai chip tanggal dan jam WIB; `mulai` slot (UTC)
  dikirim apa adanya sebagai `scheduled_at`. Biaya hanya ditampilkan dari profil dokter. Kedua form menerima
  parameter `doctor` (objek atau id) supaya dokter langsung terpilih.
- Buat jadwal tambahan: layanan wajib dipilih, lalu chip tanggal dan jam dari `GET /service-slots` (WIB); `mulai`
  dikirim apa adanya sebagai `scheduled_at`. Slot penuh, lewat, atau direbut (409) memuat ulang slot.
- Detail Jadwal (orang tua): Konfirmasi hadir dan Pindah jadwal sesuai `aksi` dari `GET /next-checkup` untuk jadwal wajib
  terdekat, atau aturan kontrak untuk jadwal lain (`aksiOrangTuaJadwal`). Batalkan hanya untuk jadwal tambahan.
  Lembar pindah jadwal (`src/components/pindahJadwal.js`) dipakai orang tua dan petugas.
- Jam layanan faskes (petugas, per layanan) dan jam praktik dokter (konsultasi dan dokter ke rumah) diatur lewat
  `/service-hours` dengan pemilih hari dan jam WIB (`src/screens/jamPraktik.js`, aturan di `src/utils/jamLayanan.js`).
  Aplikasi memeriksa sendiri bahwa rentang jam habis dibagi lama slot, karena server staging 1.4.2 masih menerima
  rentang yang tidak habis dibagi untuk jam dokter ke rumah.
- Semua layar bertab memakai `useIsiTab()` (`ui.js`): jarak bawah konten setinggi tab bar melayang + safe area.
- Kontrak backend 1.4.0 mewajibkan dokter dipilih untuk konsultasi dan home service. Sampai pilihan dokter dibuat,
  form menampilkan pesan ramah (`PESAN.perluPilihDokter`) dengan tombol Coba lagi.
- Perayaan singkat (konfeti dan maskot bersorak, sekitar 1,5 detik) muncul saat Kuis Gizi selesai, saat pengukuran baru
  tersimpan dengan semua status normal, dan saat jadwal pemeriksaan selesai. Kalau ada status di luar normal, yang muncul
  pesan tenang dan saran memeriksakan anak.
- Kalau pengaturan **Kurangi gerakan** di HP aktif, animasi masuk menu, kedip maskot, lambaian, dan konfeti dimatikan.

## Komponen tampilan

Semua layar memakai komponen di `src/components/ui.js` supaya ukuran dan jarak seragam:

| Komponen | Dipakai untuk |
|---|---|
| `KolomPanjang` (atau `Field` dengan `multiline`) | isian banyak baris: alamat, keluhan, catatan, pertanyaan dan balasan konsultasi. Ikon sejajar baris pertama, tinggi minimal 3 baris lalu memanjang mengikuti isi |
| `MenuGrid` | menu utama satu baris 4 kolom di Beranda orang tua dan beranda tamu: ilustrasi di atas gumpalan pastel yang sedikit miring, label satu kata, stiker "Baru" opsional, muncul bergantian dan memantul saat ditekan dengan getar halus |
| `Ilustrasi`, `LatarGumpalan`, `CincinKemajuan` (`ilustrasi.js`) | ilustrasi menu, matahari/bulan sapaan, latar gumpalan, cincin hitung mundur |
| `MaskotHidup`, `Perayaan`, `TekanMemantul` (`gerak.js`) | maskot berkedip dan melambai dengan gelembung tips, konfeti perayaan, tombol memantul; semuanya mengikuti pengaturan Kurangi gerakan |
| `GridAksi` | tombol aksi 2 kolom dengan lebar dan tinggi sama (detail anak) |
| `TombolLabel` | tombol kecil berikon dan bertulisan, pengganti tombol plus tanpa label |
| `KolomWaktu` (`pemilihWaktu.js`) | tanggal dan jam lewat pemilih; tanggal dan jam ditumpuk satu kolom penuh supaya teks tidak terpotong |

## Struktur penting

| File | Isi |
|---|---|
| `src/services/ApiService.js` | semua pemanggilan API JejakTumbuh dan API mitra |
| `src/utils/pesanError.js` | semua pesan error untuk pengguna (tanpa kode HTTP atau isi HTML) |
| `src/utils/tokenStore.js` | token di SecureStore, data akun di AsyncStorage, peralihan dari versi lama |
| `src/context/AuthContext.js`, `AnakContext.js` | sesi login dan anak yang sedang dipilih |
| `src/utils/waktu.js` | tanggal dan jam: tampil waktu lokal, disimpan UTC |
| `src/utils/kelas.js`, `jajan.js`, `status.js` | rekomendasi kelas kuis, perhitungan riwayat jajan, aturan status |
| `src/utils/menu.js` | 4 menu Beranda, 4 menu tamu, layar tamu, dan fitur yang butuh akun |
| `src/utils/jadwal.js` | validasi form jadwal (layanan wajib), isi tiap bagian Agenda, ringkasan jadwal berikutnya dari `/next-checkup`, pilihan teks chip |
| `src/utils/temaAnak.js` | 6 warna tema kartu anak, pembagian warna otomatis, cek kontras teks |
| `src/utils/sapaan.js` | sapaan Selamat pagi/siang/sore/malam |
| `src/utils/pengukuran.js` | posisi ukur bawaan, appointment untuk ukur mandiri, info tinggi terkoreksi |
| `src/utils/dokter.js` | slot dokter per tanggal, UTC ke WIB, teks biaya |
| `src/utils/profil.js` | kartu profil Akun: warna inisial anak |
| `src/utils/akunPeran.js` | daftar akun per peran dan status verifikasi |
| `src/utils/faskesAnak.js` | keadaan penghubungan anak ke faskes |
| `src/utils/jadwalTerdekat.js` | baris kartu Jadwal terdekat di Beranda |
| `src/utils/jamLayanan.js` | validasi dan body jam layanan / jam praktik |
| `src/utils/ringkasan.js` | label badge ("9+") dan badge tab per peran |
| `src/utils/admin.js` | daftar verifikasi, alasan penolakan, kartu angka admin |
| `src/utils/dashboard.js` | kunjungan dan jadwal hari ini (WIB), status jam konsultasi dokter |
| `src/utils/poseMaskot.js` | pose maskot sesuai status gizi |
| `src/utils/statusGizi.js` | tingkat, label, dan warna badge status gizi |
| `src/utils/konsultasi.js` | pembagian daftar konsultasi di tab dokter (kontrak lama dan 1.4.0) |
| `src/utils/tips.js` | daftar Tips hari ini beserta artikel dan sumbernya |

## Tes

```bash
npm test
```

Tes memakai `node --test` (folder `tests/`) dan juga dijalankan GitHub Actions (`.github/workflows/ci.yml`)
di setiap push dan pull request, dengan versi Node dari `.nvmrc`.

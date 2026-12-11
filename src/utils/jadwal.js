// Aturan form jadwal pemeriksaan dan isi bagian di tab Agenda.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
import { dariServer } from './waktu.js';

// Validasi form Buat Jadwal (kontrak 1.4.2). Layanan WAJIB dipilih (server juga mewajibkan), dan waktu
// dipilih dari slot tersedia layanan itu (GET /service-slots).
// layanan: daftar layanan fasilitas yang sudah dimuat (null kalau belum dimuat)
// slot: `mulai` slot terpilih (UTC, dikirim apa adanya sebagai scheduled_at)
export function validasiJadwal({ childId, fasilitasId, serviceId, layanan, slot, sekarang = new Date() }) {
  const e = {};
  if (!childId) e.child = 'Pilih anak.';
  if (!fasilitasId) e.fasilitas = 'Pilih fasilitas.';
  else if (Array.isArray(layanan) && layanan.length === 0) e.layanan = 'Fasilitas ini belum punya layanan. Pilih fasilitas lain.';
  else if (!serviceId) e.layanan = 'Pilih layanan.';
  else if (Array.isArray(layanan) && !layanan.some((l) => l.id === serviceId)) e.layanan = 'Layanan tidak tersedia lagi. Pilih layanan lain.';
  if (!slot) e.slot = serviceId ? 'Pilih tanggal dan jam.' : 'Pilih layanan dulu, lalu tanggal dan jam.';
  else {
    const waktu = dariServer(slot);
    if (waktu && waktu <= sekarang) e.slot = 'Waktu sudah lewat. Pilih jam yang belum lewat.';
  }
  return e;
}

// Isi tiap bagian Agenda: tombol aksi berlabel, keterangan singkat, dan teks saat daftar kosong.
// layar: nama layar yang dibuka tombol aksi.
export const BAGIAN_AGENDA = {
  jadwal: {
    judul: 'Jadwal',
    tombol: 'Buat jadwal tambahan',
    layar: 'BuatJadwal',
    keterangan: 'Jadwal pemeriksaan di puskesmas atau fasilitas lain. Petugas fasilitas akan mengonfirmasi jadwalmu.',
    pose: 'ukur',
    kosong: 'Jeje siap menemani periksa! Tekan "Buat jadwal tambahan" untuk memilih fasilitas, layanan, tanggal, dan jam. '
      + 'Statusnya muncul di sini setelah petugas mengonfirmasi.',
  },
  home: {
    judul: 'Home Service',
    tombol: 'Pesan home service',
    layar: 'PesanHomeService',
    keterangan: 'Dokter datang ke rumah. Kamu bisa membatalkan pesanan selama dokter belum menerimanya.',
    pose: 'halo',
    kosong: 'Anak perlu diperiksa tapi sulit keluar rumah? Tekan "Pesan home service" supaya dokter datang ke rumah. '
      + 'Biaya, status, dan pembayaran simulasi muncul di sini.',
  },
  konsul: {
    judul: 'Konsultasi',
    tombol: 'Mulai konsultasi',
    layar: 'BukaKonsultasi',
    keterangan: 'Tanya dokter tentang anak. Balasan dokter tidak langsung, buka lagi konsultasinya untuk membaca balasan.',
    pose: 'berpikir',
    kosong: 'Ada yang ingin ditanyakan? Tekan "Mulai konsultasi" untuk bertanya ke dokter tentang makan, tumbuh kembang, atau kesehatan anak.',
  },
};

// ---------- Jadwal pemeriksaan berikutnya (kartu Pemeriksaan di Beranda) ----------
// Sumber: respons GET /next-checkup?child=... (kontrak 1.4.0), yaitu jadwal
// wajib terdekat yang masih menunggu/dikonfirmasi. Kalau jadwal null atau respons tidak ada, hasilnya null
// dan kartu Pemeriksaan disembunyikan.
const HARI_MS = 86400000;
const JENDELA_HARI = 30; // jadwal wajib dibuat bulanan, jadi cincin penuh dalam 30 hari terakhir
const tengahMalam = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// Hasil: { jadwal, waktu, hari, lewat, teks, pendek, progres }
// - hari: selisih hari kalender lokal (0 = hari ini, negatif = sudah lewat)
// - teks: untuk ruang lega ("Periksa besok"); pendek: untuk chip yang sempit ("Besok")
// - progres: 0..1 untuk cincin kemajuan (makin dekat makin penuh)
export function ringkasJadwalBerikutnya(next, sekarang = new Date()) {
  const jadwal = next?.jadwal;
  if (!jadwal) return null;
  const waktu = dariServer(jadwal.scheduled_at);
  if (!waktu) return null;
  const hari = Math.round((tengahMalam(waktu) - tengahMalam(sekarang)) / HARI_MS);
  const lewat = Boolean(jadwal.sudah_lewat) || waktu <= sekarang;
  let teks;
  let pendek;
  if (lewat) { teks = 'Jadwal sudah lewat'; pendek = 'Lewat'; }
  else if (hari <= 0) { teks = 'Periksa hari ini'; pendek = 'Hari ini'; }
  else if (hari === 1) { teks = 'Periksa besok'; pendek = 'Besok'; }
  else { teks = `Periksa ${hari} hari lagi`; pendek = `${hari} hari`; }
  const progres = lewat ? 1 : Math.min(1, Math.max(0, 1 - hari / JENDELA_HARI));
  return { jadwal, waktu, hari, lewat, teks, pendek, progres };
}

// Tampilan kartu Pemeriksaan di Beranda sesuai kedekatan jadwal:
// - 'mendesak' (hari ini atau besok): oranye penuh, judul "Besok, 07.30" / "Hari ini, 07.30"
// - 'dekat' (2-7 hari): kuning, judul "3 hari lagi"
// - 'biasa' (lebih dari 7 hari atau sudah lewat): tampilan biasa
export const ORANYE_PENUH = '#B8520C'; // teks putih, kontras 4,9
export const KUNING_DEKAT = '#FFD866'; // teks gelap, kontras 10,3
const jamTitik = (d) => `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`;

export function tampilanJadwal(ringkas) {
  if (!ringkas) return null;
  if (ringkas.lewat || ringkas.hari > 7) return { tingkat: 'biasa', judul: ringkas.teks };
  if (ringkas.hari <= 1) {
    return { tingkat: 'mendesak', judul: `${ringkas.hari <= 0 ? 'Hari ini' : 'Besok'}, ${jamTitik(ringkas.waktu)}` };
  }
  return { tingkat: 'dekat', judul: `${ringkas.hari} hari lagi` };
}

// ---------- Ukur sendiri pada hari pemeriksaan (jadwal wajib) ----------
// Tanggal kalender WIB (UTC+7) dari sebuah Date, tidak bergantung zona waktu HP.
const WIB_MS = 7 * 3600000;
export const ymdWib = (d) => new Date(d.getTime() + WIB_MS).toISOString().slice(0, 10);

// Hasil: 'aktif' (hari pemeriksaan), 'nanti' (sebelum hari itu, tampil nonaktif),
// 'lewat' (sesudah hari itu, disembunyikan), atau null kalau bukan jadwal wajib yang masih berjalan.
export function statusUkurSendiri(jadwal, sekarang = new Date()) {
  if (!jadwal || jadwal.jenis !== 'wajib' || !['menunggu', 'dikonfirmasi'].includes(jadwal.status)) return null;
  const waktu = dariServer(jadwal.scheduled_at);
  if (!waktu) return null;
  const hariJadwal = ymdWib(waktu);
  const hariIni = ymdWib(sekarang);
  if (hariIni === hariJadwal) return 'aktif';
  return hariIni < hariJadwal ? 'nanti' : 'lewat';
}

// Panduan ukur (GET /panduan-ukur?usia_bulan=): dianggap tersedia kalau ada langkah menimbang atau
// mengukur untuk usia itu, bukan hanya bagian umum aturan posisi ukur.
export const panduanTersedia = (p) => Boolean(p?.bagian?.some((b) => b.id !== 'posisi_ukur' && b.langkah?.length));
export const usiaUntukPanduan = (bulan) => Math.min(228, Math.max(0, Math.floor(Number(bulan) || 0)));

// Slot yang dipilih sudah tidak bisa dipakai: 409 (direbut pemesanan bersamaan) atau 400 dari server
// "Slot yang dipilih sudah penuh / sudah lewat" dan "Waktu yang dipilih tidak sesuai slot jam layanan".
// Layar memuat ulang slot dan meminta memilih jam lain.
export function slotTidakTersedia(e) {
  if (e?.status === 409) return true;
  return e?.status === 400 && /slot/i.test(String(e?.message || ''));
}

// Penjelasan akibat pindah jadwal (kontrak 1.4.2)
export function pindahCatatan(jadwal, peran) {
  if (peran === 'petugas' && jadwal?.jenis === 'wajib') return 'Konfirmasi hadir dari orang tua kembali ke belum setelah jadwal dipindah.';
  if (peran === 'orang_tua' && jadwal?.jenis !== 'wajib' && jadwal?.status === 'dikonfirmasi') {
    return 'Jadwal yang sudah dikonfirmasi akan kembali menunggu konfirmasi petugas.';
  }
  return '';
}

// Aksi orang tua di layar Pemeriksaan (selain batal jadwal tambahan dan ukur sendiri):
// 'konfirmasi_hadir' dan 'pindah'. Untuk jadwal wajib terdekat, ikuti `aksi` dari GET /next-checkup.
// Jadwal lain mengikuti aturan kontrak: pindah selama menunggu/dikonfirmasi dan belum lewat; konfirmasi hadir
// hanya jadwal wajib yang dikonfirmasi, sebelum jamnya, dan belum dikonfirmasi.
export function aksiOrangTuaJadwal(jadwal, next, sekarang = new Date()) {
  if (!jadwal || !['menunggu', 'dikonfirmasi'].includes(jadwal.status)) return [];
  const waktu = dariServer(jadwal.scheduled_at);
  if (!waktu || waktu <= sekarang) return [];
  const sudahHadir = jadwal.konfirmasi_orang_tua === 'hadir';
  if (jadwal.jenis === 'wajib' && next?.jadwal?.id === jadwal.id && Array.isArray(next.aksi)) {
    return next.aksi.filter((a) => a === 'pindah' || (a === 'konfirmasi_hadir' && !sudahHadir));
  }
  const hasil = [];
  if (jadwal.jenis === 'wajib' && jadwal.status === 'dikonfirmasi' && !sudahHadir) hasil.push('konfirmasi_hadir');
  hasil.push('pindah');
  return hasil;
}

// Keterangan di bawah layar Pemeriksaan untuk jadwal wajib (menggantikan "Hubungi puskesmas untuk mengubah jadwal")
export function catatanJadwalWajib(aksi, next) {
  if (aksi.includes('pindah')) {
    return 'Jadwal wajib bulanan dari faskes. Tidak bisa dibatalkan, tapi bisa dipindah ke jam lain atau diukur sendiri pada hari pemeriksaan.';
  }
  return next?.catatan || 'Jadwal ini sudah tidak bisa diubah lagi.';
}

// ---------- Lembar ubah status jadwal (petugas) ----------
// aksi: hasil aksiPetugasJadwal. Hanya aksi yang memakai catatan masuk ke lembar (ukur dan pindah punya tombol
// sendiri). Urutan tombol: aksi utama dulu, aksi berbahaya terakhir. Catatan selalu di atas tombol.
const AKSI_STATUS = {
  dikonfirmasi: { title: 'Konfirmasi jadwal', variant: 'primary' },
  selesai: {
    title: 'Tandai selesai', variant: 'secondary',
    konfirmasi: { judul: 'Tandai selesai?', pesan: 'Tandai selesai tanpa mencatat pengukuran? Untuk mencatat hasil timbang dan ukur, pilih Catat pengukuran.', ya: 'Ya, selesai' },
  },
  ditolak: {
    title: 'Tolak jadwal', variant: 'danger', wajibCatatan: true, pesanWajib: 'Tulis alasan penolakan supaya orang tua tahu.',
    konfirmasi: { judul: 'Tolak jadwal?', pesan: 'Orang tua akan melihat alasan yang kamu tulis.', ya: 'Tolak', bahaya: true },
  },
  dibatalkan: {
    title: 'Batalkan jadwal', variant: 'danger', wajibCatatan: true, pesanWajib: 'Tulis alasan pembatalan supaya orang tua tahu.',
    konfirmasi: { judul: 'Batalkan jadwal wajib?', pesan: 'Jadwal wajib yang dibatalkan petugas tidak dibuat ulang otomatis untuk bulan ini.', ya: 'Batalkan', bahaya: true },
  },
};
export function aksiLembarStatus(aksi = []) {
  return ['dikonfirmasi', 'selesai', 'ditolak', 'dibatalkan']
    .filter((k) => aksi.includes(k))
    .map((kode) => ({ kode, ...AKSI_STATUS[kode] }));
}
// Label tombol pembuka lembar, misalnya "Konfirmasi atau tolak" / "Tandai selesai atau batalkan"
export function judulTombolStatus(aksi = []) {
  const kata = { dikonfirmasi: 'Konfirmasi', selesai: 'Tandai selesai', ditolak: 'tolak', dibatalkan: 'batalkan' };
  const ada = aksiLembarStatus(aksi).map((a) => kata[a.kode]);
  if (!ada.length) return '';
  const [awal, ...lain] = ada;
  const huruf = awal.charAt(0).toUpperCase() + awal.slice(1);
  return lain.length ? `${huruf} atau ${lain.join(' atau ')}` : huruf;
}

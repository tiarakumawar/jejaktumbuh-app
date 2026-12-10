// Aturan form jadwal pemeriksaan dan isi bagian di tab Agenda.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
import { dariServer } from './waktu.js';

// Validasi form Buat Jadwal. Layanan WAJIB dipilih walaupun server mengizinkan kosong,
// supaya petugas tahu pemeriksaan apa yang diminta.
// layanan: daftar layanan fasilitas yang sudah dimuat (null kalau belum dimuat)
// waktu: Date gabungan tanggal + jam (null kalau salah satunya belum dipilih)
export function validasiJadwal({ childId, fasilitasId, serviceId, layanan, tanggal, jam, waktu, sekarang = new Date() }) {
  const e = {};
  if (!childId) e.child = 'Pilih anak.';
  if (!fasilitasId) e.fasilitas = 'Pilih fasilitas.';
  else if (Array.isArray(layanan) && layanan.length === 0) e.layanan = 'Fasilitas ini belum punya layanan. Pilih fasilitas lain.';
  else if (!serviceId) e.layanan = 'Pilih layanan.';
  else if (Array.isArray(layanan) && !layanan.some((l) => l.id === serviceId)) e.layanan = 'Layanan tidak tersedia lagi. Pilih layanan lain.';
  if (!tanggal) e.tanggal = 'Pilih tanggal.';
  if (!jam) e.jam = 'Pilih jam.';
  else if (waktu && waktu <= sekarang) e.jam = 'Waktu sudah lewat. Pilih jam yang belum lewat.';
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

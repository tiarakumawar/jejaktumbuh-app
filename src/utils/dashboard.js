// Isi dashboard dokter dan petugas: kunjungan dan jadwal hari ini, status jam konsultasi.
// Hari ini dihitung menurut kalender WIB. Tidak meng-import modul React Native supaya bisa dites.
import { bacaUtc, labelTanggal, utcKeWib } from './dokter.js';

const hariIni = (sekarang) => utcKeWib(sekarang.toISOString()).tanggal;
const urutWaktu = (a, b) => (bacaUtc(a.scheduled_at)?.getTime() || 0) - (bacaUtc(b.scheduled_at)?.getTime() || 0);

// Pesanan dokter ke rumah yang diterima atau selesai, dijadwalkan hari ini (WIB), urut jam
export function kunjunganHariIni(list, dokterId, sekarang = new Date()) {
  const tgl = hariIni(sekarang);
  return (list || [])
    .filter((h) => ['diterima', 'selesai'].includes(h.status) && (!dokterId || !h.doctor || h.doctor === dokterId))
    .filter((h) => utcKeWib(h.scheduled_at)?.tanggal === tgl)
    .sort(urutWaktu)
    .map((h) => ({ ...h, jam: utcKeWib(h.scheduled_at).jam }));
}

// Jadwal di faskes hari ini (WIB) selain dibatalkan dan ditolak, urut jam.
// bisaUkur: jadwal dikonfirmasi, jadi petugas bisa mencatat pengukurannya (jadwal lalu menjadi selesai).
export function jadwalHariIni(list, sekarang = new Date()) {
  const tgl = hariIni(sekarang);
  return (list || [])
    .filter((j) => !['dibatalkan', 'ditolak'].includes(j.status) && utcKeWib(j.scheduled_at)?.tanggal === tgl)
    .sort(urutWaktu)
    .map((j) => ({ ...j, jam: utcKeWib(j.scheduled_at).jam, bisaUkur: j.status === 'dikonfirmasi' }));
}

// Kartu status jam konsultasi dokter. dokter: profil publik (GET /doctors/{id}: terima_konsultasi,
// tersedia_sekarang, tersedia_berikutnya UTC). tersediaSekarang dari /ringkasan-saya diutamakan kalau ada.
// Hasil { nada: 'aktif' | 'nanti' | 'mati', judul, teks }
export function statusKonsulDokter(dokter, { tersediaSekarang, sekarang = new Date() } = {}) {
  if (dokter && dokter.terima_konsultasi === false) {
    return { nada: 'mati', judul: 'Konsultasi sedang tidak dibuka', teks: 'Buka lagi lewat Profil dokter kalau kamu siap menerima pertanyaan.' };
  }
  if (tersediaSekarang ?? dokter?.tersedia_sekarang) {
    return { nada: 'aktif', judul: 'Sedang jam konsultasi', teks: 'Orang tua melihatmu tersedia sekarang.' };
  }
  const wib = utcKeWib(dokter?.tersedia_berikutnya);
  if (wib) {
    const besok = utcKeWib(new Date(sekarang.getTime() + 86400000).toISOString()).tanggal;
    const lbl = labelTanggal(wib.tanggal);
    const hari = wib.tanggal === hariIni(sekarang) ? 'Hari ini' : wib.tanggal === besok ? 'Besok' : `${wib.hari}, ${lbl.tanggal}`;
    return { nada: 'nanti', judul: `Jam konsultasi berikutnya ${hari}, ${wib.jam}`, teks: 'Pertanyaan yang masuk sebelum itu tetap bisa kamu balas.' };
  }
  return { nada: 'mati', judul: 'Jam konsultasi belum diatur', teks: 'Atur lewat Jam praktik supaya orang tua tahu kapan kamu membalas.' };
}

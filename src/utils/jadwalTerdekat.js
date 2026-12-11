// Kartu "Jadwal terdekat" di Beranda: satu baris per anak, urut dari jadwal yang paling dekat.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
import { dariServer } from './waktu.js';
import { ymdWib } from './jadwal.js';
import { keadaanFaskes } from './faskesAnak.js';
import { labelTanggal, utcKeWib } from './dokter.js';

export const MAKS_BARIS = 3;
const HARI_MS = 86400000;
const AKTIF = ['menunggu', 'dikonfirmasi'];

// Selisih hari kalender WIB (0 = hari ini)
function selisihHariWib(waktu, sekarang) {
  return Math.round((Date.parse(ymdWib(waktu)) - Date.parse(ymdWib(sekarang))) / HARI_MS);
}

// Tingkat tampilan sama dengan kartu Pemeriksaan sebelumnya: hari ini atau besok mencolok (oranye penuh),
// 2-7 hari kuning, selebihnya biasa.
export function tingkatJadwal(hari) {
  if (hari <= 1) return 'mendesak';
  if (hari <= 7) return 'dekat';
  return 'biasa';
}

// anak: daftar anak. berikut: { idAnak: respons /next-checkup }. jadwal: GET /appointments (orang tua).
// links: GET /facility-links (orang tua). Hasil: { baris (maks 3), total, lebih }.
// Baris berjenis:
//   'jadwal'   { child, jadwal, waktu, hari, tingkat, faskes, tanggal 'Sab, 12 Des', jam '07.30', judul }
//   'belum'    belum terhubung ke faskes (tombol Hubungkan)
//   'menunggu' pengajuan faskes menunggu persetujuan
//   'kosong'   terhubung tetapi belum ada jadwal
export function susunJadwalTerdekat({ anak = [], berikut = {}, jadwal = [], links = [], sekarang = new Date() }) {
  const baris = (anak || []).map((child, urutan) => {
    const next = berikut[child.id];
    const calon = [];
    if (next?.jadwal) calon.push(next.jadwal);
    for (const j of jadwal || []) if (j.child === child.id) calon.push(j);
    const terdekat = calon
      .filter((j, i, a) => AKTIF.includes(j.status) && !j.sudah_lewat && a.findIndex((x) => x.id === j.id) === i)
      .map((j) => ({ j, waktu: dariServer(j.scheduled_at) }))
      .filter((x) => x.waktu && x.waktu > sekarang)
      .sort((a, b) => a.waktu - b.waktu)[0];

    if (terdekat) {
      const { j, waktu } = terdekat;
      const hari = selisihHariWib(waktu, sekarang);
      const wib = utcKeWib(j.scheduled_at);
      const lbl = labelTanggal(wib.tanggal);
      const tingkat = tingkatJadwal(hari);
      let judul = `${lbl.hari}, ${lbl.tanggal}`;
      if (tingkat === 'mendesak') judul = `${hari <= 0 ? 'Hari ini' : 'Besok'}, ${wib.jam}`;
      else if (tingkat === 'dekat') judul = `${hari} hari lagi`;
      return {
        jenis: 'jadwal', child, urutan, jadwal: j, waktu, hari, tingkat, judul,
        faskes: j.facility_name || 'Fasilitas kesehatan', tanggal: `${lbl.hari}, ${lbl.tanggal}`, jam: wib.jam,
        wajib: j.jenis === 'wajib',
      };
    }
    // Tanpa jadwal: keadaan penghubungan faskes. Data anak dilengkapi fasilitas_terhubung dari /next-checkup.
    const terhubung = next?.fasilitas_terhubung;
    const k = keadaanFaskes({
      ...child,
      facility_id: child.facility_id || terhubung?.facility_id || '',
      facility_name: child.facility_name || terhubung?.facility_name || '',
    }, links);
    if (k.terhubung) return { jenis: 'kosong', child, urutan, faskes: k.terhubung.name, menunggu: k.menunggu };
    if (k.menunggu) return { jenis: 'menunggu', child, urutan, faskes: k.menunggu.name };
    return { jenis: 'belum', child, urutan, ditolak: k.ditolak };
  });

  // Jadwal terdekat dulu; anak tanpa jadwal di bawah sesuai urutan anak
  baris.sort((a, b) => {
    if (a.jenis === 'jadwal' && b.jenis === 'jadwal') return a.waktu - b.waktu;
    if (a.jenis === 'jadwal') return -1;
    if (b.jenis === 'jadwal') return 1;
    return a.urutan - b.urutan;
  });
  return { baris: baris.slice(0, MAKS_BARIS), total: baris.length, lebih: baris.length > MAKS_BARIS };
}

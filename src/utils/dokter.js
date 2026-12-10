// Pilih dokter dan slot home service (kontrak 1.4.0+: GET /doctors, GET /doctors/{id}/slots).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

import { buatIndeks } from './fuzzySearch.js';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const WIB_MS = 7 * 3600000;
const dua = (n) => String(n).padStart(2, '0');

// "2026-12-14 08:00:00.000Z" (UTC dari server) -> Date. null kalau tidak valid.
export function bacaUtc(str) {
  if (!str) return null;
  const s = String(str).trim().replace(' ', 'T');
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// UTC -> tanggal dan jam WIB (UTC+7), tidak bergantung zona waktu HP.
// Hasil { tanggal: '2026-12-14', jam: '15.00', hari: 'Senin' } atau null.
export function utcKeWib(str) {
  const d = bacaUtc(str);
  if (!d) return null;
  const w = new Date(d.getTime() + WIB_MS);
  return {
    tanggal: `${w.getUTCFullYear()}-${dua(w.getUTCMonth() + 1)}-${dua(w.getUTCDate())}`,
    jam: `${dua(w.getUTCHours())}.${dua(w.getUTCMinutes())}`,
    hari: HARI[w.getUTCDay()],
  };
}

// "2026-12-14" -> { hari: 'Sen', tanggal: '14 Des' } untuk chip tanggal
export function labelTanggal(ymd) {
  const [y, m, d] = String(ymd).split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return { hari: HARI[t.getUTCDay()].slice(0, 3), tanggal: `${d} ${BULAN[m - 1]}`, panjang: `${HARI[t.getUTCDay()]}, ${d} ${BULAN[m - 1]} ${y}` };
}

// Slot dari server -> dikelompokkan per tanggal WIB, urut waktu.
// Slot yang sudah lewat atau kuotanya habis dibuang; tanggal tanpa slot tidak ikut.
// Hasil: [{ tanggal, label, slot: [{ mulai (UTC, dikirim apa adanya sebagai scheduled_at), jam (WIB), sisa }] }]
export function kelompokSlot(items, sekarang = new Date()) {
  const grup = new Map();
  const urut = [...(items || [])]
    .map((x) => ({ x, d: bacaUtc(x.mulai) }))
    .filter(({ x, d }) => d && d > sekarang && (x.sisa_kuota === undefined || Number(x.sisa_kuota) > 0))
    .sort((a, b) => a.d - b.d);
  for (const { x } of urut) {
    const wib = utcKeWib(x.mulai);
    if (!grup.has(wib.tanggal)) grup.set(wib.tanggal, { tanggal: wib.tanggal, label: labelTanggal(wib.tanggal), slot: [] });
    grup.get(wib.tanggal).slot.push({ mulai: x.mulai, jam: wib.jam, sisa: x.sisa_kuota });
  }
  return [...grup.values()];
}

// Biaya dari profil dokter: biaya_konsultasi untuk Konsultasi, biaya_home_service untuk Dokter ke Rumah.
// 0 berarti belum dicantumkan, bukan gratis.
export function teksBiayaDokter(d, jenis = 'home_service') {
  const n = Number(jenis === 'konsultasi' ? d?.biaya_konsultasi : d?.biaya_home_service) || 0;
  if (!n) return 'Biaya belum dicantumkan';
  return `Rp${n.toLocaleString('id-ID')}`;
}

// ---------- Ketersediaan konsultasi (kontrak 1.4.2: tersedia_sekarang, tersedia_berikutnya UTC) ----------
// "hari ini", "besok", atau nama hari menurut kalender WIB
function teksHari(wib, sekarang) {
  const hariIni = utcKeWib(sekarang.toISOString());
  const besok = utcKeWib(new Date(sekarang.getTime() + 86400000).toISOString());
  if (wib.tanggal === hariIni.tanggal) return 'hari ini';
  if (wib.tanggal === besok.tanggal) return 'besok';
  return wib.hari;
}

// Hasil { nada: 'tersedia' | 'nanti' | 'kosong', teks } untuk badge di kartu dokter
export function ketersediaan(d, sekarang = new Date()) {
  if (d?.tersedia_sekarang) return { nada: 'tersedia', teks: 'Tersedia sekarang' };
  const wib = utcKeWib(d?.tersedia_berikutnya);
  if (wib) return { nada: 'nanti', teks: `Membalas lagi ${teksHari(wib, sekarang)}, ${wib.jam}`, hari: teksHari(wib, sekarang), jam: wib.jam };
  return { nada: 'kosong', teks: 'Jadwal belum dicantumkan' };
}

// Catatan kecil di form Konsultasi kalau dokter terpilih sedang tidak tersedia (konsultasi tetap diterima server)
export function catatanTidakTersedia(d, sekarang = new Date()) {
  if (!d) return null;
  const k = ketersediaan(d, sekarang);
  const darurat = 'Untuk keadaan darurat, segera ke fasilitas kesehatan terdekat.';
  if (k.nada === 'tersedia') return null;
  if (k.nada === 'nanti') return `Dokter ini akan membalas mulai ${k.hari}, ${k.jam}. ${darurat}`;
  return `Jadwal balasan dokter ini belum dicantumkan. ${darurat}`;
}

// Urutan bawaan. Konsultasi: tersedia sekarang di atas, lalu yang paling cepat membalas, lalu tanpa jadwal.
// Dokter ke Rumah: urut nama. Tidak mengubah daftar asli.
export function urutkanDokter(list, jenis) {
  const nama = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'id');
  const salin = [...(list || [])];
  if (jenis !== 'konsultasi') return salin.sort(nama);
  const waktu = (d) => bacaUtc(d.tersedia_berikutnya)?.getTime() ?? Infinity;
  return salin.sort((a, b) => (Number(Boolean(b.tersedia_sekarang)) - Number(Boolean(a.tersedia_sekarang)))
    || (waktu(a) - waktu(b)) || nama(a, b));
}

// Indeks pencarian dokter di lembar bawah: nama (diutamakan), spesialisasi, tempat praktik, area layanan
export const indeksDokter = (list) => buatIndeks(list, (d) => [d.name, d.spesialisasi, d.tempat_praktik, d.area_layanan]);

// Parameter `doctor` dari layar lain boleh berupa objek dokter atau id saja
export const idDokter = (p) => (p && typeof p === 'object' ? p.id || null : p || null);

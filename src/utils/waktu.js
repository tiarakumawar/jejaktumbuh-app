// Tanggal dan jam: tampil dalam waktu lokal HP, disimpan ke server sebagai UTC.
// File ini tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const NAMA_HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
export const NAMA_BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];

const dua = (n) => String(n).padStart(2, '0');

// Date -> "2026-12-15 02:00:00.000Z" (format PocketBase, UTC)
export function keServer(date) {
  return date.toISOString().replace('T', ' ');
}

// Tanggal kalender "YYYY-MM-DD" untuk field tanggal saja (tanggal lahir, tanggal pengukuran)
export const tanggalKeServer = (ymd) => `${ymd} 00:00:00.000Z`;

// "2026-12-15 02:00:00.000Z" -> Date. Hasil null kalau kosong atau tidak valid.
export function dariServer(str) {
  if (!str) return null;
  const s = String(str).trim().replace(' ', 'T');
  const d = new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : `${s}Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

// Date -> "YYYY-MM-DD" menurut kalender lokal HP (bukan UTC)
export function ymdLokal(date = new Date()) {
  return `${date.getFullYear()}-${dua(date.getMonth() + 1)}-${dua(date.getDate())}`;
}

// "YYYY-MM-DD" (atau awal string tanggal server) -> Date pukul 00.00 waktu lokal.
// Dipakai untuk tanggal kalender yang tidak boleh bergeser karena zona waktu.
export function ymdKeDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(str || ''));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

// Awal hari (00.00 lokal) dari sebuah Date
export function awalHari(date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Gabungkan tanggal dari satu Date dan jam dari Date lain (keduanya lokal)
export function gabungTanggalJam(tanggal, jam) {
  return new Date(tanggal.getFullYear(), tanggal.getMonth(), tanggal.getDate(), jam.getHours(), jam.getMinutes(), 0, 0);
}

// Tambah n hari ke "YYYY-MM-DD" -> "YYYY-MM-DD"
export function tambahHari(ymd, n) {
  const d = ymdKeDate(ymd);
  d.setDate(d.getDate() + n);
  return ymdLokal(d);
}

// Jumlah hari dari a ke b, inklusif. "2026-12-04" ke "2026-12-10" -> 7
export function jumlahHari(dariYmd, sampaiYmd) {
  const a = ymdKeDate(dariYmd);
  const b = ymdKeDate(sampaiYmd);
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
}

// "Senin, 15 Desember 2026"
export function formatTanggal(date) {
  if (!date) return '-';
  return `${NAMA_HARI[date.getDay()]}, ${date.getDate()} ${NAMA_BULAN[date.getMonth()]} ${date.getFullYear()}`;
}

// "09.00"
export const formatJam = (date) => (date ? `${dua(date.getHours())}.${dua(date.getMinutes())}` : '-');

// "Senin, 15 Desember 2026, 09.00"
export const formatTanggalJam = (date) => (date ? `${formatTanggal(date)}, ${formatJam(date)}` : '-');

// Waktu dari server (UTC) -> teks lokal "Senin, 15 Desember 2026, 09.00"
export const teksWaktuServer = (str) => formatTanggalJam(dariServer(str));

// Tanggal kalender dari server -> "Senin, 15 Desember 2026" (tanpa geser zona waktu)
export const teksTanggalServer = (str) => formatTanggal(ymdKeDate(str));

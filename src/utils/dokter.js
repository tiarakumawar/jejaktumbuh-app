// Pilih dokter dan slot home service (kontrak 1.4.0+: GET /doctors, GET /doctors/{id}/slots).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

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

// Biaya home service dari profil dokter. 0 berarti belum dicantumkan, bukan gratis.
export function teksBiayaDokter(d) {
  const n = Number(d?.biaya_home_service) || 0;
  if (!n) return 'Biaya belum dicantumkan';
  return `Rp${n.toLocaleString('id-ID')}`;
}

// Parameter `doctor` dari layar lain boleh berupa objek dokter atau id saja
export const idDokter = (p) => (p && typeof p === 'object' ? p.id || null : p || null);

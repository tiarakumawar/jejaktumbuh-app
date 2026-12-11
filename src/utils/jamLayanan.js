// Jam layanan faskes (petugas) dan jam praktik dokter (konsultasi dan dokter ke rumah), kontrak 1.4.2
// /service-hours. Jam dalam WIB "HH:MM", hari 1 = Senin sampai 7 = Minggu.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const HARI = ['', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
export const HARI_PENDEK = ['', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
export const PILIHAN_DURASI = [15, 30, 60];

export const menitDari = (hhmm) => {
  const m = /^(\d{1,2})[:.](\d{2})$/.exec(String(hhmm || '').trim());
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};
const dua = (n) => String(n).padStart(2, '0');
export const hhmm = (menit) => `${dua(Math.floor(menit / 60))}:${dua(menit % 60)}`;
// Jam dari pemilih jam (Date di HP) menjadi "HH:MM". Jam layanan diisi sebagai jam WIB.
export const jamDariDate = (d) => (d ? `${dua(d.getHours())}:${dua(d.getMinutes())}` : '');
// "HH:MM" menjadi Date hari ini untuk nilai awal pemilih jam
export function dateDariJam(jam, dasar = new Date()) {
  const m = menitDari(jam);
  if (Number.isNaN(m)) return null;
  const d = new Date(dasar);
  d.setHours(Math.floor(m / 60), m % 60, 0, 0);
  return d;
}
export const jamTitik = (jam) => String(jam || '').replace(':', '.');

// konsultasi: jam dokter membalas konsultasi (tanpa durasi dan kuota).
// Aturan server: jam_mulai < jam_selesai, rentang habis dibagi durasi (5-480), kuota 1-500, tidak bertabrakan.
// lain: jam lain dengan keperluan sama, untuk cek tabrakan di HP sebelum dikirim (server tetap memeriksa).
export function validasiJam({ hari, jamMulai, jamSelesai, durasi, kuota, konsultasi = false }, lain = [], idSendiri = '') {
  const e = {};
  if (!(hari >= 1 && hari <= 7)) e.hari = 'Pilih hari.';
  const a = menitDari(jamMulai);
  const b = menitDari(jamSelesai);
  if (Number.isNaN(a)) e.jamMulai = 'Pilih jam mulai.';
  if (Number.isNaN(b)) e.jamSelesai = 'Pilih jam selesai.';
  if (!e.jamMulai && !e.jamSelesai && a >= b) e.jamSelesai = 'Jam selesai harus setelah jam mulai.';
  if (!konsultasi) {
    const d = Number(durasi);
    if (!(d >= 5 && d <= 480)) e.durasi = 'Pilih lama satu slot.';
    else if (!e.jamSelesai && !e.jamMulai && (b - a) % d !== 0) {
      e.jamSelesai = `Rentang jam harus habis dibagi ${d} menit. Contoh: ${hhmm(a)} sampai ${hhmm(a + d * Math.max(1, Math.floor((b - a) / d)))}.`;
    }
    const k = Number(kuota);
    if (!Number.isInteger(k) || k < 1 || k > 500) e.kuota = 'Isi kuota 1 sampai 500 orang per slot.';
  }
  if (!Object.keys(e).length) {
    const tabrak = (lain || []).find((x) => x.id !== idSendiri && Number(x.hari) === Number(hari)
      && menitDari(x.jam_mulai) < b && a < menitDari(x.jam_selesai));
    if (tabrak) e.jamMulai = `Bertabrakan dengan jam ${jamTitik(tabrak.jam_mulai)} sampai ${jamTitik(tabrak.jam_selesai)} di hari yang sama.`;
  }
  return e;
}

// Body POST/PATCH /service-hours.
// Petugas: service wajib. Dokter: keperluan (tidak bisa diubah setelah dibuat, jadi hanya dikirim saat membuat).
export function bodyJam({ hari, jamMulai, jamSelesai, durasi, kuota }, { serviceId, keperluan, baru = true } = {}) {
  const body = { hari: Number(hari), jam_mulai: jamMulai, jam_selesai: jamSelesai };
  if (keperluan === 'konsultasi') {
    if (baru) body.keperluan = 'konsultasi';
    return body;
  }
  body.durasi_slot_menit = Number(durasi);
  body.kuota = Number(kuota);
  if (baru && keperluan) body.keperluan = keperluan;
  if (baru && serviceId) body.service = serviceId;
  return body;
}

// Urut per hari lalu jam mulai
export const urutJam = (items) => [...(items || [])].sort((x, y) => (x.hari - y.hari) || (menitDari(x.jam_mulai) - menitDari(y.jam_mulai)));

// "07.30 sampai 11.00 · slot 30 menit · 5 orang per slot"
export function teksJam(x) {
  const rentang = `${jamTitik(x.jam_mulai)} sampai ${jamTitik(x.jam_selesai)}`;
  if (x.keperluan === 'konsultasi' || !x.durasi_slot_menit) return rentang;
  return `${rentang} · slot ${x.durasi_slot_menit} menit · ${x.kuota} orang per slot`;
}

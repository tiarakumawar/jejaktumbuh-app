// Layar Pantau admin (kontrak 1.6.0): /admin/pantau/{konsultasi,kunjungan,jadwal,pengukuran} dan /admin/faskes.
// Hanya baca. Kartu hanya memakai field yang dikirim server; data kesehatan, isi konsultasi, keluhan, alamat
// lengkap, dan catatan tidak pernah dikirim server dan tidak pernah diminta aplikasi.
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.
import { STATUS_HOME, STATUS_JADWAL, STATUS_KONSUL } from './status.js';
import { NAMA_HARI } from './waktu.js';

export const CATATAN_PRIVASI = 'Data kesehatan dan isi konsultasi tidak ditampilkan untuk menjaga privasi.';
export const PER_HALAMAN = 30;

export const JENIS_PANTAU = [
  ['konsultasi', 'Konsultasi'], ['kunjungan', 'Kunjungan'], ['jadwal', 'Jadwal'], ['pengukuran', 'Pengukuran'], ['faskes', 'Faskes'],
];

// Label status per jenis. Konsultasi untuk admin: "Menunggu bayar" (bukan "Belum dikirim" versi orang tua).
const SUMBER_UKUR = {
  faskes: { label: 'Di faskes', tone: 'green' },
  mandiri: { label: 'Ukur sendiri', tone: 'blue' },
  catatan_orang_tua: { label: 'Catatan orang tua', tone: 'yellow' },
};
const PETA_STATUS = {
  konsultasi: { ...STATUS_KONSUL, menunggu_bayar: { label: 'Menunggu bayar', tone: 'orange' } },
  kunjungan: STATUS_HOME,
  jadwal: STATUS_JADWAL,
  pengukuran: SUMBER_UKUR,
};
// Strip pembayaran di bawah kartu Kunjungan dan Konsultasi.
// payment_status: 'lunas' | 'belum_bayar' | null/'' (tanpa biaya: konsultasi berbiaya 0 dan data sebelum 1.5.1).
// Kontrak 1.6.0 (PantauKunjungan, PantauKonsultasi) hanya mengirim payment_status. payment_method dan paid_at
// ditampilkan hanya kalau suatu saat dikirim server (nama field sama dengan /home-visits dan /consultations).
export const METODE_SINGKAT = { transfer_bank: 'Transfer bank', e_wallet: 'e-wallet', tunai: 'Tunai' };
export function stripBayar(x) {
  if (!x) return null;
  const metode = x.payment_method ? METODE_SINGKAT[x.payment_method] || String(x.payment_method).replace(/_/g, ' ') : '';
  if (x.payment_status === 'lunas') return { nada: 'lunas', teks: 'Lunas', metode, waktu: x.paid_at || '' };
  if (x.payment_status === 'belum_bayar') return { nada: 'belum', teks: 'Belum bayar', metode: '', waktu: '' };
  return { nada: 'kosong', teks: 'Biaya belum dicantumkan', metode: '', waktu: '' };
}

export function labelStatusPantau(jenis, kode) {
  const peta = PETA_STATUS[jenis] || {};
  if (peta[kode]) return peta[kode];
  return { label: kode ? String(kode).replace(/_/g, ' ') : '-', tone: 'primary' };
}

// Saringan per jenis: kunci query, label, dan pilihan (urut sesuai enum kontrak). Faskes tanpa saringan status.
const ENUM = {
  konsultasi: ['menunggu_bayar', 'terbuka', 'ditangani', 'ditutup', 'dibatalkan'],
  kunjungan: ['menunggu', 'diterima', 'ditolak', 'selesai', 'dibatalkan'],
  jadwal: ['menunggu', 'dikonfirmasi', 'ditolak', 'selesai', 'selesai_mandiri', 'dibatalkan'],
  pengukuran: ['faskes', 'mandiri', 'catatan_orang_tua'],
};
export function saringanJenis(jenis) {
  if (!ENUM[jenis]) return null;
  return {
    kunci: jenis === 'pengukuran' ? 'sumber' : 'status',
    judul: jenis === 'pengukuran' ? 'Sumber' : 'Status',
    pilihan: [['', 'Semua'], ...ENUM[jenis].map((k) => [k, labelStatusPantau(jenis, k).label])],
    tanggal: true,
  };
}

const POLA_YMD = /^\d{4}-\d{2}-\d{2}$/;

// Susun path + query untuk satu halaman. saringan: { status, dari, sampai } dengan dari/sampai "YYYY-MM-DD"
// (tanggal WIB, termasuk). Kunci yang tidak dikenal jenis itu dibuang. Hasil: { path, galat }.
// Query disusun manual (URLSearchParams.set tidak tersedia di semua versi React Native).
function Query() {
  const isi = [];
  return {
    set: (k, v) => isi.push(`${encodeURIComponent(k)}=${encodeURIComponent(v)}`),
    toString: () => isi.join('&'),
  };
}
export function pathPantau(jenis, saringan = {}, page = 1, perPage = PER_HALAMAN) {
  const p = Query();
  p.set('page', String(Math.max(1, Math.floor(Number(page)) || 1)));
  p.set('perPage', String(Math.min(100, Math.max(1, Math.floor(Number(perPage)) || PER_HALAMAN))));
  if (jenis === 'faskes') return { path: `/admin/faskes?${p.toString()}`, galat: '' };
  const aturan = saringanJenis(jenis);
  if (!aturan) return { path: '', galat: 'Jenis pantauan tidak dikenal.' };
  const nilai = saringan.status || '';
  if (nilai && ENUM[jenis].includes(nilai)) p.set(aturan.kunci, nilai);
  const { dari, sampai } = saringan;
  if (dari && !POLA_YMD.test(dari)) return { path: '', galat: 'Tanggal awal tidak valid.' };
  if (sampai && !POLA_YMD.test(sampai)) return { path: '', galat: 'Tanggal akhir tidak valid.' };
  if (dari && sampai && dari > sampai) return { path: '', galat: 'Tanggal awal harus sebelum atau sama dengan tanggal akhir.' };
  if (dari) p.set('dari', dari);
  if (sampai) p.set('sampai', sampai);
  return { path: `/admin/pantau/${jenis}?${p.toString()}`, galat: '' };
}

// Gabungkan halaman baru ke daftar lama (halaman 1 mengganti), tanpa id ganda
export function gabungHalaman(lama, baru, page) {
  const awal = page > 1 && Array.isArray(lama) ? lama : [];
  const ada = new Set(awal.map((x) => x.id));
  return [...awal, ...(baru || []).filter((x) => x && !ada.has(x.id) && ada.add(x.id))];
}
export const adaHalamanLagi = (r) => Boolean(r) && Number(r.page) < Number(r.totalPages);

const umur = (n) => (typeof n === 'number' ? `${n} tahun` : '');
const gabung = (...x) => x.filter(Boolean).join(' · ');

// Model satu kartu: { judul, baris: [{ icon, teks }], waktu, waktuJenis: 'jam' | 'tanggal', status, strip }.
// strip: stripBayar (Kunjungan dan Konsultasi) atau null.
// waktu = string server (UTC) yang diformat layar. Hanya field yang tercantum di skema Pantau* kontrak.
export function kartuPantau(jenis, x) {
  if (!x) return null;
  const st = labelStatusPantau(jenis, jenis === 'pengukuran' ? x.sumber : x.status);
  if (jenis === 'konsultasi') {
    return {
      judul: gabung(x.nama_anak, umur(x.umur_anak_tahun)),
      baris: [
        { icon: 'user', teks: `Orang tua: ${x.nama_orang_tua || '-'}` },
        { icon: 'heart', teks: `Dokter: ${x.nama_dokter || '-'}` },
        { icon: 'mail', teks: x.waktu_balasan_terakhir ? `${x.jumlah_pesan || 0} pesan` : `${x.jumlah_pesan || 0} pesan · belum dibalas dokter` },
      ],
      waktu: x.dibuat, waktuJenis: 'jam', labelWaktu: 'Dibuat', status: st, strip: stripBayar(x),
    };
  }
  if (jenis === 'kunjungan') {
    return {
      judul: x.nama_anak || '-',
      baris: [
        { icon: 'user', teks: `Orang tua: ${x.nama_orang_tua || '-'}` },
        { icon: 'heart', teks: `Dokter: ${x.nama_dokter || '-'}` },
        ...(x.area ? [{ icon: 'map-pin', teks: x.area }] : []),
      ],
      waktu: x.waktu_kunjungan, waktuJenis: 'jam', labelWaktu: 'Kunjungan', status: st, strip: stripBayar(x),
    };
  }
  if (jenis === 'jadwal') {
    const hadir = x.konfirmasi_hadir === 'hadir' ? 'Orang tua sudah konfirmasi hadir'
      : x.konfirmasi_hadir === 'belum' ? 'Orang tua belum konfirmasi hadir' : '';
    return {
      judul: gabung(x.nama_anak, x.jenis === 'wajib' ? 'jadwal wajib' : x.jenis === 'tambahan' ? 'jadwal tambahan' : ''),
      baris: [
        { icon: 'puskesmas', teks: x.nama_faskes || '-' },
        { icon: 'activity', teks: x.nama_layanan || '-' },
        ...(hadir ? [{ icon: 'check', teks: hadir }] : []),
      ],
      waktu: x.waktu, waktuJenis: 'jam', labelWaktu: 'Jadwal', status: st, strip: null,
    };
  }
  if (jenis === 'pengukuran') {
    return {
      judul: gabung(x.nama_anak, umur(x.umur_anak_tahun) ? `umur ${umur(x.umur_anak_tahun)} saat diukur` : ''),
      baris: [{ icon: 'puskesmas', teks: x.nama_faskes || 'Tidak lewat faskes' }],
      waktu: x.tanggal_ukur, waktuJenis: 'tanggal', labelWaktu: 'Diukur', status: st, strip: null,
    };
  }
  return null;
}

// ---------- Faskes ----------
// Ringkasan untuk kartu lebar di dashboard: jumlah faskes (totalItems) dan jumlah layanan aktif semua halaman
export function ringkasFaskes(halaman) {
  const daftar = (Array.isArray(halaman) ? halaman : [halaman]).filter(Boolean);
  const items = daftar.flatMap((r) => r.items || []);
  const total = Number(daftar[0]?.totalItems);
  return {
    faskes: Number.isFinite(total) ? total : items.length,
    layanan: items.reduce((n, f) => n + (Array.isArray(f.layanan_aktif) ? f.layanan_aktif.length : 0), 0),
  };
}

const jamTitik = (j) => String(j || '').replace(':', '.');
// "Senin, 07.30–11.00 · slot 30 menit · kuota 5" (jam layanan dalam WIB)
export function teksJamLayanan(j) {
  if (!j) return '';
  const hari = j.nama_hari || NAMA_HARI[j.hari] || '';
  const slot = j.durasi_slot_menit ? `slot ${j.durasi_slot_menit} menit` : '';
  const kuota = typeof j.kuota === 'number' ? `kuota ${j.kuota}` : '';
  return gabung(`${hari}, ${jamTitik(j.jam_mulai)}–${jamTitik(j.jam_selesai)} WIB`, slot, kuota);
}

const JENIS_FASKES = { puskesmas: 'Puskesmas', klinik_tumbuh_kembang: 'Klinik tumbuh kembang', rumah_sakit: 'Rumah sakit', posyandu: 'Posyandu' };
export const labelJenisFaskes = (j) => JENIS_FASKES[j] || (j ? String(j).replace(/_/g, ' ') : '');

// Kotak informasi faskes, semuanya seukuran dalam grid dua kolom: { kunci, icon, nilai, label }.
// Daftar faskes: 4 kotak. Rincian (rinci: true): 6 kotak; daftar layanan, jam per hari, dan nama petugas
// ditampilkan di bawah grid sebagai daftar biasa.
const hariLayanan = (f) => new Set((f?.layanan_aktif || []).flatMap((l) => (l.jam_per_hari || []).map((j) => j.hari))).size;
export function kotakFaskes(f, { rinci = false } = {}) {
  const angka = (x) => Number(x) || 0;
  const dasar = [
    { kunci: 'layanan', icon: 'activity', nilai: Array.isArray(f?.layanan_aktif) ? f.layanan_aktif.length : 0, label: 'Layanan aktif' },
    { kunci: 'petugas', icon: 'user', nilai: angka(f?.jumlah_petugas_aktif), label: 'Petugas aktif' },
    { kunci: 'anak', icon: 'baby', nilai: angka(f?.jumlah_anak_terhubung), label: 'Anak terhubung' },
    { kunci: 'jadwal', icon: 'calendar', nilai: angka(f?.jadwal_bulan_ini?.jumlah), label: 'Jadwal bulan ini' },
  ];
  if (!rinci) return dasar;
  return [
    dasar[0],
    { kunci: 'jam', icon: 'clock', nilai: `${hariLayanan(f)} hari`, label: 'Jam layanan per minggu' },
    { kunci: 'tanpa_jam', icon: 'alert', nilai: angka(f?.jumlah_layanan_tanpa_jam), label: 'Layanan tanpa jam' },
    dasar[1], dasar[2], dasar[3],
  ];
}

// Bagi kotak menjadi baris dua kolom; baris terakhir yang ganjil diberi null (tempat kosong seukuran kotak)
export function gridDua(items) {
  const baris = [];
  for (let i = 0; i < (items || []).length; i += 2) baris.push([items[i], items[i + 1] ?? null]);
  return baris;
}

// Kartu daftar faskes
export function kartuFaskes(f) {
  return { judul: f?.nama || '-', sub: gabung(labelJenisFaskes(f?.jenis), f?.kota), kotak: kotakFaskes(f) };
}

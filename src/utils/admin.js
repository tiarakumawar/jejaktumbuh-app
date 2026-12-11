// Verifikasi akun dokter dan petugas oleh admin (kontrak 1.5.0: GET/PATCH /admin/akun, GET /admin/ringkasan).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

export const BAGIAN_VERIFIKASI = [['menunggu_verifikasi', 'Menunggu'], ['ditolak', 'Ditolak'], ['aktif', 'Aktif']];
export const NAMA_PERAN_AKUN = { dokter: 'Dokter', petugas: 'Petugas faskes' };
export const MAKS_ALASAN = 300;

const waktu = (a) => String(a.tanggal_daftar || '');

// items: GET /admin/akun (semua status). Hasil untuk satu bagian:
// { daftar, jumlah: { menunggu_verifikasi, ditolak, aktif }, pilihan: [[kode, label, badge]] }
// Menunggu: yang paling lama mendaftar di atas (antrean). Ditolak dan Aktif: yang terbaru di atas.
export function susunVerifikasi(items, bagian = 'menunggu_verifikasi') {
  const semua = (items || []).filter((a) => a.role === 'dokter' || a.role === 'petugas');
  const jumlah = Object.fromEntries(BAGIAN_VERIFIKASI.map(([k]) => [k, semua.filter((a) => a.status_akun === k).length]));
  const daftar = semua.filter((a) => a.status_akun === bagian)
    .sort((a, b) => (bagian === 'menunggu_verifikasi' ? waktu(a).localeCompare(waktu(b)) : waktu(b).localeCompare(waktu(a))));
  const pilihan = BAGIAN_VERIFIKASI.map(([k, label]) => (
    k === 'menunggu_verifikasi' ? [k, jumlah[k] ? `${label} (${jumlah[k]})` : label, jumlah[k]] : [k, label]
  ));
  return { daftar, jumlah, pilihan };
}

// Aksi admin per akun: menunggu -> terima dan tolak; ditolak -> terima ulang; aktif -> tidak ada
export function aksiVerifikasi(a) {
  if (a?.status_akun === 'menunggu_verifikasi') return ['terima', 'tolak'];
  if (a?.status_akun === 'ditolak') return ['terima'];
  return [];
}

// Alasan penolakan wajib, maksimal 300 karakter. Hasil: pesan galat atau ''.
export function validasiAlasanTolak(alasan) {
  const t = String(alasan || '').trim();
  if (t.length < 3) return 'Tulis alasan penolakan supaya pemilik akun tahu apa yang perlu diperbaiki.';
  if (t.length > MAKS_ALASAN) return `Alasan maksimal ${MAKS_ALASAN} karakter.`;
  return '';
}

// Kartu angka ringkas di dashboard admin dari GET /admin/ringkasan (atau `angka` dari /ringkasan-saya peran admin),
// dikelompokkan "Pengguna" dan "Aktivitas". Tiap kelompok memakai dua warna pastel berselang. Hanya angka.
export const WARNA_GRUP = { pengguna: ['blue', 'green'], aktivitas: ['yellow', 'orange'] };
export function kartuAngkaAdmin(r) {
  const p = r?.pengguna || {};
  const n = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
  const daftar = [
    { grup: 'pengguna', kunci: 'orang_tua', label: 'Orang tua', angka: n(p.orang_tua?.total), icon: 'user' },
    { grup: 'pengguna', kunci: 'dokter', label: 'Dokter aktif', angka: n(p.dokter?.aktif), sub: `dari ${n(p.dokter?.total)} akun`, icon: 'heart' },
    { grup: 'pengguna', kunci: 'petugas', label: 'Petugas aktif', angka: n(p.petugas?.aktif), sub: `dari ${n(p.petugas?.total)} akun`, icon: 'puskesmas' },
    { grup: 'aktivitas', kunci: 'anak', label: 'Anak', angka: n(r?.anak), icon: 'baby' },
    { grup: 'aktivitas', kunci: 'pengukuran', label: 'Pengukuran', angka: n(r?.pengukuran), icon: 'ruler' },
    { grup: 'aktivitas', kunci: 'jadwal', label: 'Jadwal bulan ini', angka: n(r?.jadwal_bulan_ini?.total), sub: `${n(r?.jadwal_bulan_ini?.wajib)} wajib`, icon: 'calendar' },
    { grup: 'aktivitas', kunci: 'konsultasi', label: 'Konsultasi', angka: n(r?.konsultasi?.total), sub: `${n(r?.konsultasi?.terbuka)} terbuka`, icon: 'mail' },
    { grup: 'aktivitas', kunci: 'home', label: 'Dokter ke rumah', angka: n(r?.pesanan_home_service?.total), sub: `${n(r?.pesanan_home_service?.menunggu)} menunggu`, icon: 'home' },
  ];
  const urutan = { pengguna: 0, aktivitas: 0 };
  return daftar.map((k) => ({ ...k, tone: WARNA_GRUP[k.grup][urutan[k.grup]++ % 2] }));
}

// Kartu dikelompokkan untuk ditampilkan: [{ grup, judul, kartu }]
export function grupAngkaAdmin(r) {
  const semua = kartuAngkaAdmin(r);
  return [['pengguna', 'Pengguna'], ['aktivitas', 'Aktivitas']]
    .map(([grup, judul]) => ({ grup, judul, kartu: semua.filter((k) => k.grup === grup) }));
}

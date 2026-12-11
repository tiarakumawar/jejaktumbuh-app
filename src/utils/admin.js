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

// Kartu angka di dashboard admin dari `angka` /ringkasan-saya peran admin (isi sama dengan GET /admin/ringkasan),
// dikelompokkan "Pengguna" dan "Aktivitas", tiga kartu per kelompok, dua warna pastel berselang per kelompok.
// Tanpa keterangan tambahan di kartu: rinciannya di layar Rincian (rincianAngkaAdmin). Anak dan pengukuran
// tampil di layar Pantau.
export const WARNA_GRUP = { pengguna: ['blue', 'green'], aktivitas: ['yellow', 'orange'] };
const n = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);
export function kartuAngkaAdmin(r) {
  const p = r?.pengguna || {};
  const daftar = [
    { grup: 'pengguna', kunci: 'orang_tua', label: 'Orang tua', angka: n(p.orang_tua?.total), icon: 'user' },
    { grup: 'pengguna', kunci: 'dokter', label: 'Dokter aktif', angka: n(p.dokter?.aktif), icon: 'heart' },
    { grup: 'pengguna', kunci: 'petugas', label: 'Petugas aktif', angka: n(p.petugas?.aktif), icon: 'puskesmas' },
    { grup: 'aktivitas', kunci: 'konsultasi', label: 'Konsultasi', angka: n(r?.konsultasi?.total), icon: 'mail' },
    { grup: 'aktivitas', kunci: 'home', label: 'Dokter ke rumah', angka: n(r?.pesanan_home_service?.total), icon: 'home' },
    { grup: 'aktivitas', kunci: 'jadwal', label: 'Jadwal bulan ini', angka: n(r?.jadwal_bulan_ini?.total), icon: 'calendar' },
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

// Layar rincian satu kartu: { judul, angka, label, baris: [[label, angka]], tujuan }
// tujuan: { layar: 'Verifikasi' } | { layar: 'Pantau', jenis } | null (orang tua tidak punya daftar untuk admin)
const BARIS_AKUN = [['aktif', 'Aktif'], ['menunggu_verifikasi', 'Menunggu verifikasi'], ['ditolak', 'Ditolak']];
export function rincianAngkaAdmin(kunci, r) {
  const p = r?.pengguna || {};
  const akun = (peran, judul, label, tujuan) => ({
    judul, label, angka: n(peran === 'orang_tua' ? p[peran]?.total : p[peran]?.aktif),
    baris: [...BARIS_AKUN.map(([k, l]) => [l, n(p[peran]?.[k])]), ['Total akun', n(p[peran]?.total)]], tujuan,
  });
  const k = r?.konsultasi || {};
  const h = r?.pesanan_home_service || {};
  const j = r?.jadwal_bulan_ini || {};
  switch (kunci) {
    case 'orang_tua': return akun('orang_tua', 'Akun orang tua', 'akun orang tua', null);
    case 'dokter': return akun('dokter', 'Akun dokter', 'dokter aktif', { layar: 'Verifikasi', teks: 'Buka verifikasi akun' });
    case 'petugas': return akun('petugas', 'Akun petugas faskes', 'petugas aktif', { layar: 'Verifikasi', teks: 'Buka verifikasi akun' });
    case 'konsultasi': return {
      judul: 'Konsultasi', label: 'konsultasi', angka: n(k.total),
      baris: [['Menunggu bayar', n(k.menunggu_bayar)], ['Menunggu dokter', n(k.terbuka)], ['Ditangani dokter', n(k.ditangani)],
        ['Ditutup', n(k.ditutup)], ['Dibatalkan', n(k.dibatalkan)]],
      tujuan: { layar: 'Pantau', jenis: 'konsultasi', teks: 'Lihat daftar konsultasi' },
    };
    case 'home': return {
      judul: 'Dokter ke rumah', label: 'pesanan', angka: n(h.total),
      baris: [['Menunggu dokter', n(h.menunggu)], ['Diterima dokter', n(h.diterima)], ['Selesai', n(h.selesai)],
        ['Ditolak', n(h.ditolak)], ['Dibatalkan', n(h.dibatalkan)]],
      tujuan: { layar: 'Pantau', jenis: 'kunjungan', teks: 'Lihat daftar kunjungan' },
    };
    case 'jadwal': return {
      judul: 'Jadwal bulan ini', label: `jadwal${j.bulan ? ` (${j.bulan})` : ''}`, angka: n(j.total),
      baris: [['Jadwal wajib', n(j.wajib)], ['Jadwal tambahan', Math.max(0, n(j.total) - n(j.wajib))]],
      tujuan: { layar: 'Pantau', jenis: 'jadwal', teks: 'Lihat daftar jadwal' },
    };
    default: return null;
  }
}

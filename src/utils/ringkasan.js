// Angka badge notifikasi dari GET /ringkasan-saya (kontrak 1.5.0).
// Tidak meng-import modul React Native supaya bisa dites dengan node --test.

// Isi bulatan merah: kosong untuk 0 atau bukan angka (bulatan disembunyikan), "9+" di atas 9
export function labelBadge(n) {
  const x = Number(n);
  if (typeof n === 'boolean' || !Number.isFinite(x) || x <= 0) return '';
  return x > 9 ? '9+' : String(Math.floor(x));
}

// Angka dari respons ringkasan (atau objek `angka`-nya). Kunci yang tidak ada atau bukan angka dihitung 0.
// `lokal`: angka yang dihitung aplikasi dari daftar milik pengguna (bukan field server), misalnya
// konsultasi_menunggu_bayar orang tua. kunci boleh berupa daftar: hasilnya dijumlahkan.
export function angkaRingkasan(ringkasan, kunci) {
  if (Array.isArray(kunci)) return kunci.reduce((n, k) => n + angkaRingkasan(ringkasan, k), 0);
  const a = { ...(ringkasan?.lokal || {}), ...(ringkasan?.angka || ringkasan || {}) };
  const x = Number(a[kunci]);
  return typeof a[kunci] === 'number' && Number.isFinite(x) && x > 0 ? x : 0;
}

// Badge konsultasi orang tua: balasan belum dibaca + konsultasi yang menunggu dibayar
export const KONSUL_ORANG_TUA = ['konsultasi_belum_dibaca', 'konsultasi_menunggu_bayar'];

// Badge di ikon tab bar per peran: nama tab -> kunci angka di /ringkasan-saya.
// Orang tua: konsultasi dengan balasan belum dibaca di tab Agenda, pengajuan faskes yang ditolak di tab Anakku.
// Jadwal wajib yang belum dikonfirmasi tampil di kartu Jadwal terdekat (Beranda), bukan di tab.
export const BADGE_TAB = {
  orang_tua: { Agenda: KONSUL_ORANG_TUA, Anakku: 'pengajuan_faskes_ditolak_belum_dilihat' },
  dokter: { KonsulDokter: 'konsultasi_belum_dibaca', HomeDokter: 'home_service_menunggu' },
  petugas: { AnakPetugas: 'pengajuan_menunggu', JadwalPetugas: 'jadwal_hari_ini_belum_diukur' },
  admin: { Verifikasi: 'akun_menunggu_verifikasi' },
};

// { namaTab: angka } untuk peran dari respons ringkasan. Peran dari respons diutamakan.
export function badgeTab(peran, ringkasan) {
  const peta = BADGE_TAB[ringkasan?.peran || peran] || {};
  return Object.fromEntries(Object.entries(peta).map(([tab, kunci]) => [tab, angkaRingkasan(ringkasan, kunci)]));
}
